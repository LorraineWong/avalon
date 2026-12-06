// Local-only browser checks for profile fields, portrait crops and history pagination.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const base=process.env.AVALON_PREVIEW_URL||'http://localhost:4173';
const languages={en:'Advanced roles',zh:'进阶角色','zh-TW':'進階角色',ru:'Дополнительные роли',es:'Roles avanzados',pt:'Papéis avançados',vi:'Vai trò nâng cao',ja:'上級者向けの役職',ko:'고급 역할'};
const routes={en:'en',zh:'zh-cn','zh-TW':'zh-tw',ru:'ru',es:'es',pt:'pt',vi:'vi',ja:'ja',ko:'ko'};
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});let checks=0;
 try{
  for(const theme of ['light','dark']){
   const context=await browser.newContext({serviceWorkers:'block'});
   await context.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort());
   await context.addInitScript(t=>localStorage.setItem('lwav.theme',JSON.stringify(t)),theme);
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
   for(const [lang,title]of Object.entries(languages))for(const width of [320,1440]){
    await page.setViewportSize({width,height:1000});
    await page.goto(base+'/dev/ui-preview.html?state=home&lang='+lang+'&account=records&view=account&historyCount=23');
    await page.locator('.account-record').first().waitFor();
    assert.equal(await page.locator('.account-record').count(),8);
    assert.equal(await page.locator('[data-account="history-page-0"]').isEnabled(),false);
    assert.equal(await page.locator('.account-pagination [aria-current="page"]').innerText(),'1');
    await page.locator('[data-account="history-page-3"]').click();
    assert.equal(await page.locator('.account-record').count(),7);
    assert.equal(await page.locator('[data-account="history-page-4"]').isEnabled(),false);
    assert.equal(await page.locator('.account-pagination [aria-current="page"]').innerText(),'3');
    await page.locator('[data-account="history-page-2"]').first().click();
    assert.equal(await page.locator('.account-record').count(),8);
    assert.ok(!(await page.locator('.account-record').first().innerText()).includes('DEMO1'));
    assert.equal(await page.locator('.account-role-portrait img').first().evaluate(el=>getComputedStyle(el).objectPosition),'50% 0px');
    await page.locator('[data-account="tab-profile"]').click();
    await page.locator('[name="gender"]').selectOption('female');
    await page.locator('[name="birthday"]').fill('2000-02-29');
    await page.locator('[data-account="avatar-picker"]').click();
    await page.locator('[data-account="pick-merlin"]').click();
    await page.locator('[data-account="avatar-save"]').click();await page.locator('.account-avatar-modal').waitFor({state:'detached'});
    assert.equal(await page.locator('[name="birthday"]').inputValue(),'2000-02-29','avatar refresh retains birthday draft');
    assert.ok(await page.locator('.account-profile .account-avatar').evaluate(el=>{const box=el.getBoundingClientRect(),img=el.querySelector('img').getBoundingClientRect();return Math.abs(img.width-(box.width-2))<1&&Math.abs(img.height-(box.height-2))<1;}),'image fills circle inside border');
    await page.locator('.account-profile-form button[type="submit"]').click();
    await page.waitForFunction(()=>window.__previewAccount.data.profile?.birthday==='2000-02-29');
    assert.equal(await page.evaluate(()=>window.__previewAccount.data.profile.gender),'female');
    await page.locator('[name="birthday"]').fill('9999-01-01');
    assert.equal(await page.locator('[name="birthday"]').evaluate(el=>el.checkValidity()),false,'future birthdays cannot submit');
    await page.locator('[name="birthday"]').fill('');await page.locator('[name="gender"]').selectOption('');
    await page.locator('.account-profile-form button[type="submit"]').click();
    await page.waitForFunction(()=>window.__previewAccount.data.profile?.birthday==='');
    assert.equal(await page.evaluate(()=>window.__previewAccount.data.profile.gender),'');
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'profile fits viewport');
    await page.goto(base+'/how-to-play/'+routes[lang]+'/');
    assert.equal(await page.locator('.guide-optional>h3').innerText(),title);
    assert.equal(await page.locator('.guide-optional summary').count(),0);
    assert.equal(await page.locator('details.guide-optional').count(),0);
    assert.ok(await page.locator('.guide-optional [src$="cleric.webp"]').isVisible());
    await page.evaluate(async()=>{await document.fonts.ready;await new Promise(requestAnimationFrame);});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),lang+' '+theme+' '+width+' guide fits viewport');
    checks++;
   }
   assert.deepEqual(errors,[]);await context.close();
  }
  const context=await browser.newContext({javaScriptEnabled:false,serviceWorkers:'block'}),page=await context.newPage();
  await page.goto(base+'/how-to-play/en/');assert.ok(await page.locator('.guide-optional [src$="cleric.webp"]').isVisible());
  await context.close();console.log('PASS '+checks+' language/theme/width cases: filled portraits, top crops, optional birthday/gender, date validation, pagination boundaries and static guide roles; no-JS guide readable.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
