import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import test from 'node:test';
import { setTimeout } from 'node:timers/promises';
import { createLeadHandler } from '../src/lib/lead-handler.ts';
import { createMockCrm } from './mock-crm.mjs';

const validLead = {
  sourcePage: '/demo',
  fullName: 'Synthetic Visitor',
  workEmail: 'visitor@example.test',
};

function request(fields = {}, headers = {}, body) {
  return new Request('http://127.0.0.1/api/leads', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: body ?? JSON.stringify({ ...validLead, requestId: randomUUID(), ...fields }),
  });
}

async function mockHandler(t, accept, timeoutMs) {
  const server = createMockCrm(accept).listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => {
    server.closeAllConnections();
    return new Promise((resolve) => server.close(resolve));
  });
  const env = {
    NODE_ENV: 'test',
    LEAD_DELIVERY_MODE: 'local-mock',
    CRM_WEBHOOK_URL: `http://127.0.0.1:${server.address().port}/leads`,
  };
  return { handler: createLeadHandler({ env, timeoutMs }), env };
}

test('missing delivery configuration returns 503', async () => {
  const response = await createLeadHandler({ env: {} })(request());
  assert.equal(response.status, 503);
  assert.equal((await response.json()).ok, undefined);
});

test('production keeps the local mock disabled', async (t) => {
  const { env } = await mockHandler(t, () => assert.fail('unexpected delivery'));
  const response = await createLeadHandler({ env: { ...env, NODE_ENV: 'production' } })(request());
  assert.equal(response.status, 503);
});

test('invalid data yields field errors and no delivery', async (t) => {
  const { handler } = await mockHandler(t, () => assert.fail('unexpected delivery'));
  const response = await handler(request({ workEmail: 'invalid', totalOffices: 0 }));
  assert.equal(response.status, 400);
  const { fieldErrors } = await response.json();
  assert.ok(fieldErrors.workEmail.length);
  assert.ok(fieldErrors.totalOffices.length);
});

test('rejects other content types and oversized actual bodies', async (t) => {
  const { handler } = await mockHandler(t, () => assert.fail('unexpected delivery'));
  assert.equal((await handler(request({}, { 'Content-Type': 'text/plain' }))).status, 415);
  assert.equal((await handler(request({}, {}, ' '.repeat(16385)))).status, 413);
});

test('explicit CRM acceptance returns its reference', async (t) => {
  let reference;
  const { handler } = await mockHandler(t, (body, headers) => {
    reference = body.reference;
    assert.equal(body.workEmail, validLead.workEmail);
    assert.ok(headers['idempotency-key']);
    return { accepted: true, reference };
  });
  const response = await handler(request());
  assert.equal(response.status, 201);
  assert.deepEqual(await response.json(), { ok: true, id: reference });
  assert.match(reference, /^[a-f0-9-]{36}$/);
});

test('CRM errors and a 200 response with the wrong acknowledgement both fail', async (t) => {
  const { handler } = await mockHandler(t, ({ fullName }) =>
    fullName === 'Synthetic Visitor' ? { status: 422 } : { accepted: true, reference: 'different' });
  assert.equal((await handler(request())).status, 502);
  assert.equal((await handler(request({ fullName: 'Other Synthetic Visitor' }))).status, 502);
});

test('CRM timeout returns failure', async (t) => {
  const { handler } = await mockHandler(t, async ({ reference }) => {
    await setTimeout(150);
    return { accepted: true, reference };
  }, 30);
  assert.equal((await handler(request())).status, 502);
});

test('concurrent and repeated submissions forward once and retain the same reference', async (t) => {
  let delivered = 0;
  const { handler } = await mockHandler(t, async ({ reference }) => {
    delivered += 1;
    await setTimeout(30);
    return { accepted: true, reference };
  });
  const requestId = randomUUID();
  const [first, concurrent] = await Promise.all([handler(request({ requestId })), handler(request({ requestId }))]);
  const replay = await handler(request({ requestId }));
  assert.equal(first.status, 201);
  assert.equal(concurrent.status, 201);
  assert.equal(replay.status, 200);
  const expected = await first.json();
  assert.deepEqual(await concurrent.json(), expected);
  assert.deepEqual(await replay.json(), expected);
  assert.equal((await handler(request({ requestId, fullName: 'Changed Name' }))).status, 409);
  assert.equal(delivered, 1);
});

test('forwarding headers do not select a rate bucket by default', async (t) => {
  const { env } = await mockHandler(t);
  const keys = [];
  const handler = createLeadHandler({ env, takeRateLimit: (key) => { keys.push(key); return false; } });
  const response = await handler(request({}, {
    'x-forwarded-for': '192.0.2.1',
    'x-real-ip': '192.0.2.2',
    'x-seguevisit-client-ip': '192.0.2.3',
  }));
  assert.equal(response.status, 429);
  assert.deepEqual(keys, ['shared']);
});
