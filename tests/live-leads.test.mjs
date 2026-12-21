import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { afterEach, beforeEach, test } from 'node:test';
import { POST } from '../src/app/api/leads/route.ts';

const env = {
  TURNSTILE_SECRET_KEY: 'test-turnstile',
  UPSTASH_REDIS_REST_URL: 'https://redis.example.test',
  UPSTASH_REDIS_REST_TOKEN: 'test-redis',
  CRM_WEBHOOK_URL: 'https://crm.example.test/leads',
  CRM_WEBHOOK_TOKEN: 'test-crm',
};
let previous;
beforeEach(() => {
  previous = Object.fromEntries(Object.keys(env).map(key => [key, process.env[key]]));
  Object.assign(process.env, env);
});
afterEach(() => {
  for (const [key, value] of Object.entries(previous)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

const fields = () => ({
  requestId: randomUUID(), sourcePage: '/demo', fullName: 'Test Visitor',
  workEmail: 'visitor@example.test', companyName: 'Test Organization', message: 'Demo please',
  turnstileToken: 'token-one',
});
function request(body, contentType = 'application/json', headers = {}) {
  return new Request('http://localhost/api/leads', {
    method: 'POST', headers: { 'Content-Type': contentType, ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

function upstream(t, options = {}) {
  const records = new Map();
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    if (url === env.UPSTASH_REDIS_REST_URL) {
      if (options.redisDown) return new Response(null, { status: 503 });
      const [, , , key, fingerprint, value] = JSON.parse(init.body);
      if (key.startsWith('seguevisit:leads:')) return Response.json({ result: options.retryAfter ?? 0 });
      const record = records.get(key);
      if (typeof value === 'number') {
        if (record) return Response.json({ result: record.fingerprint === fingerprint ? record.state : 'conflict' });
        records.set(key, { fingerprint, state: 'pending' });
        return Response.json({ result: 'claimed' });
      }
      assert.equal(record.fingerprint, fingerprint);
      record.state = value;
      return Response.json({ result: 1 });
    }
    if (url === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') {
      return Response.json({ success: options.challenge !== false });
    }
    assert.equal(url, env.CRM_WEBHOOK_URL);
    calls.push({ headers: new Headers(init.headers), payload: JSON.parse(init.body) });
    if (options.crm) return options.crm();
    return new Response(null, { status: 204 });
  });
  return calls;
}

test('live lead route rejects unsupported media, oversized requests and malformed or invalid payloads', async t => {
  const calls = upstream(t);
  assert.equal((await POST(request('{}', 'text/plain'))).status, 415);
  assert.equal((await POST(request('{}', 'application/json', { 'Content-Length': '16385' }))).status, 413);
  assert.equal((await POST(request(' '.repeat(16385)))).status, 413);
  assert.equal((await POST(request('{'))).status, 400);
  assert.equal((await POST(request({ ...fields(), workEmail: 'invalid' }))).status, 400);
  assert.equal((await POST(request({ ...fields(), unexpected: true }))).status, 400);
  assert.equal(calls.length, 0);
});

test('live lead route fails closed when Redis is unavailable', async t => {
  const calls = upstream(t, { redisDown: true });
  assert.equal((await POST(request(fields()))).status, 503);
  assert.equal(calls.length, 0);
});

test('live lead route keeps its shared rate limit and Retry-After', async t => {
  const calls = upstream(t, { retryAfter: 45 });
  const response = await POST(request(fields()));
  assert.equal(response.status, 429);
  assert.equal(response.headers.get('Retry-After'), '45');
  assert.equal(calls.length, 0);
});

test('live lead route rejects a failed Turnstile check before CRM delivery', async t => {
  const calls = upstream(t, { challenge: false });
  assert.equal((await POST(request(fields()))).status, 400);
  assert.equal(calls.length, 0);
});

test('live lead route forwards once, returns its stable ID on replay, and rejects changed details', async t => {
  const calls = upstream(t);
  const lead = fields();
  const first = await POST(request(lead));
  assert.equal(first.status, 201);
  assert.equal((await first.json()).id, lead.requestId);
  const again = await POST(request({ ...lead, turnstileToken: 'token-two' }));
  assert.equal(again.status, 200);
  assert.equal((await again.json()).id, lead.requestId);
  assert.equal((await POST(request({ ...lead, message: 'Changed' }))).status, 409);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].payload.crmContact.COMPANY, 'Test Organization');
  assert.equal(calls[0].headers.get('Idempotency-Key'), lead.requestId);
});

test('live lead route reserves concurrent requests and does not resend after an ambiguous CRM result', async t => {
  let release;
  let started;
  const entered = new Promise(resolve => { started = resolve; });
  const calls = upstream(t, { crm: () => new Promise((_, reject) => {
    release = () => reject(new Error('network disconnected'));
    started();
  }) });
  const lead = fields();
  const first = POST(request(lead));
  await entered;
  try {
    assert.equal((await POST(request({ ...lead, turnstileToken: 'token-two' }))).status, 409);
  } finally {
    release();
  }
  assert.equal((await first).status, 502);
  assert.equal((await POST(request({ ...lead, turnstileToken: 'token-three' }))).status, 502);
  assert.equal(calls.length, 1);
});

test('cross-origin browser requests are rejected before upstream calls', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => assert.fail('must reject before upstream calls'));
  for (const headers of [
    { Origin: 'https://evil.example' },
    { Origin: 'http://localhost', 'Sec-Fetch-Site': 'cross-site' },
  ]) {
    assert.equal((await POST(request(fields(), 'application/json', headers))).status, 403);
  }
  assert.equal(fetch.mock.callCount(), 0);
});

test('same-origin and Origin-less requests reach lead validation', async t => {
  upstream(t);
  for (const headers of [{ Origin: 'http://localhost' }, {}]) {
    const response = await POST(request({}, 'application/json', headers));
    assert.equal(response.status, 400);
  }
});
