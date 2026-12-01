// Guide entry checks use only a fake-backend root and block external requests.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('node:fs');const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  const context=await browser.newContext({serviceWorkers:'block'});
  await context.route('https://**',r=>r.abort());
  const fake=fs.readFileSync('dist/dev/ui-preview.html','utf8').replace('<base href="../" />','<base href="./" />').replace("state=q.get('state')||'propose'","state=q.get('state')||'home'");
  await context.route('http://localhost:4173/**',r=>new URL(r.request().url()).pathname==='/'?r.fulfill({contentType:'text/html',body:fake}):r.continue());
  const p=await context.newPage(),errors=[],requests=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>requests.push(r.url()));
  await p.goto('http://localhost:4173/how-to-play/en/');assert.equal(await p.locator('.tutorial-entry').count(),0);assert.ok(!requests.some(url=>/tutorial(?:-entry|-copy)?\.(js|css)/.test(url)));
  let cases=0;
  const languages=[['en','en'],['zh','zh-cn'],['zh-TW','zh-tw'],['ru','ru'],['es','es'],['pt','pt'],['vi','vi'],['ja','ja'],['ko','ko']];
  for(const [lang,route] of languages)for(const theme of ['light','dark'])for(const [width,height] of [[320,720],[1440,1000]]){
   await p.setViewportSize({width,height});
   await p.goto(`http://localhost:4173/how-to-play/${route}/?tutorial=1`);await p.locator('.guide-tutorial-entry a').waitFor();
   await p.evaluate(theme=>document.documentElement.dataset.theme=theme,theme);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),lang+' guide overflow');
   assert.ok(await p.locator('.guide-tutorial-entry').evaluate(el=>el.compareDocumentPosition(document.querySelector('.guide-jump'))&Node.DOCUMENT_POSITION_FOLLOWING),'entry precedes section rail');
   const href=new URL(await p.locator('.guide-tutorial-entry a').getAttribute('href'));
   assert.equal(href.searchParams.get('lang'),lang);assert.equal(href.searchParams.get('practice'),'1');assert.equal(href.searchParams.get('tutorial'),'1');
   assert.equal(await p.locator('.tutorial-entry-button').evaluate(el=>getComputedStyle(el).display),'flex');
   if(lang==='zh'&&theme==='light'){await p.screenshot({path:'.local/onboarding-review/'+(width===320?'phone':'desktop')+'-guide-entry.png',fullPage:true});}
   await p.locator('.guide-tutorial-entry a').click();await p.locator('#tutorial .rolecard').waitFor();
   assert.equal(await p.locator('[role=progressbar]').getAttribute('aria-valuenow'),'1');
   assert.equal(await p.evaluate(()=>S.code),null,'no room entered');
   await p.locator('[data-tutorial=exit]').click();assert.equal(await p.locator('#nick').count(),1);assert.equal(new URL(p.url()).searchParams.has('practice'),false);
   cases++;
  }
  await p.goto('http://localhost:4173/how-to-play/en/?tutorial=1');await p.locator('.guide-tutorial-entry').waitFor();await p.selectOption('[data-site-language]','zh');
  await p.waitForURL('**/how-to-play/zh-cn/?tutorial=1');await p.locator('.guide-tutorial-entry').waitFor();
  assert.match(await p.locator('.tutorial-entry-button').innerText(),/跟着提示/);
  await p.locator('.guide-tutorial-entry a').click();await p.locator('#tutorial').waitFor();
  const guideHref=await p.locator('.tutorial-utilities a').getAttribute('href');assert.ok(guideHref.includes('tutorial=1'));assert.ok(guideHref.includes('zh-cn'));
  const headerGuide=await p.locator('.av-header .av-nav a').filter({hasText:'玩法指南'}).getAttribute('href');assert.ok(headerGuide.includes('tutorial=1'));
  assert.deepEqual(errors,[]);console.log(`Guide tutorial entry: ${cases} locale/theme/viewport cases, opt-out isolation, direct practice start, exit, language switch and preview round trip passed.`);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
