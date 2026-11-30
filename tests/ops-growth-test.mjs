// Growth page calculations: new and returning players, cohorts, wait quantiles, visit journey and hour × country.
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const read=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8');
const c={window:{},Intl,Date,Object,Array,Number,Math,Set,Map,String};
vm.runInNewContext(read('site/assets/js/country-codes.js'),c);vm.runInNewContext(read('site/assets/js/admin-model.js'),c);
const M=c.window.AvalonAdminModel,DAY=86400000;
const now=Date.parse('2026-11-28T17:00:00+08:00'),p=M.range(7,now),before=M.previous(p);
assert.equal(M.quantile([1,2,3,4,5],.5),3);assert.equal(M.quantile([10,20],.75),17.5);assert.equal(M.quantile([],.5),null);

// Two games before the period and three inside it; one game was hosted from the owner's browser.
const g=(gid,started,extra={})=>({code:'ROOM1',gid,started,ended:started+600000,status:'end',players:5,...extra});
const games={a:g('PREV0001',before.start+3600000),b:g('GAME0001',p.start+3600000),c:g('GAME0002',p.start+DAY+3600000),d:g('GAME0003',p.start+3*DAY+3600000),own:g('OWNS0001',p.start+3600000,{internal:true})};
const seat=(gid,uid,started,country='MY')=>({code:'ROOM1',gid,uid,started,country,updatedAt:started});
const participants={
  1:seat('PREV0001','old',games.a.started),2:seat('PREV0001','gone',games.a.started),
  3:seat('GAME0001','old',games.b.started),4:seat('GAME0001','new1',games.b.started,'SG'),5:seat('GAME0001','new2',games.b.started,'ZZ'),
  6:seat('GAME0002','new1',games.c.started,'SG'),7:seat('GAME0003','new2',games.d.started),8:seat('OWNS0001','me',games.own.started)};
const crowd=M.players(games,participants,p,now);
assert.equal(crowd.current,3,'old, new1 and new2 played this period; the owner-hosted game is excluded');
assert.equal(crowd.newcomers,2);assert.equal(crowd.earlier,2);assert.equal(crowd.returned,1,'one of two earlier players came back');
const first=crowd.cohorts.find(r=>r.day===M.day(games.b.started));
assert.equal(first.size,2);assert.equal(first.d1,1,'new1 played the next day');assert.equal(first.d3,2,'new2 played on day three');assert.equal(first.d7,null,'seven days have not passed');
assert.equal(crowd.cohorts.at(-1).d1,null,'today is never a complete next day');

// Wait quantiles use first lobbies only; rematch lobbies are already full.
const lobbies={x:{code:'A',created:p.start,readyAt:p.start+60000,started:p.start+120000},y:{code:'B',created:p.start,readyAt:p.start+180000,started:p.start+240000},z:{code:'A',created:p.start+DAY,readyAt:p.start+DAY+1,started:p.start+DAY+2,previousGid:'GAME0001'}};
const r=M.report(games,lobbies,p,now,participants);
assert.equal(r.waits.ready.n,2);assert.equal(r.waits.ready.p50,2);assert.equal(r.waits.start.p90,3.8);

// Visit journey: each step counted once per session, including invite arrivals that skip the tabs.
const visit=(sid,source,events,clicks={})=>({uid:sid,sid,day:M.day(p.start),firstAt:p.start,source,views:{home:1},clicks,events});
const traffic={a:visit('s1','direct',{room_created:1,game_started:1,game_completed:2,rematch:1},{create_tab:1}),b:visit('s2','invite',{room_joined:1,game_started:1}),c:visit('s3','search',{},{join_tab:1}),d:visit('s4','search',{})};
const v=M.traffic(traffic,p);
assert.deepEqual([...v.journey],[4,3,2,2,1,1]);
assert.equal(v.sourceSeated.invite,1);assert.equal(v.sourceStarted.direct,1);assert.equal(v.sourceCompleted.direct,1);assert.equal(v.sourceCompleted.invite,undefined);

// Hour × country: reported seats by country, missing seats as unknown.
const heat=M.hourCountry([games.b],participants),hour=Number(new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kuala_Lumpur',hour:'2-digit',hourCycle:'h23'}).format(games.b.started));
assert.equal(heat.MY[hour],1);assert.equal(heat.SG[hour],1);assert.equal(heat.ZZ[hour],3,'one reported unknown plus two unreported seats');
console.log('Growth: new and returning players, cohorts, wait quantiles, visit journey and hour × country.');
