import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {readGameSource} from './helpers/site.mjs';
import {createTutorial} from '../site/assets/js/tutorial.js';
import {copy,keys} from '../site/assets/js/tutorial-copy.js';

for(const [lang,pack] of Object.entries(copy)){
 assert.deepEqual(Object.keys(pack),keys,lang+' key parity');
 for(const key of keys){
  assert.ok(pack[key].trim(),lang+' '+key);
  assert.deepEqual([...pack[key].matchAll(/\{\d\}/g)].map(x=>x[0]),[...copy.en[key].matchAll(/\{\d\}/g)].map(x=>x[0]),lang+' placeholders');
 }
}
const noop=()=>{};
const sandbox={console,URL,Map,Set,Date,Math,JSON,Uint8Array,Uint32Array,TextEncoder,TextDecoder,
 setTimeout:noop,clearTimeout:noop,setInterval:noop,location:{search:'',origin:'http://test',hash:''},
 navigator:{},window:{addEventListener:noop},document:{querySelector:()=>null,addEventListener:noop},localStorage:{getItem:()=>null}};
vm.createContext(sandbox);
vm.runInContext(readGameSource().replace(/\nboot\(\);\s*$/,'')+'\nglobalThis.rules={buildRoles,presetSettings,privateRoleData,questChoices,SIZES,S,ME,Net};',sandbox);
const rules=sandbox.rules;
const liveState=JSON.stringify(rules.S),livePlayer=JSON.stringify(rules.ME);
let ctx,html='',language='en';
globalThis.document={body:{classList:{remove:noop}},documentElement:{lang:'en'},querySelector:()=>({focus:noop})};
globalThis.requestAnimationFrame=noop;
const ui={...rules,sizes:rules.SIZES,context:(state,player,network)=>(ctx={state,player,network}),
 tableView:()=>'',actionBlock:()=>'',overlay:()=>'',ic:()=>'',avStyle:()=>'',rName:role=>role,esc:String,t:key=>key,language:()=>language,
 render:()=>tutorial.render(),updateView:(_,value)=>html=value,header:()=>'',siteFooter:()=>'',home:noop,completed:()=>completions++};
let completions=0;
const tutorial=createTutorial(ui);
function click(dataset){const b={dataset,closest:()=>true};assert.equal(tutorial.handle({target:{closest:()=>b}}),true);}
function start(){click({tutorial:'start'});click({a:'flipcard'});click({a:'ovnext'});}
function team(ids){for(const id of ids)click({pick:id});click({a:'propose'});}
start();assert.equal(ctx.state.mine.role,'servant');
assert.deepEqual(Array.from(rules.buildRoles(5,rules.presetSettings('classic',5)).roles),['merlin','percival','servant','assassin','morgana']);
team(['you','arthur']);click({vote:'0'});assert.match(html,/No Quest cards were played/);
assert.equal(ctx.state.game.quests[0].r,null);
click({a:'ovnext'});assert.equal(ctx.state.game.leader,1);click({tutorial:'next'});
click({vote:'1'});click({a:'ovnext'});assert.match(html,/Waiting for Arthur, Rowan/);
click({tutorial:'reveal'});assert.equal(ctx.state.game.quests[0].r,'S');assert.equal(ctx.state.game.quests[0].fails,0);
click({tutorial:'skip'});assert.equal(ctx.state.mine.role,'assassin');
assert.equal(ctx.state.peek,true);assert.deepEqual(Array.from(ctx.state.mine.sees),['galahad']);
assert.equal(ctx.state.game.quests.filter(q=>q.r==='S').length,3);
click({pick:'arthur'});click({a:'single'});
assert.equal(ctx.selectionLocked,true);click({pick:'rowan'});assert.deepEqual(ctx.state.ui.pick,['arthur'],'confirmation freezes the selected target');
click({tutorial:'cancel'});assert.equal(ctx.state.game.status,'play');assert.equal(ctx.selectionLocked,false);
click({pick:'rowan'});assert.deepEqual(ctx.state.ui.pick,['rowan'],'cancel unlocks another target');
click({a:'single'});assert.equal(tutorial.handleKeydown({key:'Escape'}),true);assert.equal(ctx.selectionLocked,false);
click({a:'peek'});assert.equal(ctx.state.peek,false);click({a:'peek'});assert.equal(ctx.state.peek,true);click({pick:'arthur'});
click({a:'single'});click({tutorial:'finish'});assert.equal(ctx.state.game.winner,'evil');assert.equal(completions,1,'completion reported once at the end');
click({tutorial:'replay'});assert.equal(ctx.state.mine.role,'servant');assert.equal(ctx.state.game.rounds.length,0);
click({a:'flipcard'});click({a:'ovnext'});team(['you','morgan']);click({vote:'1'});click({a:'ovnext'});
click({quest:'F'});assert.equal(ctx.state.ui.questConfirm,null,'Good cannot choose Fail');
click({quest:'S'});click({a:'questSubmit'});assert.equal(ctx.state.game.quests[0].fails,1);
click({tutorial:'skip'});click({pick:'you'});click({a:'single'});click({tutorial:'finish'});assert.equal(ctx.state.game.winner,'good');
language='zh';tutorial.render();assert.match(html,/梅林/);
click({tutorial:'exit'});assert.equal(tutorial.active,false);
assert.equal(JSON.stringify(rules.S),liveState,'live state untouched');
assert.equal(JSON.stringify(rules.ME),livePlayer,'live player untouched');
assert.doesNotMatch(readFileSync(new URL('../site/assets/js/tutorial.js',import.meta.url),'utf8'),/\b(?:firebase|Net|localStorage|recordEvent|fetch)\s*[.(]/,'no live IO in controller');
console.log('Tutorial: locale parity, classic roles, pivotal rejection, waiting, cards, time jump, hit/miss, cancel, replay, exit and live-state isolation passed.');
