/* Named, language-specific static pages. Legacy source routes remain compatible. */
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {localizeHome} from './home-content.mjs';
// Date of the last content change, so search engines know when to recrawl. Update it with each release that changes page content.
export const SITEMAP_LASTMOD='2026-12-06';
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
  // Recommended setups come from the game's own rules block, so the guide matches the lobby.
  vm.runInContext(readFileSync(path.join(root,'site/language/game-base.js'),'utf8')+';globalThis.__base={I18N,ROLE_TXT};',context);
  const appSource=readFileSync(path.join(root,'site/assets/js/app.js'),'utf8'), rulesBlock=appSource.slice(appSource.indexOf('// rules:start'),appSource.indexOf('// rules:end'));
  if(!rulesBlock.includes('const PRESETS'))throw Error('Rules block with PRESETS not found in app.js');
  vm.runInContext('(function(){const t=k=>k;'+rulesBlock+';globalThis.__rules={PRESETS,presetSettings,buildRoles,ROLE_META:typeof ROLE_META==="undefined"?null:ROLE_META};})();',context);
  const searchCopy=JSON.parse(readFileSync(path.join(root,'site/language/seo-copy.json'),'utf8'));
  const socialCopy=JSON.parse(readFileSync(path.join(root,'site/language/social-copy.json'),'utf8'));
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
      const title=escape(copy.title), description=escape(copy.description);
      html=html.replace(/<title>[\s\S]*?<\/title>/,'<title>'+title+'</title>');
      html=setMetadata(html,'name','description',description);
      if(kind==='guide'){
        const guide=context.window.AvalonGuide, extra=registry.packs[id].extra;
        html=html.replace('<!-- guide:quick-start -->','<p class="lead guide-quick-start">'+escape(extra.quickStart)+'</p>');
        html=html.replace('<!-- guide:optional-title -->','<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5Z"/></svg>'+escape(extra.optionalGuide));
        html=html.replaceAll('<!-- guide:advanced-label -->',escape(copy.advancedLabel));
        html=html.replace('<!-- guide:roles-intro -->',escape(extra.guideRoleIntro));
        html=html.replace('<!-- guide:modules -->',guide.modules(id));
        html=html.replace('<!-- guide:players -->',guide.players(id));
        html=html.replace('<!-- guide:player-note -->',guide.copy(id).hint);
        const faq=copy.faqPlayers,groups=copy.faqGroups;
        if(!faq?.question?.trim()||!faq?.answer?.trim()||groups?.length!==3||groups.some(g=>!g.title?.trim()||!g.questions?.length||g.questions.some(q=>!q.question?.trim()||!q.answer?.trim())))throw Error('Missing grouped guide FAQ: '+id);
        html=html.replace('<!-- guide:faq -->','<div class="guide-faq-groups">'+groups.map((group,i)=>{
          const questions=i===0?[{...faq,id:'faq-players'},...group.questions]:group.questions;
          return '<section class="guide-faq-group" aria-labelledby="faq-group-'+i+'"><h3 id="faq-group-'+i+'">'+escape(group.title)+'</h3><div class="guide-faq-list">'+questions.map((q,j)=>'<details'+(q.id?' id="'+q.id+'"':i===2&&j===0?' id="faq-account"':'')+'><summary>'+escape(q.question)+'</summary><p>'+escape(q.answer)+'</p></details>').join('')+'</div></section>';
        }).join('')+'</div>');
        if(copy.rulesSteps?.length!==4||copy.startSteps?.length!==3||copy.navigation?.length!==6)throw Error('Missing guide flow: '+id);
        html=html.replace('<!-- guide:rules -->','<div class="grid guide-rule-steps">'+copy.rulesSteps.map(step=>'<article class="card"><strong>'+escape(step.title)+'</strong><p>'+escape(step.text)+'</p></article>').join('')+'</div>');
        html=html.replace('<!-- guide:start -->','<section id="getting-started" class="guide-start"><h2>'+escape(copy.startTitle)+'</h2><ol>'+copy.startSteps.map(step=>'<li>'+escape(step)+'</li>').join('')+'</ol></section>');
        html=html.replace('<!-- guide:navigation -->','<div class="guide-sections">'+['getting-started','rules','players','setups','roles','faq'].map((target,i)=>'<a href="#'+target+'">'+escape(copy.navigation[i])+'</a>').join('')+'</div>');
        // First-game tips render as cards, like the four rule steps above them.
        {
          const base=context.__base, rules=context.__rules, words=Object.assign({},base.I18N.en,base.I18N[id]||{},registry.packs[id]?.messages||{}), roles=Object.assign({},base.ROLE_TXT.en,base.ROLE_TXT[id]||{},registry.packs[id]?.roles||{});
          // The fact strip reuses the homepage hero's own words, so the two never drift apart.
          const factIcon=d=>'<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">'+d+'</svg>';
          const facts=[
            [factIcon('<circle cx="9" cy="8.5" r="3.2" /><path d="M3 19.5c.6-3.3 3-5 6-5s5.4 1.7 6 5" /><path d="M16 5.6a3.2 3.2 0 0 1 0 5.8M18 14.9c1.7.7 2.7 2.3 3 4.6" />'),words.feat1],
            [factIcon('<path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5Z" />'),words.feat2],
            [factIcon('<rect x="3" y="4" width="14" height="11" rx="2" /><path d="M7 20h6M10 15v5" /><rect x="16" y="10" width="5" height="10" rx="1" />'),words.feat3],
            [factIcon('<circle cx="12" cy="12" r="9" /><ellipse cx="12" cy="12" rx="4" ry="9" /><path d="M3 12h18" />'),extra.homeAccess]
          ];
          if(facts.some(([,text])=>!text?.trim()))throw Error('Missing guide fact copy: '+id);
          html=html.replace('<!-- guide:facts -->','<div class="facts">'+facts.map(([icon,text])=>'<div>'+icon+'<b>'+escape(text)+'</b></div>').join('')+'</div>');
          const setups=searchCopy[id]?.guide?.setups; if(!setups?.title||!setups?.intro||!setups?.link)throw Error('Missing setup guide copy: '+id);
          const side=r=>/^(assassin|morgana|mordred|oberon|minion|lancelotEvil|lunatic|brute|revealer|trickster)$/.test(r)?'evil':'good';
          const art=r=>'../assets/roles/'+({lancelotGood:'lancelot-good',lancelotEvil:'lancelot-evil'}[r]||r)+'.webp';
          const person=(r,count=1)=>'<li class="setup-person '+side(r)+'"><img src="'+art(r)+'" alt="'+escape(roles[r][0]+(count>1?' ×'+count:''))+'" loading="lazy" width="28" height="28" /><span aria-hidden="true">'+escape(roles[r][0])+'</span>'+(count>1?'<b aria-hidden="true">×'+count+'</b>':'')+'</li>';
          const cards=rules.PRESETS.map(p=>{
            const st=rules.presetSettings(p.id,10), built=rules.buildRoles(10,st); if(!built.roles)throw Error('Preset '+p.id+' is not valid at 10 players');
            const special=[...new Set(built.roles)].sort((x,y)=>(x==='servant'||x==='minion')-(y==='servant'||y==='minion')), count=r=>built.roles.filter(x=>x===r).length;
            const moduleName=k=>escape(words[k==='lady'?'optLady':k==='excalibur'?'optExcalibur':'optLancelotSwitch']);
            const moduleArt=k=>k==='lancelotSwitch'?'<span class="setup-module-pair"><img src="'+art('lancelotGood')+'" alt="'+escape(roles.lancelotGood[0])+'" loading="lazy" width="28" height="28" /><img src="'+art('lancelotEvil')+'" alt="'+escape(roles.lancelotEvil[0])+'" loading="lazy" width="28" height="28" /></span>':'<img src="../assets/modules/'+(k==='lady'?'lady-of-the-lake':'excalibur')+'.webp" alt="'+moduleName(k)+'" loading="lazy" width="28" height="28" />';
            const modules=['lancelotSwitch','lady','excalibur'].filter(k=>st[k]).map(k=>'<li class="setup-module">'+moduleArt(k)+'<span'+(k==='lancelotSwitch'?'':' aria-hidden="true"')+'>'+moduleName(k)+'</span></li>').join('');
            const group=(cls,label,items)=>items?'<div class="setup-group '+cls+'"><span class="setup-label">'+escape(label)+'</span><ul>'+items+'</ul></div>':'';
            return '<article class="setup-row level-'+p.level+'"><div class="setup-id"><h3>'+escape(words[p.key])+'</h3><div class="setup-tags"><span class="setup-level" role="img" aria-label="'+escape(words.presetLevel.replace('{0}',p.level))+'">'+[1,2,3,4].map(i=>'<i'+(i<=p.level?' class="on"':'')+'></i>').join('')+'</span><span class="setup-players">'+escape(words.presetMin.replace('{0}',p.min))+'</span></div><p>'+escape(words[p.key+'Hint'])+'</p></div>'
              +'<div class="setup-cast">'+group('good',words.goodCamp,special.filter(r=>side(r)==='good').map(r=>person(r,count(r))).join(''))+group('evil',words.evilCamp,special.filter(r=>side(r)==='evil').map(r=>person(r,count(r))).join(''))+group('modules',words.presetModules,modules)+'</div></article>';
          }).join('');
          html=html.replace('<!-- guide:setups-link -->','<a href="#setups">'+escape(setups.link)+'</a>');
          html=html.replace('<!-- guide:setups -->','<section id="setups"><div class="kicker">'+escape(words.presets)+'</div><h2>'+escape(setups.title)+'</h2><p class="lead">'+escape(setups.intro)+'</p><div class="setup-list">'+cards+'</div></section>');
        }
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
      const share=socialCopy[id]?.[kind];
      if(!share?.title?.trim()||!share?.description?.trim())throw Error('Missing share copy: '+id+'/'+kind);
      const socialTitle=escape(share.title),socialDescription=escape(share.description);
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
    const copy=searchCopy[id]?.home,share=socialCopy[id]?.home,description=copy?.description;
    if(!copy?.title?.trim()||!description?.trim())throw Error('Missing homepage search copy: '+id);
    if(!share?.title?.trim()||!share?.description?.trim())throw Error('Missing homepage share copy: '+id);
    const title=escape(copy.title),socialTitle=escape(share.title),socialDescription=escape(share.description),url=origin+'?lang='+id;
    let html=localizeHome(home,language,homeCopy).replace(/<html lang="[^"]*"/,'<html lang="'+tag+'"');
    html=html.replace(/<title>[\s\S]*?<\/title>/,'<title>'+title+'</title>');
    html=html.replace(/<link rel="canonical"[^>]*>/,'<link rel="canonical" href="'+url+'" />');
    html=html.replace(/\s*<meta property="og:locale:alternate"[^>]*>/g,'');
    for(const [attribute,name,value] of [['name','description',escape(description)],['property','og:title',socialTitle],['property','og:description',socialDescription],['property','og:locale',locales[tag]],['property','og:url',url],['name','twitter:title',socialTitle],['name','twitter:description',socialDescription]])html=setMetadata(html,attribute,name,value);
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
  const xml='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+['',...homes,...items].map(dest=>'  <url><loc>'+origin+dest+'</loc><lastmod>'+SITEMAP_LASTMOD+'</lastmod></url>').join('\n')+'\n</urlset>\n';
  writeFileSync(path.join(out,'sitemap.xml'),xml);
  return items.length+Object.keys(names).length+1;
}
