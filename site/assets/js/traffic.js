/* First-party, best-effort page/click counters. No raw URLs, referrers or player input. */
window.AvalonTraffic = (() => {
  'use strict';
  const pages=['home','guide','about','privacy','terms'];
  const clicks=['create_tab','join_tab','create_submit','join_submit','guide_open','about_open','privacy_open','terms_open','home_open','support_open','theme_change','language_change'];
  const events=['room_created','room_joined','game_started','game_completed','rematch','invite_shared'];
  const hosts=['playavalonnow.com','lorrainewong.github.io'];
  const base=new URL('../../',document.currentScript.src),path=location.pathname.startsWith(base.pathname)?location.pathname.slice(base.pathname.length):null;
  function pageKind(value){
    if(value===''||value==='index.html')return 'home';
    const match=String(value).match(/^(how-to-play|about|privacy-policy|terms)\/(en|zh-cn|zh-tw|ru|es|pt|vi|ja|ko)\/(?:index\.html)?$/);
    return match?({'how-to-play':'guide',about:'about','privacy-policy':'privacy',terms:'terms'}[match[1]]):null;
  }
  const page=pageKind(path),enabled=!!page&&hosts.includes(location.hostname)&&navigator.doNotTrack!=='1'&&!navigator.globalPrivacyControl;
  let db=null,uid=null,timer=null,busy=false,pending={},dead=false,memorySession=null,retryAt=0;
  const deferred={};
  function day(at=Date.now()){return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kuala_Lumpur',year:'numeric',month:'2-digit',day:'2-digit'}).format(at);}
  function session(){
    const now=Date.now();let saved=memorySession;
    try{saved=JSON.parse(sessionStorage.getItem('lwav.traffic')||'null')||memorySession;}catch{}
    if(!saved||!/^[a-f0-9]{24}$/.test(saved.id)||!Number.isFinite(saved.at)||now<saved.at||now-saved.at>1800000){const bytes=new Uint8Array(12);crypto.getRandomValues(bytes);saved={id:Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join(''),at:now};}
    saved.at=now;memorySession=saved;try{sessionStorage.setItem('lwav.traffic',JSON.stringify(saved));}catch{}
    return saved.id;
  }
  function source(){
    try{if(!document.referrer)return 'direct';const r=new URL(document.referrer);if(r.origin===location.origin)return 'internal';
      if(/(^|\.)(google\.[a-z.]+|bing\.com|duckduckgo\.com|baidu\.com|search\.yahoo\.com)$/.test(r.hostname))return 'search';
      if(/(^|\.)(facebook\.com|instagram\.com|t\.co|x\.com|twitter\.com|reddit\.com|whatsapp\.com|telegram\.org)$/.test(r.hostname))return 'social';
      return 'other';}catch{return 'direct';}
  }
  function language(){const tag=document.documentElement.lang;return ({'zh-CN':'zh','zh-cn':'zh','zh-TW':'zh-TW','zh-tw':'zh-TW'})[tag]||(['en','zh','zh-TW','ru','es','pt','vi','ja','ko'].includes(tag)?tag:'en');}
  function merge(key,item){
    const next=pending[key];
    if(!next){pending[key]=item;return;}
    for(const kind of ['views','clicks','events'])for(const [name,n]of Object.entries(item[kind]))next[kind][name]=Math.min(10000,(next[kind][name]||0)+n);
    next.failures=Math.max(next.failures||0,item.failures||0);
  }
  function schedule(){if(db&&!timer&&!busy&&!dead&&Object.keys(pending).length)timer=setTimeout(flush,Math.max(1200,retryAt-Date.now()));}
  function count(kind,name){
    if(!enabled||dead||!({views:pages,clicks,events}[kind]||[]).includes(name))return;
    const key=day()+'_'+session();
    if(deferred[key]){merge(key,deferred[key]);delete deferred[key];}
    const item=pending[key]||(pending[key]={day:day(),sid:key.slice(11),language:language(),source:source(),screen:innerWidth<760?'small':innerWidth<1100?'medium':'large',views:{},clicks:{},events:{}});
    item[kind][name]=Math.min(10000,(item[kind][name]||0)+1);
    schedule();
  }
  async function flush(){
    timer=null;if(busy||!db||!uid||dead)return;busy=true;
    const entries=Object.entries(pending);pending={};
    const country=window.AvalonRegion?await window.AvalonRegion.get():'ZZ';
    for(const [key,item] of entries){
      try{
        await db.ref('monitor/traffic/'+uid+'_'+key).transaction(old=>{
          const stamp=firebase.database.ServerValue.TIMESTAMP,record={uid,sid:item.sid,day:item.day,country:old?.country&&old.country!=='ZZ'?old.country:country,firstAt:old?.firstAt||stamp,updatedAt:stamp,source:old?.source||item.source,screen:old?.screen||item.screen,language:old?.language||item.language,views:{},clicks:{},events:{}};
          for(const [kind,names]of Object.entries({views:pages,clicks,events}))for(const name of names)record[kind][name]=Math.min(10000,(old?.[kind]?.[name]||0)+(item[kind][name]||0));
          return record;
        });
      }catch{
        item.failures=(item.failures||0)+1;
        if(item.failures<=3){merge(key,item);retryAt=Date.now()+Math.min(60000,5000*2**(item.failures-1));}
        else deferred[key]=item;
      } // Bound retries; gameplay and navigation never await reporting.
    }
    busy=false;schedule();
  }
  function bind(database,userId){if(!enabled||db)return;db=database;uid=userId;if(Object.keys(pending).length&&!timer)timer=setTimeout(flush,0);}
  function track(name){if(events.includes(name))count('events',name);}
  function load(file){return new Promise((resolve,reject)=>{const script=document.createElement('script');script.src=new URL(file,base).href;script.onload=resolve;script.onerror=reject;document.head.append(script);});}
  async function bootContent(){
    if(!enabled||page==='home')return;
    try{
      for(const file of ['vendor/firebase-app-compat.js','vendor/firebase-auth-compat.js','vendor/firebase-database-compat.js','vendor/firebase-app-check-compat.js','config/app-check.js?v=54','assets/js/app-check.js?v=54'])await load(file);
      firebase.initializeApp(window.AvalonFirebase);window.AvalonAppCheck.activate(firebase);
      const auth=firebase.auth(),cred=auth.currentUser?null:await auth.signInAnonymously();bind(firebase.database(),(auth.currentUser||cred.user).uid);
    }catch{} // Public content remains usable when reporting services are blocked.
  }
  if(enabled){
    count('views',page);
    window.AvalonAnalytics=window.AvalonAnalytics||{track};
    document.addEventListener('click',event=>{
      const el=event.target.closest('button,a');if(!el)return;
      const action=({homeCreate:'create_tab',homeJoin:'join_tab',create:'create_submit',join:'join_submit',theme:'theme_change'})[el.dataset.a];
      if(action){count('clicks',action);return;}
      if(el.matches('[data-theme-toggle]')){count('clicks','theme_change');return;}
      if(el.tagName==='A')try{
        const url=new URL(el.href,location.href);
        if(url.origin===location.origin){if(url.pathname===location.pathname&&url.search===location.search)return;let name=pageKind(url.pathname.slice(base.pathname.length));
          if(/\/(?:privacy|unofficial-notice|support)\/$/.test(url.pathname))name=url.pathname.includes('privacy')?'privacy':url.pathname.includes('support')?'about':'terms';
          const key=({home:'home_open',guide:'guide_open',about:'about_open',privacy:'privacy_open',terms:'terms_open'})[name];if(key){count('clicks',key);flush();}
        }else if(url.hostname==='ko-fi.com'){count('clicks','support_open');flush();}
      }catch{}
    },true);
    document.addEventListener('change',event=>{if(event.target.matches('[data-site-language],#siteLanguage'))count('clicks','language_change');});
    document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')flush();});
    window.addEventListener('online',()=>{for(const [key,item]of Object.entries(deferred)){item.failures=0;merge(key,item);delete deferred[key];}retryAt=0;schedule();});
    window.addEventListener('pagehide',()=>{flush();dead=true;});
    window.addEventListener('pageshow',event=>{if(event.persisted){dead=false;retryAt=0;count('views',page);schedule();}});
    if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bootContent,{once:true});else bootContent();
  }
  return {bind,track,pageKind};
})();
