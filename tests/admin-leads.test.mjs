import assert from 'node:assert/strict';
import test from 'node:test';
import { adminConfig } from '../src/lib/admin/config.ts';
import { makeAdminLeadHandler } from '../src/lib/admin/lead-handler.ts';
import { fixtureEnv } from './fixtures/admin-upstreams.mjs';

const config = adminConfig({ ...fixtureEnv, NODE_ENV: 'production' });
const id = '11111111-1111-4111-8111-111111111111';
const authorized = { status: 'authorized', user: { id: 'editor', role: 'editor' } };
const request = (method, payload, origin = config.origin, query = '') => new Request(config.origin + '/api/admin/leads' + query, {
  method,
  headers: { Origin: origin, 'Content-Type': 'application/json' },
  body: payload === undefined ? undefined : JSON.stringify(payload),
});

test('Admin leads fail closed and reject anonymous, unauthorized and cross-origin calls before storage', async () => {
  const storage = async () => assert.fail('Storage should not be reached');
  for (const [access, enabled, method, origin, expected] of [
    [{ status: 'anonymous' }, true, 'GET', config.origin, 401],
    [{ status: 'forbidden' }, true, 'GET', config.origin, 403],
    [authorized, false, 'GET', config.origin, 503],
    [authorized, true, 'PATCH', 'https://elsewhere.example.test', 403],
  ]) {
    const handler = makeAdminLeadHandler({ config: () => enabled ? config : null, access: async () => access, list: storage, create: storage, update: storage });
    const response = await handler(request(method, method === 'GET' ? undefined : { id, status: 'New' }, origin));
    assert.equal(response.status, expected);
    assert.equal(response.headers.get('cache-control'), 'private, no-store');
  }
});

test('Admin leads validate size, filters, allowed mutations and missing records', async () => {
  const calls = [];
  const handler = makeAdminLeadHandler({
    config: () => config, access: async () => authorized,
    list: async filters => { calls.push(filters); return { leads: [], summary: { total: 0, new: 0 } }; },
    create: async lead => ({ ...lead, id }),
    update: async patch => patch.notes === 'missing' ? null : patch,
  });
  assert.equal((await handler(request('GET', undefined, config.origin, '?status=Nope'))).status, 422);
  assert.equal((await handler(request('GET', undefined, config.origin, '?status=New&region=Unassigned'))).status, 200);
  assert.deepEqual(calls, [{ status: 'New', region: 'Unassigned' }]);
  assert.equal((await handler(request('POST', { name: 'Name', email: 'invalid' }))).status, 422);
  assert.equal((await handler(request('POST', { name: 'A'.repeat(33000) }))).status, 413);
  const created = await handler(request('POST', { name: 'Valid Lead', email: 'lead@example.test' }));
  assert.equal(created.status, 201);
  assert.equal((await created.json()).lead.region, 'Unassigned');
  assert.equal((await handler(request('PATCH', { id, email: 'edit@example.test' }))).status, 422);
  assert.equal((await handler(request('PATCH', { id, notes: 'missing' }))).status, 404);
  assert.equal((await handler(request('PATCH', { id, notes: '', status: 'Contacted' }))).status, 200);
});
