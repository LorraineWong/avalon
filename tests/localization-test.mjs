import {readGameSource,readPublic} from './helpers/site.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { elements } from './helpers/html.mjs';
const read=readPublic;
const context={window:{}};
vm.createContext(context);
vm.runInContext(read('assets/js/locales.js'),context);
const registry=context.window.AvalonLocales, source=readGameSource();
const shellVersion=read('service-worker.js').match(/avalon-shell-v(\d+)/)?.[1];
assert.ok(shellVersion,'service worker cache version');
vm.runInContext(read('assets/js/game-base.js')+';globalThis.base={messages:I18N,roles:ROLE_TXT};',context);
const {base}=context;
assert.equal(registry.languages.length,9);
assert.equal(new Set(registry.languages.map(l=>l.id)).size,registry.languages.length);
const placeholders=s=>(s.match(/\{\d\}/g)||[]).sort();
for(const language of registry.languages){
 const {id,tag,route}=language, pack=registry.packs[id];
 assert.equal(pack.shell.length,6);
 assert.deepEqual(Object.keys(pack.extra).sort(),Object.keys(registry.packs.en.extra).sort());
 if(!['en','zh'].includes(id)){
  assert.deepEqual(Object.keys(pack.messages).sort(),Object.keys(base.messages.en).sort(),id+' message coverage');
  for(const [key,text] of Object.entries(pack.messages)){
   assert.ok(text.trim(),id+' empty '+key);
   assert.deepEqual(placeholders(text),placeholders(base.messages.en[key]),id+' placeholders '+key);
   assert.deepEqual((text.match(/<\/?b>/g)||[]),(base.messages.en[key].match(/<\/?b>/g)||[]),id+' inline markup '+key);
  }
  assert.deepEqual(Object.keys(pack.roles).sort(),Object.keys(base.roles.en).sort(),id+' role coverage');
  for(const [role,text] of Object.entries(pack.roles))assert.ok(text.length===2&&text.every(Boolean),id+' role '+role);
  for(const kind of ['privacy','legal'])assert.ok(pack.policies[kind].length>500,id+' '+kind);
 }
 const guide=read(route+'/index.html');
 assert.ok(guide.includes('<html lang="'+tag+'">'),id+' HTML language');
 const links=elements(guide,'link');
 assert.ok(links.some(link=>link.rel==='canonical'&&link.href==='https://playavalonnow.com/how-to-play/'+route+'/'),id+' canonical');
 assert.equal((guide.match(/class="character-card /g)||[]).length,17,id+' guide roles');
 for(const other of registry.languages)assert.ok(links.some(link=>link.hreflang===other.tag&&link.href==='https://playavalonnow.com/how-to-play/'+other.route+'/'),id+' alternate '+other.id);
 assert.ok(guide.includes('assets/js/locales.js?v='+shellVersion),id+' locale script matches cache version');
 assert.ok(registry.credits[id]?.text.trim(),id+' localized artwork credits');
 assert.doesNotMatch(registry.credits[id].text,/Claude Code|Codex|GPT/,id+' creation credits omit tool names');
 assert.ok(read('sitemap.xml').includes('/'+route+'/</loc>'),id+' sitemap');
}
assert.ok(read('service-worker.js').includes('./assets/js/locales.js?v='+shellVersion),'offline locale data');
console.log('Nine languages: complete messages, placeholders, markup, 17 roles, policies, guide metadata and offline shell.');
