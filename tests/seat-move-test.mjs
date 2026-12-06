// A player on a new device can be moved into their old seat by the host, mid-game,
// with their role and earlier private results re-sent to the new device only.
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { webcrypto } from 'node:crypto';
import { readGameSource } from './helpers/site.mjs';

let source=readGameSource().replace(/\nboot\(\);\s*$/,'\n');
source+='\nglobalThis.__seat={S,Net,ME,loadIdentity,dec,enc,approveSeat,claimSeat,rejectSeat,claimableSeats,seatClaimRequests,moveSeatData,withLoyalty,PRIVATE_UPDATES,privateRoleData,DEFAULT_SETTINGS};';
const noop=()=>{};
const same=(a,b,m)=>assert.equal(JSON.stringify(a),JSON.stringify(b),m);
const context={
  console,crypto:webcrypto,TextEncoder,TextDecoder,URL,Map,Set,Promise,Uint8Array,Uint32Array,ArrayBuffer,
  JSON,Math,Date,Object,String,Number,Boolean,RegExp,Error,setTimeout,clearTimeout,setInterval:noop,clearInterval:noop,
  atob:s=>Buffer.from(s,'base64').toString('binary'),btoa:s=>Buffer.from(s,'binary').toString('base64'),
  navigator:{language:'en-US',share:null},location:{hash:'',origin:'http://test',pathname:'/'},history:{replaceState:noop},
  localStorage:{getItem:()=>null,setItem:noop},document:{querySelector:()=>null,addEventListener:noop,documentElement:{lang:'en'}},
  window:{addEventListener:noop,requestAnimationFrame:fn=>fn(),crypto:webcrypto}
};
context.globalThis=context;
vm.createContext(context);
vm.runInContext(source,context,{filename:'assets/js/app.js'});
context.render=noop;const toasts=[];context.toast=m=>toasts.push(m);
const {S,Net,ME,loadIdentity,dec,approveSeat,claimSeat,rejectSeat,claimableSeats,seatClaimRequests,moveSeatData,withLoyalty,PRIVATE_UPDATES,DEFAULT_SETTINGS}=context.__seat;

// Keys: the new device first, then the host (ME ends as the host).
const NEW='newDeviceUid000000000000001',OLD='oldDeviceUid000000000000001',HOST='hostUid0000000000000000001';
await loadIdentity(NEW);const newPub=ME.pub,newPriv=ME.priv;
await loadIdentity(HOST);const hostPriv=ME.priv;

// moveSeatData replaces ids everywhere, including object keys, but never inside other text.
const moved=moveSeatData({order:[OLD,'b'],nicks:{[OLD]:'Kai',b:'x'+OLD},events:[{player:OLD}]},OLD,NEW);
same(moved.order,[NEW,'b']);assert.equal(moved.nicks[NEW],'Kai');assert.equal(moved.nicks.b,'x'+OLD,'ids inside text are untouched');assert.equal(moved.events[0].player,NEW);

const order=[HOST,OLD,'p3','p4','p5','p6','p7'];
const roles={[HOST]:'servant',[OLD]:'merlin',p3:'percival',p4:'morgana',p5:'assassin',p6:'servant',p7:'cleric'};
const allegiances=Object.fromEntries(Object.entries(roles).map(([k,r])=>[k,['morgana','assassin'].includes(r)?'evil':'good']));
const settings={...DEFAULT_SETTINGS,percival:true,morgana:true,lady:true};
const game={code:'ROOM1',host:HOST,hostPub:ME.pub,status:'play',gid:'G1',order,pubs:Object.fromEntries(order.map(id=>[id,ME.pub])),nicks:Object.fromEntries(order.map((id,i)=>[id,'P'+i])),n:7,settings,
  phase:'vote',q:1,att:2,leader:1,team:[OLD,'p3','p4'],rounds:[{leader:OLD,team:[OLD,'p3'],votes:{[OLD]:1,[HOST]:0}}],lady:{holder:OLD,used:[OLD]},events:[],step:'G1:vote:1:2'};
S.game=game;S.master={roles,allegiances,startChecks:{p7:[{source:'cleric',target:HOST,side:'good'}]}};
S.seats=Object.fromEntries(order.map(id=>[id,{pid:id,nick:game.nicks[id],pub:ME.pub,joined:1}]));
S.secrets={};S.watch=false;S.ui={};
Net.loaded=true;Net.connected=()=>true;Net.online=new Set(order.filter(id=>id!==OLD));
const writes=[];Net.ref={update:async u=>{writes.push(u);}};Net.pub=async(key,value)=>{writes.push({[key]:value});return true;};

// The old device saw a Lady of the Lake result; the host keeps a copy for re-sending.
const lady=await withLoyalty({},game,'lady',OLD,'p4','evil');
const ladyMaster=lady[PRIVATE_UPDATES].master;
same(ladyMaster.views,[{key:'lady-1',to:OLD,payload:{source:'lady',target:'p4',side:'evil',q:1}}]);
assert.ok(lady[PRIVATE_UPDATES].updates['sec/master'],'the copy is saved with the result');
S.master=ladyMaster;

// --- The new device: not a player yet, sees only offline seats other than the host.
ME.pid=NEW;ME.pub=newPub;ME.priv=newPriv;
same([...claimableSeats(game)],[OLD]);
S.watch=true;assert.equal(claimableSeats(game).length,0,'spectators who opened a watch link cannot claim');S.watch=false;
await claimSeat('p3');assert.equal(writes.length,0,'an online player’s seat cannot be claimed');
await claimSeat(OLD);
const claim=writes.pop()['seat/'+NEW];
assert.equal(claim.claim,OLD);assert.equal(claim.nick,'P1');same(claim.pub,newPub);
S.seats[NEW]=claim;
assert.equal(claimableSeats(game).length,0,'a seat already claimed is not offered twice');

// --- The host approves.
ME.pid=HOST;ME.pub=game.hostPub;ME.priv=hostPriv;
assert.equal(seatClaimRequests(game).length,1);
Net.online.add(OLD);await approveSeat(NEW);assert.equal(writes.length,0,'never while the old device is online');assert.ok(toasts.length);
Net.online.delete(OLD);await approveSeat(NEW);
const u=writes.pop();
const next=JSON.parse(u.game.j);
assert.equal(next.order[1],NEW);assert.ok(!JSON.stringify(next).includes(OLD),'no trace of the old id in the public game');
assert.equal(next.nicks[NEW],'P1');same(next.pubs[NEW],newPub);same(next.team,[NEW,'p3','p4']);assert.equal(next.lady.holder,NEW);
assert.equal(next.rounds[0].votes[NEW],1);assert.equal(next.step,'G1:vote:1:2','the game continues at the same step');
assert.equal(next.events.at(-1).type,'seatMoved');
assert.equal(u['seats/'+OLD],null);assert.equal(u['sec/'+OLD],null);
assert.equal(JSON.parse(u['seats/'+NEW].j).claim,null);
assert.equal(S.master.roles[NEW],'merlin');assert.ok(!(OLD in S.master.roles));

// Only the new device can read its role and its earlier Lady of the Lake result.
ME.priv=newPriv;
const mine=await dec(JSON.parse(u['sec/'+NEW].j).box);
assert.equal(mine.role,'merlin');assert.ok(mine.sees.includes('p4')&&mine.sees.includes('p5'),'Merlin knowledge is rebuilt');
const ladyBox=JSON.parse(u['sec/lady-1'].j);assert.equal(ladyBox.to,NEW);
same(await dec(ladyBox.box),{source:'lady',target:'p4',side:'evil',q:1});
await assert.rejects(dec(JSON.parse(u['sec/master'].j).box),'the new device cannot open the host copy');
ME.priv=hostPriv;
const master=await dec(JSON.parse(u['sec/master'].j).box);
assert.equal(master.roles[NEW],'merlin');assert.equal(master.views[0].to,NEW);
assert.ok(u['sec/master'].j.length<6000,'host copy stays within the database size limit');

// Starting checks (Cleric) are re-sent too when that player moves.
S.game=next;S.seats={...S.seats,c2:{pid:'c2',nick:'P6',pub:newPub,joined:2,claim:'p7'}};Net.online.delete('p7');
await approveSeat('c2');const c=writes.pop();
ME.priv=newPriv;const cleric=await dec(JSON.parse(c['sec/c2'].j).box);
assert.equal(cleric.role,'cleric');same(cleric.checks,[{source:'cleric',target:HOST,side:'good'}]);
ME.priv=hostPriv;

// The host can decline; non-hosts cannot approve.
S.game=JSON.parse(c.game.j);S.seats.x9={pid:'x9',nick:'P3',pub:newPub,joined:3,claim:'p3'};
await rejectSeat('x9');same(writes.pop(),{'seat/x9':null});
ME.pid='p5';const before=writes.length;await approveSeat('x9');assert.equal(writes.length,before,'only the host approves');
console.log('seat move ok');
