import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { setTimeout } from 'node:timers/promises';
import { fixtureEnv } from './fixtures/admin-upstreams.mjs';

const next = fileURLToPath(new URL('../node_modules/next/dist/bin/next', import.meta.url));
const fixture = new URL('./fixtures/admin-upstreams.mjs', import.meta.url).href;

async function against(port, enabled, verify) {
  const base = 'http://127.0.0.1:' + port;
  const env = { ...process.env, ENABLE_ADMIN_PANEL:'false', LEAD_EMAIL_ENABLED:'false', CRM_WEBHOOK_URL:'', SVMS_RUN_ADMIN_HTTP_FIXTURE:enabled ? '1' : '0' };
  try {
    await fetch(base, {signal:AbortSignal.timeout(1000)});
    throw new Error('Fixture port already in use: ' + port);
  } catch (error) {
    if (error.message.startsWith('Fixture port')) throw error;
  }
  const child = spawn(process.execPath, ['--import', fixture, next, 'start', '--hostname', '127.0.0.1', '--port', String(port)], {env, stdio:['ignore','pipe','pipe']});
  let output='';
  child.stdout.on('data',chunk=>output+=chunk);
  child.stderr.on('data',chunk=>output+=chunk);
  const exited = once(child,'exit');
  const send = (path, options) => fetch(base+path, {redirect:'manual',signal:AbortSignal.timeout(15000),...options});
  try {
    let ready=false;
    for(let attempt=0;attempt<100;attempt++) {
      if(child.exitCode!==null) break;
      try { await send('/robots.txt',{signal:AbortSignal.timeout(600)}); ready=true; break; } catch { await setTimeout(150); }
    }
    assert.ok(ready,output);
    await verify(send);
  } finally {
    if (child.exitCode===null) child.kill();
    await exited;
    for(const line of output.split(/\r?\n/).filter(line=>line.includes('"component":"admin_auth"'))) {
      assert.doesNotMatch(line,/fixture-valid-password|fixture-provider-|editor@example/);
    }
  }
}

async function expectStatus(send, title, path, options, expected) {
  const response=await send(path,options);
  assert.equal(response.status,expected,title);
  assert.match(response.headers.get('cache-control') ?? '',/no-store/i,title);
  assert.match(response.headers.get('x-robots-tag') ?? '',/noindex/i,title);
  console.log(title+' -> '+response.status);
  return response;
}

await against(3234,false,async send=>{
  for(const path of ['/admin','/admin/login','/segueit-admin-org','/api/admin/workspace']) {
    await expectStatus(send,'Missing config '+path,path,{},404);
  }
  await expectStatus(send,'Missing config login','/api/admin/auth/login',{method:'POST'},503);
  const leadHeaders = { 'Content-Type':'application/json' };
  const foreignLead = await send('/api/leads', {method:'POST',headers:{...leadHeaders,Origin:'https://evil.example'},body:'{}'});
  assert.equal(foreignLead.status,403);
  console.log('Cross-origin lead -> '+foreignLead.status);
  const unconfiguredLead = await send('/api/leads', {method:'POST',headers:leadHeaders,body:'{}'});
  assert.equal(unconfiguredLead.status,503);
  console.log('Origin-less lead without delivery config -> '+unconfiguredLead.status);
});

await against(3233,true,async send=>{
  const origin=fixtureEnv.SVMS_ADMIN_ORIGIN;
  const headers={Origin:origin,'Sec-Fetch-Site':'same-origin','Content-Type':'application/json','x-fixture-ip':'192.0.2.15'};
  const login=(email,password,extra={})=>({method:'POST',headers:{...headers,...extra},body:JSON.stringify({email,password})});
  for(const path of ['/admin']) {
    const r=await expectStatus(send,'Anonymous '+path,path,{},307);
    assert.equal(r.headers.get('location'),origin+'/admin/login');
  }
  await expectStatus(send,'Login page','/admin/login',{},200);
  await expectStatus(send,'Anonymous workspace','/api/admin/workspace',{},401);
  await expectStatus(send,'Cross-origin login','/api/admin/auth/login',login('editor@example.test','fixture-valid-password',{Origin:'https://evil.example'}),403);
  const r=await expectStatus(send,'Valid login with external next','/api/admin/auth/login?next=https%3A%2F%2Fevil.example',login('editor@example.test','fixture-valid-password'),200);
  assert.equal((await r.json()).destination,'/admin');
  const setCookie=r.headers.get('set-cookie');
  assert.match(setCookie,/^__Host-svms-admin=[\da-f]{64};/);
  for(const attribute of [/HttpOnly/i,/SameSite=lax/i,/; Secure/i,/Path=\//i,/Max-Age=28800/i]) assert.match(setCookie,attribute);
  assert.doesNotMatch(setCookie,/fixture-provider/);
  console.log('Production cookie has HttpOnly, SameSite=Lax, Secure, Path=/, Max-Age=28800');
  const cookie=setCookie.split(';')[0];
  for(const path of ['/admin']) {
    const protectedPage=await expectStatus(send,'Authenticated '+path,path,{headers:{Cookie:cookie}},200);
    assert.match(await protectedPage.text(),/Marketing Site CMS/);
  }
  await expectStatus(send,'Retired alias with valid session','/segueit-admin-org',{headers:{Cookie:cookie}},404);
  await expectStatus(send,'Retired alias without session','/segueit-admin-org',{},404);
  const modified=cookie.slice(0,-1)+(cookie.endsWith('f')?'e':'f');
  await expectStatus(send,'Tampered cookie','/admin',{headers:{Cookie:modified}},307);
  await expectStatus(send,'Cross-origin logout','/api/admin/auth/logout',{method:'POST',headers:{...headers,Origin:'https://evil.example',Cookie:cookie}},403);
  await expectStatus(send,'Editor publication forbidden','/api/admin/workspace',{method:'PUT',headers:{...headers,Cookie:cookie},body:JSON.stringify({action:'publish',revision:0})},403);
  const logout=await expectStatus(send,'Logout','/api/admin/auth/logout',{method:'POST',headers:{...headers,Cookie:cookie}},303);
  assert.match(logout.headers.get('set-cookie'),/Max-Age=0/i);
  await expectStatus(send,'Logged-out cookie replay','/admin',{headers:{Cookie:cookie}},307);
  for(let i=1;i<=11;i++) {
    const result=await expectStatus(send,'Invalid attempt '+i,'/api/admin/auth/login',login('wrong@example.test','wrong'),i<11?401:429);
    assert.equal((await result.json()).error,'Invalid credentials');
    if(i===11) assert.equal(result.headers.get('retry-after'),'900');
  }
});
