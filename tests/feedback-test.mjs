// Player feedback: database rule expressions, the post-game prompt and the record the form sends.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const read=file=>fs.readFileSync(new URL('../'+file,import.meta.url),'utf8');
const rules=JSON.parse(read('firebase/database.rules.json')).rules;

// Firebase rule expressions evaluated against a small snapshot stand-in.
function snapshot(value,parent=null){
  const node={exists:()=>value!==null&&value!==undefined,val:()=>value,isString:()=>typeof value==='string',isNumber:()=>typeof value==='number',isBoolean:()=>typeof value==='boolean',
    hasChildren:keys=>!!value&&typeof value==='object'&&keys.every(k=>value[k]!==undefined),parent:()=>parent,
    child(path){return path.split('/').reduce((s,k)=>s.childOne(k),node);},childOne(k){return snapshot(value?.[k],node);}};
  return node;
}
function tree(value){const root=snapshot(value);return root;}
function at(rootSnap,path){return path.split('/').reduce((s,k)=>s.childOne(k),rootSnap);}
function evaluate(expr,scope){
  return vm.runInNewContext("String.prototype.matches=function(re){return re.test(String(this));};"+expr,scope);
}
const NOW=1_800_000_000_000,ID='AbCdEfGhIjKlMnOpQrSt',OWNER='owner';
const record=(over={})=>Object.assign({uid:'guest',at:NOW,source:'game',rating:5,kind:'other',message:'',name:'',email:'',language:'zh',version:'96',players:7,device:'phone',image:false},over);
function canCreate({auth='guest',id=ID,value=record(),gate=NOW,before={},token={}}={}){
  const old=tree(before),next=tree({...before,feedback:{...(before.feedback||{}),[id]:value},feedbackGate:{[auth]:gate}});
  const scope={auth:auth?{uid:auth,token}:null,$id:id,now:NOW,root:old,data:at(old,'feedback/'+id),newData:at(next,'feedback/'+id)};
  const f=rules.feedback.$id;
  if(!evaluate(f['.write'],scope))return false;
  if(value===null)return true;
  if(!evaluate(f['.validate'],scope))return false;
  for(const [key,child] of Object.entries(f)){if(key.startsWith('.')||key==='$other')continue;
    if(!evaluate(child['.validate'],{...scope,newData:at(next,'feedback/'+id+'/'+key)}))return false;}
  return Object.keys(value).every(k=>f[k]);
}
const ownerRoot={monitorAccess:{owner:OWNER}};
assert.equal(canCreate(),true,'a player can send one rating');
assert.equal(canCreate({value:record({rating:0,message:'Nice game'})}),true,'a comment without a rating is accepted');
assert.equal(canCreate({value:record({rating:0,message:''})}),false,'empty feedback is refused');
assert.equal(canCreate({auth:null}),false,'signed-out clients cannot write');
assert.equal(canCreate({value:record({uid:'someone-else'})}),false,'uid must be the sender');
assert.equal(canCreate({gate:NOW-1}),false,'the rate-limit marker must be written in the same update');
assert.equal(canCreate({before:{feedback:{[ID]:record()}}}),false,'existing feedback cannot be overwritten');
assert.equal(canCreate({id:'short'}),false,'only push ids are accepted');
for(const bad of [{rating:6},{rating:2.5},{kind:'spam'},{source:'admin'},{message:'x'.repeat(2001)},{name:'x'.repeat(41)},{email:'not-an-email'},{email:'a@b.c'+'x'.repeat(120)},{language:'fr'},{version:'v96'},{players:4},{players:11},{device:'Mozilla/5.0 (iPhone)'},{device:'ios/safari/small'},{image:'yes'},{image:true},{at:NOW-1}])
  assert.equal(canCreate({value:record(bad)}),false,'refused '+JSON.stringify(bad).slice(0,60));
assert.equal(canCreate({value:{...record(),nickname:'secret'}}),false,'unexpected fields are refused');
for(const ok of [{email:'player@example.com',name:'小明'},{source:'about',players:0,device:''},{device:'tablet'},{device:'desktop'},{kind:'translation'},{language:'zh-TW'}])
  assert.equal(canCreate({value:record(ok)}),true,'accepted '+JSON.stringify(ok));
// Deleting is only for the owner.
assert.equal(canCreate({value:null,before:{feedback:{[ID]:record()}}}),false,'players cannot delete feedback');
assert.equal(canCreate({auth:OWNER,token:{admin:true},value:null,before:{...ownerRoot,feedback:{[ID]:record()}}}),true,'the owner can delete feedback');
assert.equal(canCreate({auth:'other-admin',token:{admin:true},value:null,before:{...ownerRoot,feedback:{[ID]:record()}}}),false,'another admin cannot delete');

// The rate-limit marker: one submission per 10 minutes per anonymous account.
const gate=(old,next=NOW,uid='guest',auth='guest')=>evaluate(rules.feedbackGate.$uid['.write'],{auth:auth?{uid:auth}:null,$uid:uid,now:NOW,data:snapshot(old),newData:snapshot(next)});
assert.equal(gate(undefined),true);assert.equal(gate(NOW-600001),true);assert.equal(gate(NOW-599999),false,'second feedback within 10 minutes is refused');
assert.equal(gate(undefined,NOW-1),false,'marker must be the server time');assert.equal(gate(undefined,NOW,'other'),false,'cannot write another account marker');
assert.equal(rules.feedbackGate['.read'],false);

// Reading is owner-only and bounded.
const readFeedback=(auth,token,query)=>evaluate(rules.feedback['.read'],{auth:auth?{uid:auth,token}:null,root:tree(ownerRoot),query});
assert.equal(readFeedback(OWNER,{admin:true},{orderByChild:'at',limitToLast:200}),true);
assert.equal(readFeedback(OWNER,{admin:true},{orderByChild:'at',limitToLast:201}),false);
assert.equal(readFeedback('guest',{},{orderByChild:'at',limitToLast:10}),false);
assert.equal(readFeedback('x',{admin:true},{orderByChild:'at',limitToLast:10}),false);
const done=(auth,token,value,id=ID)=>evaluate(rules.feedbackDone.$id['.write'],{auth:{uid:auth,token},root:tree(ownerRoot),$id:id})&&(value===null||evaluate(rules.feedbackDone.$id['.validate'],{newData:snapshot(value),$id:id}));
assert.equal(done(OWNER,{admin:true},true),true);assert.equal(done(OWNER,{admin:true},null),true);assert.equal(done('guest',{},true),false);assert.equal(done(OWNER,{admin:true},'yes'),false);

// Client: prompt states and the record shape.
function client({lang='zh',storage={},width=390,ua='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'}={}){
  const store=new Map(Object.entries(storage)),listeners={},events=[];
  const window={dispatchEvent:e=>events.push(e.type)};
  const context={window,document:{currentScript:{src:'https://playavalonnow.com/assets/js/feedback.js?v=102'},documentElement:{lang},addEventListener:(n,f)=>{listeners[n]=f;}},
    localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v))},navigator:{userAgent:ua,maxTouchPoints:5},innerWidth:width,CustomEvent:class{constructor(type){this.type=type;}},URL,Date,setTimeout,Promise};
  vm.createContext(context);
  vm.runInContext(read('site/language/feedback-copy.js'),context);
  vm.runInContext(read('site/assets/js/feedback.js'),context);
  return {api:window.AvalonFeedback,store,listeners,events,window};
}
{
  const {api}=client();
  const html=api.promptHTML({gid:'G1',players:7});
  assert.match(html,/这局玩得开心吗/);assert.equal((html.match(/data-fb-star=/g)||[]).length,5);assert.match(html,/data-fb-players="7"/);
  assert.equal(api.promptHTML({gid:'"><script>',players:7}),'','unsafe game ids never reach the markup');
}
{
  const {api}=client({storage:{'lwav.feedback':JSON.stringify({gid:'G1',sent:true,at:Date.now()})}});
  assert.match(api.promptHTML({gid:'G1'}),/谢谢你的反馈/,'the rated game shows thanks');
  assert.equal(api.promptHTML({gid:'G2'}),'','recent raters are not asked again');
}
{
  const {api}=client({storage:{'lwav.feedback':JSON.stringify({gid:'G1',sent:true,at:Date.now()-8*86400000})}});
  assert.match(api.promptHTML({gid:'G2'}),/data-fb-star/,'asked again after a week');
}
{
  const {api,listeners,events}=client({lang:'en'});
  listeners.click({target:{closest:s=>s==='[data-fb-never]'?{}:null}});
  assert.deepEqual(events,['avalon-feedback']);assert.equal(api.promptHTML({gid:'G3'}),'','opting out hides the prompt');
}
{
  const {api,listeners,events}=client({lang:'en'});
  assert.match(api.promptHTML({gid:'G4'}),/data-fb-skip="G4"/,'each game offers skip');
  listeners.click({target:{closest:s=>s==='[data-fb-skip]'?{dataset:{fbSkip:'G4'}}:null}});
  assert.deepEqual(events,['avalon-feedback']);
  assert.equal(api.promptState('G4'),'hidden','skipping hides this game only');
  assert.equal(api.promptState('G5'),'ask','the next game still asks');
}
// Every language has the same keys; the device value fits the rule.
const copy={};vm.runInNewContext(read('site/language/feedback-copy.js'),{window:copy});
const keys=JSON.stringify(Object.keys(copy.AvalonFeedbackCopy.en).sort());
assert.deepEqual(Object.keys(copy.AvalonFeedbackCopy).sort(),['en','es','ja','ko','pt','ru','vi','zh','zh-TW']);
for(const [lang,c] of Object.entries(copy.AvalonFeedbackCopy)){
  assert.equal(JSON.stringify(Object.keys(c).sort()),keys,lang+' keys');
  assert.deepEqual(Object.keys(c.kinds).sort(),['bug','idea','other','translation'],lang+' kinds');
  assert.match(c.star,/\{0\}/,lang+' star placeholder');
}
for(const d of ['phone','tablet','desktop',''])assert.equal(canCreate({value:record({device:d})}),true,'device '+d);
// A picture is stored apart from the text, only together with its feedback.
const IMG='data:image/jpeg;base64,'+'A'.repeat(1000);
function canImage({auth='guest',value=IMG,feedback=record({image:true}),before={},token={}}={}){
  const old=tree(before),next=tree({...before,feedback:{[ID]:feedback},feedbackImage:{[ID]:value}});
  const rule=rules.feedbackImage.$id,scope={auth:auth?{uid:auth,token}:null,$id:ID,now:NOW,root:old,data:at(old,'feedbackImage/'+ID),newData:at(next,'feedbackImage/'+ID)};
  return evaluate("String.prototype.beginsWith=function(x){return this.startsWith(x);};"+rule['.write'],scope)&&(value===null||evaluate("String.prototype.beginsWith=function(x){return this.startsWith(x);};"+rule['.validate'],scope));
}
assert.equal(canImage(),true,'picture with its feedback');
assert.equal(canImage({feedback:record({image:false})}),false,'picture needs image:true');
assert.equal(canImage({feedback:record({uid:'other',image:true})}),false,'picture for someone else');
assert.equal(canImage({before:{feedback:{[ID]:record({image:true})}}}),false,'no picture added after sending');
assert.equal(canImage({value:'data:image/png;base64,AAAA'}),false,'only JPEG');
assert.equal(canImage({value:'data:image/jpeg;base64,'+'A'.repeat(200000)}),false,'size limit');
assert.equal(canImage({value:null,auth:'guest',before:{feedbackImage:{[ID]:IMG}}}),false,'players cannot delete pictures');
assert.equal(canImage({value:null,auth:OWNER,token:{admin:true},before:{...ownerRoot,feedbackImage:{[ID]:IMG}}}),true,'owner deletes pictures');
const source=read('site/assets/js/feedback.js');
assert.match(source,/IMAGE_LIMIT=190000/);
// The sent record lists exactly the fields the rules require.
const required=JSON.parse(rules.feedback.$id['.validate'].match(/hasChildren\((\[.*?\])\)/)[1].replace(/'/g,'"'));
const sent=source.match(/link\.send\(id,\{([^}]*)\},picture\)/)[1].split(',').map(p=>p.split(':')[0].trim()).concat(['at']);
assert.deepEqual([...new Set(sent)].sort(),[...required].sort(),'form sends every required field and nothing else');
// The game shows the prompt only to seated players after the game ends.
const endPrompts=read('site/assets/js/app.js').match(/function endPrompts\(g\)\{[\s\S]*?\n\}/)?.[0]||'';
// Only seated players are asked, and the save-game offer waits until the rating is answered or skipped.
assert.match(endPrompts,/if\(g\.status!=='end'\|\|!g\.order\.includes\(ME\.pid\)\) return '';/);
assert.match(endPrompts,/feedback\.promptHTML\(\{gid:g\.gid,players:g\.order\.length\}\)/);
assert.match(endPrompts,/!asking&&window\.AvalonAccounts/);
console.log('Feedback checks passed.');
