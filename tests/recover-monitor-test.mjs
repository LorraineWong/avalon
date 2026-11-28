import assert from 'node:assert/strict';
import {recoverGameSummary} from '../scripts/recover-monitor-records.mjs';
const period={start:1000,end:9000,now:9000},g={status:'end',phase:'end',gid:'GAME1234',n:6,created:1000,started:2000,expires:10000,winner:'good',roles:{SECRET:'merlin'},nicks:{SECRET:'PRIVATE'},settings:{lady:true}};
const envelope=g=>({host:'PRIVATE',j:JSON.stringify(g)}),recovered=recoverGameSummary('ABCDE',envelope(g),period);
assert.equal(recovered.players,6);assert.equal(recovered.started,2000);assert.equal(recovered.ended,0,'expiry does not invent an end timestamp');assert.equal(recovered.version,'0');assert.equal(recovered.winner,'good');assert.equal(recovered.modules,'lady');assert.doesNotMatch(JSON.stringify(recovered),/SECRET|PRIVATE|merlin|country/);
assert.equal(recoverGameSummary('ABCDE',envelope({...g,ended:3000}),period).ended,3000);
for(const patch of [{status:'lobby'},{gid:'old'},{started:999},{started:10000},{n:0},{n:6.5},{expires:undefined},{created:3000}])assert.equal(recoverGameSummary('ABCDE',envelope({...g,...patch}),period),null);
assert.equal(recoverGameSummary('../bad',envelope(g),period),null);assert.equal(recoverGameSummary('ABCDE',{j:'invalid'},period),null);
console.log('Historical recovery: only surviving public games, original timestamps, no guessed end time or private fields.');
