export const fixtureEnv = {
  ENABLE_ADMIN_PANEL: 'true',
  ADMIN_BACKEND_MODE: 'amplify',
  SVMS_ADMIN_STORAGE: 'amplify',
  SVMS_ADMIN_ORIGIN: 'https://localhost:3233',
  SVMS_ADMIN_TRUSTED_IP_HEADER: 'x-fixture-ip',
  SVMS_ADMIN_EDITOR_IDS: 'fixture-editor',
  AMPLIFY_BACKEND_URL: 'https://admin-auth-fixture.example.test',
  AMPLIFY_BACKEND_PUBLISHABLE_KEY: 'fixture-amplify-key-not-for-real-use',
  UPSTASH_REDIS_REST_URL: 'https://admin-redis-fixture.example.test',
  UPSTASH_REDIS_REST_TOKEN: 'fixture-redis-token-not-for-real-use',
};

export function adminUpstreams(originalFetch = globalThis.fetch) {
  const store = new Map();
  const attempts = new Map();
  const providerSessions = new Set();
  const calls = [];
  async function fetchMock(input, init) {
    const url = new URL(typeof input === 'string' || input instanceof URL ? input : input.url);
    if (url.hostname === 'admin-redis-fixture.example.test') {
      const [op, key, value, ...args] = JSON.parse(init.body);
      calls.push(op);
      if (op === 'SET') { store.set(key, value); return Response.json({result:'OK'}); }
      if (op === 'GET' || op === 'GETDEL') {
        const result = store.get(key) ?? null;
        if (op === 'GETDEL') store.delete(key);
        return Response.json({result});
      }
      if (op === 'EVAL') {
        const keys = args.slice(0, value);
        const [window, ...limits] = args.slice(value);
        const limited = keys.map((k,i) => {
          const count = (attempts.get(k) ?? 0) + 1;
          attempts.set(k, count);
          return count > limits[i];
        });
        return Response.json({result:limited.some(Boolean) ? window : 0});
      }
      throw new Error('Unexpected Redis command');
    }
    if (url.hostname === 'admin-auth-fixture.example.test') {
      calls.push(url.pathname);
      const cookie = new Headers(init?.headers ?? input?.headers).get('cookie');
      const token = cookie?.split('=')[1];
      if (url.pathname === '/auth/sign-in/email') {
        const body = JSON.parse(init.body);
        if (body.password !== 'fixture-valid-password') return Response.json({}, {status:401});
        const session = 'fixture-provider-' + providerSessions.size;
        providerSessions.add(session);
        return Response.json({}, {headers:{'Set-Cookie':'__Host-amplifygen3.session_token='+session+'; Path=/; Secure; HttpOnly; Max-Age=36000'}});
      }
      if (url.pathname === '/auth/get-session') {
        return Response.json(providerSessions.has(token)
          ? {user:{id:'fixture-editor',email:'editor@example.test'},session:{expiresAt:new Date(Date.now()+3600000).toISOString()}}
          : null);
      }
      if (url.pathname === '/auth/sign-out') {
        providerSessions.delete(token);
        return Response.json({success:true});
      }
      throw new Error('Unexpected auth endpoint');
    }
    return originalFetch(input, init);
  }
  return { fetchMock, store, calls, attempts, providerSessions };
}

// Loaded explicitly in the test server process. Production never imports this file.
if (process.env.SVMS_RUN_ADMIN_HTTP_FIXTURE === '1') {
  Object.assign(process.env, fixtureEnv);
  globalThis.fetch = adminUpstreams().fetchMock;
}
