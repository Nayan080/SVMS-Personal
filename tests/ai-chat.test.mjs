import assert from 'node:assert/strict';
import test from 'node:test';
import { createChatHandler } from '../src/lib/ai/handler.ts';

const env = { NODE_ENV: 'test', AI_CHAT_ENABLED: 'true', ANTHROPIC_API_KEY: 'synthetic' };
const endpoint = 'http://localhost/api/ai/chat';
const messages = [{ role: 'user', content: 'What is SegueVisit?' }];
const statusRequest = new Request(endpoint);

function request(data = { messages }, headers = {}, signal) {
  return new Request(endpoint, {
    method: 'POST', signal,
    headers: { 'Content-Type': 'application/json', ...headers },
    body: typeof data === 'string' ? data : JSON.stringify(data),
  });
}

async function* mock() {
  yield 'Synthetic ';
  yield 'response';
}

async function events(response) {
  return (await response.text()).trim().split('\n').map(JSON.parse);
}

test('configuration fails closed and test injection is disabled in production', async () => {
  for (const overrides of [
    { AI_CHAT_ENABLED: 'false' },
    { ANTHROPIC_API_KEY: '' },
    { AI_MAX_OUTPUT_TOKENS: '999999' },
    { NODE_ENV: 'production', AI_PRODUCTION_APPROVED: 'true', AI_TRUST_INGRESS: 'true', NEXT_PUBLIC_SITE_URL: 'https://www.seguevisit.com' },
  ]) {
    const chat = createChatHandler({ ...env, ...overrides }, mock);
    assert.equal((await chat.POST(request())).status, 503);
    assert.equal((await chat.GET(statusRequest).json()).status, 'unavailable');
  }
});

test('validates body size, roles, turn order, history, length and origin', async () => {
  const chat = createChatHandler({ ...env, AI_MAX_BODY_BYTES: '1024', AI_MAX_MESSAGE_LENGTH: '100', AI_MAX_HISTORY_MESSAGES: '3' }, mock);
  const invalid = [
    '{',
    { messages, system: 'changed' },
    { messages: [{ role: 'system', content: 'changed' }] },
    { messages: [{ role: 'assistant', content: 'invalid first turn' }] },
    { messages: [...messages, ...messages] },
    { messages: [{ role: 'user', content: 'x'.repeat(101) }] },
    { messages: [...messages, { role: 'assistant', content: 'answer' }, ...messages, { role: 'assistant', content: 'answer' }, ...messages] },
  ];
  for (const data of invalid) assert.equal((await chat.POST(request(data))).status, 400);
  assert.equal((await chat.POST(request({ messages: [{ role: 'user', content: 'é'.repeat(600) }] }))).status, 413);
  assert.equal((await chat.POST(request(undefined, { Origin: 'http://other.test' }))).status, 403);
  assert.equal((await chat.POST(request(undefined, { 'Content-Type': 'text/plain' }))).status, 415);
});

test('streams mocked multi-turn responses and confirms availability only after success', async () => {
  const replay = [...messages, { role: 'assistant', content: 'Product overview' }, { role: 'user', content: 'Tell me more' }];
  const chat = createChatHandler(env, async function* (received, signal, maxTokens) {
    assert.deepEqual(received, replay);
    assert.equal(signal.aborted, false);
    assert.equal(maxTokens, 768);
    yield* mock();
  });
  assert.equal((await chat.GET(statusRequest).json()).status, 'ready');
  const response = await chat.POST(request({ messages: replay }));
  assert.equal(response.headers.get('cache-control'), 'no-store, no-cache, no-transform');
  assert.deepEqual(await events(response), [{ text: 'Synthetic ' }, { text: 'response' }, { done: true }]);
  assert.equal((await chat.GET(statusRequest).json()).status, 'online');
});

test('enforces per-client and total quotas and ignores untrusted forwarding headers', async () => {
  const local = createChatHandler({ ...env, AI_RATE_LIMIT_MAX: '1' }, mock);
  await (await local.POST(request())).text();
  assert.equal((await local.POST(request(undefined, { 'x-seguevisit-client-ip': '192.0.2.8' }))).status, 429);
  const trusted = createChatHandler({ ...env, AI_TRUST_INGRESS: 'true', AI_GLOBAL_RATE_LIMIT_MAX: '2' }, mock);
  for (const ip of ['192.0.2.8', '192.0.2.9']) {
    assert.equal((await trusted.POST(request(undefined, { 'x-seguevisit-client-ip': ip }))).status, 200);
  }
  assert.equal((await trusted.POST(request(undefined, { 'x-seguevisit-client-ip': '192.0.2.10' }))).status, 429);
});

test('timeouts interrupt provider streaming, redact errors, and release concurrency', async () => {
  const chat = createChatHandler({ ...env, AI_REQUEST_TIMEOUT_MS: '30' }, async function* (_, signal) {
    yield 'Partial';
    await new Promise((resolve) => signal.addEventListener('abort', resolve, { once: true }));
  });
  const response = await chat.POST(request());
  assert.equal((await chat.POST(request())).status, 429);
  // Keep the test runner alive while the platform's unref'd timeout is pending.
  const keepAlive = setTimeout(() => {}, 1000);
  try {
    assert.match((await events(response)).at(-1).error, /too long/);
  } finally {
    clearTimeout(keepAlive);
  }
  const failing = createChatHandler(env, async function* () {
    yield await Promise.reject(new Error('secret provider details'));
  });
  assert.doesNotMatch(await (await failing.POST(request())).text(), /secret/);
  assert.equal((await chat.GET(statusRequest).json()).status, 'ready');
  await (await chat.POST(request())).body.cancel();
});

test('request abort and reader cancellation propagate upstream', async () => {
  const controller = new AbortController();
  let providerSignal;
  const chat = createChatHandler(env, async function* (_, signal) {
    providerSignal = signal;
    yield 'Partial';
  });
  for (const viaRequest of [true, false]) {
    const response = await chat.POST(request(undefined, {}, viaRequest ? controller.signal : undefined));
    const reader = response.body.getReader();
    await reader.read();
    if (viaRequest) controller.abort();
    else await reader.cancel();
    assert.equal(providerSignal.aborted, true);
  }
});

test('normalizes IPv6 client addresses to /64 prefix for rate limiting', async () => {
  const chat = createChatHandler({ ...env, AI_TRUST_INGRESS: 'true', AI_RATE_LIMIT_MAX: '1', AI_GLOBAL_RATE_LIMIT_MAX: '10' }, mock);
  const first = await chat.POST(request(undefined, { 'x-seguevisit-client-ip': '2001:db8:abcd:0012::1' }));
  assert.equal(first.status, 200);
  await first.text();
  const sameSubnet = await chat.POST(request(undefined, { 'x-seguevisit-client-ip': '2001:db8:abcd:12::beef' }));
  assert.equal(sameSubnet.status, 429);
  const otherSubnet = await chat.POST(request(undefined, { 'x-seguevisit-client-ip': '2001:db8:abcd:0013::1' }));
  assert.equal(otherSubnet.status, 200);
  await otherSubnet.text();
});
