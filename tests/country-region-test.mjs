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
assert.equal(await (await endpoint('MY',{method:'HEAD'})).text(),'');
assert.equal(await (await endpoint('MY',{path:'/'})).text(),'static');
function client({hostname='playavalonnow.com',endpoint='/api/region',country='MY',source='cloudflare',privacy=false,timeout=false,clock=null}={}){
 let calls=0,delay=0;const timers=[];
 const c={window:{AvalonRegionConfig:{endpoint}},location:{hostname,origin:'https://'+hostname},navigator:{globalPrivacyControl:privacy},URL,Date:clock||Date,Set,Array,String,Object,Promise,AbortController,setTimeout(fn,ms){timers.push(fn);delay=ms;return timers.length;},clearTimeout(){},fetch:async(url,options)=>{
  calls++;assert.equal(options.credentials,'omit');assert.equal(options.referrerPolicy,'no-referrer');assert.equal(options.cache,'no-store');
  if(timeout)return new Promise((resolve,reject)=>options.signal.addEventListener('abort',()=>reject(Error('timeout'))));
  return {ok:true,json:async()=>({country,source})};
 }};
 vm.runInNewContext(read('site/assets/js/country-codes.js'),c);vm.runInNewContext(read('site/assets/js/region.js'),c);
 return {get:c.window.AvalonRegion.get,calls:()=>calls,timers,delay:()=>delay};
}
const known=client(),a=known.get(),b=known.get();assert.equal(await a,'MY');assert.equal(await b,'MY');assert.equal(known.calls(),1);await known.get();assert.equal(known.calls(),1);
for(const config of [{privacy:true},{hostname:'localhost'},{endpoint:''},{endpoint:'https://third-party.test/lookup'}]){const c=client(config);assert.equal(await c.get(),'ZZ');assert.equal(c.calls(),0);}
for(const config of [{country:'AA'},{source:'browser-language'}])assert.equal(await client(config).get(),'ZZ');
const timed=client({timeout:true}),pending=timed.get();assert.equal(timed.delay(),3000,'slow networks get three seconds');timed.timers[0]();assert.equal(await pending,'ZZ');
// A failed lookup is retried after 30 seconds; a known country is reused for five minutes.
let at=1e12;const clock={now:()=>at};
const failing=client({timeout:true,clock});let first=failing.get();failing.timers[0]();await first;
at+=29000;assert.equal(await failing.get(),'ZZ');assert.equal(failing.calls(),1,'no retry inside 30 seconds');
at+=2000;first=failing.get();failing.timers[1]();await first;assert.equal(failing.calls(),2,'retried after 30 seconds');
at=1e12;const steady=client({clock});await steady.get();at+=299000;await steady.get();assert.equal(steady.calls(),1);at+=2000;await steady.get();assert.equal(steady.calls(),2,'known country refreshed after five minutes');
console.log('Country metadata: trusted edge field only, country-only response, no cache, same-origin/timeout/privacy guards, no language guessing and static fallback.');
