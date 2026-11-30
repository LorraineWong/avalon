import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import worker from '../worker/index.mjs';
const calls=[],env={AVALON_MONITOR_PATH:'ops-'+'a'.repeat(32),ASSETS:{fetch:async r=>{calls.push(r.url);return new Response('operator HTML or asset',{headers:{'content-type':'text/html'}});}}};
const host='https://maskman.playavalonnow.com';
for(const [url,path]of [['/?lang=en','/ops-'+'a'.repeat(32)+'/?lang=en'],['/_/console.js?v=53','/ops-'+'a'.repeat(32)+'/_/console.js?v=53'],['/index.html','/ops-'+'a'.repeat(32)+'/']]){const r=await worker.fetch(new Request(host+url),env);assert.equal(r.status,200);assert.equal(new URL(calls.at(-1)).pathname+new URL(calls.at(-1)).search,path);assert.equal(r.headers.get('location'),null);assert.match(r.headers.get('cache-control'),/no-store/);assert.equal(r.headers.get('referrer-policy'),'strict-origin');assert.match(r.headers.get('x-robots-tag'),/noindex/);}
assert.equal((await worker.fetch(new Request(host+'/'),{...env,AVALON_MONITOR_PATH:undefined})).status,503);
for(const path of ['/unknown','/_/../private','/_/not-a-console.js'])assert.equal((await worker.fetch(new Request(host+path),env)).status,404);
const robots=await worker.fetch(new Request(host+'/robots.txt'),env);assert.match(await robots.text(),/Disallow: \//);
await worker.fetch(new Request('https://playavalonnow.com/'),env);assert.equal(calls.at(-1),'https://playavalonnow.com/');
// The operator UI must never be served from a public host, whatever its path.
for(const url of ['https://playavalonnow.com/ops-'+'a'.repeat(32)+'/','https://playavalonnow.com/ops-'+'a'.repeat(32)+'/_/console.js','https://avalon.example.workers.dev/ops-anything']){const before=calls.length;const r=await worker.fetch(new Request(url),env);assert.equal(r.status,404,url);assert.equal(calls.length,before,'no asset fetch for '+url);assert.match(r.headers.get('x-robots-tag'),/noindex/);}
assert.ok(config0().assets.run_worker_first.includes('/ops-*'),'operator prefix routes through the Worker');
console.log('Admin hostname: internal root/assets mapping, unchanged browser URL, no private path redirect, fail closed, robots and main-site isolation.');

const upgrade=await worker.fetch(new Request('http://maskman.playavalonnow.com/?lang=zh'),env);assert.equal(upgrade.status,308);assert.equal(upgrade.headers.get('location'),'https://maskman.playavalonnow.com/?lang=zh');

function config0(){return JSON.parse(readFileSync(new URL('../config/wrangler.jsonc',import.meta.url),'utf8'));}
// Deployment config must preserve both production hosts when updating the API.
const config=JSON.parse(readFileSync(new URL('../config/wrangler.jsonc',import.meta.url),'utf8'));
assert.ok(config.routes.some(r=>r.pattern==='playavalonnow.com/*'&&r.zone_name==='playavalonnow.com'));
assert.ok(config.routes.some(r=>r.pattern==='maskman.playavalonnow.com'&&r.custom_domain===true));
assert.equal(config.assets.binding,'ASSETS');
