import assert from 'node:assert/strict';
import {checkOperations} from '../scripts/check-operations.mjs';
function fixture(url,options){
 assert.equal(options.redirect,'manual');assert.equal(options.credentials,'omit');
 assert.ok(!/firebase|rooms|identitytoolkit/.test(url));
 if(url.includes('www.'))return new Response(null,{status:308,headers:{location:'https://playavalonnow.com/how-to-play/zh-cn/?probe=health'}});
 if(url.endsWith('/api/region'))return Response.json({country:'MY',source:'cloudflare'},{headers:{'cache-control':'private, no-store'}});
 if(url.endsWith('/_/console.js'))return new Response('script',{headers:{'content-type':'text/javascript'}});
 if(url.includes('maskman.'))return new Response('<button id="login">',{headers:{'cache-control':'private, no-store','x-robots-tag':'noindex'}});
 return new Response('<title>PlayAvalonNow</title>',{headers:{'content-type':'text/html'}});
}
const pass=await checkOperations({fetcher:fixture});assert.equal(pass.ok,true);assert.equal(pass.results.length,5);
let calls=0,waits=0;
const retry=await checkOperations({sleep:async()=>{waits++;},fetcher:(url,opts)=>url.includes('maskman.')&&url.endsWith('/')&&++calls<3?new Response('temporary',{status:503}):fixture(url,opts)});
assert.equal(retry.ok,true);assert.equal(waits,2);
const broken=await checkOperations({attempts:1,fetcher:(url,opts)=>url.includes('www.')?new Response(null,{status:308,headers:{location:'https://playavalonnow.com/'}}):fixture(url,opts)});
assert.equal(broken.ok,false);assert.match(broken.results.find(x=>x.name==='www').error,/path\/query/);
console.log('Operations probes: public-only checks, redirect path/query, operator access headers, transient recovery and failure detection.');
