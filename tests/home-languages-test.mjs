// Each language has its own homepage at /?lang=<id>: own <html lang>, title, description,
// self-referencing canonical, the same reciprocal hreflang set, and a sitemap entry.
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import {prepareSite} from '../scripts/prepare-site.mjs';
import worker from '../worker/index.mjs';
import {elements} from './helpers/html.mjs';

const origin='https://playavalonnow.com/';
const context={window:{}};vm.createContext(context);
vm.runInContext(readFileSync(new URL('../site/language/locales.js',import.meta.url),'utf8'),context);
const registry=context.window.AvalonLocales,copy=JSON.parse(readFileSync(new URL('../site/language/seo-copy.json',import.meta.url),'utf8'));
const out=mkdtempSync(path.join(os.tmpdir(),'avalon-site-'));
try{
  prepareSite(out);
  const read=file=>readFileSync(path.join(out,file),'utf8');
  const urlFor=id=>id==='en'?origin:origin+'?lang='+id;
  const expected=[...registry.languages.map(l=>[l.tag,urlFor(l.id)]),['x-default',origin]].sort().join('\n');
  for(const {id,tag,route} of registry.languages){
    const html=id==='en'?read('index.html'):read('_home/'+route+'/index.html'),meta=elements(html,'meta'),links=elements(html,'link');
    const title=id==='en'?registry.packs.en.extra.pageTitle:registry.packs[id].extra.pageTitle+' | Play Avalon Now';
    assert.ok(html.includes('<html lang="'+tag+'"'),id+' html lang');
    assert.ok(html.includes('<title>'+title.replaceAll('&','&amp;')+'</title>'),id+' title');
    for(const field of ['description','og:description','twitter:description'])assert.equal(meta.find(m=>m.name===field||m.property===field)?.content,copy[id].home.description,id+' '+field);
    assert.equal(links.find(l=>l.rel==='canonical')?.href,urlFor(id),id+' canonical');
    assert.equal(meta.find(m=>m.property==='og:url')?.content,urlFor(id),id+' og:url');
    assert.equal(links.filter(l=>l.rel==='alternate').map(l=>[l.hreflang,l.href]).sort().join('\n'),expected,id+' reciprocal hreflang');
    assert.equal((html.match(/<h1\b/g)||[]).length,1,id+' one H1');
    assert.match(html,/<header class="av-header">/,id+' static header');
    assert.ok(!html.includes('<!-- home:'),id+' markers replaced');
    if(id!=='en')assert.ok(html.includes('href="./?lang='+id+'"'),id+' static navigation keeps the language');
  }
  assert.ok(read('index.html').includes('href="./"'),'English home link has no ?lang=en duplicate');
  // Guides: stable role and player-count anchors and the player-count question in every language.
  for(const {id,route} of registry.languages){
    const guide=read('how-to-play/'+route+'/index.html');
    for(const anchor of ['role-merlin','role-assassin','role-oberon','players-5','players-9','players-10','faq-players'])assert.equal(guide.split('id="'+anchor+'"').length,2,route+' '+anchor);
    assert.ok(guide.includes('<summary>'+copy[id].guide.faqPlayers.question+'</summary>'),route+' player-count FAQ');
  }
  const sitemap=read('sitemap.xml');
  for(const {id} of registry.languages)assert.ok(sitemap.includes('<loc>'+urlFor(id)+'</loc>'),id+' homepage in sitemap');
}finally{rmSync(out,{recursive:true,force:true});}

// Worker: /?lang=<id> serves that language's document; unknown or English stays on the base page;
// the build path itself is never public.
const calls=[],env={ASSETS:{fetch:async r=>{calls.push(new URL(r.url).pathname);return new Response('page',{status:200,headers:{'content-type':'text/html'}});}}};
const served=async url=>{await worker.fetch(new Request(url),env);return calls.at(-1);};
assert.equal(await served(origin+'?lang=ja'),'/_home/ja/');
assert.equal(await served(origin+'?lang=zh-TW&utm_source=x'),'/_home/zh-tw/');
assert.equal(await served(origin+'index.html?lang=zh'),'/_home/zh-cn/');
assert.equal(await served(origin+'?lang=en'),'/');
assert.equal(await served(origin+'?lang=xx'),'/');
assert.equal(await served(origin),'/');
for(const url of [origin+'_home/ja/',origin+'_home/ja/index.html',origin+'_home'])assert.equal((await worker.fetch(new Request(url),env)).status,404,url);
const fallback={ASSETS:{fetch:async r=>{calls.push(new URL(r.url).pathname);return new Response('',{status:new URL(r.url).pathname.startsWith('/_home/')?404:200});}}};
await worker.fetch(new Request(origin+'?lang=ko'),fallback);assert.equal(calls.at(-1),'/','missing language document falls back to the base page');
assert.ok(JSON.parse(readFileSync(new URL('../config/wrangler.jsonc',import.meta.url),'utf8')).assets.run_worker_first.includes('/_home/*'),'build path routes through the Worker');
console.log('Home languages: nine homepages with own lang, title, description and canonical, reciprocal hreflang, sitemap entries, guide anchors and Worker routing.');
