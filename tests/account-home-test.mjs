// Home entry and end-of-game offer: Google or guest first, then the room form; skipping sign-in is remembered for the tab only.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const session=new Map(),local=new Map(),listeners={};
let signedIn=null;const users=[];
const window={dispatchEvent(){},addEventListener(){}};
window.AvalonAccountTransport={preview:true,onUser(cb){users.push(cb);cb(signedIn);},async login(){signedIn={uid:'u1',name:'Alexandra Longname'};users.forEach(cb=>cb(signedIn));},async logout(){},watch(cb){cb(null);return()=>{};},async update(){return null;}};
const context={window,location:{search:'',hostname:'localhost'},history:{state:null},document:{addEventListener:(n,f)=>{listeners[n]=f;},documentElement:{lang:'en',dataset:{}},querySelector:()=>null,activeElement:null},
  localStorage:{getItem:k=>local.get(k)??null,setItem:(k,v)=>local.set(k,String(v)),removeItem:k=>local.delete(k)},
  sessionStorage:{getItem:k=>session.get(k)??null,setItem:(k,v)=>session.set(k,String(v)),removeItem:k=>session.delete(k)},
  CustomEvent:class{constructor(type){this.type=type;}},URL,URLSearchParams,Intl,WeakSet,Set,setTimeout,Promise};
vm.createContext(context);
for(const file of ['site/language/account-copy.js','site/assets/js/account-model.js','site/assets/js/account.js'])vm.runInContext(read(file),context);
const accounts=window.AvalonAccounts;
accounts.bind({config:{},state:()=>({language:'en',game:null,playerId:'p'}),roleName:r=>r,nickname:()=>'Guesty',backend:async()=>({})});
const click=attrs=>listeners.click({target:{closest:selector=>{const key=selector.slice(1,-1);return key in attrs?{dataset:attrs[key],disabled:false}:null;}}});

let home=accounts.home('en');
assert.equal(home.mode,'gate','new visitors choose Google or guest first');
assert.match(home.html,/data-account-home="login"/);assert.match(home.html,/data-account-home="guest"/);
click({'data-account-home':{accountHome:'guest'}});
home=accounts.home('en');
assert.equal(home.mode,'guest','guests go straight to the room form');
assert.equal(session.get('lwav.account.guest'),'1','the guest choice lasts for this tab only');
assert.match(home.html,/data-account-home="login"/,'guests can still sign in from the form');

click({'data-account-home':{accountHome:'login'}});
await new Promise(r=>setTimeout(r,0));await new Promise(r=>setTimeout(r,0));
home=accounts.home('en');
assert.equal(home.mode,'signed','after sign-in the card shows the player');
assert.equal(home.nickname,'Alexandra Lo','Google name fills the 12-character nickname');
assert.equal(session.get('lwav.account.guest'),undefined,'signing in clears the guest choice');

const copy=window.AvalonAccountCopy;
for(const [lang,c] of Object.entries(copy)){
  for(const key of ['homeGateTitle','homeGateBody','or','homeWelcome','editNick','guestRail','guestRailHint','endBenefitRounds','deviceGames','deviceGamesAction','saveAvatar'])assert.ok(c[key]?.trim(),lang+' '+key);
  assert.match(c.deviceGames,/\{0\}/,lang+' device count placeholder');
}
const app=read('site/assets/js/app.js');
assert.match(app,/account\.mode==='gate'\?'':homeRoomForm/,'the room form waits for the sign-in choice');
console.log('Account home: sign-in or guest first, tab-scoped guest choice, signed-in nickname and nine-language copy.');
