import assert from 'node:assert/strict';
import worker from '../worker/index.mjs';

const key = 'a'.repeat(64);
const root = 'https://playavalonnow.com';
const env = {
  AVALON_MAINTENANCE: '1',
  AVALON_MAINTENANCE_KEY: key,
  ASSETS: { fetch: request => new Response(request.method === 'HEAD' ? null : new URL(request.url).pathname) }
};
const visit = (path, options, bindings = env) => worker.fetch(new Request(root + path, options), bindings);

for (const path of ['/', '/index.html?lang=ja#ROOM1']) {
  const response = await visit(path);
  assert.equal(response.status, 503);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.equal(response.headers.get('retry-after'), '60');
  assert.equal(await response.text(), '/maintenance/');
}
assert.equal(await (await visit('/', { method: 'HEAD' })).text(), '');
assert.equal((await visit('/?key=' + key)).status, 503);
assert.equal((await visit('/', { headers: { cookie: 'avalon_maintenance=bad' } })).status, 503);
assert.equal((await visit('/', {}, { ...env, AVALON_MAINTENANCE_KEY: '' })).status, 503);
const tester = await visit('/?lang=ja', { headers: { cookie: 'avalon_maintenance=' + key } });
assert.equal(tester.headers.get('cache-control'), 'no-store');
assert.equal(await tester.text(), '/_home/ja/');
assert.equal(await (await visit('/how-to-play/en/')).text(), '/how-to-play/en/');
assert.equal(await (await visit('/?lang=ja#ROOM1', {}, { ...env, AVALON_MAINTENANCE: '' })).text(), '/_home/ja/');

const requestAccess=(secret, bindings=env)=>{
  const body=new URLSearchParams({maintenance:secret}).toString();
  return visit('/',{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded','content-length':String(body.length)},body},bindings);
};
const granted=await requestAccess(key);
assert.equal(granted.status,303);
assert.equal(granted.headers.get('location'),'/');
assert.match(granted.headers.get('set-cookie'),/; Secure; HttpOnly; SameSite=Lax;/);
assert.equal((await requestAccess('wrong')).status,403);
assert.equal((await requestAccess('x'.repeat(130))).status,403);
assert.equal((await requestAccess(key,{...env,AVALON_MAINTENANCE:''})).headers.get('set-cookie'),null);
