/* Read-only production probes: no login, room creation, tokens or player data. */
import {fileURLToPath} from 'node:url';
const main='https://playavalonnow.com',operator='https://maskman.playavalonnow.com';
export async function checkOperations({fetcher=fetch,attempts=3,sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms))}={}){
  const assert=(ok,message)=>{if(!ok)throw Error(message);};
  const probes=[
    ['game',main+'/',async r=>{assert(r.status===200,'HTTP '+r.status);assert((r.headers.get('content-type')||'').includes('text/html'),'expected HTML');assert((await r.text()).includes('Play Avalon Now'),'missing game document');}],
    // The operator host sits behind Cloudflare Access: anonymous requests must be sent to its login, never served.
    ['operator',operator+'/',async r=>{assert(r.status===302,'expected Access login redirect, got HTTP '+r.status);assert(/\.cloudflareaccess\.com$/.test(new URL(r.headers.get('location')||'http://x').hostname),'redirect is not to Cloudflare Access');}],
    ['operator assets',operator+'/_/console.js',async r=>{assert(r.status===302,'expected Access login redirect, got HTTP '+r.status);assert(/\.cloudflareaccess\.com$/.test(new URL(r.headers.get('location')||'http://x').hostname),'redirect is not to Cloudflare Access');}],
    ['www', 'https://www.playavalonnow.com/how-to-play/zh-cn/?probe=health',async r=>{assert(r.status===308,'HTTP '+r.status);assert(r.headers.get('location')===main+'/how-to-play/zh-cn/?probe=health','redirect lost path/query or has wrong host');}],
    ['country',main+'/api/region',async r=>{assert(r.status===200,'HTTP '+r.status);const j=await r.json();assert(Object.keys(j).sort().join(',')==='country,source','unexpected metadata');assert(/^[A-Z]{2}$/.test(j.country)&&['cloudflare','unknown'].includes(j.source),'invalid country response');assert(/no-store/i.test(r.headers.get('cache-control')||''),'missing no-store');}]
  ];
  const results=await Promise.all(probes.map(async([name,url,validate])=>{
    let error='';
    for(let n=1;n<=attempts;n++)try{const r=await fetcher(url,{redirect:'manual',credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(10000)});await validate(r);return {name,ok:true};}catch(e){error=e.message;if(n<attempts)await sleep(5000);}
    return {name,ok:false,error};
  }));
  return {ok:results.every(x=>x.ok),results};
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const report=await checkOperations();for(const r of report.results)console.log((r.ok?'PASS ':'FAIL ')+r.name+(r.error?': '+r.error:''));process.exitCode=report.ok?0:1;
}
