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
      if(location.hash.length>1) requestAnimationFrame(()=>{
        let id=location.hash.slice(1);
        // A shared or edited fragment can contain incomplete percent escapes.
        // Keep it literal when decoding fails, so the scroll callback stays safe.
        try{id=decodeURIComponent(id);}catch{}
        document.getElementById(id)?.scrollIntoView();
      });
    } else if(kind!=='guide'){
      const policy=window.AvalonPolicies.get(lang,kind);document.querySelector('main').innerHTML=kind==='privacy'&&window.AvalonPrivacyPage?window.AvalonPrivacyPage(policy,lang):policy;
      document.querySelector('main h1').textContent=l[kind==='privacy'?2:3];
    }
    if(kind==='privacy'||kind==='legal'){
      const main=document.querySelector('main');
      main.innerHTML=window.AvalonPolicyLayout(main.innerHTML,lang);
      main.classList.add('policy-page','document-page');
      const toc=main.querySelector('.policy-toc');
      const mobileNav=toc.querySelector('.policy-mobile-nav');
      const desktop=matchMedia('(min-width: 1000px)');
      const reveal=target=>requestAnimationFrame(()=>{
        target.scrollIntoView({behavior:'instant',block:'start'});
        target.tabIndex=-1;target.focus({preventScroll:true});
      });
      const sheet=document.createElement('dialog');
      sheet.id='policy-contents-sheet';sheet.className='policy-contents-sheet';
      sheet.setAttribute('aria-labelledby','policy-sheet-title');
      sheet.innerHTML='<div class="policy-sheet-header"><h2 id="policy-sheet-title"></h2><button type="button" class="policy-sheet-close" autofocus><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button></div>';
      sheet.querySelector('h2').textContent=toc.querySelector('.policy-toc-title').textContent;
      const close=sheet.querySelector('button');
      close.setAttribute('aria-label',mobileNav.dataset.closeLabel);
      sheet.append(toc.querySelector('nav').cloneNode(true));document.body.append(sheet);
      let sheetScroll=0,scrollLocked=false;
      const unlockScroll=()=>{
        if(!scrollLocked)return;
        scrollLocked=false;document.body.classList.remove('policy-sheet-open');
        document.body.style.removeProperty('--policy-scroll-top');
        window.scrollTo({top:sheetScroll,behavior:'instant'});
      };
      const closeSheet=()=>{if(sheet.open)sheet.close();unlockScroll();};
      close.addEventListener('click',closeSheet);
      sheet.addEventListener('click',event=>{if(event.target===sheet){const r=sheet.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)closeSheet();}});
      sheet.addEventListener('close',()=>{unlockScroll();mobileNav.setAttribute('aria-expanded','false');});
      mobileNav.addEventListener('click',()=>{
        if(sheet.open)return;
        sheetScroll=scrollY;scrollLocked=true;
        document.body.style.setProperty('--policy-scroll-top',-sheetScroll+'px');
        document.body.classList.add('policy-sheet-open');sheet.showModal();mobileNav.setAttribute('aria-expanded','true');
        const active=sheet.querySelector('a[aria-current]');
        if(active)sheet.scrollTop=Math.max(0,active.offsetTop-sheet.clientHeight/2);
      });
      desktop.addEventListener('change',()=>{if(desktop.matches)closeSheet();});
      const navigate=event=>{
        const link=event.target.closest('a[href^="#"]');if(!link)return;
        const target=document.getElementById(link.hash.slice(1));if(!target)return;
        event.preventDefault();if(location.hash!==link.hash)history.pushState(null,'',link.hash);
        closeSheet();reveal(target);
      };
      toc.addEventListener('click',navigate);sheet.addEventListener('click',navigate);
      toc.classList.add('policy-nav-ready');
      if(location.hash){
        const target=document.getElementById(location.hash.slice(1));
        if(target)reveal(target);
      }
      const links=[...toc.querySelectorAll('a')];
      const sections=links.map(link=>document.getElementById(link.hash.slice(1)));
      const sheetLinks=[...sheet.querySelectorAll('a')];
      const currentName=mobileNav.querySelector('.policy-chapter-name'),currentCount=mobileNav.querySelector('.policy-chapter-count');
      const progress=toc.querySelector('.policy-reading-progress span');
      let queued=false;
      const updateCurrent=()=>{
        queued=false;if(sheet.open)return;let index=0;
        sections.forEach((section,i)=>{if(section.getBoundingClientRect().top<=140)index=i;});
        links.forEach((link,i)=>{if(i===index)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');});
        sheetLinks.forEach((link,i)=>{if(i===index)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');});
        if(links[index])currentName.textContent=links[index].lastElementChild.textContent;
        currentCount.textContent=(index+1)+' / '+links.length;
        progress.style.width=((index+1)/links.length*100)+'%';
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
      const {renderTutorialEntry,loadTutorialEntryStyles}=await import(new URL('assets/js/tutorial-entry.js?v=123',base).href);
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
