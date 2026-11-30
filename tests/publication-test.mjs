import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readdirSync,readFileSync,lstatSync} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {prepareSite} from '../scripts/prepare-site.mjs';
import {languages,readmes,sourceForPublic} from '../scripts/site-layout.mjs';
import {elements} from './helpers/html.mjs';
const first=mkdtempSync(path.join(os.tmpdir(),'avalon-site-first-')),second=mkdtempSync(path.join(os.tmpdir(),'avalon-site-second-'));
function hashes(root,dir=''){
 return readdirSync(path.join(root,dir)).sort().flatMap(name=>{const relative=path.join(dir,name),full=path.join(root,relative);return lstatSync(full).isDirectory()?hashes(root,relative):[[relative,createHash('sha256').update(readFileSync(full)).digest('hex')]];});
}
try{
 prepareSite(first);prepareSite(second);assert.deepEqual(hashes(first),hashes(second),'publication deterministic');
 for(const lang of languages){
  const source=readFileSync(sourceForPublic(lang+'/index.html'),'utf8'),published=readFileSync(path.join(first,lang,'index.html'),'utf8');
  let position=0;
  // Head metadata and unused helper loading are generated; the visible guide body is preserved.
  for(const part of source.slice(source.indexOf('<body>')).split(/<!-- guide:[\w-]+ -->/)){
   const next=published.indexOf(part,position);assert.ok(next>=position,'preserve '+lang+' source outside shared guide slots');position=next+part.length;
  }
  assert.ok(!published.includes('<!-- guide:'),'expand all shared guide slots');
  assert.equal((published.match(/class="[^"]*\bmodule-reference\b[^"]*"/g)||[]).length,3,'publish module quick reference');
 }
 const files=hashes(first).map(([name])=>name);
 for(const name of [...readmes,'README.zh-CN.md']){
  const readme=readFileSync(path.join(first,name),'utf8');
  const languageLinks=elements(readme,'a').filter(link=>link.href?.endsWith('.md')).slice(0,readmes.length);
  assert.deepEqual(languageLinks.map(link=>path.posix.normalize(path.posix.join(path.posix.dirname(name),link.href))),readmes,'language navigation resolves from '+name);
  for(const image of elements(readme,'img').filter(image=>!/^https?:/.test(image.src))){
   assert.ok(files.includes(path.posix.normalize(path.posix.join(path.posix.dirname(name),image.src))),'README image resolves from '+name);
  }
 }
 assert.ok(!readmes.includes('README.zh-CN.md'),'Chinese source is grouped under docs/readme; only its published alias remains');
 assert.ok(files.includes('index.html')&&files.includes('service-worker.js')&&files.includes('assets/js/game-base.js'));
 assert.ok(files.includes('docs/RELEASE.md'),'preserve published maintenance URL');
 for(const internal of ['AGENTS.md','CLAUDE.md','docs/EMERGENCY.md','docs/OWNER_HANDBOOK_ZH.md','docs/FIREBASE_OPERATIONS.md','docs/MONITORING.md'])assert.ok(!files.includes(internal),'never publish internal file '+internal);
 assert.ok(files.every(file=>!/\.prompt\.txt$/.test(file)&&!file.startsWith('docs/design')),'never publish image prompts or design strategy');
 for(const [name] of hashes(first).filter(([name])=>/\.(md|html|js|txt|json)$/.test(name)))assert.ok(!/\/Users\/|lorrainewong\.dev/.test(readFileSync(path.join(first,name),'utf8')),'no local paths or personal domains in '+name);
 assert.ok(files.every(file=>!file.startsWith('site/')&&!file.startsWith('tests/')&&!file.startsWith('firebase/')&&!file.includes('.git/')),'exclude maintenance internals');
 assert.throws(()=>prepareSite(path.join(os.tmpdir(),'unrelated-owner-folder')),/Output must/,'protect unrelated output directories');
 console.log('Publication: deterministic static files, nine stable guide URLs, preserved maintenance URLs and no private/developer deployment inputs.');
}finally{rmSync(first,{recursive:true,force:true});rmSync(second,{recursive:true,force:true});}
