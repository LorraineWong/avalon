import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,rmSync,readdirSync} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {prepareSite} from '../scripts/prepare-site.mjs';
import {elements} from './helpers/html.mjs';
const origin='https://playavalonnow.com/',out=mkdtempSync(path.join(os.tmpdir(),'avalon-site-seo-'));
try{
  prepareSite(out);
  const read=route=>readFileSync(path.join(out,route));
  const homes={zh:'zh-cn','zh-TW':'zh-tw',ru:'ru',es:'es',pt:'pt',vi:'vi',ja:'ja',ko:'ko'};
  const html=route=>read(route.startsWith('?lang=')?'_home/'+homes[route.slice(6)]+'/index.html':route+'index.html').toString();
  const version=read('service-worker.js').toString().match(/avalon-shell-v(\d+)/)[1];
  const copy=JSON.parse(readFileSync(new URL('../site/language/seo-copy.json',import.meta.url),'utf8'));
  const shares=JSON.parse(readFileSync(new URL('../site/language/social-copy.json',import.meta.url),'utf8'));
  const home=html(''),title='Play Avalon Online with Friends for Free';
  for(const file of readdirSync(path.join(out,'dev')).filter(name=>name.endsWith('.html'))){
    const meta=elements(read('dev/'+file).toString(),'meta');
    assert.ok(meta.some(tag=>tag.name==='robots'&&tag.content.split(/[\s,]+/).includes('noindex')),'development page must not be indexed: '+file);
  }
  assert.ok(home.includes('<title>'+title+'</title>'));
  assert.match(copy.en.home.description,/in person or online/,'search description covers both gathering styles');
  const description=copy.en.home.description;
  assert.ok(title.length<=65,'English title stays close to one search result line');
  assert.equal(elements(home,'meta').find(m=>m.name==='description')?.content,description);
  for(const field of ['og:description','twitter:description'])assert.equal(elements(home,'meta').find(m=>m.name===field||m.property===field)?.content,shares.en.home.description,'home '+field);
  assert.ok(!home.includes('5–10 friends'),'player count includes the host');
  assert.match(home,/<p id="startup-status"[^>]*role="status">Loading game…<\/p>/);
  assert.match(home,/role="progressbar" aria-labelledby="startup-status"/);
  assert.doesNotMatch(home,/aria-valuenow=/);
  assert.doesNotMatch(home,/static-game-introduction|How to play with friends|intro-title/);
  // Crawler-readable homepage: one H1, static intro/steps/FAQ and credits, hidden from players while JS starts the game.
  assert.equal((home.match(/<h1\b/g)||[]).length,1,'homepage has exactly one H1');
  assert.equal((home.match(/<main\b/g)||[]).length,1,'homepage has exactly one main landmark');
  const staticHome=home.match(/<div class="static-home">([\s\S]*?)<\/footer>\s*<\/div>/)?.[1]||'';
  assert.match(staticHome,/social deduction[\s\S]*?5–10/);
  assert.match(staticHome,/<h2\b[^>]*>How it works<\/h2>\s*<ol\b[^>]*>(?:\s*<li>[\s\S]*?<\/li>){3}\s*<\/ol>/);
  assert.match(staticHome,/app or an account[\s\S]*?face to face[\s\S]*?official Avalon/);
  assert.match(staticHome,/<footer class="av-footer">/,'homepage footer is static HTML');
  assert.match(staticHome,/<header class="av-header">[\s\S]*?<\/header>/,'homepage header is static HTML');
  assert.doesNotMatch(staticHome,/data-theme-toggle|data-site-language|data-mobile-menu/,'static header has no JavaScript-only controls');
  assert.match(home,/<head>[\s\S]*?classList\.add\('js'\)[\s\S]*?\.js \.static-home\{display:none\}/,'static block never flashes for players');
  const credits='The Resistance: Avalon is designed by Don Eskridge and published by Indie Boards &amp; Cards. Play Avalon Now is an unofficial fan project, not affiliated with or endorsed by them.';
  assert.ok(staticHome.split(credits).length>2,'disclaimer appears in the homepage block and footer');
  for(const page of readdirSync(out,{recursive:true}).filter(name=>String(name).endsWith('.html')&&!/^(dev|docs|ops-)/.test(String(name)))){
    const source=read(String(page)).toString();
    assert.match(source,/Don Eskridge[\s\S]*?Indie Boards &amp; Cards/,'static credits: '+page);
    assert.doesNotMatch(source,/<img\b[^>]*\balt=""/,'descriptive alt text: '+page);
  }
  assert.match(html('how-to-play/zh-cn/'), /<title>阿瓦隆怎么玩？规则、角色与人数配置<\/title>/);
  assert.match(html('how-to-play/en/'), /<title>How to Play Avalon: Rules, Roles and Setups<\/title>/);
  assert.doesNotMatch(html('how-to-play/en/'), /&amp;amp;|five minutes/);
  const data=[...home.matchAll(/<script type="application\/ld\+json">\s*([\s\S]*?)<\/script>/g)].map(m=>JSON.parse(m[1]));
  const website=data.find(item=>item['@type']==='WebSite'),game=data.find(item=>item['@type']==='VideoGame');
  assert.equal(website.name,'Play Avalon Now');assert.equal(website.url,origin);
  assert.equal(game.url,origin);assert.equal(game.playMode,'https://schema.org/MultiPlayer');
  assert.equal(game.numberOfPlayers.minValue,5);assert.equal(game.numberOfPlayers.maxValue,10);assert.equal(game.isAccessibleForFree,true);
  assert.equal(Object.keys(copy).length,9);
  const kinds={'how-to-play':'guide','about':'support','privacy-policy':'privacy','terms':'legal'};
  const escape=value=>value.replaceAll('&','&amp;').replaceAll('\"','&quot;');
  const routes=[...read('sitemap.xml').toString().matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1].slice(origin.length));
  for(const route of routes){
    const source=html(route),links=elements(source,'link'),meta=elements(source,'meta');
    assert.ok(!meta.some(tag=>tag.name==='robots'&&/noindex/i.test(tag.content)),'public canonical page remains indexable: '+route);
    if(route&&!route.startsWith('?')){
      const [family,language]=route.split('/'),id=({'zh-cn':'zh','zh-tw':'zh-TW'}[language]||language),expected=copy[id][kinds[family]];
      assert.ok(source.includes('<title>'+escape(expected.title)+'</title>'),route+' authored title');
      for(const field of ['og:title','twitter:title'])assert.equal(meta.find(m=>m.name===field||m.property===field)?.content,escape(shares[id][kinds[family]].title),route+' '+field);
      assert.equal(meta.find(m=>m.name==='description')?.content,escape(expected.description),route+' search description');
      for(const field of ['og:description','twitter:description'])assert.equal(meta.find(m=>m.name===field||m.property===field)?.content,escape(shares[id][kinds[family]].description),route+' '+field);
      const scripts=elements(source,'script').map(s=>s.src||'');
      if(family==='how-to-play')assert.ok(!scripts.some(src=>/\/(project|project-copy|policy-copy|policy-pages)\.js/.test(src)),route+' no unused content helpers');
      if(family==='about')assert.ok(scripts.some(src=>/\/project\.js/.test(src)),route+' project renderer retained');
      if(family==='terms'||family==='privacy-policy')assert.ok(scripts.some(src=>/\/policy-pages\.js/.test(src)),route+' policy renderer retained');
    }
    assert.equal(meta.find(tag=>tag.property==='og:site_name')?.content,'Play Avalon Now',route);
    for(const tag of ['og:image','twitter:image'])assert.equal(meta.find(item=>item.property===tag||item.name===tag)?.content,origin+'assets/social-preview.png?v='+version,route);
    for(const tag of ['og:image:alt','twitter:image:alt','og:image:width','og:image:height'])assert.ok(meta.some(item=>(item.property===tag||item.name===tag)&&item.content),tag+' '+route);
    const icons=links.filter(item=>item.rel==='icon');
    assert.equal(icons[0]?.type,'image/png');assert.equal(icons[0]?.sizes,'96x96');
    assert.equal(new URL(icons[0].href,origin+route).href,origin+'assets/favicon-96.png','fixed primary PNG: '+route);
    for(const size of [48,96,192])assert.ok(icons.some(item=>item.type==='image/png'&&item.sizes===size+'x'+size&&new URL(item.href,origin+route).href===origin+'assets/favicon-'+size+'.png'),'fixed PNG '+size+': '+route);
    assert.ok(icons.every(item=>['image/png','image/x-icon'].includes(item.type)),'raster favicon formats: '+route);
    for(const link of links.filter(item=>['icon','apple-touch-icon'].includes(item.rel))){
      const url=new URL(link.href,origin+route);assert.equal(url.search,'','stable icon URL: '+route);assert.equal(url.hash,'');read(url.pathname.slice(1));
    }
    for(const alternate of links.filter(link=>link.hreflang)){
      const target=alternate.href.slice(origin.length),targetLinks=elements(html(target),'link');
      assert.equal(targetLinks.find(link=>link.rel==='canonical')?.href,alternate.href,'alternate must be canonical: '+route);
      if(alternate.hreflang!=='x-default'){
        assert.equal(elements(html(target),'html')[0].lang,alternate.hreflang,'language: '+route);
        assert.ok(targetLinks.some(link=>link.hreflang&&link.href===origin+route),'reciprocal: '+route);
      }
      const family=r=>r.startsWith('?lang=')?'':r.split('/')[0];
      assert.equal(family(target),family(route),'alternate must describe the same content: '+route);
    }
  }
  const png=read('assets/social-preview.png');assert.equal(png.readUInt32BE(16),1200);assert.equal(png.readUInt32BE(20),630);
  for(const [name,size] of [['favicon-192',192],['favicon-96',96],['favicon-48',48],['apple-touch-icon',180],['pwa-192',192],['pwa-512',512],['pwa-maskable-512',512]]){
    const bytes=read('assets/'+name+'.png');assert.equal(bytes.readUInt32BE(16),size);assert.equal(bytes.readUInt32BE(20),size);
  }
  const ico=read('favicon.ico');assert.equal(ico.readUInt16LE(2),1);assert.equal(ico.readUInt16LE(4),3);
  console.log('SEO brand: 45 pages, canonical reciprocal language families, JSON-LD, sharing and icon dimensions.');
}finally{rmSync(out,{recursive:true,force:true});}
