import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

const source=readFileSync(new URL('../site/assets/js/public-ui.js',import.meta.url),'utf8');
function visit(hash){
  const frames=[],lookups=[],scrolled=[],storage=new Map();
  const nav={},language={},main={classList:{add(){}}},footer={};
  const context={URL,location:new URL('https://playavalonnow.com/about/zh-tw/'+hash),
    window:{AvalonLocales:{languages:[{id:'zh-TW',route:'zh-tw',tag:'zh-TW'}],packs:{'zh-TW':{shell:[]}}},AvalonProject:{render:()=>'<h1>關於</h1>'}},
    AvalonShell:{header:()=>'<header>導覽</header>',accountLink:()=>'',footer:()=>'<footer>頁尾</footer>'},
    localStorage:{getItem:key=>storage.get(key)||null,setItem:(key,value)=>storage.set(key,value)},
    requestAnimationFrame:fn=>frames.push(fn),document:{documentElement:{},
      querySelector:selector=>({'body>nav, body>.av-header':nav,'[data-site-language]':language,main,footer})[selector],
      getElementById:id=>{lookups.push(id);return ['contact','聯絡','%'].includes(id)?{scrollIntoView:()=>scrolled.push(id)}:null;}}};
  vm.runInNewContext(source,context);
  for(const frame of frames)frame();
  assert.equal(footer.outerHTML,'<footer>頁尾</footer>','fragment navigation preserves footer initialization');
  assert.equal(context.document.documentElement.lang,'zh-TW');
  return {lookups,scrolled};
}
assert.deepEqual(visit('#contact').scrolled,['contact']);
assert.deepEqual(visit('#%E8%81%AF%E7%B5%A1').scrolled,['聯絡'],'valid encoded fragment resolves its target');
assert.deepEqual(visit('#%25').scrolled,['%'],'an encoded percent is decoded once');
assert.deepEqual(visit('#%').scrolled,['%'],'a literal percent target remains usable');
for(const hash of ['#%E0%A4%A','#%FF','#missing']){
  assert.deepEqual(visit(hash).scrolled,[],hash+' leaves the usable page intact');
}
assert.deepEqual(visit('').lookups,[],'an absent fragment needs no scroll');
console.log('Public fragments: malformed escapes do not interrupt initialization; valid anchors still scroll.');
