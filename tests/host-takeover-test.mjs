// A seated player may take over as host only between games and only after the host has been away.
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { readGameSource } from './helpers/site.mjs';

const rules=JSON.parse(readFileSync(new URL('../firebase/database.rules.json',import.meta.url),'utf8'));
const write=rules.rules.rooms.$code.game['.write'];
for(const part of [
  "data.child('host').val() === auth.uid",
  "newData.child('host').val() === auth.uid",
  "root.child('rooms/' + $code + '/seats/' + auth.uid).exists()",
  "!root.child('rooms/' + $code + '/online/' + data.child('host').val()).exists()",
  "!data.child('j').val().contains('\"status\":\"play\"')"
]) assert.ok(write.includes(part),'game write rule keeps: '+part);
// The status test relies on JSON.stringify's compact output; player text cannot contain an unescaped quote.
assert.ok(JSON.stringify({status:'play'}).includes('"status":"play"'));
assert.ok(!JSON.stringify({nick:'"status":"play"'}).includes('"status":"play"'),'a nickname cannot fake the status');

const source=readGameSource(),start=source.indexOf('const HOST_AWAY_MS'),end=source.indexOf('async function takeHost');
assert.ok(start>0&&end>start,'host takeover helpers exist');
const ctx={S:null,ME:{pid:'me'},online:new Set(),connected:true,host:false,now:1e6};
ctx.Net={connected:()=>ctx.connected,isOnline:pid=>ctx.online.has(pid)};
ctx.isHost=()=>ctx.host;ctx.Date={now:()=>ctx.now};ctx.t=(k,a)=>k+':'+a;ctx.esc=x=>x;ctx.nickOf=x=>x;
vm.createContext(ctx);vm.runInContext(source.slice(start,end)+';globalThis.hostAway=hostAway;globalThis.hostAwayBanner=hostAwayBanner;',ctx);
const room=status=>{ctx.S={game:{status,host:'h'},seats:{me:{},h:{}},watch:false,joinedAt:0,ui:{}};return ctx.S.game;};

let g=room('end');
assert.equal(ctx.hostAway(g),false,'not immediately: the host may just be reconnecting');
ctx.now+=29000;assert.equal(ctx.hostAway(g),false);
ctx.now+=2000;assert.equal(ctx.hostAway(g),true,'offer after 30 seconds away');
ctx.ic=()=>'';assert.match(ctx.hostAwayBanner(g),/data-a="takeHost"/);
ctx.online.add('h');assert.equal(ctx.hostAway(g),false,'host came back');assert.equal(ctx.S.ui.hostAwayAt,0,'away timer resets');
ctx.online.delete('h');

g=room('lobby');ctx.hostAway(g);ctx.now+=31000;assert.equal(ctx.hostAway(g),true,'lobby too');
g=room('play');ctx.hostAway(g);ctx.now+=31000;assert.equal(ctx.hostAway(g),false,'never during a game: the host holds the secrets');
g=room('end');ctx.S.watch=true;ctx.hostAway(g);ctx.now+=31000;assert.equal(ctx.hostAway(g),false,'spectators cannot take over');
g=room('end');delete ctx.S.seats.me;ctx.hostAway(g);ctx.now+=31000;assert.equal(ctx.hostAway(g),false,'only seated players');
g=room('end');ctx.connected=false;ctx.hostAway(g);ctx.now+=31000;assert.equal(ctx.hostAway(g),false,'not while this player is offline');
ctx.connected=true;
g=room('end');ctx.S.joinedAt=ctx.now-10000;ctx.hostAway(g);assert.equal(ctx.hostAway(g),false,'wait for presence after entering');
g=room('end');ctx.host=true;ctx.hostAway(g);ctx.now+=31000;assert.equal(ctx.hostAway(g),false,'the host never sees it');

const base=readFileSync(new URL('../site/language/game-base.js',import.meta.url),'utf8'),locales=readFileSync(new URL('../site/language/locales.js',import.meta.url),'utf8');
for(const key of ['hostAwayTakeover','takeHost','hostTakenOver','hostAwayTitle','seatClaimWaitingTitle','seatClaimAskTitle','seatClaimTitle','seatClaimAsk','seatMoved']){
  assert.equal((base.match(new RegExp('\\b'+key+":'",'g'))||[]).length,2,key+' in zh and en');
  assert.equal((locales.match(new RegExp('"'+key+'":','g'))||[]).length,7,key+' in the other seven languages');
}
console.log('host takeover ok');
