// Synthetic preview and mocked authentication/data flows; blocks all remote traffic.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const privatePath=process.env.AVALON_MONITOR_PATH||JSON.parse(require('node:fs').readFileSync('.local/monitor-path.json','utf8')).path;
const base='http://localhost:4173/'+privatePath+'/';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});let checks=0;
 try{
 const context=await browser.newContext({serviceWorkers:'block'});
 await context.route('https://**',r=>r.abort());
 const page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 for(const lang of ['zh','en'])for(const theme of ['light','dark'])for(const width of [320,1440]){
  await page.setViewportSize({width,height:900});
  await page.goto(base+'?demo=1&lang='+lang);
  await page.waitForFunction(()=>document.querySelectorAll('#metrics .metric').length===4);
  if(await page.evaluate(()=>document.documentElement.dataset.theme)!==theme)await page.locator('#theme').click();
  assert.equal(await page.locator('#theme [data-icon]').getAttribute('data-icon'),theme==='dark'?'sun':'moon');
  assert.equal(await page.locator('#theme').getAttribute('aria-pressed'),String(theme==='dark'));
  const beforeIcon=await page.locator('#theme svg').innerHTML();await page.locator('#theme').click();
  assert.notEqual(await page.locator('#theme svg').innerHTML(),beforeIcon);await page.locator('#theme').click();
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,`${lang} ${theme} ${width} overflow`);
  await page.locator('[data-pane=traffic]:visible').first().click();
  const practice=page.locator('#event-results .flow').nth(2);
  assert.equal(await page.locator('#event-results .flow').count(),3,'create, join and guided-practice funnels');
  assert.equal(await practice.locator('li').count(),3);
  assert.ok((await practice.locator('li span').allInnerTexts()).every(text=>text.trim()&&!text.startsWith('click_')),`${lang} practice funnel labels`);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,`${lang} ${theme} ${width} traffic overflow`);
  await page.locator('[data-pane=overview]:visible').first().click();
  await page.locator('#range').selectOption('custom');
  const bounds=await page.evaluate(()=>Object.fromEntries(['range','date-start','date-end','apply-dates'].map(id=>{const r=document.getElementById(id).getBoundingClientRect();return [id,{top:r.top,bottom:r.bottom,height:r.height}];})));
  for(const box of Object.values(bounds))assert.ok(Math.abs(box.height-44)<1,'filter controls share 44px height');
  assert.ok(Math.abs(bounds['date-start'].top-bounds['date-end'].top)<1,'date fields align');
  const header=await page.evaluate(()=>{const b=document.getElementById('refresh').getBoundingClientRect(),l=document.getElementById('language').getBoundingClientRect();return {visible:!document.getElementById('refresh').hidden,inHeader:!!document.getElementById('refresh').closest('.operator-header'),dy:Math.abs((b.top+b.bottom)/2-(l.top+l.bottom)/2),h:b.height};});
  assert.ok(header.visible&&header.inHeader,'refresh sits in the header');assert.ok(header.dy<1&&header.h>=44,'header refresh aligns with language control');
  if(width===1440)for(const box of Object.values(bounds))assert.ok(Math.abs(box.top-bounds.range.top)<1,'desktop filter baseline aligns');
  assert.equal(await page.evaluate(()=>firebase.apps.length),0,'demo never initializes Firebase');
  assert.ok(await page.locator('#language option').first().textContent().then(text=>text.startsWith('🇨🇳')));
  await page.locator('[data-pane=origins]').click();assert.ok(await page.locator('#visit-origins tbody tr').count()>0);
  assert.equal(await page.locator('#versions').count(),0);
  await page.locator('[data-pane=traffic]').click();
  assert.equal(await page.locator('#traffic-metrics .metric').count(),4);
  assert.ok(await page.locator('#click-ranking tbody tr').count()>0);
  const point=page.locator('#traffic-trend [data-tip]').first();await point.focus();await page.keyboard.press('ArrowRight');
  assert.equal(await page.locator('#chart-tooltip').isVisible(),true);
  const focused=await page.evaluate(()=>document.activeElement.dataset.tip);
  await page.evaluate(()=>document.getElementById('filter').dispatchEvent(new Event('input',{bubbles:true})));
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.tip),focused,'unchanged render preserves chart keyboard focus');
  await page.keyboard.press('Escape');assert.equal(await page.locator('#chart-tooltip').isVisible(),false);
  await page.locator('[data-pane=health]').click();assert.equal(await page.locator('.technical').getAttribute('open'),null);
  assert.ok((await page.locator('#client-errors').innerText()).includes('public-ui.js:25:84'),'known error location is visible');
  assert.ok((await page.locator('#client-errors').innerText()).includes(lang==='zh'?'旧计数':'Older count'),'legacy counts are explicitly unlocated');
  assert.ok((await page.locator('#client-errors').innerText()).includes(lang==='zh'?'位置无法识别':'Location unavailable'),'unknown sources are not guessed');
  assert.ok((await page.locator('#health-metrics').innerText()).includes(lang==='zh'?'房主累计重连':'Host reconnections · cumulative'));
  await page.locator('.technical summary').click();
  assert.equal(await page.locator('#health thead').innerText().then(text=>/per hour|每小时/i.test(text)),false);
  assert.ok((await page.locator('#health tbody').innerText()).includes('—'),'legacy records have unavailable diagnostics');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,`${lang} ${theme} ${width} health overflow`);
  if(lang==='zh'&&theme==='light')await page.screenshot({path:`/tmp/avalon-tuning-health-${width}.png`,fullPage:true});

  await page.locator('.technical summary').click();

  await page.locator('[data-pane=rooms]').click();
  assert.equal(await page.locator('#rooms tbody tr').count(),3);
  assert.equal(await page.locator('#rooms tbody tr:has(code:text-is("MINE")) .pill.own').count(),1,'own room listed with a label');
  assert.equal(await page.locator('#refresh').isVisible(),true,'refresh available on live rooms');
  await page.locator('#room-state').selectOption('all');assert.equal(await page.locator('#rooms tbody code:text-is("GONE")').count(),0,'a deleted room is never listed');await page.locator('#room-state').selectOption('');
  await page.locator('#filter').fill('DEMO');assert.equal(await page.locator('#rooms tbody tr').count(),1);
  await page.locator('#filter').fill('ZZZZ');assert.equal(await page.locator('#rooms tbody tr').count(),0);
  await page.locator('#filter').fill('');
  await page.locator('[data-room=DEMO]:visible').first().click();
  assert.equal(await page.locator('#room-dialog').isVisible(),true);
  assert.ok(await page.locator('#timeline li').count()>0);
  await page.keyboard.press('Escape');assert.equal(await page.locator('#room-dialog').isVisible(),false);
  await page.locator('[data-pane=analysis]').click();
  assert.ok(await page.locator('#tables .table-card').count()>0,'games are grouped into tables by room');
  assert.ok(await page.locator('#tables .table-card').count()<await page.evaluate(()=>Number(document.querySelector('#tables .table-cards')?.dataset.games)),'rematches share a table');
  assert.equal(await page.locator('#tables .table-card').count(),12,'twelve tables per page');
  await page.locator('#tables [data-step="1"]').click();assert.equal(await page.locator('#tables .table-card').count(),2,'second page holds the rest');
  await page.locator('#tables [data-step="-1"]').click();
  assert.equal(await page.locator('#zone option').count(),2);assert.ok((await page.locator('#zone-note').textContent()).includes('UTC'));
  await page.locator('#tables .table-card').first().click();assert.equal(await page.locator('#room-dialog').isVisible(),true);
  assert.ok(await page.locator('#table-games tbody tr').count()>0);assert.equal(await page.locator('#timeline').isVisible(),false,'table detail hides the live-room timeline');
  await page.locator('#table-games [data-phases]').first().click();assert.ok(await page.locator('#phase-detail li').count()>0);
  await page.keyboard.press('Escape');assert.equal(await page.locator('#room-dialog').isVisible(),false);
  await page.locator('#game-players').selectOption('5');
  assert.equal(await page.locator('#tables .table-card').evaluateAll(els=>els.length>0&&els.every(e=>e.dataset.players==='5')),true);
  await page.locator('[data-pane=overview]').click();
  const selected=await page.evaluate(()=>{const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kuala_Lumpur',year:'numeric',month:'2-digit',day:'2-digit'});return {start:day.format(Date.now()-86400000),end:day.format(Date.now())};});
  await page.locator('#range').selectOption('custom');await page.locator('#date-start').fill(selected.start);await page.locator('#date-end').fill(selected.end);assert.equal(await page.locator('#range').inputValue(),'custom');
  await page.locator('#apply-dates').click();assert.equal(await page.locator('#date-pending').isVisible(),false);
  await page.locator('#range').selectOption('7');
  if(lang==='zh'&&theme==='dark'&&width===1440){await page.screenshot({path:'/tmp/avalon-monitor-desktop.png',fullPage:true});}
  if(lang==='zh'&&theme==='light'&&width===320){await page.screenshot({path:'/tmp/avalon-monitor-mobile.png',fullPage:true});}
  checks++;
 }
 // Replace only Firebase at the SDK boundary to exercise real UI code without production.
 await page.route('**/_/console.js*',async route=>{
  const requested=new URL(route.request().url());const response=await route.fetch({url:'http://localhost:4173'+requested.pathname+requested.search});let code=await response.text();
  const fixture=`
  window.__adminUser=null;window.__listeners=new Map();window.__stopCount=0;
  window.__auth={setPersistence:async()=>{},onAuthStateChanged(fn){window.__signed=fn;fn(null);},signInWithPopup:async()=>{if(window.__holdPopup)await new Promise(resolve=>window.__popupDone=resolve);return window.__signed(window.__adminUser);},signOut:async()=>window.__signed(null)};
  const mockRef=path=>({order:'started',minimum:0,maximum:Infinity,lastKey:null,limit:500,orderByChild(value){this.order=value;return this},startAt(value){this.minimum=value;return this},endAt(value,key){this.maximum=value;this.lastKey=key;return this},limitToLast(value){this.limit=value;return this},async once(){(window.__reads=window.__reads||[]).push({path,order:this.order,minimum:this.minimum});if(window.__failRead){throw Object.assign(Error('temporary'),{code:window.__failRead});}const source=window.__seed?.[path]||{};const entries=Object.entries(source).filter(([key,value])=>value[this.order]>=this.minimum&&(value[this.order]<this.maximum||value[this.order]===this.maximum&&(!this.lastKey||key<=this.lastKey))).sort(([a,x],[b,y])=>x[this.order]-y[this.order]||a.localeCompare(b)).slice(-this.limit);return {val:()=>Object.fromEntries(entries)}},on(type,handler,cancel){window.__listeners.set(path,{handler,cancel});if(path==='.info/connected')handler({val:()=>true});else handler({val:()=>null});},off(){window.__stopCount++;window.__listeners.delete(path)}});
  firebase.initializeApp=()=>({auth:()=>window.__auth,database:()=>({ref:mockRef})});
  `;
  await route.fulfill({response,body:fixture+code});
 });
 // Login/loading states share the same component system in both themes and sizes.
 for(const theme of ['dark','light'])for(const width of [320,1440]){
  await page.setViewportSize({width,height:900});await page.goto(base+'?lang=zh');
  await page.waitForFunction(()=>document.querySelector('#login').disabled===false);
  if(await page.evaluate(()=>document.documentElement.dataset.theme)!==theme)await page.locator('#theme').click();
  await page.locator('#login').hover();
  await page.locator('#login').evaluate(async el=>{getComputedStyle(el).backgroundColor;await Promise.allSettled(el.getAnimations().map(animation=>animation.finished));});
  const primary=await page.locator('#login').evaluate(el=>({ink:getComputedStyle(el).color,fill:getComputedStyle(el).backgroundColor}));
  const luminance=color=>{const [r,g,b]=color.match(/[\d.]+/g).slice(0,3).map(Number).map(x=>{const v=x/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;});return .2126*r+.7152*g+.0722*b;};
  const a=luminance(primary.ink),b=luminance(primary.fill);
  assert.ok((Math.max(a,b)+.05)/(Math.min(a,b)+.05)>=4.5,'primary hover text retains readable contrast in both themes');
  await page.evaluate(()=>{window.__holdPopup=true;});await page.locator('#login').click();
  assert.equal(await page.locator('#gate #message').count(),1,'login progress stays inside its card');
  assert.equal(await page.locator('#message').getAttribute('data-tone'),'loading');
  assert.equal(await page.locator('#login').getAttribute('aria-busy'),'true');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,'loading state fits narrow screens');
  await page.screenshot({path:`/tmp/avalon-login-${theme}-${width}.png`,animations:'disabled',fullPage:true});
  if(theme==='dark'&&width===1440)await page.locator('#gate').screenshot({path:'/tmp/avalon-login-card-v55.png',animations:'disabled'});
  await page.evaluate(()=>{window.__popupDone();window.__holdPopup=false;});
  await page.waitForFunction(()=>!document.querySelector('#login').disabled);
 }
 await page.clock.install();
 await page.goto(base+'?lang=en');
 await page.locator('#login').click(); // null user stays at login
 await page.evaluate(()=>{window.__adminUser={getIdTokenResult:async()=>({claims:{}})};});
 await page.locator('#login').click();await page.waitForFunction(()=>document.querySelector('#message').textContent.includes('no administrator'));
 assert.equal(await page.locator('#dashboard').isVisible(),false);
 await page.evaluate(()=>{window.__adminUser={getIdTokenResult:async()=>({claims:{admin:true}})};});
 await page.locator('#login').click();await page.waitForFunction(()=>document.querySelectorAll('#metrics .metric').length===4);
 assert.equal(await page.locator('#dashboard').isVisible(),true);
 await page.evaluate(()=>{const games={};for(let i=0;i<501;i++){const gid='GAM'+String(i).padStart(5,'0');games['DEMO_'+gid]={code:'DEMO',gid,started:Date.now()-10000,status:'end',ended:Date.now()-1000,winner:'good',players:5};}window.__seed={'monitor/games':games};});
 await page.locator('#refresh').click();await page.waitForFunction(()=>document.querySelector('#coverage').classList.contains('partial'));
 await page.locator('[data-pane=analysis]').click();assert.equal(await page.evaluate(()=>Number(document.querySelector('#tables .table-cards')?.dataset.games||0)),500);
 await page.locator('#more').click();await page.waitForFunction(()=>!document.querySelector('#coverage').classList.contains('partial'));
 assert.equal(await page.evaluate(()=>Number(document.querySelector('#tables .table-cards')?.dataset.games||0)),501,'pagination preserves shared timestamp boundary without duplicates');
 await page.evaluate(()=>{window.__seed['monitor/games'].DEMO_AUTO1234={code:'DEMO',gid:'AUTO1234',started:Date.now()-1000,status:'play',ended:0,players:6};});
 await page.locator('[data-pane=analysis]').click();await page.clock.runFor(95000);
 await page.waitForFunction(()=>Number(document.querySelector('#tables .table-cards')?.dataset.games||0)===502);
 assert.equal(await page.evaluate(()=>Number(document.querySelector('#tables .table-cards')?.dataset.games||0)),502,'automatic refresh keeps both loaded pages and discovers new starts');
 const recentReads=await page.evaluate(()=>window.__reads.slice(-5));
 assert.equal(recentReads.length,5);assert.ok(recentReads.every(r=>typeof r.minimum==='string'||r.minimum>=Date.now()-2*86400000),'automatic refresh reads only the recent window');
 await page.locator('[data-pane=overview]').click();
 await page.locator('#range').selectOption('custom');const draft=await page.locator('#date-start').inputValue();
 await page.locator('#date-start').fill(draft.slice(0,8)+'01');
 await page.evaluate(()=>{window.__seed['monitor/games'].DEMO_AUTO5678={code:'DEMO',gid:'AUTO5678',started:Date.now()-1000,status:'play',ended:0,players:6};});
 await page.locator('[data-pane=analysis]').click();await page.clock.runFor(95000);
 assert.equal(await page.evaluate(()=>Number(document.querySelector('#tables .table-cards')?.dataset.games||0)),502,'unapplied date drafts pause background queries');
 assert.equal(await page.locator('#date-start').inputValue(),draft.slice(0,8)+'01','draft date preserved');
 await page.locator('#range').selectOption('7');await page.locator('[data-pane=analysis]').click();
 await page.waitForFunction(()=>Number(document.querySelector('#tables .table-cards')?.dataset.games||0)===500);
 await page.locator('#more').click();await page.locator('[data-pane=analysis]').click();
 await page.waitForFunction(()=>Number(document.querySelector('#tables .table-cards')?.dataset.games||0)===503);
 await page.evaluate(()=>{window.__failRead='NETWORK_ERROR';});await page.clock.runFor(95000);
 assert.equal(await page.locator('#dashboard').isVisible(),true,'transient refresh failure retains previous data');
 await page.waitForFunction(()=>document.querySelector('#message').textContent.includes('previous data'));
 assert.match(await page.locator('#message').textContent(),/previous data/);
 await page.evaluate(()=>{window.__failRead=null;});await page.clock.runFor(95000);
 await page.waitForFunction(()=>document.querySelector('#message').textContent==='');

 await page.evaluate(()=>window.__listeners.get('monitor/rooms').handler({val:()=>({EVIL:{code:'<img src=x onerror=alert(1)>',status:'play',phase:'<script>bad</script>',expires:Date.now()+100000,started:Date.now(),players:7,updatedAt:Date.now(),progressedAt:Date.now()}})}));
 assert.equal(await page.locator('#rooms img, #rooms script').count(),0,'remote content escaped');
 await page.evaluate(()=>window.__listeners.get('monitor/health').handler({val:()=>({DEMO:{code:'DEMO',read:0,write:0,reconnect:92,updatedAt:Date.now(),diagnostics:{foreground:2,background:3,unknown:1,foregroundLong:1,returnedVisible:4,totalSeconds:77,maxSeconds:60}}})}));
 await page.locator('[data-pane=health]').click();await page.locator('.technical summary').click();
 assert.deepEqual(await page.locator('#health tbody tr').first().locator('td').allTextContents(),['DEMO','0','0','92','2','3','1','1','4','77 seconds','60 seconds',await page.locator('#health tbody tr td').last().textContent()]);
 await page.locator('[data-pane=overview]').click();
 assert.match(await page.locator('#insights').innerText(),/foreground disconnections/);
 await page.evaluate(()=>window.__listeners.get('monitor/health').cancel(Error('permission denied')));
 assert.equal(await page.locator('#dashboard').isVisible(),false);
 assert.equal(await page.locator('#rooms').textContent(),'','permission failure clears sensitive content');
 assert.ok(await page.evaluate(()=>window.__stopCount>0));
 // Demo query strings on a public origin must still require sign-in.
 await context.route('http://private.example/**',async route=>{const url=new URL(route.request().url());await route.fulfill({response:await route.fetch({url:'http://localhost:4173'+url.pathname+url.search})});});
 await page.goto('http://private.example/'+privatePath+'/?demo=1&lang=en');
 await page.waitForFunction(()=>document.querySelector('#login').disabled===false);
 assert.equal(await page.locator('#gate').isVisible(),true,'production cannot bypass login with demo=1');
 assert.equal(await page.locator('#dashboard').isVisible(),false);
 assert.deepEqual(errors,[]);
 console.log(`PASS admin: ${checks} language/theme/viewport cases, filtering, demo isolation, login/claims, empty data, escaping and permission cleanup.`);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
