import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readGameSource} from './helpers/site.mjs';
const noop=()=>{};
const sandbox={console,URL,Map,Set,Date,Math,JSON,Uint8Array,Uint32Array,TextEncoder,TextDecoder,
 setTimeout:noop,clearTimeout:noop,setInterval:noop,location:{search:'',origin:'http://test',hash:''},
 navigator:{},window:{addEventListener:noop},document:{querySelector:()=>null,addEventListener:noop},localStorage:{getItem:()=>null}};
vm.createContext(sandbox);
vm.runInContext(readGameSource().replace(/\nboot\(\);\s*$/,'')+'\nglobalThis.views={tableView,gameOverlayContent,assassinationResult,actionBlock,assassinAllies,pickMode,DEFAULT_SETTINGS};',sandbox);
const {tableView,gameOverlayContent,assassinationResult,actionBlock,assassinAllies,pickMode,DEFAULT_SETTINGS}=sandbox.views;
const order=['alex','arthur','rowan','morgan','galahad'];
const roles={alex:'servant',arthur:'merlin',rowan:'percival',morgan:'assassin',galahad:'morgana'};
const g={status:'play',n:5,phase:'assassin',order,nicks:Object.fromEntries(order.map(id=>[id,id])),settings:DEFAULT_SETTINGS,
 roles,q:2,att:1,leader:0,team:[],step:'test',quests:[{size:2,r:'S',fails:0},{size:3,r:'S',fails:0},{size:2,r:'S',fails:0}],rounds:[],revealed:[],events:[]};
const state={game:g,seats:{},mine:{role:'assassin',allegiance:'evil',sees:['galahad'],see:'see_allies'},peek:true,ladyMine:[],checksMine:[],ui:{pick:[],myActs:{},busy:false,notesOpen:false}};
const context={state,player:{pid:'morgan'},network:{isOnline:()=>true}};
let html=tableView(g,context);
let allies=assassinAllies(context);assert.match(allies,/galahad/);assert.doesNotMatch(allies,/arthur|merlin|morgana/,'ally display comes only from private IDs');
state.peek=false;assert.doesNotMatch(assassinAllies(context),/class="known-person/,'live allies remain private while hidden');state.peek=true;
state.ui.pick=['arthur'];state.ui.confirm={value:'arthur'};assert.equal(pickMode(g,context),null);
assert.doesNotMatch(tableView(g,context),/data-pick=/,'pending live confirmation removes picking affordances');
state.ui.confirm=null;assert.ok(pickMode(g,context));state.ui.pick=[];
assert.doesNotMatch(html,/seat-role-art|assets\/roles\//,'assassination candidates must retain neutral portraits even if a hidden role map exists');
assert.match(html,/me-chip[^>]*>YOU/,'live view retains its default self marker');
g.revealed=['rowan'];html=tableView(g,context);
assert.equal((html.match(/seat-role-art/g)||[]).length,1,'only an explicitly public reveal gets a portrait');
assert.match(html,/assets\/roles\/revealer\.webp/);
assert.doesNotMatch(html,/assets\/roles\/merlin\.webp/);
g.status='end';g.phase='end';g.winner='evil';g.assassinPick='arthur';
html=tableView(g,context);assert.equal((html.match(/seat-role-art/g)||[]).length,5);
for(const role of Object.values(roles))assert.ok(html.includes('assets/roles/'+role+'.webp'),role+' end portrait');
html=assassinationResult(g,false,context);assert.match(html,/assets\/roles\/merlin\.webp/);
html=gameOverlayContent({type:'end'},g,{...context,overlayControls:false,labelSelf:false});
assert.equal((html.match(/class="end-role-art"/g)||[]).length,5);
assert.doesNotMatch(html,/data-a="ovnext"|\(You\)/,'practice end has no duplicate Close action or reassigned You suffix');
// The same renderer serves the tutorial and live rooms; only legal cards are presented.
g.status='play';g.phase='quest';g.team=['alex'];g.q=0;context.player.pid='alex';
for(const [role,allegiance,expected] of [['servant','good',['S']],['merlin','good',['S']],['percival','good',['S']],['assassin','evil',['S','F']],['morgana','evil',['S','F']],['lunatic','evil',['F']]]){
 state.mine={role,allegiance};
 const actual=[...actionBlock(g,context).matchAll(/data-quest="([SF])"/g)].map(match=>match[1]);
 assert.deepEqual(actual,expected,role+' must only render legal Quest cards');
}
console.log('Public role portraits: hidden during assassination, exact public reveals only, all end portraits, target portrait and local label/control options passed.');
