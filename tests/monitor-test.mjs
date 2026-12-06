import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const callbacks=[],data=new Map();let writes=0,deny=false;
const stamp=12345678;
const db={ref:path=>({async transaction(update){if(deny)throw Error('denied');const next=update(data.get(path));if(next!==undefined){writes++;data.set(path,JSON.parse(JSON.stringify(next)));}}})};
const context={window:{},firebase:{database:{ServerValue:{TIMESTAMP:stamp}}},setTimeout(fn){callbacks.push(fn);return callbacks.length;},Date,Map,JSON,Number,Object,String,Math};
vm.runInNewContext(read('site/assets/js/monitor.js'),context);
const {observe,summary,health}=context.window.AvalonMonitor;
async function drain(){let count=0;while(callbacks.length){if(++count>30)throw Error('timer loop');await callbacks.shift()();}}
const game={host:'host',status:'play',gid:'GAME1234',step:'GAME1234:vote',phase:'vote',created:100,started:200,expires:99999,n:7,roles:{private:'merlin'},nicks:{private:'SECRET'}};
const room=g=>({game:{host:'host',j:JSON.stringify(g)},seats:{private:{j:'SECRET'}},sec:{master:{j:'SECRET'}}});
const report=summary('ABCDE',room(game));
assert.doesNotMatch(JSON.stringify(report),/SECRET|merlin|host|private/);
assert.equal(summary('../bad',room(game)),null);
// Resolved quests only, in order, with public fail-card counts; team seats and the unresolved quest stay out.
const played=summary('ABCDE',room({...game,quests:[{r:'S',fails:0,team:['private']},{r:'F',fails:2,team:['private']},{r:'F',fails:12},{size:3},{r:'S'}]}));
assert.equal(played.results,'SFF');assert.equal(played.fails,'029','fail counts are clamped to one digit');
assert.doesNotMatch(JSON.stringify(played),/private|team/);
assert.equal('results' in summary('ABCDE',room({...game,quests:[{size:2}]})),false,'no field before the first result');
assert.equal('results' in summary('ABCDE',room({...game,quests:'bad'})),false);
observe(db,'ABCDE',room(game),'guest');assert.equal(callbacks.length,0,'only host reports');
observe(db,'ABCDE',room(game),'host');await drain();
assert.equal(data.get('monitor/games/ABCDE_GAME1234').status,'play');
const initialWrites=writes;assert.ok(initialWrites>=4);
observe(db,'ABCDE',room(game),'host');await drain();assert.equal(writes,initialWrites,'unchanged snapshots deduplicated');
const ended={...game,status:'end',phase:'end',step:'GAME1234:end',ended:500,winner:'good'};
observe(db,'ABCDE',room(ended),'host');await drain();
assert.equal(data.get('monitor/games/ABCDE_GAME1234').ended,500);
observe(db,'ABCDE',room({...game,gid:'NEXT1234',step:'NEXT1234:vote',started:600}),'host');await drain();
assert.equal(data.get('monitor/games/ABCDE_GAME1234').status,'end','rematch preserves prior result');
assert.equal(data.get('monitor/games/ABCDE_NEXT1234').status,'play');
deny=true;observe(db,'ABCDE',room({...game,step:'next'}),'host');await assert.doesNotReject(drain());
// A rapid rematch must not overwrite a queued completed-game report.
deny=false;
observe(db,'ABCDE',room({...ended,gid:'FAST1234',step:'FAST1234:end',started:700}),'host');
observe(db,'ABCDE',room({...game,status:'lobby',gid:'',step:'lobby',started:0}),'host');
await drain();
assert.equal(data.get('monitor/games/ABCDE_FAST1234').status,'end');
assert.equal(data.get('monitor/games/ABCDE_FAST1234').ended,stamp,'an end time before the start falls back to server time');
await drain();
assert.equal(data.get('monitor/rooms/ABCDE').status,'lobby');
assert.ok(data.has('monitor/timeline/ABCDE/GAME1234/GAME1234-vote'));
health(db,'ABCDE',game,'host','write');health(db,'ABCDE',game,'host','write');health(db,'ABCDE',game,'guest','write');await drain();
assert.equal(data.get('monitor/health/ABCDE').write,2);
assert.doesNotMatch(JSON.stringify([...data.values()]),/SECRET|merlin/);
const config={window:{}};vm.runInNewContext(read('site/config/admin.js'),config);
const original=read('site/assets/js/app.js').match(/const FIREBASE_CONFIG = .*?\|\| (\{[\s\S]*?\n\});/)[1];
assert.deepEqual(JSON.parse(JSON.stringify(config.window.AvalonAdminFirebase)),JSON.parse(vm.runInNewContext('JSON.stringify('+original+')')));
const publicConfig={window:{}};vm.runInNewContext(read('site/config/firebase.js'),publicConfig);
assert.deepEqual(JSON.parse(JSON.stringify(publicConfig.window.AvalonFirebase)),JSON.parse(JSON.stringify(config.window.AvalonAdminFirebase)));
console.log('Monitor: host-only reports, privacy allowlist, deduplication, completion/rematch history and failure isolation.');

// A failed final snapshot is retried even if no further room event arrives.
deny=true;observe(db,'RETRY',room({...game,gid:'LAST1234'}),'host');await callbacks.shift()();
deny=false;await drain();assert.equal(data.get('monitor/games/RETRY_LAST1234').status,'play');
// Losing host ownership drops stale retry work rather than retrying forever.
deny=true;observe(db,'STALE',room({...game,gid:'LOST1234'}),'host');await callbacks.shift()();
observe(db,'STALE',{game:{host:'successor',j:JSON.stringify(game)}},'host');deny=false;await drain();assert.equal(data.has('monitor/rooms/STALE'),false);

// A reload restores only public summaries, after observing the same current host.
const saved=new Map();
function reporter(){
 const queue=[],events={};
 const c={window:{addEventListener:(name,fn)=>events[name]=fn},firebase:{database:{ServerValue:{TIMESTAMP:stamp}}},sessionStorage:{getItem:key=>saved.get(key)||null,setItem:(key,value)=>saved.set(key,value)},setTimeout(fn){queue.push(fn);return queue.length;},Date,Map,JSON,Number,Object,String,Math};
 vm.runInNewContext(read('site/assets/js/monitor.js'),c);
 return {api:c.window.AvalonMonitor,events,queue,async drain(){let n=0;while(queue.length){assert.ok(++n<40);await queue.shift()();}}};
}
const recoveryGame={...ended,gid:'SAVE1234',created:Date.now()-60000,started:Date.now()-30000,ended:Date.now()-1000,expires:Date.now()+86400000};
const firstReporter=reporter();deny=true;firstReporter.api.observe(db,'SAVED',room(recoveryGame),'host');await firstReporter.drain();
assert.doesNotMatch([...saved.values()].join(''),/SECRET|merlin|nicks|roles|sec/,'outbox stores only public summary fields');
const reloaded=reporter();deny=false;
reloaded.api.observe(db,'SAVED',room({...recoveryGame,status:'lobby',gid:'',started:0,ended:0}),'host');await reloaded.drain();
assert.equal(data.get('monitor/games/SAVED_SAVE1234').status,'end','completed summary survives reload and rapid rematch');
assert.equal(JSON.parse(saved.get('lwav.monitor.outbox')).length,0,'acknowledged summaries removed');
const oldOwner=reporter();deny=true;oldOwner.api.observe(db,'GIVEN',room({...recoveryGame,gid:'GIVE1234'}),'host');await oldOwner.drain();
const successor=reporter();deny=false;successor.api.observe(db,'GIVEN',{...room(recoveryGame),game:{host:'newhost',j:JSON.stringify(recoveryGame)}},'host');await successor.drain();
assert.equal(data.has('monitor/games/GIVEN_GIVE1234'),false,'reload never replays after host transfer');

// New diagnostics cover measured pairs only, preserve old totals, and never store raw detail fields.
health(db,'ABCDE',game,'host','reconnect');await drain();
assert.equal(data.get('monitor/health/ABCDE').diagnostics,undefined,'legacy reconnections have no invented diagnostic zeros');
for(const detail of [{state:'foreground',seconds:12,returnedVisible:true,secret:'SECRET'},
 {state:'background',seconds:60,returnedVisible:true},{state:'unknown',seconds:3,returnedVisible:false},
 {state:'foreground',seconds:2,returnedVisible:true}])health(db,'ABCDE',game,'host','reconnect',detail);
health(db,'ABCDE',game,'guest','reconnect',{state:'foreground',seconds:999});await drain();
assert.deepEqual(data.get('monitor/health/ABCDE').diagnostics,{foreground:2,background:1,unknown:1,returnedVisible:3,foregroundLong:1,totalSeconds:77,maxSeconds:60});
assert.equal(data.get('monitor/health/ABCDE').reconnect,5);
health(db,'ABCDE',game,'host','write');await drain();
assert.equal(data.get('monitor/health/ABCDE').diagnostics.totalSeconds,77,'unrelated health writes preserve diagnostics');
health(db,'ABCDE',game,'host','reconnect',{state:'foreground',seconds:Infinity});await drain();
assert.equal(data.get('monitor/health/ABCDE').diagnostics.foreground,2,'invalid durations are excluded from the measured sample');
assert.doesNotMatch(JSON.stringify(data.get('monitor/health/ABCDE')),/SECRET|secret/);
