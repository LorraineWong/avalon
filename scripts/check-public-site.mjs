/* Read-only public-site health check. No browser, Firebase SDK, credentials or player data. */
import {readFileSync,writeFileSync,appendFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';

const origin='https://playavalonnow.com/';
const languages=[['en','en'],['zh-cn','zh-CN'],['zh-tw','zh-TW'],['ru','ru'],['es','es'],['pt','pt'],['vi','vi'],['ja','ja'],['ko','ko']];
const families=['how-to-play','about','privacy-policy','terms'];
// Each non-English homepage is the game page at /?lang=<id>, with its own canonical.
const homes=[['zh','zh-CN'],['zh-TW','zh-TW'],['ru','ru'],['es','es'],['pt','pt'],['vi','vi'],['ja','ja'],['ko','ko']];
const homeAlternates=[['en',origin],...homes.map(([id,tag])=>[tag,origin+'?lang='+id]),['x-default',origin]];
export const publicRoutes=['',...homes.map(([id])=>'?lang='+id),...families.flatMap(f=>languages.map(([route])=>f+'/'+route+'/'))];
const source=file=>readFileSync(new URL('../'+file,import.meta.url));
const searchCopy=JSON.parse(source('site/language/seo-copy.json').toString());
const socialCopy=JSON.parse(source('site/language/social-copy.json').toString());
const escape=value=>value.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const requireCheck=(ok,message)=>{if(!ok)throw Error(message);};
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
function tags(html,name){
  const clean=html.replace(/<!--[\s\S]*?-->/g,'').replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi,'');
  return [...clean.matchAll(new RegExp('<'+name+'\\b[^>]*>','gi'))].map(([tag])=>Object.fromEntries([...tag.matchAll(/\s([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)].map(([,key,a,b])=>[key.toLowerCase(),a??b])));
}
function pageCheck(route,html,headers,version){
  const links=tags(html,'link'),meta=tags(html,'meta');
  const get=name=>meta.find(m=>m.name===name||m.property===name)?.content;
  const canonical=links.filter(l=>l.rel==='canonical');
  requireCheck(canonical.length===1&&canonical[0].href===origin+route,'canonical differs');
  requireCheck(!/noindex|none/i.test((get('robots')||'')+' '+(headers.get('x-robots-tag')||'')),'public page is noindex');
  const titles=[...html.matchAll(/<title>([^<]+)<\/title>/g)];
  requireCheck(titles.length===1&&titles[0][1].trim()&&get('description')?.trim(),'title/description missing');
  requireCheck(get('og:url')===origin+route&&get('og:site_name')==='Play Avalon Now','social URL/brand differs');
  for(const key of ['og:image','twitter:image'])requireCheck(get(key)===origin+'assets/social-preview.png?v='+version,'social image differs');
  requireCheck(get('twitter:card')==='summary_large_image'&&get('og:image:width')==='1200'&&get('og:image:height')==='630','social card dimensions/type differ');
  const home=!route||route.startsWith('?lang='),family=route.split('/')[0];
  const lang=home?(route?homes.find(([id])=>route==='?lang='+id)?.[1]:'en'):languages.find(([id])=>id===route.split('/')[1])?.[1];
  requireCheck(tags(html,'html')[0]?.lang===lang,'HTML language differs');
  const id=({'zh-CN':'zh','zh-TW':'zh-TW'}[lang]||lang),kind=home?'home':({'how-to-play':'guide',about:'support','privacy-policy':'privacy',terms:'legal'}[family]);
  const copy=searchCopy[id]?.[kind],share=socialCopy[id]?.[kind];
  requireCheck(copy&&titles[0][1]===escape(copy.title)&&get('description')===escape(copy.description),'search title/description differs');
  requireCheck(share&&get('og:title')===escape(share.title)&&get('twitter:title')===escape(share.title),'social title differs');
  requireCheck(share&&get('og:description')===escape(share.description)&&get('twitter:description')===escape(share.description),'social description differs');

  const expected=home?homeAlternates:[...languages.map(([id,tag])=>[tag,origin+family+'/'+id+'/']),['x-default',origin+family+'/en/']];
  const actual=links.filter(l=>l.rel==='alternate'&&l.hreflang);
  requireCheck(actual.length===expected.length&&expected.every(([tag,url])=>actual.filter(l=>l.hreflang===tag&&l.href===url).length===1),'language alternates differ');
  const versions=[...html.matchAll(/\?v=(\d+)/g)].map(m=>m[1]);
  requireCheck(versions.length>0&&versions.every(v=>v===version),'page asset version differs');
  requireCheck(links.some(l=>l.rel==='icon')&&links.some(l=>l.rel==='apple-touch-icon'),'icons missing');
  const icons=links.filter(l=>l.rel==='icon');
  requireCheck(icons[0]?.type==='image/png'&&icons[0]?.sizes==='96x96'&&new URL(icons[0].href,origin+route).href===origin+'assets/favicon-96.png','primary icon must be fixed 96px PNG');
  requireCheck(icons.every(l=>{const u=new URL(l.href,origin+route);return u.origin===new URL(origin).origin&&!u.search&&!u.hash;}),'icon URLs must be stable');
  for(const size of [48,96,192])requireCheck(icons.some(l=>l.type==='image/png'&&l.sizes===size+'x'+size&&new URL(l.href,origin+route).href===origin+'assets/favicon-'+size+'.png'),'PNG icon size missing: '+size);
  if(!route){
    const data=[...html.matchAll(/<script type="application\/ld\+json">\s*([\s\S]*?)<\/script>/g)].map(m=>JSON.parse(m[1]));
    const game=data.find(d=>d['@type']==='VideoGame'),site=data.find(d=>d['@type']==='WebSite');
    requireCheck(site?.name==='Play Avalon Now'&&site.url===origin&&game?.url===origin&&game.isAccessibleForFree===true&&game.numberOfPlayers?.minValue===5&&game.numberOfPlayers?.maxValue===10&&game.inLanguage?.length===9,'structured data differs');
  }
}

// After a merge, the Cloudflare build finishes about a minute after GitHub's own deploy. Wait until production
// serves this commit's service-worker version before checking, so a slow rollout is not reported as a mismatch.
export async function waitForVersion({fetcher=fetch,timeoutMs=360000,intervalMs=15000,sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms)),now=()=>Date.now()}={}){
  const version=source('site/pwa/service-worker.js').toString().match(/avalon-shell-v(\d+)/)[1],deadline=now()+timeoutMs;let seen='';
  for(;;){
    try{const response=await fetcher(origin+'service-worker.js?healthcheck='+now(),{method:'GET',credentials:'omit',signal:AbortSignal.timeout(15000),headers:{'User-Agent':'PlayAvalonNow-Public-Healthcheck/1.0','Cache-Control':'no-cache'}});
      seen=((await response.text()).match(/avalon-shell-v(\d+)/)||[])[1]||'';}catch{seen='';}
    if(seen===version)return {ok:true,version,seen};
    if(now()>=deadline)return {ok:false,version,seen};
    await sleep(intervalMs);
  }
}

export async function checkPublicSite({fetcher=fetch,attempts=3,retryMs=5000,sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms)),concurrency=4}={}){
  const version=source('site/pwa/service-worker.js').toString().match(/avalon-shell-v(\d+)/)[1];
  const checks=[];
  // `extensionless`: the Cloudflare asset host may first redirect `x.html` to `x` on the same origin; follow that one hop.
  function add(url,validate,status=200,extensionless=false){checks.push({url,validate,status,extensionless});}
  function html(route){add(origin+route,async r=>{requireCheck(/text\/html/i.test(r.headers.get('content-type')||''),'HTML content type differs');pageCheck(route,await r.text(),r.headers,version);});}
  publicRoutes.forEach(html);
  add(origin+'?lang=zh&utm_source=healthcheck',async r=>pageCheck('?lang=zh',await r.text(),r.headers,version));
  add(origin+'robots.txt',async r=>{const text=await r.text();requireCheck(/^User-agent:\s*\*/mi.test(text)&&/^Sitemap:\s*https:\/\/playavalonnow.com\/sitemap.xml\s*$/mi.test(text),'robots sitemap/agent differs');requireCheck(!/^Disallow:\s*\/\s*$/mi.test(text),'robots blocks root');});
  add(origin+'sitemap.xml',async r=>{const urls=[...((await r.text()).matchAll(/<loc>([^<]+)<\/loc>/g))].map(m=>m[1]);requireCheck(urls.length===publicRoutes.length&&new Set(urls).size===urls.length&&publicRoutes.every(route=>urls.includes(origin+route)),'sitemap URL set differs');});
  for(const file of ['ui-preview.html','social-preview.html','render-stability.html'])add(origin+'dev/'+file,async r=>{requireCheck(tags(await r.text(),'meta').some(m=>m.name==='robots'&&/\bnoindex\b/i.test(m.content)),'developer page lacks noindex');},200,true);
  const assets=[
    ['service-worker.js','site/pwa/service-worker.js','javascript'],
    ['assets/js/app.js?v='+version,'site/assets/js/app.js','javascript'],
    ['assets/js/locales.js?v='+version,'site/language/locales.js','javascript'],
    ['assets/css/style.css?v='+version,'site/assets/css/style.css','text/css'],
    ['assets/css/theme.css?v='+version,'site/assets/css/theme.css','text/css'],
    ['assets/css/site-shell.css?v='+version,'site/assets/css/site-shell.css','text/css'],
    ['assets/brand-mark-light.svg?v='+version,'site/assets/brand-mark-light.svg','image/svg+xml'],
    ['assets/brand-mark-dark.svg?v='+version,'site/assets/brand-mark-dark.svg','image/svg+xml'],
    ['assets/brand-mark.svg','site/assets/brand-mark.svg','image/svg+xml'],
    ['assets/roles/merlin.webp','site/assets/roles/merlin.webp','image/webp'],
    ['assets/roles/morgana.webp','site/assets/roles/morgana.webp','image/webp'],
    ['assets/social-preview.png?v='+version,'site/assets/social-preview.png','image/png'],
    ['assets/favicon-48.png','site/assets/favicon-48.png','image/png'],
    ['assets/favicon-96.png','site/assets/favicon-96.png','image/png'],
    ['assets/favicon-192.png','site/assets/favicon-192.png','image/png'],
    ['assets/apple-touch-icon.png','site/assets/apple-touch-icon.png','image/png'],
    ['assets/pwa-192.png','site/assets/pwa-192.png','image/png'],
    ['assets/pwa-512.png','site/assets/pwa-512.png','image/png'],
    ['assets/pwa-maskable-512.png','site/assets/pwa-maskable-512.png','image/png'],
    ['favicon.ico','site/meta/favicon.ico','image/'],
    ['manifest.webmanifest','site/pwa/manifest.webmanifest','json']
  ];
  for(const [url,file,type] of assets)add(origin+url,async r=>{requireCheck((r.headers.get('content-type')||'').includes(type),'asset content type differs');requireCheck(digest(new Uint8Array(await r.arrayBuffer()))===digest(source(file)),'published asset differs from checked commit');});
  for(const [old,prefix,status] of [['https://www.playavalonnow.com/','',308],['https://zerovora-studio.github.io/','avalon/',301]])for(const route of ['', 'how-to-play/en/?utm_source=healthcheck'])add(old+prefix+route,async r=>requireCheck(r.headers.get('location')===origin+route,'redirect target/path/query differs'),status);
  add('http://playavalonnow.com/',async r=>requireCheck(r.headers.get('location')===origin,'HTTPS redirect differs'),301);
  add(origin+'__public-site-check-not-found__/',async()=>{},404);
  const results=[];let cursor=0;
  await Promise.all(Array.from({length:concurrency},async()=>{while(cursor<checks.length){
    const {url,validate,status,extensionless}=checks[cursor++];let lastError='';
    for(let attempt=1;attempt<=attempts;attempt++){
      try{
        const request=target=>fetcher(target,{method:'GET',redirect:'manual',credentials:'omit',signal:AbortSignal.timeout(15000),headers:{'User-Agent':'PlayAvalonNow-Public-Healthcheck/1.0','Cache-Control':'no-cache'}});
        let response=await request(url);
        if(extensionless&&[301,302,307,308].includes(response.status)){
          const next=new URL(response.headers.get('location')||'',url),expected=new URL(url);expected.pathname=expected.pathname.replace(/\.html$/,'');
          await response.body?.cancel().catch(()=>{});
          requireCheck(next.href===expected.href,'redirect leaves the page: '+next.href);
          response=await request(next.href);
        }
        try{
          requireCheck(response.status===status,'expected HTTP '+status+', received '+response.status);
          await validate(response);
        }finally{await response.body?.cancel().catch(()=>{});}
        results.push({url,ok:true,attempts:attempt});lastError='';break;
      }catch(error){lastError=error instanceof Error?error.message:'request failed';if(attempt<attempts)await sleep(retryMs);}
    }
    if(lastError)results.push({url,ok:false,attempts,error:lastError});
  }}));
  results.sort((a,b)=>a.url.localeCompare(b.url));
  return {checkedAt:new Date().toISOString(),origin,version,ok:results.every(r=>r.ok),total:results.length,failed:results.filter(r=>!r.ok).length,results};
}

if(process.argv[1]===fileURLToPath(import.meta.url)){
  const wait=Number(process.env.PUBLIC_CHECK_WAIT_MS)||0;
  if(wait>0){const live=await waitForVersion({timeoutMs:wait});console.log(live.ok?'Production serves v'+live.version+'.':'Production still serves v'+(live.seen||'?')+' after '+Math.round(wait/1000)+' s; checking anyway.');}
  const report=await checkPublicSite();
  const json=JSON.stringify(report,null,2)+'\n';
  if(process.env.PUBLIC_CHECK_REPORT)writeFileSync(process.env.PUBLIC_CHECK_REPORT,json);
  const summary='Public site check: '+(report.ok?'PASS':'FAIL')+' — '+(report.total-report.failed)+'/'+report.total+' checks, expected v'+report.version+'.\n'+report.results.filter(r=>!r.ok).map(r=>'- '+r.url+': '+r.error).join('\n');
  console.log(summary);
  if(process.env.GITHUB_STEP_SUMMARY)appendFileSync(process.env.GITHUB_STEP_SUMMARY,summary+'\n');
  if(!report.ok)process.exitCode=1;
}
