import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../site/assets/js/traffic.js',import.meta.url),'utf8');
let now=Date.parse('2026-11-28T12:00:00+08:00');
const records=new Map(),storage=new Map();
const db={ref:key=>({async transaction(update){const old=records.get(key);const next=update(old);if(next!==undefined)records.set(key,JSON.parse(JSON.stringify(next)));}})};
function boot({host='playavalonnow.com',path='/',dnt=false,blocked=false,seed=7,query='?nickname=PRIVATE',local=null}={}){
 const handlers={},timers=[];
 class Clock extends Date{static now(){return now;}}
 const document={currentScript:{src:'https://'+host+'/assets/js/traffic.js'},documentElement:{lang:'zh-CN'},referrer:'https://www.google.com/search?q=PRIVATE',readyState:'loading',addEventListener(name,fn){handlers[name]=fn;}};
 const c={window:{addEventListener(name,fn){handlers[name]=fn;}},document,location:{pathname:path,hostname:host,origin:'https://'+host,href:'https://'+host+path+query+'#ROOM'},navigator:{doNotTrack:dnt?'1':'0'},URL,Intl,Date:Clock,Number,Uint8Array,Object,Array,Math,JSON,Promise,crypto:{getRandomValues(bytes){bytes.fill(seed);}},innerWidth:390,sessionStorage:{getItem:key=>{if(blocked)throw Error('blocked');return storage.get(key)||null;},setItem:(key,value)=>{if(blocked)throw Error('blocked');storage.set(key,value);}},setTimeout(fn){timers.push(fn);return timers.length;},...(local?{localStorage:{getItem:key=>local.get(key)??null,setItem:(key,value)=>local.set(key,value),removeItem:key=>local.delete(key)},history:{state:null,replaceState(state,title,url){local.replaced=url;}}}:{}),firebase:{database:{ServerValue:{TIMESTAMP:now}}}};
 vm.runInNewContext(source,c);
 return {c,handlers,async drain(){while(timers.length)await timers.shift()();}};
}
const one=boot();one.c.window.AvalonTraffic.bind(db,'anon');
one.c.window.AvalonTraffic.track('room_created',{nickname:'PRIVATE',role:'merlin'});
one.c.window.AvalonTraffic.track('private_role');
one.handlers.click({target:{closest:()=>({dataset:{a:'homeCreate'}})}});
one.handlers.click({target:{closest:()=>({dataset:{tutorial:'start'},tagName:'BUTTON',matches:sel=>sel==='.tutorial-entry-button'})}});
one.c.window.AvalonTraffic.track('tutorial_completed');one.c.window.AvalonTraffic.track('tutorial_to_room');
await one.drain();
assert.equal(records.size,1);let r=[...records.values()][0];assert.equal(r.views.home,1);assert.equal(r.clicks.create_tab,1);assert.equal(r.events.room_created,1);assert.equal(r.clicks.tutorial_open,1);assert.equal(r.events.tutorial_completed,1);assert.equal(r.events.tutorial_to_room,1);assert.equal(r.source,'search');
assert.doesNotMatch(JSON.stringify([...records.values()]),/PRIVATE|ROOM|merlin|google|nickname|https/);
const refresh=boot();refresh.c.window.AvalonTraffic.bind(db,'anon');await refresh.drain();
assert.equal(records.size,1,'refresh preserves tab session');assert.equal([...records.values()][0].views.home,2);
for(const options of [{host:'localhost'},{dnt:true},{path:'/private-operator/'},{path:'/dev/ui-preview.html'},{path:'/en/'}]){
 const off=boot(options);assert.equal(off.c.window.AvalonAnalytics,undefined);off.c.window.AvalonTraffic.bind(db,'off');await off.drain();assert.equal(records.size,1);
}
assert.equal(one.c.window.AvalonTraffic.pageKind('how-to-play/ja/'),'guide');
assert.equal(one.c.window.AvalonTraffic.pageKind('privacy-policy/zh-cn/'),'privacy');
const blocked=boot({blocked:true});blocked.c.window.AvalonTraffic.bind(db,'storage-blocked');blocked.c.window.AvalonTraffic.track('room_joined');await blocked.drain();
assert.equal(records.size,2,'blocked storage falls back to one in-memory session');
now+=31*60000;const later=boot({seed:9});
later.c.window.AvalonTraffic.track('room_joined');later.c.window.AvalonTraffic.bind(db,'anon');await later.drain();
assert.ok(records.size>=3,'idle session creates a new daily/session record');
const failed=boot();failed.c.window.AvalonTraffic.bind({ref:()=>({transaction:async()=>{throw Error('offline');}})},'offline');await assert.doesNotReject(failed.drain());
console.log('Traffic: allowlisted public pages/actions, refresh/session handling, privacy signals, blocked storage, no dev/private traffic, failure isolation and no player input or raw URLs.');

// Transient failures retry without another click and retain the exact pending counts.
let rejected=0;
const retry=boot({seed:11});retry.c.window.AvalonTraffic.bind({ref:key=>({transaction:async fn=>{if(rejected++<2)throw Error('temporary');return db.ref(key).transaction(fn);}})},'retry');
retry.c.window.AvalonTraffic.track('room_created');await retry.drain();
const retried=[...records.entries()].find(([key])=>key.startsWith('monitor/traffic/retry_'))[1];
assert.equal(retried.views.home,1);assert.equal(retried.events.room_created,1);assert.equal(rejected,3);
let attempts=0,online=false;
const reconnect=boot({seed:12});reconnect.c.window.AvalonTraffic.bind({ref:key=>({transaction:async fn=>{attempts++;if(!online)throw Error('offline');return db.ref(key).transaction(fn);}})},'reconnect');
await reconnect.drain();assert.equal(attempts,4,'retry budget is finite');online=true;reconnect.handlers.online();await reconnect.drain();
assert.equal([...records.entries()].find(([key])=>key.startsWith('monitor/traffic/reconnect_'))[1].views.home,1,'online resumes deferred batch once');

// The owner's marked browser reports nothing; the marker is removed from the address bar.
const before=records.size,device=new Map();
const mark=boot({seed:13,local:device,query:'?room=ABCD&internal=on'});mark.c.window.AvalonTraffic.bind(db,'owner');mark.c.window.AvalonTraffic.track('room_created');await mark.drain();
assert.equal(device.get('lwav.internal'),'1');assert.equal(device.replaced,'/?room=ABCD#ROOM');assert.equal(records.size,before,'marked browser does not report');
const marked=boot({seed:14,local:device,query:''});marked.c.window.AvalonTraffic.bind(db,'owner');await marked.drain();assert.equal(records.size,before,'marker persists');
const unmark=boot({seed:15,local:device,query:'?internal=off'});unmark.c.window.AvalonTraffic.bind(db,'owner');await unmark.drain();
assert.equal(device.has('lwav.internal'),false);assert.equal(records.size,before+1,'unmarked browser reports again');
console.log('Traffic: owner devices can opt out with ?internal=on and back in with ?internal=off.');
