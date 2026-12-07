// Optional real Firebase rules tests; run against a demo database emulator only.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const deps=process.env.MONITOR_TEST_MODULES || '/tmp/avalon-monitor-tools/node_modules';
const {initializeTestEnvironment,assertSucceeds,assertFails}=require(deps+'/@firebase/rules-unit-testing');
const {ref,set,get,query,orderByChild,limitToLast,runTransaction}=require(deps+'/firebase/database');
(async()=>{
 const env=await initializeTestEnvironment({projectId:'demo-avalon-monitor',database:{host:'127.0.0.1',port:9009,rules:fs.readFileSync('firebase/database.rules.json','utf8')}});
 try{
  const host=env.authenticatedContext('host').database(),guest=env.authenticatedContext('guest').database(),admin=env.authenticatedContext('admin',{admin:true}).database(),anonymous=env.unauthenticatedContext().database();
  await env.withSecurityRulesDisabled(async c=>{await set(ref(c.database(),'rooms/ABCDE/game'),{host:'host',j:'{}'});await set(ref(c.database(),'monitorAccess/owner'),'admin');});
  const now=Date.now(),value={code:'ABCDE',status:'play',phase:'vote',gid:'GAME1234',players:7,created:now-5000,started:now-4000,ended:0,expires:now+100000,updatedAt:now,progressedAt:now,step:'GAME1234:vote',winner:''};
  const room='monitor/rooms/ABCDE',game='monitor/games/ABCDE_GAME1234';
  await assertSucceeds(runTransaction(ref(host,room),()=>value));
  await assertSucceeds(runTransaction(ref(host,game),()=>value));
  for(const client of [guest,anonymous]){
   await assertFails(get(query(ref(client,'monitor/rooms'),orderByChild('updatedAt'),limitToLast(100))));
   await assertFails(get(ref(client,room)));await assertFails(get(ref(client,game)));
   await assertFails(set(ref(client,room),value));
  }
  const otherAdmin=env.authenticatedContext('another-admin',{admin:true}).database();
  await assertFails(get(query(ref(otherAdmin,'monitor/rooms'),orderByChild('updatedAt'),limitToLast(100))));
  await assertFails(set(ref(admin,'monitorAccess/owner'),'another-admin'));
  await assertFails(get(ref(admin,'monitor/rooms')));
  await assertFails(get(query(ref(admin,'monitor/rooms'),orderByChild('updatedAt'),limitToLast(101))));
  await assertSucceeds(get(query(ref(admin,'monitor/rooms'),orderByChild('updatedAt'),limitToLast(100))));
  await assertSucceeds(get(query(ref(admin,'monitor/games'),orderByChild('started'),limitToLast(500))));
  await assertFails(set(ref(host,room),{...value,nickname:'SECRET'}));
  await assertFails(set(ref(host,room),{...value,players:20}));
  // Public quest results: S/F per resolved quest with a matching fail-card count; nothing else.
  await assertSucceeds(set(ref(host,room),{...value,results:'SFS',fails:'010'}));
  for(const bad of [{results:'SFSFSF',fails:'000000'},{results:'SX',fails:'00'},{results:'SF',fails:'0'},{fails:'01'},{results:'S',fails:'a'},{results:'',fails:''}])await assertFails(set(ref(host,room),{...value,...bad}));
  await assertFails(set(ref(host,room),{...value,code:'OTHER'}));
  await assertFails(set(ref(admin,room),value));
  await assertFails(set(ref(host,'monitor/games/WRONG'),value));
  await assertSucceeds(set(ref(host,game),{...value,status:'end',ended:now,winner:'good'}));
  await assertFails(set(ref(host,game),value));
  await assertFails(set(ref(host,game),null));
  await env.withSecurityRulesDisabled(async c=>set(ref(c.database(),'rooms/ABCDE/game/host'),'successor'));
  await assertFails(set(ref(host,room),value));
  const successor=env.authenticatedContext('successor').database();
  await assertSucceeds(runTransaction(ref(successor,room),()=>value));
  await assertSucceeds(get(ref(successor,game)));
  // Exercise the shipped reporter against real rules and server timestamps.
  const callbacks=[],sdk={database:{ServerValue:{TIMESTAMP:{'.sv':'timestamp'}}}};
  const box={window:{},firebase:sdk,setTimeout(fn){callbacks.push(fn);return callbacks.length;},Date,Map,Set,JSON,Number,Object,String,Math};
  vm.runInNewContext(fs.readFileSync('site/assets/js/monitor.js','utf8'),box);
  const g={host:'successor',status:'play',phase:'vote',gid:'LIVE1234',created:now-5000,lobbyStarted:now-2000,started:now-1000,n:7,step:'LIVE1234:vote:0:1',expires:now+100000,settings:{merlin:true,lady:true},q:0,att:1};
  box.window.AvalonMonitor.observe(successor,'ABCDE',{game:{host:'successor',j:JSON.stringify(g)}},'successor');
  box.window.AvalonMonitor.health(successor,'ABCDE',g,'successor','write');
  box.window.AvalonMonitor.health(successor,'ABCDE',g,'successor','reconnect',{state:'foreground',seconds:12,returnedVisible:true});
  let count=0;while(callbacks.length){if(++count>10)throw Error('Reporter retry loop: rule rejection');await callbacks.shift()();}
  const lobby=await assertSucceeds(get(ref(successor,'monitor/lobbies/ABCDE_'+g.lobbyStarted)));
  assert.equal(lobby.val().started,g.started);assert.ok(lobby.val().readyAt>0);
  const timeline='monitor/timeline/ABCDE/LIVE1234/LIVE1234-vote-0-1';
  assert.equal((await assertSucceeds(get(ref(admin,timeline)))).val().phase,'vote');
  await assertFails(get(ref(guest,timeline)));await assertFails(set(ref(successor,timeline),{phase:'end',at:Date.now(),quest:0,attempt:1}));
  await assertFails(set(ref(successor,'monitor/health/ABCDE'),{code:'ABCDE',version:'46',updatedAt:Date.now(),read:0,write:1,reconnect:0,nickname:'SECRET'}));
  assert.equal((await assertSucceeds(get(ref(admin,'monitor/health/ABCDE')))).val().write,1);
  const health=(await assertSucceeds(get(ref(admin,'monitor/health/ABCDE')))).val();
  assert.equal(health.diagnostics.foregroundLong,1);assert.equal(health.diagnostics.totalSeconds,12);
  for(const diagnostics of [{...health.diagnostics,nickname:'SECRET'},{...health.diagnostics,totalSeconds:-1},
    {...health.diagnostics,foreground:1.5},{...health.diagnostics,maxSeconds:1000000001}]){
    await assertFails(set(ref(successor,'monitor/health/ABCDE'),{...health,updatedAt:Date.now(),diagnostics}));
  }
  await assertFails(set(ref(guest,'monitor/health/ABCDE'),{...health,updatedAt:Date.now()}));
  const legacyHealth={...health,updatedAt:Date.now()};delete legacyHealth.diagnostics;
  await assertSucceeds(set(ref(successor,'monitor/health/ABCDE'),legacyHealth));

  await assertFails(get(ref(otherAdmin,'monitor/health/ABCDE')));
  await assertSucceeds(get(query(ref(admin,'monitor/lobbies'),orderByChild('created'),limitToLast(500))));
  await assertFails(get(query(ref(otherAdmin,'monitor/lobbies'),orderByChild('created'),limitToLast(500))));
  await assertFails(get(query(ref(admin,'monitor/lobbies'),orderByChild('created'),limitToLast(501))));
  // Public traffic writes remain scoped to the authenticated anonymous identity.
  const visits=[],store=new Map(),handlers={};
  const trafficBox={window:{addEventListener:(name,fn)=>handlers[name]=fn},document:{currentScript:{src:'https://playavalonnow.com/assets/js/traffic.js'},documentElement:{lang:'en'},referrer:'',readyState:'loading',addEventListener:(name,fn)=>handlers[name]=fn},location:{hostname:'playavalonnow.com',pathname:'/',origin:'https://playavalonnow.com'},navigator:{},URL,Intl,Date,Number,Uint8Array,Object,Array,Math,JSON,Promise,crypto:require('node:crypto').webcrypto,innerWidth:390,sessionStorage:{getItem:key=>store.get(key)||null,setItem:(key,value)=>store.set(key,value)},setTimeout(fn){visits.push(fn);return visits.length;},firebase:sdk};
  vm.runInNewContext(fs.readFileSync('site/assets/js/traffic.js','utf8'),trafficBox);
  trafficBox.window.AvalonRegion={get:async()=> 'MY'};
  trafficBox.window.AvalonTraffic.bind(guest,'guest');trafficBox.window.AvalonTraffic.track('room_created');trafficBox.window.AvalonTraffic.track('tutorial_completed');
  handlers.click({target:{closest:()=>({dataset:{tutorial:'start'},tagName:'BUTTON',matches:sel=>sel==='.tutorial-entry-button'})}});
  while(visits.length)await visits.shift()();
  const traffic=await assertSucceeds(get(query(ref(admin,'monitor/traffic'),orderByChild('day'),limitToLast(500))));
  assert.equal(Object.keys(traffic.val()||{}).length,1,'shipped traffic collector must pass actual rules');
  const [visitId,visit]=Object.entries(traffic.val())[0];assert.equal(visit.views.home,1);assert.equal(visit.events.room_created,1);assert.equal(visit.country,'MY');
  assert.equal(visit.clicks.tutorial_open,1);assert.equal(visit.events.tutorial_completed,1);assert.equal(visit.events.tutorial_to_room,0);
  // Clients cached before the practice counters write records without those optional keys.
  const legacy=JSON.parse(JSON.stringify(visit));delete legacy.clicks.tutorial_open;delete legacy.events.tutorial_completed;delete legacy.events.tutorial_to_room;legacy.sid='a'.repeat(24);legacy.updatedAt=Date.now()-2000;
  await assertSucceeds(set(ref(guest,'monitor/traffic/guest_'+legacy.day+'_'+legacy.sid),legacy));
  await assertFails(set(ref(guest,'monitor/traffic/'+visitId),{...visit,clicks:{...visit.clicks,tutorial_step:1}}));
  await assertSucceeds(get(ref(guest,'monitor/traffic/'+visitId)));
  await assertFails(get(ref(host,'monitor/traffic/'+visitId)));
  await assertFails(get(query(ref(otherAdmin,'monitor/traffic'),orderByChild('day'),limitToLast(500))));
  await assertFails(get(query(ref(admin,'monitor/traffic'),orderByChild('day'),limitToLast(501))));
  await assertFails(set(ref(guest,'monitor/traffic/'+visitId),{...visit,rawUrl:'SECRET'}));
  await assertFails(set(ref(guest,'monitor/traffic/'+visitId),{...visit,views:{...visit.views,home:0}}));
  await assertFails(set(ref(guest,'monitor/traffic/'+visitId),{...visit,clicks:{...visit.clicks,create_submit:1.5}}));
  await assertFails(set(ref(host,'monitor/traffic/'+visitId),visit));
  await assertFails(set(ref(anonymous,'monitor/traffic/'+visitId),visit));
  await assertFails(set(ref(guest,'monitor/traffic/'+visitId),null));
  // Each player reports their own country, never the room host's country for everyone.
  await env.withSecurityRulesDisabled(async c=>{await set(ref(c.database(),'rooms/ABCDE/seats/guest'),{j:'{}'});await set(ref(c.database(),'rooms/ABCDE/seats/successor'),{j:'{}'});});
  const playerGame={...g,order:['guest','successor']},playerRoom={game:{host:'successor',j:JSON.stringify(playerGame)},seats:{guest:{j:'{}'},successor:{j:'{}'}}};
  box.window.AvalonRegion={allowed:()=>true,get:async()=> 'CN'};
  await box.window.AvalonMonitor.player(guest,'ABCDE',playerRoom,'guest');
  box.window.AvalonRegion={allowed:()=>true,get:async()=> 'MY'};
  await box.window.AvalonMonitor.player(successor,'ABCDE',playerRoom,'successor');
  const countries=await assertSucceeds(get(ref(admin,'monitor/audience/ABCDE/LIVE1234')));
  assert.equal(countries.val().guest.country,'CN');assert.equal(countries.val().successor.country,'MY');
  await assertFails(get(ref(guest,'monitor/audience/ABCDE/LIVE1234/successor')));
  await assertFails(get(ref(successor,'monitor/audience/ABCDE/LIVE1234/guest')));
  await assertFails(set(ref(guest,'monitor/audience/ABCDE/LIVE1234/successor'),{country:'US',updatedAt:Date.now()}));
  const participants=await assertSucceeds(get(query(ref(admin,'monitor/participants'),orderByChild('started'),limitToLast(500))));
  assert.equal(Object.keys(participants.val()).length,2);
  await assertFails(get(query(ref(otherAdmin,'monitor/participants'),orderByChild('started'),limitToLast(500))));
  await assertFails(get(query(ref(admin,'monitor/participants'),orderByChild('started'),limitToLast(501))));
  await assertFails(set(ref(guest,'monitor/participants/ABCDE_LIVE1234_guest'),{...participants.val().ABCDE_LIVE1234_guest,ip:'SECRET'}));
  await assertFails(set(ref(guest,'monitor/participants/ABCDE_LIVE1234_guest'),{...participants.val().ABCDE_LIVE1234_guest,country:'US'}));
  // v56: owner-hosted flag, invite source and bounded per-browser page-error counts.
  await assertSucceeds(runTransaction(ref(successor,room),old=>({...old,updatedAt:Date.now(),internal:true})));
  await assertFails(runTransaction(ref(successor,room),old=>({...old,updatedAt:Date.now(),internal:false})));
  const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kuala_Lumpur',year:'numeric',month:'2-digit',day:'2-digit'}).format(Date.now());
  const errorId='guest_'+day+'_56_script_small',fault={uid:'guest',day,version:'56',kind:'script',screen:'small',count:2,updatedAt:Date.now()};
  await assertSucceeds(runTransaction(ref(guest,'monitor/errors/'+errorId),()=>fault));
  await assertSucceeds(runTransaction(ref(guest,'monitor/errors/'+errorId),old=>({...fault,count:(old?.count||0)+5,updatedAt:Date.now()})));
  await assertFails(set(ref(guest,'monitor/errors/'+errorId),{...fault,count:20,updatedAt:Date.now()}));
  await assertFails(set(ref(guest,'monitor/errors/'+errorId),{...fault,count:1,updatedAt:Date.now()}));
  await assertFails(set(ref(host,'monitor/errors/'+errorId),{...fault,uid:'host',updatedAt:Date.now()}));
  await assertFails(set(ref(guest,'monitor/errors/'+errorId),{...fault,count:9,message:'SECRET',updatedAt:Date.now()}));
  await assertFails(get(ref(host,'monitor/errors/'+errorId)));
  const faults=await assertSucceeds(get(query(ref(admin,'monitor/errors'),orderByChild('day'),limitToLast(500))));
  assert.equal(faults.val()[errorId].count,7);
  await assertFails(get(query(ref(guest,'monitor/errors'),orderByChild('day'),limitToLast(500))));
  // New diagnostic records retain the legacy read/write ownership and counter bounds.
  const diagnostic='about:public-ui:25:84:URIError',locatedId=errorId+'_'+diagnostic;
  const located={...fault,diagnostic,updatedAt:Date.now()};
  await assertSucceeds(set(ref(guest,'monitor/errors/'+locatedId),located));
  await assertFails(set(ref(guest,'monitor/errors/'+errorId),{...located,count:8,updatedAt:Date.now()}));
  await assertFails(set(ref(host,'monitor/errors/'+locatedId),{...located,count:3,updatedAt:Date.now()}));
  await assertFails(get(ref(host,'monitor/errors/'+locatedId)));
  await assertFails(set(ref(guest,'monitor/errors/'+locatedId),{...located,count:8,updatedAt:Date.now()}));
  for(const bad of ['about:SECRET:25:84:URIError','about:public-ui:-1:84:URIError','about:public-ui:1000001:84:URIError','about:public-ui:25:84:SECRET','SECRET:public-ui:25:84:URIError']){
    await assertFails(set(ref(guest,'monitor/errors/'+errorId+'_'+bad),{...located,diagnostic:bad,updatedAt:Date.now()}));
  }
  await assertFails(set(ref(guest,'monitor/errors/'+locatedId),{...located,count:3,message:'SECRET',updatedAt:Date.now()}));
  handlers.error({filename:'https://playavalonnow.com/assets/js/public-ui.js?secret=SECRET',lineno:25,colno:84,error:{name:'URIError',message:'SECRET'}});
  while(visits.length)await visits.shift()();
  const reported=(await assertSucceeds(get(query(ref(admin,'monitor/errors'),orderByChild('day'),limitToLast(500))))).val();
  assert.ok(Object.values(reported).some(row=>row.version==='0'&&row.diagnostic==='home:public-ui:25:84:URIError'&&row.count===1),'shipped diagnostic reporter passes real database rules');
  console.log('PASS emulator: admin limits, unauthenticated/player denial, host transactions, validation, immutable results, host handoff, owner flag and page-error counts.');
 }finally{await env.cleanup();}
})().catch(e=>{console.error(e);process.exitCode=1;});
