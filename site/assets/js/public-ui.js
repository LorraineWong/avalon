/* Shared navigation and language preference for every public content page. */
(() => {
  const path=location.pathname;
  const named=path.match(/\/(how-to-play|privacy-policy|terms|about)\/(en|zh-cn|zh-tw|ru|es|pt|vi|ja|ko)\/(?:index.html)?$/);
  const base=new URL(named?'../../':'../',location.href);
  const kind=named?({'how-to-play':'guide','privacy-policy':'privacy',terms:'legal',about:'support'}[named[1]]):path.includes('/support/')?'support':path.includes('/privacy/')?'privacy':path.includes('/unofficial-notice/')?'legal':'guide';
  const registry=window.AvalonLocales;
  const localizedUrl=(kind,next)=>new URL(AvalonShell.pagePath(kind,next)+location.hash,base).href;
  const labels={zh:['首页','玩法指南','隐私政策','使用条款与声明'],en:['Home','How to play','Privacy Policy','Terms & Notices']};
  let saved; try { saved=JSON.parse(localStorage.getItem('lwav.lang')||'null'); } catch {}
  const languageRoute=named?.[2];
  let lang=languageRoute?registry.languages.find(x=>x.route===languageRoute).id:kind==='guide'?(registry.languages.find(x=>path.endsWith('/'+x.route+'/')||path.endsWith('/'+x.route+'/index.html'))?.id || 'en'):(registry.languages.some(x=>x.id===saved)?saved:'en');
  if(!named){location.replace(localizedUrl(kind,lang));return;}
  function render(){
    const l=registry.packs[lang]?.shell || labels[lang];
    // A shared guide URL also establishes the language for linked public pages.
    try {localStorage.setItem('lwav.lang',JSON.stringify(lang));} catch {}
    const oldNav=document.querySelector('body>nav, body>.av-header');
    oldNav.outerHTML=AvalonShell.header(lang,base.href,kind,AvalonShell.accountLink(lang,base.href));
    document.querySelector('[data-site-language]').onchange=e=>{const next=e.target.value;try{localStorage.setItem('lwav.lang',JSON.stringify(next));}catch{}location.href=localizedUrl(kind,next);};
    if(kind==='support'){
      document.querySelector('main').innerHTML=window.AvalonProject.render(lang);
      document.querySelector('main').classList.add('project-page','document-page');
      // Re-rendering replaces the target of a link such as #contact, so restore the jump.
      if(location.hash.length>1) requestAnimationFrame(()=>document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView());
    } else if(kind!=='guide'){
      const policy=window.AvalonPolicies.get(lang,kind);document.querySelector('main').innerHTML=kind==='privacy'&&window.AvalonPrivacyPage?window.AvalonPrivacyPage(policy,lang):policy;
      document.querySelector('main h1').textContent=l[kind==='privacy'?2:3];
    }
    if(kind==='privacy'||kind==='legal'){
      const main=document.querySelector('main');
      main.innerHTML=window.AvalonPolicyLayout(main.innerHTML,lang);
      main.classList.add('policy-page','document-page');
      const toc=main.querySelector('.policy-toc');
      const desktop=matchMedia('(min-width: 1000px)');
      const sync=()=>{toc.open=desktop.matches;};
      sync();desktop.addEventListener('change',sync);
      const reveal=target=>requestAnimationFrame(()=>{
        target.scrollIntoView({behavior:'instant',block:'start'});
        target.tabIndex=-1;target.focus({preventScroll:true});
      });
      toc.addEventListener('click',event=>{
        const link=event.target.closest('a[href^="#"]');
        if(!link)return;
        const target=document.getElementById(link.hash.slice(1));
        if(!target)return;
        if(!desktop.matches)toc.open=false;
        reveal(target);
      });
      if(location.hash){
        const target=document.getElementById(location.hash.slice(1));
        if(target)reveal(target);
      }
      const links=[...toc.querySelectorAll('a')];
      const sections=links.map(link=>document.getElementById(link.hash.slice(1)));
      let queued=false;
      const updateCurrent=()=>{
        queued=false;let index=0;
        sections.forEach((section,i)=>{if(section.getBoundingClientRect().top<=140)index=i;});
        links.forEach((link,i)=>{if(i===index)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');});
      };
      addEventListener('scroll',()=>{if(!queued){queued=true;requestAnimationFrame(updateCurrent);}},{passive:true});
      updateCurrent();
    }
    document.documentElement.lang=registry.languages.find(x=>x.id===lang).tag;
    document.querySelector('footer').outerHTML=AvalonShell.footer(lang,base.href);
  }
  render();
  if(kind==='guide'){
    (async()=>{
      const {renderTutorialEntry,loadTutorialEntryStyles}=await import(new URL('assets/js/tutorial-entry.js?v=113',base).href);
      await loadTutorialEntryStyles();
      const target=new URL('./',base);target.searchParams.set('practice','1');target.searchParams.set('lang',lang);
      // The practice sits beside "Play" in the sticky section bar: practise first, or start.
      const rail=document.querySelector('.guide-jump'), play=rail?.querySelector('.guide-play');
      if(!play) return;
      play.insertAdjacentHTML('beforebegin',renderTutorialEntry(lang,{href:target.href,placement:'rail'}));
      rail.classList.add('has-practice');
      window.dispatchEvent(new Event('resize'));
    })().catch(error=>console.warn('Tutorial guide entry unavailable',error));
    const bar=document.querySelector('.guide-jump'), links=[...bar.querySelectorAll('.guide-sections a')];
    const sections=links.map(link=>document.querySelector(link.getAttribute('href')));
    let queued=false, active;
    function updateSection(){
      queued=false;
      const rect=bar.getBoundingClientRect();
      document.documentElement.style.setProperty('--guide-nav-offset',Math.ceil(rect.height)+28+'px');
      const edge=rect.bottom+80;
      let index=0;
      sections.forEach((section,i)=>{if(section?.getBoundingClientRect().top<=edge)index=i;});
      if(scrollY+innerHeight>=document.documentElement.scrollHeight-2)index=links.length-1;
      if(active===index)return; active=index;
      links.forEach((link,i)=>{if(i===index)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');});
      const selected=links[index], rail=selected.parentElement;
      if(selected.offsetLeft<rail.scrollLeft || selected.offsetLeft+selected.offsetWidth>rail.scrollLeft+rail.clientWidth){
        rail.scrollTo({left:Math.max(0,selected.offsetLeft-rail.offsetLeft-8),behavior:'auto'});
      }
    }
    addEventListener('scroll',()=>{if(!queued){queued=true;requestAnimationFrame(updateSection);}},{passive:true});
    addEventListener('resize',updateSection);
    updateSection();
  }
})();
