import assert from 'node:assert/strict';
import test from 'node:test';
import { adminConfig, adminDestination, adminSameOrigin } from '../src/lib/admin/config.ts';
import { closeSession, inspectSession, loginRetryAfter, openSession } from '../src/lib/admin/sessions.ts';
import { adminUpstreams, fixtureEnv } from './fixtures/admin-upstreams.mjs';

const config = adminConfig({ ...fixtureEnv, NODE_ENV:'production' });
const requestHeaders = new Headers({origin:config.origin,'x-fixture-ip':'192.0.2.5','sec-fetch-site':'same-origin'});
const credentials = {email:'editor@example.test',password:'fixture-valid-password'};

test('production Admin config fails closed on missing, weak, or unsafe provider and Redis configuration', () => {
  assert.ok(config);
  for (const name of ['ENABLE_ADMIN_PANEL','SVMS_ADMIN_STORAGE','AMPLIFY_BACKEND_URL','AMPLIFY_BACKEND_PUBLISHABLE_KEY',
    'UPSTASH_REDIS_REST_URL','UPSTASH_REDIS_REST_TOKEN','SVMS_ADMIN_ORIGIN','SVMS_ADMIN_EDITOR_IDS','SVMS_ADMIN_TRUSTED_IP_HEADER']) {
    assert.equal(adminConfig({...fixtureEnv,NODE_ENV:'production',[name]:''}),null,name);
  }
  assert.equal(adminConfig({...fixtureEnv,NODE_ENV:'production',UPSTASH_REDIS_REST_TOKEN:'weak'}),null);
  assert.equal(adminConfig({...fixtureEnv,NODE_ENV:'production',SVMS_ADMIN_ORIGIN:'http://localhost:3233'}),null);
});

test('admin accepts only same-origin mutations and fixed internal destinations', () => {
  assert.equal(adminSameOrigin(requestHeaders,config),true);
  for (const headers of [{},{origin:'https://evil.example'},{origin:config.origin,'sec-fetch-site':'cross-site'}]) {
    assert.equal(adminSameOrigin(new Headers(headers),config),false);
  }
  for (const next of ['//evil.example','https://evil.example','/\\evil.example','/%2fevil.example','/admin/login']) {
    assert.equal(adminDestination(next),'/admin');
  }
  assert.equal(adminDestination('/segueit-admin-org'),'/admin');
});

test('provider credential failures and Redis login throttling remain generic', async t => {
  const fixture=adminUpstreams();
  t.mock.method(globalThis,'fetch',fixture.fetchMock);
  for(let i=0;i<10;i++) assert.equal(await loginRetryAfter(config,requestHeaders,credentials.email),0);
  assert.equal(await loginRetryAfter(config,requestHeaders,credentials.email),900);
  assert.deepEqual(await openSession(config,{...credentials,password:'invalid'}),{status:'invalid'});
  await assert.rejects(loginRetryAfter(config,new Headers(),credentials.email),/Trusted client address/);
});

test('opaque sessions expire server-side, reject tampering and revoke on logout', async t => {
  const fixture=adminUpstreams();
  t.mock.method(globalThis,'fetch',fixture.fetchMock);
  const first=await openSession(config,credentials);
  assert.equal(first.status,'authorized');
  assert.match(first.token,/^[\da-f]{64}$/);
  assert.equal(first.maxAge,28800);
  assert.ok(![...fixture.store.keys()].some(key=>key.includes(first.token)));
  assert.equal((await inspectSession(config,first.token)).status,'authorized');
  const tampered=(first.token[0]==='a'?'b':'a')+first.token.slice(1);
  assert.equal((await inspectSession(config,tampered)).status,'anonymous');
  const storageKey=[...fixture.store.keys()][0];
  fixture.store.set(storageKey, JSON.stringify({...JSON.parse(fixture.store.get(storageKey)),expiresAt:Date.now()-1}));
  assert.equal((await inspectSession(config,first.token)).status,'anonymous');
  const second=await openSession(config,credentials);
  assert.equal(await closeSession(config,second.token),true);
  assert.equal((await inspectSession(config,second.token)).status,'anonymous');
  assert.ok(fixture.calls.includes('/auth/sign-out'));
});

test('an authentic provider user without a CMS role cannot receive an app session', async t => {
  const fixture=adminUpstreams();
  t.mock.method(globalThis,'fetch',fixture.fetchMock);
  assert.deepEqual(await openSession({...config,editors:['other-user']},credentials),{status:'invalid'});
  assert.equal(fixture.store.size,0);
  assert.ok(fixture.calls.includes('/auth/sign-out'));
});

test('Docker-local Admin is development-only and requires loopback configuration', () => {
  const local = {
    ...fixtureEnv, NODE_ENV: 'development', ADMIN_BACKEND_MODE: 'docker-local',
    ADMIN_ALLOWED_ORIGIN: 'http://127.0.0.1:3002',
    DATABASE_URL: 'postgresql://svms_local:unused@127.0.0.1:5432/svms_admin',
    REDIS_URL: 'redis://127.0.0.1:6379',
    ADMIN_LOCAL_PUBLISHER_EMAIL: 'publisher@example.test',
    ADMIN_LOCAL_PUBLISHER_PASSWORD: 'fixture-publisher-password',
  };
  assert.equal(adminConfig(local)?.mode, 'docker-local');
  for (const NODE_ENV of ['production', 'test']) {
    assert.equal(adminConfig({ ...local, NODE_ENV }), null);
  }
  assert.equal(adminConfig({ ...local, ENABLE_ADMIN_PANEL: 'false' }), null);
  assert.equal(adminConfig({ ...local, DATABASE_URL: 'postgresql://remote.example.test/svms' }), null);
  assert.equal(adminConfig({ ...local, REDIS_URL: 'redis://remote.example.test' }), null);
  assert.equal(adminConfig({ ...local, ADMIN_ALLOWED_ORIGIN: 'https://remote.example.test' }), null);
  assert.equal(adminConfig({ ...local, ADMIN_LOCAL_EDITOR_EMAIL: 'publisher@example.test',
    ADMIN_LOCAL_EDITOR_PASSWORD: 'fixture-editor-password' }), null);
  assert.equal(adminConfig({ ...fixtureEnv, NODE_ENV: 'production' })?.mode, 'amplify');
});
