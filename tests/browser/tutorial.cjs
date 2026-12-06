// Real-browser tutorial checks. External requests are blocked; no production rooms.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const base='http://localhost:4173';
const output=process.env.TUTORIAL_SCREENSHOTS||'.local/onboarding-review';
fs.mkdirSync(output,{recursive:true});
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 let cases=0;
 try{
  const context=await browser.newContext({serviceWorkers:'block'});
  await context.route('https://**',route=>route.abort());
  const page=await context.newPage();
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const action=async selector=>{await page.locator(selector).first().click();};
  const next=()=>action('#tutorial [data-a=ovnext]');
  async function home(lang='en',hash=''){
   await page.goto(`${base}/dev/ui-preview.html?state=home&homeGate=guest&lang=${lang}${hash}`);
   await page.waitForFunction(()=>typeof ME!=='undefined'&&!!ME.pid);
   if(!hash)await page.locator('[data-tutorial=start]').waitFor();
  }
  async function start(){await action('[data-tutorial=start]');await action('#tutorial .rolecard');}
  async function propose(ids=['you','arthur']){
   await next();
   for(const id of ids) await action(`#tutorial .seatp[data-pick=${id}]`);
   await action('#tutorial [data-a=propose]');
  }
  async function approve(){await action('#tutorial [data-vote="1"]');await next();}
  async function result(){
   if(await page.locator('#tutorial [data-quest=S]').count()){
    assert.equal(await page.locator('#tutorial [data-quest=F]').count(),0,'Good sees only the legal Success card');
    await action('#tutorial [data-quest=S]');await action('#tutorial [data-a=questSubmit]');
   }else await action('[data-tutorial=reveal]');
   await page.locator('[data-tutorial=skip]').waitFor();
  }
  function fits(label){return page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1).then(ok=>assert.ok(ok,label+' overflow'));}
  async function shot(name){await page.waitForTimeout(1000);await page.screenshot({path:path.join(output,name+'.png'),fullPage:true});}
  // Invite links (room hash) keep the one-step join and fetch no tutorial resources.
  const requested=[];page.on('request',r=>requested.push(r.url()));
  await home('en','#ABCD12');assert.equal(await page.locator('[data-tutorial]').count(),0);
  assert.ok(!requested.some(url=>url.includes('/tutorial')));
  // Both branches, all locales/themes and narrow/desktop layouts.
  for(const lang of ['en','zh','zh-TW','ru','es','pt','vi','ja','ko'])
   for(const theme of ['light','dark'])
    for(const [width,height] of [[320,720],[1440,1000]]){
     await page.setViewportSize({width,height});await home(lang);
     assert.ok(await page.locator('[data-tutorial=start]').evaluate(el=>!!(el.compareDocumentPosition(document.querySelector('#nick'))&Node.DOCUMENT_POSITION_FOLLOWING)),'entry precedes nickname in reading order');
     await page.evaluate(theme=>document.documentElement.dataset.theme=theme,theme);
     await start();await fits(lang+' identity');
     assert.equal(await page.locator('.rolecard .back').evaluate(el=>getComputedStyle(el).visibility),'hidden','revealed card never displays the back logo');
     assert.equal(await page.locator('[role=progressbar]').getAttribute('aria-valuenow'),'1');
     const save=lang==='zh'&&theme==='light';
     const prefix=width===320?'phone':'desktop';
     if(save)await shot(prefix+'-identity');
     await propose();await fits(lang+' vote');
     if(save)await shot(prefix+'-vote');
     await approve();await result();await fits(lang+' result');
     if(save)await shot(prefix+'-result');
     await action('[data-tutorial=skip]');await fits(lang+' assassin');
     assert.equal(await page.locator('#tutorial .seat-role-art').count(),0,'assassin must not see hidden role portraits');
     assert.match(await page.locator('#tutorial .tutorial-perspective').innerText(),/Morgan/);
     assert.equal(await page.locator('.assassin-allies .known-person').count(),1);
     assert.match(await page.locator('.assassin-allies .known-person').innerText(),/Galahad/);
     assert.equal(await page.locator('.seatp.known-ally').count(),1);
     await action('.assassin-allies [data-a=peek]');assert.equal(await page.locator('.seatp.known-ally').count(),0);
     assert.equal(await page.locator('.assassin-allies .known-person').count(),0);
     await action('.assassin-allies [data-a=peek]');
     assert.ok(!(await page.locator('#tutorial .pn').allTextContents()).some(name=>/You|你/.test(name)),'Alex and Assassin are unambiguous');
     const targets=await page.locator('#tutorial .seatp.pick').evaluateAll(els=>els.map(el=>({w:el.getBoundingClientRect().width,h:el.getBoundingClientRect().height})));
     assert.ok(targets.every(box=>box.w>=44&&box.h>=44),'44px selectable seats');
     if(save)await shot(prefix+'-assassin');
     await action('#tutorial .seatp[data-pick=arthur]');await action('#tutorial [data-a=single]');
     assert.equal(await page.locator('#tutorial [data-pick]').count(),0,'table locked during confirmation');
     await page.locator('#tutorial .seatp').filter({hasText:'Rowan'}).click({force:true});
     assert.match(await page.locator('.tutorial-confirm').innerText(),/Arthur/);
     assert.match(await page.locator('#tutorial .seatp.picked').innerText(),/Arthur/);
     assert.equal(await page.locator('.tutorial-confirm h3').evaluate(el=>getComputedStyle(el).textTransform),'none','confirmation is sentence case');
     const confirmation=await page.locator('.tutorial-confirm').evaluate(el=>({background:getComputedStyle(el).backgroundColor,ink:getComputedStyle(el).color}));
     assert.notEqual(confirmation.background,confirmation.ink,'confirmation text remains legible');
     if(save)await shot(prefix+'-confirmation');
     await action('[data-tutorial=finish]');
     assert.equal(await page.locator('#tutorial [data-a=ovnext]').count(),0,'no duplicate close action');
     assert.equal(await page.locator('#tutorial .end-role-art').count(),5,'all final roles use their portraits');
     if(save)await shot(prefix+'-end');
     assert.ok(await page.locator('#tutorial .assassination-result.hit').count());
     await action('[data-tutorial=exit]');assert.equal(await page.locator('#nick').count(),1);
     assert.equal(await page.locator('#homeTab-create').getAttribute('aria-selected'),'true');
     assert.equal(await page.evaluate(()=>S.code),null);cases++;
    }
  await home();await start();await propose();await action('#tutorial [data-vote="0"]');
  assert.match(await page.locator('#tutorial').innerText(),/No Quest cards were played/);
  assert.equal(await page.locator('.qcard').count(),0);
  await next();assert.match(await page.locator('#tutorial').innerText(),/next Leader/i);
  await action('[data-tutorial=next]');await approve();
  assert.match(await page.locator('#tutorial').innerText(),/Waiting for Arthur, Rowan/);
  await result();await action('[data-tutorial=skip]');
  await action('#tutorial .seatp[data-pick=you]');await action('#tutorial [data-a=single]');
  await action('[data-tutorial=cancel]');assert.equal(await page.locator('[data-tutorial=finish]').count(),0);
  await action('#tutorial [data-a=single]');await action('[data-tutorial=finish]');
  assert.ok(await page.locator('.assassination-result.miss').count());
  await action('[data-tutorial=replay]');assert.ok(await page.locator('.rolecard:not(.flip)').count());
  await action('[data-tutorial=exit]');assert.equal(await page.locator('#nick').count(),1);
  // Offline from the first practice action, including replay and reduced motion.
  await home();await context.setOffline(true);await page.emulateMedia({reducedMotion:'reduce'});
  await start();await propose();await approve();await result();
  assert.equal(await page.locator('.qcard').first().evaluate(el=>getComputedStyle(el).animationName),'none');
  assert.match(await page.locator('.qcard').first().evaluate(el=>getComputedStyle(el).transform),/-1/);
  await action('[data-tutorial=skip]');await action('#tutorial .seatp[data-pick=arthur]');await action('#tutorial [data-a=single]');await action('[data-tutorial=finish]');
  await action('[data-tutorial=replay]');await action('[data-tutorial=exit]');await context.setOffline(false);
  const fresh=await browser.newContext({serviceWorkers:'block'});
  await fresh.route('https://**',route=>route.abort());
  const cold=await fresh.newPage();
  await cold.goto(`${base}/dev/ui-preview.html?state=home&homeGate=guest&lang=en`);
  await cold.locator('[data-tutorial=start]').waitFor();
  await cold.evaluate(()=>{
   for(const name of ['attach','pub','act','draftTeam','markOnline','takeSeat','dropRoom']) Net[name]=()=>{throw Error('Unexpected tutorial backend call: '+name);};
   window.AvalonAnalytics={track:()=>{throw Error('Unexpected tutorial analytics');}};
  });
  const coldErrors=[];cold.on('pageerror',error=>coldErrors.push(error.message));
  await cold.waitForFunction(()=>performance.getEntriesByType('resource').some(e=>e.name.includes('/roles/servant.webp')),null,{timeout:8000});
  await fresh.setOffline(true);
  await cold.locator('[data-tutorial=start]').click();await cold.locator('.rolecard').click();
  assert.ok(await cold.locator('.rolecard-art').evaluate(img=>img.complete&&img.naturalWidth>0?true:new Promise(done=>{img.addEventListener('load',()=>done(img.naturalWidth>0),{once:true});img.addEventListener('error',()=>done(false),{once:true});setTimeout(()=>done(false),3000);})),'identity art available on first offline practice');
  await cold.locator('#tutorial [data-a=ovnext]').click();
  for(const id of ['you','arthur'])await cold.locator('#tutorial .seatp[data-pick='+id+']').click();
  await cold.locator('#tutorial [data-a=propose]').click();await cold.locator('#tutorial [data-vote="1"]').click();await cold.locator('#tutorial [data-a=ovnext]').click();
  await cold.locator('#tutorial [data-quest=S]').click();await cold.locator('#tutorial [data-a=questSubmit]').click();await cold.locator('[data-tutorial=skip]').click();
  await cold.locator('#tutorial .seatp[data-pick=arthur]').click();await cold.locator('#tutorial [data-a=single]').click();await cold.locator('[data-tutorial=finish]').click();
  assert.ok(await cold.locator('.assassination-result.hit').count());
  assert.deepEqual(coldErrors,[]);assert.equal(await cold.evaluate(()=>S.code),null);await fresh.close();
  // Keyboard uses native buttons; selection and identity survive language changes.
  await home();await page.locator('[data-tutorial=start]').focus();await page.keyboard.press('Enter');
  await page.locator('.rolecard').focus();await page.keyboard.press('Space');assert.ok(await page.locator('.rolecard.flip').count());
  await page.selectOption('[data-site-language]','zh');assert.ok(await page.locator('.rolecard.flip').count());
  assert.match(await page.locator('#tutorial').innerText(),/忠臣/);
  assert.deepEqual(errors,[]);
  console.log(`Tutorial browser checks passed: ${cases} locale/theme/viewport journeys, rejection, waiting, hit/miss, cancel, replay, exit, offline, reduced motion, keyboard and language switching.`);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
