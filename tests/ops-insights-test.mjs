// Operations insights: period comparison, owner exclusion, lobby fill, stalled phases,
// returning browsers, page-error counts, invite source, and the rules that guard them.
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');

// --- Reporting model ---
const c={window:{},Intl,Date,Object,Array,Number,Math,Set,Map};vm.runInNewContext(read('site/assets/js/admin-model.js'),c);
const M=c.window.AvalonAdminModel,now=Date.parse('2026-11-28T17:00:00+08:00'),p=M.range(7,now),DAY=86400000;
const before=M.previous(p);
assert.equal(before.end,p.start-1);assert.equal(before.days,7);assert.equal(M.day(before.start),'2026-11-15');

const games={
  mine:{code:'OWNER',gid:'GAME0001',started:p.start+1000,status:'end',ended:p.start+60000,players:5,internal:true},
  stuck:{code:'STUCK',gid:'GAME0002',started:now-5*3600000,progressedAt:now-3*3600000,status:'play',phase:'assassin',players:7},
  fresh:{code:'FRESH',gid:'GAME0003',started:now-1800000,progressedAt:now-60000,status:'play',phase:'vote',players:6},
  old:{code:'OLDER',gid:'GAME0004',started:before.start+1000,status:'end',ended:before.start+61000,players:5},
};
const lobbies={
  lonely:{code:'ALONE',created:p.start+5000,updatedAt:p.start+6000,started:0,peak:1},
  pair:{code:'PAIRS',created:p.start+7000,updatedAt:p.start+8000,started:0,peak:2},
  crowd:{code:'CROWD',created:p.start+9000,updatedAt:p.start+9500,started:0,peak:8},
  waiting:{code:'WAITS',created:now-60000,updatedAt:now-30000,started:0,peak:3},
  own:{code:'OWNER',created:p.start+500,updatedAt:p.start+900,started:0,peak:1,internal:true},
};
const r=M.report(games,lobbies,p,now);
assert.equal(r.own,1,'owner-hosted game counted separately');assert.equal(r.started,2,'owner-hosted game excluded');
assert.deepEqual({...r.unfilled},{1:1,2:1,5:1},'recent and owner lobbies are not counted as unfilled; 5 means five or more');
assert.deepEqual({...r.stalled},{assassin:1},'only games idle for two hours count as stalled');
const past=M.report(games,lobbies,before,now);assert.equal(past.started,1);

const traffic={
  a1:{uid:'a',sid:'s1',day:'2026-11-23',firstAt:1,views:{home:1},clicks:{},events:{},source:'invite'},
  a2:{uid:'a',sid:'s2',day:'2026-11-25',views:{home:1},clicks:{},events:{},source:'direct'},
  a3:{uid:'a',sid:'s3',day:'2026-11-25',views:{home:2},clicks:{},events:{},source:'direct'},
  b1:{uid:'b',sid:'s4',day:'2026-11-24',firstAt:4,views:{guide:1},clicks:{},events:{},source:'search',language:'ja'},
};
const v=M.traffic(traffic,p);
assert.equal(v.browsers,2);assert.equal(v.returning,1,'two distinct days make a returning browser');assert.equal(v.sources.invite,1);assert.equal(v.languages.ja,1);

const errors={
  e1:{uid:'a',day:'2026-11-24',version:'56',kind:'script',screen:'small',count:2,updatedAt:10},
  e2:{uid:'b',day:'2026-11-25',version:'56',kind:'script',screen:'small',count:3,updatedAt:20},
  e3:{uid:'b',day:'2026-11-25',version:'55',kind:'promise',screen:'large',count:1,updatedAt:5},
  e4:{uid:'c',day:'2026-11-10',version:'56',kind:'script',screen:'small',count:9,updatedAt:1},
};
const e=M.errors(errors,p);
assert.equal(e.total,6,'records outside the period are ignored');
assert.equal(e.groups[0].count,5);assert.equal(e.groups[0].last,20);assert.equal(e.groups.length,2);
console.log('Insights: previous-period window, owner exclusion, unfilled lobbies, stalled phases, returning browsers and error groups.');

// --- Public reporter: invite source and page-error counts ---
const source=read('site/assets/js/traffic.js'),records=new Map();
const db={ref:key=>({async transaction(update){const next=update(records.get(key));if(next!==undefined)records.set(key,JSON.parse(JSON.stringify(next)));}})};
function boot({hash='',referrer='',filename='https://playavalonnow.com/assets/js/app.js'}={}){
  const handlers={},timers=[],win={};
  const document={currentScript:{src:'https://playavalonnow.com/assets/js/traffic.js?v=56'},documentElement:{lang:'en'},referrer,readyState:'complete',addEventListener(name,fn){handlers['doc:'+name]=fn;}};
  const ctx={window:{addEventListener(name,fn){handlers[name]=fn;}},document,location:{pathname:'/',hostname:'playavalonnow.com',origin:'https://playavalonnow.com',href:'https://playavalonnow.com/'+hash,hash,search:''},
    navigator:{doNotTrack:'0'},URL,URLSearchParams,Intl,Date,Number,Uint8Array,Object,Array,Math,JSON,Promise,crypto:{getRandomValues(b){b.fill(3);}},innerWidth:390,
    sessionStorage:{getItem:()=>null,setItem(){}},setTimeout(fn){timers.push(fn);return timers.length;},firebase:{database:{ServerValue:{TIMESTAMP:1}}}};
  Object.assign(win,ctx.window);vm.runInNewContext(source,ctx);
  return {ctx,handlers,filename,async drain(){while(timers.length)await timers.shift()();}};
}
const invited=boot({hash:'#ABCD'});invited.ctx.window.AvalonTraffic.bind(db,'guest');
for(let i=0;i<8;i++)invited.handlers.error({filename:'https://playavalonnow.com/assets/js/app.js'});
invited.handlers.error({filename:'chrome-extension://abc/inject.js'});
invited.handlers.unhandledrejection({});
await invited.drain();
const visit=[...records.entries()].find(([k])=>k.startsWith('monitor/traffic/guest_'))[1];
assert.equal(visit.source,'invite','a room-code hash marks an invite arrival');
const faults=[...records.entries()].filter(([k])=>k.startsWith('monitor/errors/guest_')).map(([k,v])=>v);
assert.equal(faults.length,1,'script errors share one daily record');
assert.equal(faults[0].count,5,'at most five errors per page load; extension errors ignored; budget spent before the rejection');
assert.equal(faults[0].version,'56');assert.equal(faults[0].kind,'script');assert.equal(faults[0].screen,'small');
assert.equal(faults[0].diagnostic,'home:app:0:0:other');
assert.deepEqual(Object.keys(faults[0]).sort(),['count','day','diagnostic','kind','screen','uid','updatedAt','version']);
const direct=boot({referrer:'https://playavalonnow.com/how-to-play/en/',hash:'#WXYZ'});direct.ctx.window.AvalonTraffic.bind(db,'nav');await direct.drain();
assert.equal([...records.entries()].find(([k])=>k.startsWith('monitor/traffic/nav_'))[1].source,'internal','same-site navigation stays internal');
console.log('Reporter: invite arrivals, bounded same-origin error counts and no error text.');

// --- Host reports: owner flag and latest phase ---
const data=new Map(),callbacks=[];
const hostDb={ref:path=>({async transaction(update){const next=update(data.get(path));if(next!==undefined)data.set(path,JSON.parse(JSON.stringify(next)));}})};
function host(marked){
  const store=new Map(marked?[['lwav.internal','1']]:[]);
  const ctx={window:{},firebase:{database:{ServerValue:{TIMESTAMP:777}}},setTimeout(fn){callbacks.push(fn);return callbacks.length;},Date,Map,JSON,Number,Object,String,Math,localStorage:{getItem:k=>store.get(k)??null}};
  vm.runInNewContext(read('site/assets/js/monitor.js'),ctx);return ctx.window.AvalonMonitor;
}
async function drain(){while(callbacks.length)await callbacks.shift()();}
const room=g=>({game:{host:'h',j:JSON.stringify(g)},seats:{}});
const base={host:'h',status:'play',gid:'PLAY1234',step:'PLAY1234:propose',phase:'propose',created:100,started:200,expires:99999,n:6};
const owner=host(true);owner.observe(hostDb,'OWNR',room(base),'h');await drain();
assert.equal(data.get('monitor/games/OWNR_PLAY1234').internal,true);assert.equal(data.get('monitor/rooms/OWNR').internal,true);
assert.equal(Object.values(Object.fromEntries([...data].filter(([k])=>k.startsWith('monitor/lobbies/OWNR'))))[0].internal,true);
const guest=host(false);guest.observe(hostDb,'GUES',room(base),'h');await drain();
assert.equal('internal' in data.get('monitor/games/GUES_PLAY1234'),false,'unmarked hosts send no flag');
guest.observe(hostDb,'GUES',room({...base,step:'PLAY1234:vote',phase:'vote'}),'h');await drain();
assert.equal(data.get('monitor/games/GUES_PLAY1234').phase,'vote','phase changes update the game summary');
console.log('Host reports: owner-hosted flag and latest public phase.');

// --- Rules for the new fields and the error counter ---
const rules=JSON.parse(read('firebase/database.rules.json')).rules.monitor;
function snapshot(value){return {exists:()=>value!==null&&value!==undefined,val:()=>value,child(path){return snapshot(path.split('/').reduce((x,k)=>x?.[k],value));},hasChildren:keys=>!!value&&keys.every(k=>k in value),isString:()=>typeof value==='string',isNumber:()=>typeof value==='number',isBoolean:()=>typeof value==='boolean'};}
const write=rules.errors.$id['.write'];
const allowed=(uid,id,next,old=null)=>vm.runInNewContext(write,{auth:uid?{uid}:null,$id:id,newData:snapshot(next),data:snapshot(old)});
const item={uid:'u1',day:'2026-11-29',version:'56',kind:'script',screen:'small',count:2,updatedAt:1};
const id='u1_2026-11-29_56_script_small';
assert.equal(allowed('u1',id,item),true);
assert.equal(allowed('u2',id,item),false,'cannot write another browser record');
assert.equal(allowed('u1','u1_2026-11-29_56_script_large',item),false,'key must match fields');
assert.equal(allowed('u1',id,{...item,count:6}),false,'new records start at five or fewer');
assert.equal(allowed('u1',id,{...item,count:7},item),true);assert.equal(allowed('u1',id,{...item,count:8},item),false,'at most five per update');
assert.equal(allowed('u1',id,{...item,count:2},item),false,'counts only grow');
assert.equal(allowed(null,id,item),false);
assert.equal(rules.errors.$id.$other['.validate'],false);
for(const k of ['rooms','games','lobbies'])assert.equal(rules[k][k==='rooms'?'$code':'$id'].internal['.validate'],'newData.isBoolean() && newData.val() === true');
assert.match(rules.traffic.$id.source['.validate'],/'invite'/);
assert.match(rules.errors['.read'],/monitorAccess\/owner/);
console.log('Rules: owner-only error reads, own-record bounded increments, owner flag and invite source.');
