// Real-browser roundtable checks using the offline room preview.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const base=process.env.AVALON_PREVIEW_URL||'http://localhost:4173';
const languages=['en','zh','zh-TW','ru','es','pt','vi','ja','ko'];
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try {
    const context=await browser.newContext({serviceWorkers:'block',reducedMotion:'reduce'});
    await context.addInitScript(()=>{const theme=new URL(location.href).searchParams.get('theme');if(theme)localStorage.setItem('lwav.theme',JSON.stringify(theme));});
    await context.route('https://**',route=>route.abort());
    const page=await context.newPage();
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    async function room(state,n,lang,theme,width){
      await page.setViewportSize({width,height:920});
      await page.goto(base+'/dev/ui-preview.html?state='+state+'&n='+n+'&lang='+lang+'&theme='+theme);
      await page.locator('.roundtable-card .disc').waitFor();
      const info=await page.locator('.roundtable-card .disc').evaluate(async el=>{
        const art=getComputedStyle(el).backgroundImage.match(/url\("([^"]+)/)?.[1];
        const image=new Image();image.src=art;await image.decode();
        return {art,width:el.getBoundingClientRect().width,doc:document.documentElement.scrollWidth,win:innerWidth,image:image.naturalWidth};
      });
      assert.ok(new URL(info.art).pathname.endsWith('/table/'+theme+'.webp'),JSON.stringify(info));
      assert.ok(info.width>100&&info.doc<=info.win+1,JSON.stringify(info));
      assert.equal(info.image,1000);
      assert.equal(await page.locator('.table .seatp').count(),n);
    }
    let cases=0;
    for(const lang of languages)for(const theme of ['light','dark'])for(const width of [320,1440]){
      await room('propose',width===320?10:5,lang,theme,width);
      const seat=page.locator('.seatp.pick').first();
      assert.equal(await page.locator('.seatp.picked').count(),0);
      await seat.hover();
      await seat.focus();
      assert.equal(await seat.evaluate(el=>el.matches(':focus')),true);
      await seat.press('Enter');
      await seat.locator('.b-pick-order').waitFor();
      const colors=await seat.locator('.pn').evaluate(el=>{
        const s=getComputedStyle(el), badge=getComputedStyle(el.closest('.seatp').querySelector('.b-pick-order'));
        const l=x=>x.match(/[\d.]+/g).slice(0,3).map(Number).map(c=>c/255).map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4).reduce((a,c,i)=>a+c*[.2126,.7152,.0722][i],0);
        const ratio=(x,y)=>{let a=l(x),b=l(y);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)};
        return [ratio(s.color,s.backgroundColor),ratio(badge.color,badge.backgroundColor)];
      });
      assert.ok(colors.every(r=>r>4.5),lang+' '+theme+' '+colors);
      assert.equal(await page.locator('.selected-order').count(),1);
      assert.equal(await page.locator('[data-a=propose]').isEnabled(),false,'an incomplete team cannot be submitted');
      await seat.press('Enter');
      assert.equal(await page.locator('.seatp.picked').count(),0);
      cases++;
    }
    for(const theme of ['light','dark'])for(const state of ['vote','quest','assassin','end']){
      await room(state,7,'zh',theme,390);
      if(state==='vote'){
        assert.notEqual(await page.locator('[data-vote="1"]').evaluate(el=>getComputedStyle(el).color),await page.locator('[data-vote="0"]').evaluate(el=>getComputedStyle(el).color));
      }
      if(state==='quest')assert.ok(await page.locator('.disc .qt.S,.disc .qt.F').count()>0);
      if(state==='end')assert.equal(await page.locator('.disc .end-score').count(),1);
      cases++;
    }
    assert.deepEqual(errors,[]);
    console.log('Roundtable verified in '+cases+' Chrome cases.');
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
