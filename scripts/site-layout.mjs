import {readdirSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {monitorPath} from './monitor-route.mjs';
const privateMonitorPath=monitorPath();
export const repositoryRoot=fileURLToPath(new URL('../',import.meta.url));
export const languages=['en','zh-cn','zh-tw','ru','es','pt','vi','ja','ko'];
export const readmes=['README.md','docs/readme/zh-CN.md','docs/readme/zh-TW.md','docs/readme/ru.md','docs/readme/es.md','docs/readme/pt.md','docs/readme/vi.md','docs/readme/ja.md','docs/readme/ko.md'];
export const entries=[
 ['site/meta/favicon.ico','favicon.ico'],['site/index.html','index.html'],['site/assets','assets'],['site/vendor','vendor'],['site/config','config'],
 ...['locales','game-base','project-copy','policy-copy','policy-pages','feedback-copy','account-copy'].map(name=>['site/language/'+name+'.js','assets/js/'+name+'.js']),
 ...languages.map(lang=>['site/language/'+lang,lang]),
 ...['privacy','unofficial-notice','support','maintenance'].map(page=>['site/pages/'+page,page]),
 ['site/pwa/service-worker.js','service-worker.js'],['site/pwa/manifest.webmanifest','manifest.webmanifest'],
 ['site/meta/robots.txt','robots.txt'],['site/meta/sitemap.xml','sitemap.xml'],['dev','dev'],
 ['docs/README.md','docs/README.md'],['docs/licenses','docs/licenses'],['docs/screenshots','docs/screenshots'],
 ...['development','game','policies'].flatMap(group=>readdirSync(path.join(repositoryRoot,'docs',group)).filter(name=>name.endsWith('.md')).map(name=>['docs/'+group+'/'+name,'docs/'+name])),
 ...[...readmes,'CONTRIBUTING.md','LICENSE','NOTICE'].map(name=>[name,name]),
 // Keep the previously published Chinese README URL without a root source file.
 ['docs/readme/zh-CN.md','README.zh-CN.md']
];
if(privateMonitorPath)entries.push(['site/pages/admin',privateMonitorPath],
 ['site/assets/js/admin.js',privateMonitorPath+'/_/console.js'],
 ['site/assets/js/admin-copy.js',privateMonitorPath+'/_/copy.js'],
 ['site/assets/js/admin-model.js',privateMonitorPath+'/_/model.js'],
 ['site/assets/css/admin.css',privateMonitorPath+'/_/style.css'],
 ['site/config/admin.js',privateMonitorPath+'/_/config.js']);
if(existsSync(path.join(repositoryRoot,'site/meta/CNAME')))entries.push(['site/meta/CNAME','CNAME']);
export function sourceForPublic(publicPath){
 const clean=publicPath.replace(/^\.\//,'').replace(/\/$/,'');
 const named=clean.match(/^(how-to-play|privacy-policy|terms|about)\/(en|zh-cn|zh-tw|ru|es|pt|vi|ja|ko)(?:\/index.html)?$/);
 if(named){const [,kind,lang]=named;return path.join(repositoryRoot,kind==='how-to-play'?'site/language/'+lang+'/index.html':'site/pages/'+({'privacy-policy':'privacy',terms:'unofficial-notice',about:'support'}[kind])+'/index.html');}
 const match=entries.filter(([,dest])=>clean===dest||clean.startsWith(dest+'/')).sort((a,b)=>b[1].length-a[1].length)[0];
 if(!match)throw Error('Unmapped public path: '+publicPath);
 return path.join(repositoryRoot,match[0],clean.slice(match[1].length));
}
export function publicForSource(source){
 const clean=path.relative(repositoryRoot,source).split(path.sep).join('/');
 const match=entries.filter(([origin])=>clean===origin||clean.startsWith(origin+'/')).sort((a,b)=>b[0].length-a[0].length)[0];
 return match?match[1]+clean.slice(match[0].length):null;
}
