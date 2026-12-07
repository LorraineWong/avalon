// All requests are fulfilled from the local site. No production service is called.
const playwright=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
function local(route,url){let file=path.join(process.cwd(),'dist',url.pathname);if(url.pathname.endsWith('/'))file=path.join(file,'index.html');const contentType=({'.html':'text/html','.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.ico':'image/x-icon'})[path.extname(file)]||'application/octet-stream';return route.fulfill({contentType,body:fs.readFileSync(file)});}
(async()=>{
 const {default:regionWorker}=await import('../../worker/index.mjs');
 const engine=process.env.PLAYWRIGHT_BROWSER||'chromium';
 const browser=await playwright[engine].launch({...(engine==='chromium'?{channel:'chrome'}:{}),headless:true});
 try{
  const context=await browser.newContext({serviceWorkers:'block'}),page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const mock=`window.__trafficDocs={};window.__serviceOrder=[];window.firebase={initializeApp(){window.__serviceOrder.push('app')},auth(){window.__serviceOrder.push('auth');return {currentUser:{uid:'test-anon'}}},database:function(){return {ref:key=>({transaction:async fn=>{const value=fn(window.__trafficDocs[key]);if(value!==undefined)window.__trafficDocs[key]=value;}})}}};firebase.database.ServerValue={TIMESTAMP:Date.now()};firebase.appCheck=function(){return {activate(){window.__serviceOrder.push('app-check')}}};firebase.appCheck.ReCaptchaEnterpriseProvider=class{};`;
  await context.route('**/*',async route=>{
   const url=new URL(route.request().url());if(url.hostname!=='playavalonnow.com')return route.abort();
   if(url.pathname==='/api/region'){const req=new Request(url.href);Object.defineProperty(req,'cf',{value:{country:'MY'}});const result=await regionWorker.fetch(req,{});assert.equal(route.request().headers().referer,undefined);return route.fulfill({status:result.status,headers:Object.fromEntries(result.headers),body:await result.text()});}
   if(url.pathname==='/vendor/firebase-app-compat.js')return route.fulfill({contentType:'application/javascript',body:mock});
   if(/^\/vendor\/firebase-/.test(url.pathname))return route.fulfill({contentType:'application/javascript',body:''});
   await local(route,url);
  });
  await page.goto('https://playavalonnow.com/how-to-play/en/?nickname=SECRET#roles');
  try{await page.waitForFunction(()=>Object.values(window.__trafficDocs||{}).some(r=>r.views.guide===1),{},{timeout:10000});}catch(e){console.error(await page.evaluate(()=>({order:window.__serviceOrder,docs:window.__trafficDocs,traffic:!!window.AvalonTraffic,host:location.hostname,dnt:navigator.doNotTrack,gpc:navigator.globalPrivacyControl,scripts:[...document.scripts].map(s=>s.src)})),errors);throw e;}
  assert.deepEqual(await page.evaluate(()=>window.__serviceOrder.slice(0,3)),['app','app-check','auth']);
  await page.evaluate(()=>{const link=document.createElement('a');link.id='traffic-link';link.href='/about/en/?nickname=SECRET#ROOM';link.textContent='About';link.onclick=e=>e.preventDefault();document.body.append(link);});
  await page.locator('#traffic-link').click();
  await page.waitForFunction(()=>Object.values(window.__trafficDocs||{}).some(r=>r.clicks.about_open===1));
  const records=await page.evaluate(()=>window.__trafficDocs);assert.equal(Object.keys(records).length,1);assert.equal(Object.values(records)[0].country,'MY');
  assert.doesNotMatch(JSON.stringify(records),/SECRET|ROOM|nickname|https|roles/);
  // In-page guide anchors must not be counted as navigation to another guide.
  await page.evaluate(()=>{const a=document.createElement('a');a.id='traffic-anchor';a.href='#roles';a.textContent='Roles';document.body.append(a);});
  await page.locator('#traffic-anchor').click();await page.evaluate(()=>window.dispatchEvent(new Event('pagehide')));
  assert.equal(await page.evaluate(()=>Object.values(window.__trafficDocs)[0].clicks.guide_open),0);
  assert.deepEqual(errors,[]);
  const optOut=await browser.newContext({serviceWorkers:'block'});let sdkRequests=0;
  await optOut.addInitScript(()=>Object.defineProperty(navigator,'doNotTrack',{get:()=> '1'}));
  await optOut.route('**/*',async route=>{const url=new URL(route.request().url());if(url.hostname!=='playavalonnow.com')return route.abort();if(url.pathname.startsWith('/vendor/firebase-'))sdkRequests++;await local(route,url);});
  const off=await optOut.newPage();await off.goto('https://playavalonnow.com/about/en/');await off.waitForLoadState('networkidle');
  assert.equal(sdkRequests,0,'privacy signal prevents analytics SDK initialization');
  // Trigger actual browser error/rejection events from a known local script.
  await context.route('**/assets/js/project.js*',route=>{
   const url=new URL(route.request().url());
   if(url.searchParams.has('diagnostics'))return route.fulfill({contentType:'application/javascript',body:"setTimeout(()=>{throw new URIError('SECRET')},0);setTimeout(()=>Promise.reject(new TypeError('SECRET')),0);"});
   return local(route,url);
  });
  const diagnosticPage=await context.newPage();
  await diagnosticPage.goto('https://playavalonnow.com/about/en/');
  await diagnosticPage.addScriptTag({url:'https://playavalonnow.com/assets/js/project.js?diagnostics=1'});
  await diagnosticPage.waitForFunction(()=>Object.values(window.__trafficDocs||{}).filter(row=>row.diagnostic).length===2);
  const diagnostics=await diagnosticPage.evaluate(()=>Object.values(window.__trafficDocs).filter(row=>row.diagnostic));
  assert.ok(diagnostics.some(row=>row.kind==='script'&&/^about:project:1:[1-9][0-9]*:URIError$/.test(row.diagnostic)),'real script event includes a safe source location');
  assert.ok(diagnostics.some(row=>row.kind==='promise'&&/^about:project:1:[1-9][0-9]*:TypeError$/.test(row.diagnostic)),'real rejection stack resolves its site source');
  assert.doesNotMatch(JSON.stringify(diagnostics),/SECRET|https|stack|message/,'raw errors and URLs are not submitted');
  console.log(`PASS public traffic (${engine}): local-only mocked services, public-page view, navigation click, anchor exclusion, App Check order, privacy opt-out and real script/rejection diagnostics.`);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
