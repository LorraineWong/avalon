import assert from 'node:assert/strict';
import {checkOperations} from '../scripts/check-operations.mjs';
function fixture(url,options){
 assert.equal(options.redirect,'manual');assert.equal(options.credentials,'omit');
 assert.ok(!/firebase|rooms|identitytoolkit/.test(url));
 if(url.includes('www.'))return new Response(null,{status:308,headers:{location:'https://playavalonnow.com/how-to-play/zh-cn/?probe=health'}});
 if(url.endsWith('/api/region'))return Response.json({country:'MY',source:'cloudflare'},{headers:{'cache-control':'private, no-store'}});
 if(url.includes('maskman.'))return new Response(null,{status:302,headers:{location:'https://team.cloudflareaccess.com/cdn-cgi/access/login/maskman.playavalonnow.com'}});
 return new Response('<title>Play Avalon Now</title>',{headers:{'content-type':'text/html'}});
}
const pass=await checkOperations({fetcher:fixture});assert.equal(pass.ok,true);assert.equal(pass.results.length,5);
let calls=0,waits=0;
const retry=await checkOperations({sleep:async()=>{waits++;},fetcher:(url,opts)=>url.includes('maskman.')&&url.endsWith('/')&&++calls<3?new Response('temporary',{status:503}):fixture(url,opts)});
assert.equal(retry.ok,true);assert.equal(waits,2);
const broken=await checkOperations({attempts:1,fetcher:(url,opts)=>url.includes('www.')?new Response(null,{status:308,headers:{location:'https://playavalonnow.com/'}}):fixture(url,opts)});
assert.equal(broken.ok,false);assert.match(broken.results.find(x=>x.name==='www').error,/path\/query/);
// An operator host that answers directly (Access removed) must be reported.
const open=await checkOperations({attempts:1,fetcher:(url,opts)=>url.includes('maskman.')?new Response('<button id="login">'):fixture(url,opts)});
assert.equal(open.ok,false);assert.match(open.results.find(x=>x.name==='operator').error,/Access login redirect/);
const elsewhere=await checkOperations({attempts:1,fetcher:(url,opts)=>url.includes('maskman.')?new Response(null,{status:302,headers:{location:'https://evil.example/'}}):fixture(url,opts)});
assert.equal(elsewhere.ok,false);
console.log('Operations probes: public-only checks, redirect path/query, operator behind Access, transient recovery and failure detection.');
