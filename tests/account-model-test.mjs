import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const context={window:{}};vm.createContext(context);
vm.runInContext(readFileSync(new URL('../site/assets/js/country-codes.js',import.meta.url),'utf8'),context);
vm.runInContext(readFileSync(new URL('../site/assets/js/account-model.js',import.meta.url),'utf8'),context);
vm.runInContext(readFileSync(new URL('../site/language/account-copy.js',import.meta.url),'utf8'),context);
const m=context.window.AvalonAccountModel;
const game={status:'end',code:'DEMO1',gid:'abc123',ended:1700000000000,order:['a','b','c','d','e'],roles:{a:'merlin',b:'assassin'},allegiances:{a:'good'},winner:'good',settings:{merlin:true},nicks:{a:'private name'},hostPub:{secret:'not archived'},rounds:[{q:0,att:1,leader:'a',team:['a','c'],votes:{a:true,b:false,c:true,d:true,e:true},ok:true}],quests:[{r:'S',fails:0}],secrets:{private:'never'},notes:'private note'};
assert.equal(m.fromGame({...game,status:'play'},'a'),null,'never archive in-progress roles');
assert.equal(m.fromGame(game,'spectator'),null,'spectators get no personal record');
const record=m.fromGame(game,'a');
assert.equal(record.role,'merlin');assert.equal(record.side,'good');
assert.deepEqual(Array.from(record.rounds[0].team),[1,3]);
assert.deepEqual(Array.from(record.rounds[0].votes),[true,false,true,true,true]);
for(const secret of ['private note','hostPub','secrets','nicks','"assassin"'])assert.ok(!JSON.stringify(record).includes(secret),secret+' never archived');
assert.equal(m.historyRecord({...record,ended:1e99}),null,'reject dates that crash rendering');
assert.equal(m.historyRecord({...record,id:'__proto__'}),null);
assert.equal(m.historyRecord({...record,n:11}),null);
const first=m.apply(m.empty(),{type:'history',records:{[record.id]:record}});
const second=m.apply(first,{type:'history',records:{[record.id]:{...record,winner:'evil'}}});
assert.equal(second.history[record.id].winner,'good','repeated observations do not rewrite an archived result');
const many={};for(let i=0;i<60;i++){const r={...record,id:'ROOM_'+String(i),ended:record.ended+i};many[r.id]=r;}
assert.equal(Object.keys(m.normalize({history:many}).history).length,m.MAX_HISTORY);
assert.ok(m.normalize({history:many}).history.ROOM_59,'newest results retained');
assert.equal(record.room,'DEMO1');assert.equal(record.players[0].nickname,'private name');assert.equal(record.players[0].self,true);
const b=m.apply(first,{type:'profile',value:{nickname:'  Alex  ',language:'zh-TW',country:'MY'}});
assert.equal(b.profile.nickname,'Alex');assert.equal(b.profile.country,'MY');assert.equal(b.profile.language,'zh-TW');
assert.ok(b.history[record.id]);
assert.equal(m.profile({nickname:'A',language:'bad',country:'MY'}),null);
assert.equal(m.profile({nickname:'123456789012345',language:'en',country:'XX'}).nickname.length,12);
assert.equal(m.profile({nickname:'A',language:'en',country:'XX'}).country,'');
assert.equal(m.parse('{broken').profile,null);
assert.equal(m.normalize({preferences:{language:'ja',theme:'dark'}}).profile.language,'ja');
assert.equal(m.historyRecord({...record,players:[{seat:1,nickname:'A'},{seat:1,nickname:'B'},{seat:99,nickname:'C'}]}).players.length,1);
for(const [id,copy] of Object.entries(context.window.AvalonAccountCopy)){
  assert.deepEqual(Object.keys(copy).sort(),Object.keys(context.window.AvalonAccountCopy.en).sort(),id+' copy parity');
  assert.ok(Object.values(copy).every(s=>typeof s==='string'&&s.trim()),id+' complete copy');
}
assert.equal(Object.keys(context.window.AvalonAccountCopy).length,9);
console.log('Accounts: ended-only personal history, secret exclusion, deduplication, bounded records, profile fields and nine-language copy.');

const avatar=m.apply(m.empty(),{type:'avatar',value:'merlin'});
assert.equal(avatar.avatar,'merlin');
assert.equal(m.apply(avatar,{type:'profile',value:{nickname:'Alex',language:'en',country:''}}).avatar,'merlin','profile saves preserve avatar');
assert.equal(m.apply(avatar,{type:'avatar',value:'https://untrusted.test/image.png'}).avatar,'merlin','external avatar URLs are rejected');
assert.equal(m.apply(avatar,{type:'avatar',value:null}).avatar,null);

const fields={nickname:'Alex',language:'en',country:'MY',gender:'nonbinary',birthday:'2000-02-29'};
assert.equal(m.profile(fields).birthday,'2000-02-29');assert.equal(m.profile(fields).gender,'nonbinary');
for(const birthday of ['2001-02-29','2020-02-30','2000-13-01','9999-01-01','2020-1-1','bad'])assert.equal(m.profile({...fields,birthday}).birthday,'',birthday+' rejected');
assert.equal(m.profile({...fields,gender:'unknown'}).gender,'');
const saved=m.apply(m.empty(),{type:'profile',value:fields});
assert.equal(m.apply(saved,{type:'avatar',value:'merlin'}).profile.birthday,fields.birthday);
assert.equal(m.profile({...fields,birthday:'',gender:''}).birthday,'','optional fields can be cleared');
