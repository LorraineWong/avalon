// v66 operations views: games grouped into tables by room, the per-room funnel,
// players vs seats, browsers that rotate anonymous identity in one tab, create/join
// paths, rule-set grouping and nine-language parity for the dashboard copy.
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const c={window:{},Intl,Date,Object,Array,Number,Math,Set,Map,String};
for(const name of ['country-codes','admin-model'])vm.runInNewContext(read('site/assets/js/'+name+'.js'),c);
const M=c.window.AvalonAdminModel,now=Date.parse('2026-11-30T20:00:00+08:00'),p=M.range(7,now),MIN=60000;

// One room, three back-to-back games (two rematches); one recovered game in another room.
const room=Date.parse('2026-11-30T00:21:00+08:00');
const game=(gid,start,length,winner,extra={})=>({code:'Z4YMY',gid,created:room,started:room+start*MIN,ended:room+(start+length)*MIN,status:'end',winner,players:5,modules:'morgana,merlin,percival',version:'66',quest:2,...extra});
const games={
  a:game('GAMEAAAA',5,19,'good'),b:game('GAMEBBBB',28,17,'good'),c:game('GAMECCCC',49,16,'evil'),
  old:{code:'PP8PP',gid:'GAMEOLD1',created:room-86400000,started:room-80000000,ended:0,status:'end',winner:'good',players:6,modules:'merlin,percival,morgana',version:'0'},
  mine:{code:'OWNER',gid:'GAMEMINE',created:room,started:room+MIN,ended:room+9*MIN,status:'end',winner:'evil',players:5,internal:true},
};
const seat=(gid,uid,country)=>({code:'Z4YMY',gid,uid,country,started:1,updatedAt:1});
const participants={};
for(const gid of ['GAMEAAAA','GAMEBBBB','GAMECCCC'])for(const [i,uid] of ['p1','p2','p3','p4','p5'].entries())participants[gid+uid]=seat(gid,uid,i===4&&gid==='GAMEAAAA'?'ZZ':'MY');
participants.old={code:'PP8PP',gid:'GAMEOLD1',uid:'p9',country:'MY',started:1,updatedAt:1};
const lobby=(code,created,extra={})=>({code,created,updatedAt:created+MIN,readyAt:0,started:0,ended:0,peak:1,...extra});
const lobbies={
  z1:lobby('Z4YMY',room,{readyAt:room+2*MIN,started:room+5*MIN,ended:room+24*MIN,peak:5,gid:'GAMEAAAA'}),
  z2:lobby('Z4YMY',room+26*MIN,{readyAt:room+27*MIN,started:room+28*MIN,ended:room+45*MIN,peak:5,gid:'GAMEBBBB',previousGid:'GAMEAAAA'}),
  z3:lobby('Z4YMY',room+47*MIN,{readyAt:room+48*MIN,started:room+49*MIN,ended:room+65*MIN,peak:5,gid:'GAMECCCC',previousGid:'GAMEBBBB'}),
  z4:lobby('Z4YMY',room+70*MIN,{peak:5,previousGid:'GAMECCCC'}),
  lone1:lobby('ALONE',room-3600000),lone2:lobby('EMPTY',room-7200000,{peak:0}),
  pair:lobby('PAIRS',room-9000000,{peak:3}),
  own:lobby('OWNER',room,{internal:true}),
};
const r=M.report(games,lobbies,p,now,participants);
assert.equal(r.tables.length,2,'rematches share one table; the recovered game is its own table');
const z=r.tables.find(t=>t.code==='Z4YMY');
assert.equal(z.games.length,3);assert.equal(z.done,3);assert.equal(z.good,2);assert.equal(z.evil,1);
assert.equal(z.people,5,'five distinct players across three games');assert.equal(z.seats,15);
assert.equal(z.countries.MY,5,'a later known country replaces an unknown one for the same player');
assert.equal(z.play,52);assert.ok(Math.abs(z.avg-52/3)<1e-9);assert.deepEqual([...z.gaps],[4,4]);assert.equal(z.gapMedian,4);
assert.deepEqual([...z.combos],['merlin,percival,morgana'],'module order does not split a rule set');
const old=r.tables.find(t=>t.code==='PP8PP');
assert.equal(old.people,6);assert.equal(old.known,1);assert.equal(old.countries.ZZ,5,'unreported seats stay unknown');assert.equal(old.timed,0);assert.equal(old.recovered,true);
assert.equal(r.played,2);assert.equal(r.perTable,2);assert.equal(r.mostGames,3);
assert.equal(r.people,11,'five + one reported + five unreported');assert.equal(r.seats,21);
assert.equal(r.own,1,'owner-hosted game excluded from tables');
assert.deepEqual([...r.rooms],[4,2,1,1,1,1],'rooms: created, joined, five seated, started, finished, rematched — each room once');
assert.equal(r.combos['merlin,percival,morgana'].games,4);assert.equal(r.combos['merlin,percival,morgana'].good,3);
assert.equal(r.days.reduce((n,d)=>n+d.tables,0),2,'each played table counts once, on the day of its first game');assert.equal(r.days.find(d=>d.day==='2026-11-30').tables,1);
console.log('Tables: rematches grouped by room, distinct players, unknown seats, breaks, rule sets and per-room funnel.');

// One tab whose anonymous identity rotated is one browser and one visit.
const day='2026-11-30',visit=(uid,sid,clicks={},events={},source='direct',firstAt=1)=>({uid,sid,day,firstAt,source,views:{home:1},clicks,events});
const traffic={
  t1:visit('anonA','tab1',{join_tab:1,join_submit:3}),t2:visit('anonB','tab1',{},{room_joined:1},'direct',2),
  t3:visit('anonC','tab2',{create_tab:1,create_submit:1},{room_created:1,invite_shared:1}),
  t4:visit('anonD','tab3',{},{room_joined:1},'invite'),t5:visit('anonE','tab4',{join_tab:1},{},'invite'),
};
const v=M.traffic(traffic,p);
assert.equal(v.sessions,4,'a tab session counts once even if its anonymous id rotated');
assert.equal(v.browsers,4);assert.equal(v.seated,3);
assert.deepEqual([...v.joinFlow],[2,1,2],'invite arrivals can join without the first two steps');
assert.deepEqual([...v.createFlow],[1,1,1]);
assert.equal(v.joinTries,3);assert.equal(v.joinTried,1);assert.equal(v.joinTriedOk,1);
assert.equal(v.sourceJoined.invite,1);assert.equal(v.sourceJoined.direct,1);
assert.equal(v.days.find(d=>d.day===day).sessions,4);
console.log('Traffic: rotated identities merged, seated visits, create/join paths and per-source joins.');

// Every language carries every dashboard label.
const copy={window:{}};vm.runInNewContext(read('site/assets/js/admin-copy.js'),copy);
const languages=Object.entries(copy.window.AvalonAdminCopy),keys=Object.keys(copy.window.AvalonAdminCopy.en).sort().join();
assert.deepEqual(languages.map(([id])=>id).sort(),['en','zh'],'dashboard is maintained in English and Chinese only');
for(const [lang,values] of languages){assert.equal(Object.keys(values).sort().join(),keys,lang+' copy keys');for(const [k,text] of Object.entries(values))assert.ok(String(text).trim(),lang+'.'+k+' is empty');}
const used=[...read('site/pages/admin/index.html').matchAll(/data-copy="([A-Za-z_]+)"/g)].map(m=>m[1]);
for(const key of used)assert.ok(key in copy.window.AvalonAdminCopy.en,'missing copy '+key);
console.log('Dashboard copy: English and Chinese share every key.');

// Reporting days can follow the viewer's zone; Malaysia stays the default and the visit records' home.
assert.equal(M.zone(),'Asia/Kuala_Lumpur');assert.equal(M.utcLabel(now),'UTC+8');
M.setZone('America/New_York');
const ny=M.between('2026-03-07','2026-03-09',Date.parse('2026-03-20T00:00:00Z'));
assert.equal(ny.start,Date.parse('2026-03-07T05:00:00Z'),'New York midnight before daylight saving');
assert.equal(ny.end,Date.parse('2026-03-10T04:00:00Z')-1,'the period ends at the next local midnight after the switch');
assert.equal(ny.days,3);assert.equal(M.utcLabel(Date.parse('2026-07-01T00:00:00Z')),'UTC-4');
const nyRange=M.range(7,Date.parse('2026-03-10T12:00:00Z'));assert.equal(M.day(nyRange.start),'2026-03-04');
const nyReport=M.report({},{},M.range(3,Date.parse('2026-03-09T12:00:00Z')));assert.deepEqual(nyReport.days.map(d=>d.day),['2026-03-07','2026-03-08','2026-03-09'],'a 23-hour day is still one day');
const lateVisit={uid:'x',sid:'late',day:'2026-11-30',firstAt:Date.parse('2026-11-30T00:30:00+08:00'),views:{home:1},clicks:{},events:{}};
assert.equal(M.visitDay(lateVisit),'2026-11-29','a Malaysia after-midnight visit belongs to the previous New York day');
assert.equal(M.traffic({lateVisit},M.between('2026-11-29','2026-11-29',Date.parse('2026-12-01T00:00:00Z'))).views,1);
M.setZone('Not/AZone');assert.equal(M.zone(),'Asia/Kuala_Lumpur','an unknown zone falls back to Malaysia');
assert.equal(M.visitDay(lateVisit),'2026-11-30');
M.setZone('Asia/Kolkata');assert.equal(M.utcLabel(now),'UTC+5:30');M.setZone(M.home);
console.log('Time zones: viewer zone days, daylight saving, half-hour offsets, visit re-bucketing and fallback.');
