import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,rmSync,existsSync} from 'node:fs';
import os from 'node:os';import path from 'node:path';
import vm from 'node:vm';
import {prepareSite} from '../scripts/prepare-site.mjs';
import {languages} from '../scripts/site-layout.mjs';
import {elements} from './helpers/html.mjs';
const out=mkdtempSync(path.join(os.tmpdir(),'avalon-site-routes-'));
const policies={window:{}};
vm.createContext(policies);
for(const name of ['policy-copy','policy-pages'])vm.runInContext(readFileSync(new URL('../site/language/'+name+'.js',import.meta.url),'utf8'),policies);
const homeText={window:{}};
vm.createContext(homeText);
vm.runInContext(readFileSync(new URL('../site/language/game-base.js',import.meta.url),'utf8')+';window.I18N=I18N;',homeText);
vm.runInContext(readFileSync(new URL('../site/language/locales.js',import.meta.url),'utf8'),homeText);
const paragraphs=html=>[...html.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/g)].map(match=>match[1]).filter(text=>text!=='Play Avalon Now').sort();
try{
 prepareSite(out);
 for(const lang of languages)for(const page of ['how-to-play','privacy-policy','terms','about']){
  const route=page+'/'+lang+'/',html=readFileSync(path.join(out,route,'index.html'),'utf8');
  const links=elements(html,'link');
  assert.equal(links.filter(l=>l.rel==='canonical').length,1);
  assert.ok(links.some(l=>l.rel==='canonical'&&l.href==='https://playavalonnow.com/'+route));
  assert.equal(links.filter(l=>l.rel==='alternate'&&l.hreflang!=='x-default').length,languages.length,'all language alternates');
  assert.equal(elements(html,'h1').length,1,'one static page heading');
  assert.equal((html.match(/id="privacy-additions"/g)||[]).length,page==='privacy-policy'?1:0,'no duplicate privacy content');
  assert.equal((html.match(/id="project-credits"/g)||[]).length,page==='about'?1:0,'credits live only on About');
  const anchors=elements(html,'a');
  if(page==='how-to-play'){
   const id=lang==='zh-cn'?'zh':lang==='zh-tw'?'zh-TW':lang,{I18N,AvalonLocales:locales}=homeText.window,pack=locales.packs[id]||{},words=Object.assign({},I18N.en,I18N[id]||{},pack.messages||{});
   const facts=html.match(/<div class="facts">([\s\S]*?)<\/div><\/div>/);
   assert.ok(facts&&!html.includes('guide:facts'),route+' fact strip is built');
   assert.deepEqual([...facts[0].matchAll(/<b>([\s\S]*?)<\/b>/g)].map(m=>m[1].replaceAll('&amp;','&')),[words.feat1,words.feat2,words.feat3,pack.extra.homeAccess],route+' fact strip matches the homepage hero');
  }
  if(page==='privacy-policy'||page==='terms'){
   const toc=elements(html,'aside').filter(node=>node.class==='policy-toc');
   assert.equal(toc.length,1,'one persistent contents navigation');
   assert.doesNotMatch(html,/<details class="policy-toc"/,'contents navigation has no collapse control');
   const mobile=elements(html,'button').find(node=>node.class==='policy-mobile-nav');
   assert.equal(mobile?.['aria-haspopup'],'dialog','mobile contents opens a section sheet');
   assert.equal(mobile?.['aria-expanded'],'false','mobile contents starts closed');
   const headings=elements(html,'h2').filter(node=>node.id!=='privacy-glance');
   const targets=anchors.filter(node=>/^#section-\d+$/.test(node.href));
   assert.equal(targets.length,headings.length,'every policy section is reachable');
   assert.deepEqual(targets.map(node=>node.href.slice(1)),headings.map(node=>node.id),'static anchors match headings in order');
   assert.equal(elements(html,'section').filter(node=>node.class==='policy-section').length,headings.length,'each policy section groups its heading and paragraphs');
   const id=lang==='zh-cn'?'zh':lang==='zh-tw'?'zh-TW':lang,kind=page==='privacy-policy'?'privacy':'legal';
   let original=policies.window.AvalonPolicies.get(id,kind);
   if(kind==='privacy')original=policies.window.AvalonPrivacyPage(original,id);
   const main=html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)[1];
   assert.deepEqual(paragraphs(main),paragraphs(original),'layout preserves every factual disclosure and terms paragraph');
   if(page==='privacy-policy'){
    assert.ok(html.indexOf('class="policy-glance"')<html.indexOf('class="policy-section"'),'summary precedes the full policy');
    assert.ok(!targets.some(node=>node.href==='#privacy-glance'),'summary is not duplicated in the contents');
    assert.equal((main.match(/id="account-privacy"/g)||[]).length,1,'account disclosures keep one anchor');
    assert.doesNotMatch(main,/<section id="account-privacy"/,'account wrapper cannot nest later reading sections');
   }
  }
  if(page!=='how-to-play'){
   assert.ok(links.some(node=>node.href?.includes('/assets/css/public-pages.css?')),'document pages use the shared editorial styles');
  }
  for(const name of ['how-to-play','privacy-policy','terms','about'])assert.ok(anchors.some(l=>l.href==='../../'+name+'/'+lang+'/'),'static localized navigation '+name);
  for(const element of [...elements(html,'script'),...links]){
   const href=element.src||element.href;if(!href||/^https?:/.test(href))continue;
   assert.ok(existsSync(path.resolve(out,route,href.split('?')[0])),'packaged asset '+route+' '+href);
  }
 }
 const redirects=readFileSync(path.join(out,'_redirects'),'utf8').trim().split('\n').map(line=>line.split(' '));
 const targets=new Map(redirects.map(([from,to,status])=>{assert.equal(status,'301');return [from,to];}));
 assert.equal(targets.size,redirects.length,'no duplicate redirect sources');
 for(const [from,to] of targets){
  assert.notEqual(from,to,'no self redirect');assert.ok(!targets.has(to),'all aliases redirect directly, never chain');
  assert.ok(existsSync(path.join(out,to,'index.html')),'redirect target is a real page');
 }
 assert.equal(targets.get('/how-to-play/'),'/how-to-play/en/');
 for(const page of ['how-to-play','privacy-policy','terms','about']){
  const root=readFileSync(path.join(out,page,'index.html'),'utf8');
  assert.ok(!root.includes('<script>'),'fallback has a single deterministic language target');
  assert.equal(elements(root,'link').find(x=>x.rel==='canonical').href,'https://playavalonnow.com/'+page+'/en/');
 }
 const xml=readFileSync(path.join(out,'sitemap.xml'),'utf8');assert.equal((xml.match(/<loc>/g)||[]).length,languages.length*5);
 assert.equal(xml,readFileSync(new URL('../site/meta/sitemap.xml',import.meta.url),'utf8'),'source and output sitemap agree');
 console.log('Content routing: 36 localized static pages, reciprocal alternates, named navigation, 45 sitemap entries and legacy route preservation.');
}finally{rmSync(out,{recursive:true,force:true});}
