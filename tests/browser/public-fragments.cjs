// Local public pages only; no Firebase or production requests.
const playwright=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
(async()=>{
  const engine=process.env.PLAYWRIGHT_BROWSER||'chromium';
  const browser=await playwright[engine].launch({...(engine==='chromium'?{channel:'chrome'}:{}),headless:true});
  try{
    const origin='http://localhost:4173';
    const context=await browser.newContext({serviceWorkers:'block',viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
    const page=await context.newPage(),errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    let cases=0;
    for(const lang of ['en','zh-cn','zh-tw','ru','es','pt','vi','ja','ko'])for(const hash of ['#contact','#%','#%E0%A4%A']){
      // Different queries force initialization for each fragment, rather than a same-document jump.
      await page.goto(`${origin}/about/${lang}/?case=${++cases}${hash}`);
      await page.locator('footer.av-footer').waitFor();
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
      assert.deepEqual(errors,[],`${lang} ${hash}: no unhandled page error`);
      if(hash==='#contact')assert.ok(await page.locator('#contact').evaluate(el=>el.getBoundingClientRect().top<innerHeight),'valid contact anchor is revealed');
      await page.locator('[data-mobile-menu]').click();
      assert.equal(await page.locator('#av-mobile-menu').isVisible(),true);
      await page.locator('[data-menu-dismiss]').click();
    }
    console.log(`Public fragments (${engine}): ${cases} phone cases; malformed links, contact anchors and navigation passed.`);
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
