// Practice-entry pill layout on both surfaces without any production backend:
// under the homepage hero facts, and beside Play in the guide's section bar.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('node:fs');const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true});
 try{
  const context=await b.newContext({serviceWorkers:'block'});await context.route('https://**',r=>r.abort());
  const p=await context.newPage(),errors=[],metrics=[];p.on('pageerror',e=>errors.push(e.message));
  fs.mkdirSync('.local/onboarding-review',{recursive:true});
  const locales=[['en','en'],['zh','zh-cn'],['zh-TW','zh-tw'],['ru','ru'],['es','es'],['pt','pt'],['vi','vi'],['ja','ja'],['ko','ko']];
  for(const [lang,route] of locales)for(const theme of ['light','dark'])for(const [width,height] of [[320,720],[390,844],[1440,1000]])for(const surface of ['home','guide']){
   await p.setViewportSize({width,height});
   await p.goto(surface==='home'?`http://localhost:4173/dev/ui-preview.html?state=home&lang=${lang}`:`http://localhost:4173/how-to-play/${route}/`);
   await p.locator('.tutorial-entry-button').waitFor();await p.evaluate(theme=>document.documentElement.dataset.theme=theme,theme);
   const container=surface==='home'?'.hero-copy .tutorial-entry-hero':'.guide-jump.has-practice .tutorial-entry-rail';
   assert.equal(await p.locator(container).count(),1,`${lang} ${surface}: entry in its placement`);
   if(surface==='home')assert.equal(await p.locator('.home-entry .tutorial-entry').count(),0,'room card no longer holds the entry');
   const result=await p.locator('.tutorial-entry-button').evaluate(el=>{
    const box=el.getBoundingClientRect(),play=el.querySelector('.tutorial-entry-play').getBoundingClientRect();
    const text=[...el.querySelectorAll('.tutorial-entry-copy>*')].filter(c=>getComputedStyle(c).display!=='none').map(c=>{const r=c.getBoundingClientRect();return{overflow:c.scrollWidth>c.clientWidth+1,outside:r.right>box.right+1||r.left<box.left-1,overlap:r.left<play.right&&r.top<play.bottom&&r.bottom>play.top}});
    return{height:Math.round(box.height),pageOverflow:document.documentElement.scrollWidth>innerWidth,text};
   });
   const label=`${lang} ${theme} ${width} ${surface}`;
   assert.equal(result.pageOverflow,false,label+' page overflow');
   for(const t of result.text){assert.equal(t.overflow,false,label+' text overflow');assert.equal(t.outside,false,label+' text outside pill');assert.equal(t.overlap,false,label+' text over play icon');}
   metrics.push({lang,theme,width,surface,height:result.height});
   if(['en','zh','ru'].includes(lang)&&theme==='light'&&width!==320)await p.screenshot({path:`.local/onboarding-review/entry-${surface}-${lang}-${width}.png`});
   if(surface==='home'){
    await p.locator('.tutorial-entry-button').focus();await p.keyboard.press('Enter');await p.locator('#tutorial .rolecard').waitFor();
   }else{const url=new URL(await p.locator('.tutorial-entry-button').getAttribute('href'));assert.equal(url.searchParams.get('lang'),lang);assert.equal(url.searchParams.get('practice'),'1');}
  }
  assert.deepEqual(errors,[]);fs.writeFileSync('.local/onboarding-review/entry-copy-metrics.json',JSON.stringify(metrics,null,2));
  console.log(`Practice entry: ${metrics.length} locale/theme/viewport/surface cases passed; correct placement, no overflow or overlap; keyboard launch works.`);
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
