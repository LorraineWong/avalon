import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {validateMonitorPath} from '../scripts/monitor-route.mjs';
const c={window:{},Intl,Date,Object,Array,Number,Math,Set,URL};vm.runInNewContext(readFileSync(new URL('../site/assets/js/admin-model.js',import.meta.url),'utf8'),c);
const {range,day,report}=c.window.AvalonAdminModel;
const now=Date.parse('2026-11-28T17:00:00+08:00'),p=range(7,now);
assert.equal(day(p.start),'2026-11-22');assert.equal(day(Date.parse('2026-11-27T16:00:00Z')),'2026-11-28');
const games={a:{code:'ABCDE',gid:'GAME0001',started:p.start+1000,ended:p.start+601000,status:'end',winner:'good',players:5,modules:'lady',version:'46'},b:{code:'ABCDE',gid:'GAME0002',started:p.start+1000,ended:p.start+1801000,status:'end',winner:'evil',players:7,modules:'lady',version:'46'},c:{code:'FGHIJ',gid:'GAME0003',started:now-1000,status:'play',ended:0,players:7},old:{started:p.start-1,status:'end',winner:'good'}};
const lobbies={a:{code:'ABCDE',created:p.start+1,readyAt:p.start+500,started:p.start+1000,ended:p.start+601000},b:{code:'ABCDE',created:p.start+2,readyAt:p.start+500,started:p.start+1000,ended:p.start+1801000,previousGid:'GAME0001'},waiting:{code:'FGHIJ',created:now-1000,readyAt:0,started:0,ended:0}};
const r=report(games,lobbies,p);
assert.ok(Math.abs(r.waitMedian-(999+998)/2/60000)<1e-12);
assert.equal(r.started,3);assert.equal(r.done,2);assert.equal(r.median,20);assert.equal(r.rematches,1);
assert.deepEqual(Array.from(r.funnel),[3,2,2,2]);assert.equal(r.modules.lady.good,1);assert.equal(r.modules.lady.done,2);
assert.equal(r.days.reduce((n,d)=>n+d.starts,0),3);assert.equal(r.hours.reduce((n,v)=>n+v,0),3);
assert.equal(r.unlinked,3,'fixture lobbies carry no game id');assert.equal(r.untimed,0);
const linked=report({x:{code:'KLMNO',gid:'GAME0009',started:p.start+5000,ended:0,status:'end',winner:'good',players:6,version:'0'},y:{code:'KLMNO',gid:'GAME0010',started:p.start+9000,ended:p.start+609000,status:'end',players:5,version:'56'}},{l:{code:'KLMNO',created:p.start-86400000,gid:'GAME0010',started:p.start+9000,ended:p.start+609000}},p);
assert.equal(linked.unlinked,1,'a lobby created before the period still links its game');assert.equal(linked.recovered,1);assert.equal(linked.untimed,1);assert.equal(linked.median,10);
assert.equal(report({}, {},p).median,null);assert.equal(report({}, {},p).completion,null);
for(const bad of ['admin','../private','a/b','a'.repeat(65),'A'.repeat(24),'x'.repeat(32),'ops-'+'a'.repeat(61)])assert.throws(()=>validateMonitorPath(bad));
assert.equal(validateMonitorPath('ops-'+'a'.repeat(32)),'ops-'+'a'.repeat(32));
console.log('Reporting: Malaysia day boundaries, cohorts, missing durations, median, rematch linkage, sample denominators and safe private path.');

const hostile=report({a:{...games.a,modules:'__proto__,constructor,lady,lady,unknown',version:'__proto__'}},{},p);
assert.deepEqual(Object.keys(hostile.modules),['lady']);assert.equal(hostile.modules.lady.games,1);assert.equal(hostile.versions.__proto__,1);assert.equal(({}).games,undefined);

// Rejected proposals: the fifth rejection ends the game with no later proposal to reveal it.
{
  const {rejections}=c.window.AvalonAdminModel;let at=0;
  const seq=steps=>{at=0;return steps.map(([phase,quest,attempt])=>({phase,quest,attempt,at:at+=60000}));};
  const total=m=>[...m.values()].reduce((n,q)=>n+q.rejected,0);
  const fiveOut=seq([['propose',0,1],['vote',0,1],['quest',0,1],['propose',1,1],['vote',1,1],['propose',1,2],['vote',1,2],['quest',1,2],
    ['propose',2,1],['vote',2,1],['propose',2,2],['vote',2,2],['propose',2,3],['vote',2,3],['propose',2,4],['vote',2,4],['propose',2,5],['vote',2,5],['end',2,5]]);
  const r=rejections(fiveOut);
  assert.equal(r.get(1).rejected,1);assert.equal(r.get(2).rejected,5,'the closing fifth vote is a rejection');assert.equal(r.get(2).fifth,true);assert.equal(total(r),6);
  assert.equal(rejections(fiveOut.slice(0,-1)).get(2).rejected,4,'a fifth vote still open is not yet rejected');
  assert.equal(rejections(fiveOut.slice(0,-1),true).get(2).rejected,5,'a missing end event falls back to the game status');
  const approvedFifth=seq([['propose',0,1],['vote',0,1],['propose',0,2],['vote',0,2],['propose',0,3],['vote',0,3],['propose',0,4],['vote',0,4],['propose',0,5],['vote',0,5],['quest',0,5],['propose',1,1],['vote',1,1],['quest',1,1],['assassin',2,1],['end',2,1]]);
  assert.equal(total(rejections(approvedFifth)),4,'an approved fifth proposal is not rejected');
  const ladyBefore=seq([['quest',1,1],['lady',2,1],['propose',2,1],['vote',2,1],['propose',2,2],['vote',2,2],['propose',2,3],['vote',2,3],['propose',2,4],['vote',2,4],['propose',2,5],['vote',2,5],['end',2,5]]);
  assert.equal(rejections(ladyBefore).get(2).rejected,5,'the Lady of the Lake before the proposals does not count as playing the quest');
}

// Tables sharing anonymous players: counts per other table and players seen elsewhere.
{
  const {sharedPlayers}=c.window.AvalonAdminModel;
  const tables=[{key:'A_1',code:'AAAAA',first:1,uids:['p1','p2','p3','p4','p5']},{key:'B_2',code:'BBBBB',first:2,uids:['p1','p2','p3','p4','p9']},
    {key:'C_3',code:'CCCCC',first:3,uids:['p5','p9','q1']},{key:'D_4',code:'DDDDD',first:4,uids:[]},{key:'A_5',code:'AAAAA',first:5,uids:['p1','p1']}];
  const r=sharedPlayers(tables),a=r.get('A_1');
  assert.deepEqual([...a.tables.map(t=>t.code+':'+t.count)],['BBBBB:4','CCCCC:1','AAAAA:1'],'most shared first, then earlier tables; a reused room code is another table');
  assert.equal(a.players,5,'every player of A was seen elsewhere');
  assert.equal(r.get('B_2').players,5);assert.deepEqual([...r.get('C_3').tables.map(t=>t.code+':'+t.count)],['AAAAA:1','BBBBB:1']);
  assert.equal(r.get('C_3').players,2,'the newcomer q1 is not counted');
  assert.deepEqual([...r.get('D_4').tables],[]);assert.equal(r.get('D_4').players,0,'unreported seats never match');
  assert.equal(r.get('A_5').players,1,'a repeated ID counts once');
  assert.equal(sharedPlayers([]).size,0);
}

{
  const M=c.window.AvalonAdminModel;
  assert.equal(M.watchUrl('EK76B','https://www.playavalonnow.com'),'https://playavalonnow.com/?watch=1#EK76B','other hosts on the domain link to the public game');
  assert.equal(M.watchUrl('EK76B','https://playavalonnow.com'),'https://playavalonnow.com/?watch=1#EK76B');
  assert.equal(M.watchUrl('EK76B','http://localhost:4173'),'http://localhost:4173/?watch=1#EK76B','local preview stays local');
  assert.equal(M.watchUrl('EK76B','https://evilplayavalonnow.com'),'https://evilplayavalonnow.com/?watch=1#EK76B','only real subdomains map to the public site');
}
