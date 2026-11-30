// Lobby expiry tiers: 6 hours while only the host has been seated, 24 hours once anyone
// else joined or after a rematch, 72 hours for a game in progress, 24 hours after the end.
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readGameSource} from './helpers/site.mjs';
const source=readGameSource(),H=3600000;
const section=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a)));
assert.match(source,/const LOBBY_SOLO_TTL_MS = 6 \* 60 \* 60 \* 1000;/);
assert.match(source,/const LOBBY_TTL_MS = 24 \* 60 \* 60 \* 1000;/);
assert.match(source,/created:Date\.now\(\),expires:Date\.now\(\)\+LOBBY_SOLO_TTL_MS/,'a new room starts on the six-hour tier');
assert.match(section('async function playAgain(){','async function transferHost'),/expires:Date\.now\(\)\+LOBBY_TTL_MS,joined:1/,'a rematch lobby keeps 24 hours');
assert.match(section('async function startGame','async function playAgain(){'),/expires:Date\.now\(\)\+ROOM_TTL_MS/,'a started game keeps 72 hours');
assert.match(source,/expires:Date\.now\(\)\+END_TTL_MS/,'a finished game keeps 24 hours');

function run(game,seats,{host='host',connected=true}={}){
  const writes=[];let version=1;
  const c={Date,Math,Number,Object,LOBBY_SOLO_TTL_MS:6*H,LOBBY_TTL_MS:24*H,LOBBY_REFRESH_MS:15*60000,ME:{pid:'host'},
    S:{game,seats},isHost:()=>game.host===host,
    Net:{loaded:true,connected:()=>connected,ver:()=>version,pub:async(key,value)=>{writes.push([key,value]);version++;return true;}}};
  vm.createContext(c);vm.runInContext(section('let lobbyExpiryAt=0;','/* ================= Host engine'),c);
  return {c,writes};
}
const now=Date.now();
{ // A host alone, returning after two hours: the marker slides forward to six hours from now.
  const {c,writes}=run({host:'host',status:'lobby',expires:now+4*H},{host:{}});await c.lobbyExpiry();
  assert.equal(writes.length,1);assert.ok(Math.abs(writes[0][1].expires-(now+6*H))<5000);assert.equal(writes[0][1].joined,0);
  await c.lobbyExpiry();assert.equal(writes.length,1,'at most one rewrite a minute');
}
{ // Fresh enough: no write.
  const {c,writes}=run({host:'host',status:'lobby',expires:now+6*H-60000},{host:{}});await c.lobbyExpiry();assert.equal(writes.length,0);
}
{ // A second player sits down: the lobby moves to 24 hours and remembers it was joined.
  const {c,writes}=run({host:'host',status:'lobby',expires:now+6*H},{host:{},guest:{}});await c.lobbyExpiry();
  assert.equal(writes.length,1);assert.ok(Math.abs(writes[0][1].expires-(now+24*H))<5000);assert.equal(writes[0][1].joined,1);
}
{ // The guest left again: a joined lobby keeps its 24-hour tier.
  const {c,writes}=run({host:'host',status:'lobby',joined:1,expires:now+24*H-60000},{host:{}});await c.lobbyExpiry();assert.equal(writes.length,0);
}
{ // An old 72-hour lobby with only the host is brought down to the six-hour tier.
  const {c,writes}=run({host:'host',status:'lobby',expires:now+70*H},{host:{}});await c.lobbyExpiry();assert.ok(Math.abs(writes[0][1].expires-(now+6*H))<5000);
}
for(const [label,game,opts] of [['games in progress are left alone',{host:'host',status:'play',expires:now+H},{}],['only the host writes',{host:'other',status:'lobby',expires:now+H},{}],['offline hosts wait',{host:'host',status:'lobby',expires:now+H},{connected:false}]]){
  const {c,writes}=run(game,{host:{}},opts);await c.lobbyExpiry();assert.equal(writes.length,0,label);
}
console.log('Lobby expiry: six-hour solo lobbies, 24-hour joined and rematch lobbies, sliding refresh, host-only writes.');
