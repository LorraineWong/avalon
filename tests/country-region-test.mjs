import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import worker from '../worker/index.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
async function endpoint(country,{method='GET',origin=null,header='CN',path='/api/region'}={}){
 const req=new Request('https://example.test'+path,{method,headers:{'cf-ipcountry':header,...(origin?{origin}:{})}});Object.defineProperty(req,'cf',{value:country?{country,city:'PRIVATE',latitude:'PRIVATE'}:undefined});
 return worker.fetch(req,{ASSETS:{fetch:()=>new Response('static')}});
}
const response=await endpoint('MY');assert.deepEqual(await response.json(),{country:'MY',source:'cloudflare'});
assert.match(response.headers.get('cache-control'),/no-store/);
assert.equal((await endpoint(undefined)).status,200);assert.equal((await (await endpoint(undefined)).json()).country,'ZZ','do not trust user-supplied country headers');
for(const code of ['XX','T1','AA','my'])assert.equal((await (await endpoint(code)).json()).country,'ZZ');
assert.equal((await endpoint('MY',{method:'POST'})).status,405);
assert.equal((await endpoint('MY',{origin:'https://attacker.test'})).status,403);
const cors=await endpoint('MY',{origin:'https://playavalonnow.com'});assert.equal(cors.status,200);assert.equal(cors.headers.get('access-control-allow-origin'),'https://playavalonnow.com');assert.equal(cors.headers.get('vary'),'Origin');
assert.equal(await (await endpoint('MY',{method:'HEAD'})).text(),'');
assert.equal(await (await endpoint('MY',{path:'/'})).text(),'static');
function client({hostname='playavalonnow.com',endpoint='/api/region',country='MY',source='cloudflare',privacy=false,timeout=false}={}){
 let calls=0;const timers=[];
 const c={window:{AvalonRegionConfig:{endpoint}},location:{hostname,origin:'https://'+hostname},navigator:{globalPrivacyControl:privacy},URL,Date,Set,Array,String,Object,Promise,AbortController,setTimeout(fn){timers.push(fn);return timers.length;},clearTimeout(){},fetch:async(url,options)=>{
  calls++;assert.equal(options.credentials,'omit');assert.equal(options.referrerPolicy,'no-referrer');assert.equal(options.cache,'no-store');
  if(timeout)return new Promise((resolve,reject)=>options.signal.addEventListener('abort',()=>reject(Error('timeout'))));
  return {ok:true,json:async()=>({country,source})};
 }};
 vm.runInNewContext(read('site/assets/js/country-codes.js'),c);vm.runInNewContext(read('site/assets/js/region.js'),c);
 return {get:c.window.AvalonRegion.get,calls:()=>calls,timers};
}
const known=client(),a=known.get(),b=known.get();assert.equal(await a,'MY');assert.equal(await b,'MY');assert.equal(known.calls(),1);await known.get();assert.equal(known.calls(),1);
for(const config of [{privacy:true},{hostname:'localhost'},{endpoint:''},{endpoint:'https://third-party.test/lookup'}]){const c=client(config);assert.equal(await c.get(),'ZZ');assert.equal(c.calls(),0);}
for(const config of [{country:'AA'},{source:'browser-language'}])assert.equal(await client(config).get(),'ZZ');
const timed=client({timeout:true}),pending=timed.get();timed.timers[0]();assert.equal(await pending,'ZZ');
console.log('Country metadata: trusted edge field only, country-only response, no cache, exact-origin CORS, endpoint/timeout/privacy guards, no language guessing and static fallback.');

assert.equal(await client({endpoint:'https://avalon.yiting-wong0630.workers.dev/api/region'}).get(),'MY');
for(const endpoint of ['https://avalon.yiting-wong0630.workers.dev/wrong','https://avalon.yiting-wong0630.workers.dev/api/region?leak=1','http://avalon.yiting-wong0630.workers.dev/api/region']){const c=client({endpoint});assert.equal(await c.get(),'ZZ');assert.equal(c.calls(),0);}
