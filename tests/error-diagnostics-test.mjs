import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const source=read('site/assets/js/traffic.js');
function boot({path='/about/en/',host='playavalonnow.com',base='/',dnt=false}={}){
  const records=new Map(),handlers={},timers=[];
  const context={URL,Intl,Date,Number,Uint8Array,Object,Array,Math,JSON,Promise,innerWidth:390,
    window:{addEventListener:(name,fn)=>handlers[name]=fn},navigator:{doNotTrack:dnt?'1':'0'},
    location:new URL('https://'+host+path+'?input=SECRET#SECRET'),
    document:{currentScript:{src:'https://'+host+base+'assets/js/traffic.js?v=123'},documentElement:{lang:'en'},referrer:'',readyState:'loading',addEventListener(){}},
    crypto:{getRandomValues:bytes=>bytes.fill(1)},sessionStorage:{getItem:()=>null,setItem(){}},
    setTimeout:fn=>timers.push(fn),firebase:{database:{ServerValue:{TIMESTAMP:1}}}};
  vm.runInNewContext(source,context);
  context.window.AvalonTraffic.bind({ref:key=>({transaction:async update=>records.set(key,update(records.get(key)))})},'visitor');
  return {context,handlers,records,async drain(){while(timers.length)await timers.shift()();},faults:()=>[...records.values()].filter(row=>row.kind)};
}
const script=boot();
const event={filename:'https://playavalonnow.com/assets/js/public-ui.js?secret=SECRET#SECRET',lineno:25,colno:84,error:{name:'URIError',message:'SECRET',stack:'SECRET'}};
script.handlers.error(event);script.handlers.error(event);
script.handlers.error({...event,lineno:26});
await script.drain();
assert.deepEqual(script.faults().map(row=>[row.diagnostic,row.count]),[['about:public-ui:25:84:URIError',2],['about:public-ui:26:84:URIError',1]],'different source lines stay separate');
assert.doesNotMatch(JSON.stringify([...script.records]),/SECRET|https|message|stack|filename/,'only labels and bounded coordinates leave the page');

const promises=boot({path:'/'});
for(const stack of [
  'TypeError: SECRET\n    at click (https://playavalonnow.com/assets/js/app.js?v=123:937:12)',
  'submit@https://playavalonnow.com/assets/js/app.js?v=123:937:12\n@https://other.example/SECRET.js:1:1'
])promises.handlers.unhandledrejection({reason:{name:'TypeError',stack}});
promises.handlers.unhandledrejection({reason:'SECRET'});
promises.handlers.unhandledrejection({reason:{name:'SECRET',stack:'at https://evil.example/assets/js/app.js:99:1'}});
promises.handlers.unhandledrejection({get reason(){throw Error('SECRET');}});
await promises.drain();
assert.deepEqual(promises.faults().map(row=>[row.diagnostic,row.count]),[['home:app:937:12:TypeError',2],['home:unknown:0:0:other',3]],'V8 and WebKit stack locations; unavailable or custom rejections remain unknown');

const bounded=boot({path:'/'});
for(const filename of ['chrome-extension://abc/script.js','https://playavalonnow.com.evil.example/assets/js/app.js','https://other.example/script.js'])bounded.handlers.error({...event,filename});
for(let n=0;n<8;n++)bounded.handlers.error({...event,lineno:n+1});
await bounded.drain();
assert.equal(bounded.faults().length,5,'foreign scripts neither count nor consume the five-error budget');
assert.equal(bounded.faults().reduce((n,row)=>n+row.count,0),5);
const unknown=boot();
unknown.handlers.error({...event,filename:'https://playavalonnow.com/SECRET.js',lineno:9});
unknown.handlers.error({...event,lineno:-1,colno:Infinity});
await unknown.drain();
assert.deepEqual(unknown.faults().map(row=>row.diagnostic),['about:unknown:0:0:URIError','about:public-ui:0:0:URIError']);
const nested=boot({path:'/avalon/about/en/',host:'lorrainewong.github.io',base:'/avalon/'});
nested.handlers.error({...event,filename:'https://lorrainewong.github.io/avalon/assets/js/public-ui.js'});
await nested.drain();assert.equal(nested.faults()[0].diagnostic,'about:public-ui:25:84:URIError','subpath publication resolves its own script labels');
const optOut=boot({dnt:true});await optOut.drain();assert.equal(optOut.records.size,0);

const box={window:{},Intl,Date,Object,Array,Number,Math,Set,Map};vm.runInNewContext(read('site/assets/js/admin-model.js'),box);
const model=box.window.AvalonAdminModel,period=model.range(7),today=model.day(Date.now());
const reports=Object.fromEntries(script.faults().map((row,i)=>[i,{...row,day:today}]));
reports.legacy={version:'123',kind:'script',screen:'small',count:4,day:today};
const grouped=model.errors(reports,period);
assert.equal(grouped.total,7);assert.equal(grouped.groups.length,3,'locations and legacy counts never merge');
assert.equal(grouped.groups[0].diagnostic,'','old counters remain explicitly unlocated');
console.log('Error diagnostics: fixed labels, source/line separation, async stacks, privacy, foreign-origin exclusion, budget, opt-out and legacy display.');
