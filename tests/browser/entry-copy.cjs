// Entry copy layout is checked on both surfaces without any production backend.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('node:fs');const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true});
 try{
  const context=await b.newContext({serviceWorkers:'block'});await context.route('https://**',r=>r.abort());
  const p=await context.newPage(),errors=[],metrics=[];p.on('pageerror',e=>errors.push(e.message));
  const locales=[['en','en'],['zh','zh-cn'],['zh-TW','zh-tw'],['ru','ru'],['es','es'],['pt','pt'],['vi','vi'],['ja','ja'],['ko','ko']];
  for(const [lang,route] of locales)for(const theme of ['light','dark'])for(const [width,height] of [[320,720],[390,844],[1440,1000]])for(const surface of ['home','guide']){
   await p.setViewportSize({width,height});
   await p.goto(surface==='home'?`http://localhost:4173/dev/ui-preview.html?state=home&tutorial=1&lang=${lang}`:`http://localhost:4173/how-to-play/${route}/?tutorial=1`);
   await p.locator('.tutorial-entry-button').waitFor();await p.evaluate(theme=>document.documentElement.dataset.theme=theme,theme);
   assert.equal(await p.locator('.tutorial-entry-duo img').count(),2,'shared Good/Evil card artwork');
   assert.ok((await p.locator('.tutorial-entry-good').getAttribute('src')).endsWith('/servant.webp'));
   assert.ok((await p.locator('.tutorial-entry-evil').getAttribute('src')).endsWith('/assassin.webp'));
   const result=await p.locator('.tutorial-entry-button').evaluate(el=>{
    const box=el.getBoundingClientRect(),copy=el.querySelector('.tutorial-entry-copy'),art=el.querySelector('.tutorial-entry-art').getBoundingClientRect(),play=el.querySelector('.tutorial-entry-play').getBoundingClientRect(),c=copy.getBoundingClientRect();
    const text=[...copy.children].map(child=>{const r=child.getBoundingClientRect(),style=getComputedStyle(child);return{text:child.textContent,lines:Math.round(r.height/parseFloat(style.lineHeight)),overflow:child.scrollWidth>child.clientWidth+1,clipped:r.left<box.left||r.right>box.right+1||r.top<box.top||r.bottom>box.bottom+1,font:style.fontSize,textOverflow:style.textOverflow};});
    return{height:box.height,overlap:art.right>c.left||[...copy.children].some(child=>{const range=document.createRange();range.selectNodeContents(child);return [...range.getClientRects()].some(r=>r.left<play.right&&r.right>play.left&&r.top<play.bottom&&r.bottom>play.top);}),text,overflow:document.documentElement.scrollWidth>innerWidth+1};
   });
   const label=`${lang} ${theme} ${width} ${surface}`;
   assert.equal(result.overflow,false,label+' page overflow');assert.equal(result.overlap,false,label+' overlapping art/text/play');
   for(const t of result.text){assert.equal(t.overflow,false,label+' text overflow');assert.equal(t.clipped,false,label+' clipped');assert.notEqual(t.textOverflow,'ellipsis',label+' truncated text');}
   assert.equal(result.text[1].font,'15px',label+' unchanged title size');assert.equal(result.text[2].font,'13px',label+' unchanged body size');
   metrics.push({lang,theme,width,surface,...result});
   if(['en','zh','ru'].includes(lang)&&theme==='light'&&width===390)await p.locator('.tutorial-entry').screenshot({path:`.local/onboarding-review/entry-copy-${surface}-${lang}.png`});
   if(surface==='home'){
    await p.locator('.tutorial-entry-button').focus();await p.keyboard.press('Enter');await p.locator('#tutorial .rolecard').waitFor();
   }else{const url=new URL(await p.locator('.tutorial-entry-button').getAttribute('href'));assert.equal(url.searchParams.get('lang'),lang);assert.equal(url.searchParams.get('practice'),'1');}
  }
  assert.deepEqual(errors,[]);fs.writeFileSync('.local/onboarding-review/entry-copy-metrics.json',JSON.stringify(metrics,null,2));
  console.log(`Entry copy: ${metrics.length} locale/theme/viewport/surface cases passed; no overlap, overflow, clipping or truncation; type sizes unchanged; keyboard launch works.`);
  console.log('Tallest 320px entries:',metrics.filter(m=>m.width===320&&m.theme==='light'&&m.surface==='home').map(m=>({lang:m.lang,height:m.height,lines:m.text.map(t=>t.lines)})));
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
