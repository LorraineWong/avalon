/* Named, language-specific static pages. Legacy source routes remain compatible. */
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {localizeHome} from './home-content.mjs';
function setMetadata(html,attribute,name,value){
  const tag='<meta '+attribute+'="'+name+'" content="'+value+'" />';
  const existing=new RegExp('<meta\\b[^>]*\\b'+attribute+'="'+name+'"[^>]*>');
  return existing.test(html)?html.replace(existing,()=>tag):html.replace('</head>',tag+'\n</head>');
}
export function writeContentPages(root,out){
  const context={window:{matchMedia:()=>({matches:false,addEventListener(){}}),addEventListener(){}},URL,localStorage:{getItem:()=>null},document:{documentElement:{lang:'en',dataset:{}},querySelector:()=>null,querySelectorAll:()=>[],addEventListener(){}}};
  vm.createContext(context);
  for(const name of ['locales','project-copy','policy-copy','policy-pages'])vm.runInContext(readFileSync(path.join(root,'site/language/'+name+'.js'),'utf8'),context);
  vm.runInContext(readFileSync(path.join(root,'site/assets/js/project.js'),'utf8'),context);
  vm.runInContext(readFileSync(path.join(root,'site/assets/js/guide.js'),'utf8'),context);
  vm.runInContext(readFileSync(path.join(root,'site/assets/js/site-shell.js'),'utf8'),context);
  const searchCopy=JSON.parse(readFileSync(path.join(root,'site/language/seo-copy.json'),'utf8'));
  const homeCopy=JSON.parse(readFileSync(path.join(root,'site/language/home-copy.json'),'utf8'));
  const escape=value=>value.replaceAll('&','&amp;').replaceAll('\"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const {AvalonShell:shell,AvalonLocales:registry,AvalonPolicies:policies,AvalonProject:project}=context.window;
  const origin='https://playavalonnow.com/';
  const names={guide:'how-to-play',privacy:'privacy-policy',legal:'terms',support:'about'};
  const items=[];
  for(const language of registry.languages){
    for(const [kind,name] of Object.entries(names)){
      const {id,tag,route}=language;
      const source=kind==='guide'?'site/language/'+route+'/index.html':'site/pages/'+({privacy:'privacy',legal:'unofficial-notice',support:'support'}[kind])+'/index.html';
      let html=readFileSync(path.join(root,source),'utf8');
      const unused=kind==='guide'?['project-copy','project','policy-copy','policy-pages']:kind==='support'?['policy-copy','policy-pages']:['project-copy','project'];
      html=html.replace(/<script\b[^>]*src="[^"]*\/([^/"]+)\.js(?:\?[^"]*)?"[^>]*><\/script>\s*/g,(tag,file)=>unused.includes(file)?'':tag);
      const copy=searchCopy[id]?.[kind];
      if(!copy?.title?.trim()||!copy?.description?.trim())throw Error('Missing search copy: '+id+'/'+kind);
      const title=escape(copy.title+' | Play Avalon Now'), description=escape(copy.description);
      html=html.replace(/<title>[\s\S]*?<\/title>/,'<title>'+title+'</title>');
      html=setMetadata(html,'name','description',description);
      if(kind==='guide'){
        const guide=context.window.AvalonGuide, extra=registry.packs[id].extra;
        html=html.replace('<!-- guide:quick-start -->','<p class="lead guide-quick-start">'+escape(extra.quickStart)+'</p>');
        html=html.replace('<!-- guide:optional-title -->',escape(extra.optionalGuide));
        html=html.replace('<!-- guide:roles-intro -->',escape(extra.guideRoleIntro));
        html=html.replace('<!-- guide:modules -->',guide.modules(id));
        html=html.replace('<!-- guide:players -->',guide.players(id));
        html=html.replace('<!-- guide:player-note -->',guide.copy(id).hint);
        const faq=copy.faqPlayers;if(!faq?.question?.trim()||!faq?.answer?.trim())throw Error('Missing player-count FAQ: '+id);
        html=html.replace('<!-- guide:faq-players -->','<details id="faq-players"><summary>'+escape(faq.question)+'</summary><p>'+escape(faq.answer)+'</p></details>');
        // First-game tips render as cards, like the four rule steps above them.
        html=html.replace('<!-- guide:tips -->','<section id="tips"><div class="kicker">'+escape(extra.tipsKicker)+'</div><h2>'+escape(extra.tipsTitle)+'</h2><div class="grid">'+extra.tips.map(([title,text])=>'<article class="card"><strong>'+escape(title)+'</strong><p>'+escape(text)+'</p></article>').join('')+'</div></section>');
        // Legacy guides remain readable without JS as well as redirect-compatible.
        writeFileSync(path.join(out,route,'index.html'),html);
      }
      const dest=name+'/'+route+'/';
      if(kind!=='guide'){
        let content=kind==='support'?project.render(id):policies.get(id,kind);
        if(kind!=='support')content=content.replace(/<h1>[\s\S]*?<\/h1>/,'<h1>'+escape(registry.packs[id].shell[{privacy:2,legal:3}[kind]])+'</h1>');
        if(kind==='privacy')content=context.window.AvalonPrivacyPage(content,id);
        if(kind!=='support')content=context.window.AvalonPolicyLayout(content,id);
        html=html.replace(/<main\b[^>]*>[\s\S]*?<\/main>/,'<main class="wrap legal-main'+(kind==='support'?' project-page document-page':' policy-page document-page')+'">'+content+'</main>');
      }
      html=html.replace(/<html lang="[^"]*">/,'<html lang="'+tag+'">');
      html=html.replace(/<link rel="canonical"[^>]*>/,'<link rel="canonical" href="'+origin+dest+'" />');
      const socialTitle=title, socialDescription=description;
      for(const [attribute,name,value] of [
        ['property','og:site_name','Play Avalon Now'],['property','og:locale',({en:'en_US','zh-CN':'zh_CN','zh-TW':'zh_TW',ru:'ru_RU',es:'es_ES',pt:'pt_BR',vi:'vi_VN',ja:'ja_JP',ko:'ko_KR'}[tag])],['property','og:url',origin+dest],['property','og:title',socialTitle],
        ['property','og:description',socialDescription],['name','twitter:title',socialTitle],
        ['name','twitter:description',socialDescription]
      ])html=setMetadata(html,attribute,name,value);
      html=html.replace(/<link rel="alternate"[^>]*>/g,'');
      html=html.replace('</head>',registry.languages.map(l=>'<link rel="alternate" hreflang="'+l.tag+'" href="'+origin+name+'/'+l.route+'/" />').join('\n')+'\n<link rel="alternate" hreflang="x-default" href="'+origin+name+'/en/" />\n</head>');
      // All source documents live one directory below root; named pages live two below.
      html=html.replace(/((?:href|src)=")\.\.\//g,'$1../../');
      // Static play links keep the current language, even without JavaScript.
      if(id!=='en')html=html.replace(/href="\.\.\/\.\.\/"/g,'href="../../?lang='+id+'"');
      html=html.replace(/<body>\s*<nav\b[\s\S]*?<\/nav>/,'<body>'+shell.header(id,'../../',kind));
      html=html.replace(/<footer>[\s\S]*?<\/footer>/,shell.footer(id,'../../'));
      const target=path.join(out,dest,'index.html');mkdirSync(path.dirname(target),{recursive:true});writeFileSync(target,html);items.push(dest);
    }
  }
  // The homepage footer is static HTML, so credits are readable without JavaScript.
  const homeFile=path.join(out,'index.html'),home=readFileSync(homeFile,'utf8');
  if(!home.includes('<!-- home:footer -->'))throw Error('Missing homepage footer marker');
  if(!home.includes('<!-- home:header -->'))throw Error('Missing homepage header marker');
  // Theme, language and menu controls need JavaScript, so the static header keeps the brand and links only.
  const staticHeader=shell.header('en','./','home').replace(/<div class="av-controls">[\s\S]*?<\/div><\/header>$/,'</header>');
  writeFileSync(homeFile,home.replace('<!-- home:header -->',staticHeader).replace('<!-- home:footer -->',shell.footer('en','./')));
  // Each other language gets its own homepage document, served by the Worker at /?lang=<id>.
  // It is the same game page with that language's head, canonical and static header/footer.
  const locales={en:'en_US','zh-CN':'zh_CN','zh-TW':'zh_TW',ru:'ru_RU',es:'es_ES',pt:'pt_BR',vi:'vi_VN',ja:'ja_JP',ko:'ko_KR'};
  for(const language of registry.languages){
    const {id,tag,route}=language;if(id==='en')continue;
    const extra=registry.packs[id].extra,description=searchCopy[id]?.home?.description;
    if(!extra.pageTitle?.trim()||!description?.trim())throw Error('Missing homepage search copy: '+id);
    const title=escape(extra.pageTitle+' | Play Avalon Now'),url=origin+'?lang='+id;
    let html=localizeHome(home,language,homeCopy).replace(/<html lang="[^"]*"/,'<html lang="'+tag+'"');
    html=html.replace(/<title>[\s\S]*?<\/title>/,'<title>'+title+'</title>');
    html=html.replace(/<link rel="canonical"[^>]*>/,'<link rel="canonical" href="'+url+'" />');
    html=html.replace(/\s*<meta property="og:locale:alternate"[^>]*>/g,'');
    for(const [attribute,name,value] of [['name','description',escape(description)],['property','og:title',title],['property','og:description',escape(description)],['property','og:locale',locales[tag]],['property','og:url',url],['name','twitter:title',title],['name','twitter:description',escape(description)]])html=setMetadata(html,attribute,name,value);
    const header=shell.header(id,'./','home').replace(/<div class="av-controls">[\s\S]*?<\/div><\/header>$/,'</header>');
    html=html.replace('<!-- home:header -->',header).replace('<!-- home:footer -->',shell.footer(id,'./'));
    const target=path.join(out,'_home',route,'index.html');mkdirSync(path.dirname(target),{recursive:true});writeFileSync(target,html);
  }
  // Page-name roots have a useful default even when typed without a language.
  for(const name of Object.values(names)){
    const html='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Play Avalon Now</title><link rel="canonical" href="'+origin+name+'/en/"><meta http-equiv="refresh" content="0;url=en/"></head><body><p><a href="en/">Continue to Avalon Online</a></p><p>'+escape(registry.packs.en.extra.credits)+'</p></body></html>';
    writeFileSync(path.join(out,name,'index.html'),html);
  }
  const redirects=[];
  for(const name of Object.values(names)){
    for(const suffix of ['', '/', '/index.html']) redirects.push('/'+name+suffix+' /'+name+'/en/ 301');
    for(const language of registry.languages){
      const dest='/'+name+'/'+language.route+'/';
      redirects.push(dest.slice(0,-1)+' '+dest+' 301',dest+'index.html '+dest+' 301');
    }
  }
  for(const language of registry.languages){
    for(const suffix of ['', '/', '/index.html']) redirects.push('/'+language.route+suffix+' /how-to-play/'+language.route+'/ 301');
  }
  for(const [legacy,name] of Object.entries({privacy:'privacy-policy','unofficial-notice':'terms',support:'about'})){
    for(const suffix of ['', '/', '/index.html']) redirects.push('/'+legacy+suffix+' /'+name+'/en/ 301');
  }
  writeFileSync(path.join(out,'_redirects'),redirects.join('\n')+'\n');
  const homes=registry.languages.filter(l=>l.id!=='en').map(l=>'?lang='+l.id);
  const xml='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+['',...homes,...items].map(dest=>'  <url><loc>'+origin+dest+'</loc></url>').join('\n')+'\n</urlset>\n';
  writeFileSync(path.join(out,'sitemap.xml'),xml);
  return items.length+Object.keys(names).length+1;
}
