/* First-party, best-effort page/click counters. No raw URLs, referrers or player input. */
window.AvalonTraffic = (() => {
  'use strict';
  const pages=['home','guide','about','privacy','terms'];
  const clicks=['create_tab','join_tab','create_submit','join_submit','guide_open','about_open','privacy_open','terms_open','home_open','support_open','theme_change','language_change','tutorial_open','account_signin','account_guest','invite_signin','game_save','game_save_later','rating_skip'];
  const events=['room_created','room_joined','game_started','game_completed','rematch','invite_shared','tutorial_completed','tutorial_to_room'];
  const hosts=['playavalonnow.com','lorrainewong.github.io'];
  const version=(()=>{try{const v=new URL(document.currentScript.src).searchParams.get('v');return /^[0-9]{1,6}$/.test(v||'')?v:'0';}catch{return '0';}})();
  const base=new URL('../../',document.currentScript.src),path=location.pathname.startsWith(base.pathname)?location.pathname.slice(base.pathname.length):null;
  function pageKind(value){
    if(value===''||value==='index.html')return 'home';
    const match=String(value).match(/^(how-to-play|about|privacy-policy|terms)\/(en|zh-cn|zh-tw|ru|es|pt|vi|ja|ko)\/(?:index\.html)?$/);
    return match?({'how-to-play':'guide',about:'about','privacy-policy':'privacy',terms:'terms'}[match[1]]):null;
  }
  // The owner can mark their own browser with ?internal=on (undo with ?internal=off); marked browsers never report.
  function internalDevice(){
    try{
      const url=new URL(location.href),value=url.searchParams.get('internal');
      if(value==='on')localStorage.setItem('lwav.internal','1');else if(value==='off')localStorage.removeItem('lwav.internal');
      if(value!==null){url.searchParams.delete('internal');history.replaceState(history.state,'',url.pathname+url.search+url.hash);}
      return localStorage.getItem('lwav.internal')==='1';
    }catch{return false;}
  }
  const internal=internalDevice(),page=pageKind(path),enabled=!internal&&!!page&&hosts.includes(location.hostname)&&navigator.doNotTrack!=='1'&&!navigator.globalPrivacyControl;
  let db=null,uid=null,timer=null,busy=false,pending={},dead=false,memorySession=null,retryAt=0,faults={},faultBudget=5;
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
    try{const r=document.referrer?new URL(document.referrer):null;if(r?.origin===location.origin)return 'internal';
      if(/^#[A-Za-z0-9]{4,8}$/.test(location.hash||''))return 'invite'; // Invite links carry only the room code in the hash.
      if(!r)return 'direct';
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
  function screen(){return innerWidth<760?'small':innerWidth<1100?'medium':'large';}
  function schedule(){if(db&&!timer&&!busy&&!dead&&(Object.keys(pending).length||Object.keys(faults).length))timer=setTimeout(flush,Math.max(1200,retryAt-Date.now()));}
  function count(kind,name){
    if(!enabled||dead||!({views:pages,clicks,events}[kind]||[]).includes(name))return;
    const key=day()+'_'+session();
    if(deferred[key]){merge(key,deferred[key]);delete deferred[key];}
    const item=pending[key]||(pending[key]={day:day(),sid:key.slice(11),language:language(),source:source(),screen:screen(),views:{},clicks:{},events:{}});
    item[kind][name]=Math.min(10000,(item[kind][name]||0)+1);
    schedule();
  }
  const errorFiles=['app','game-base','public-ui','site-shell','traffic','region','country-codes','app-check','account','account-model','feedback','guide','project','tutorial','tutorial-copy','tutorial-entry','locales','project-copy','policy-copy','policy-pages','feedback-copy','account-copy'];
  const errorNames=['Error','TypeError','RangeError','ReferenceError','SyntaxError','URIError','EvalError','AggregateError','DOMException'];
  // Reduce a source location to fixed labels and bounded coordinates. Raw URLs,
  // messages and stacks are never included in the database record.
  function errorSite(filename,line,column){
    try{
      const url=new URL(filename),relative=url.pathname.slice(base.pathname.length);
      if(url.origin!==location.origin||!url.pathname.startsWith(base.pathname))return null;
      const file=errorFiles.find(name=>relative==='assets/js/'+name+'.js')||(url.pathname===location.pathname?'inline':null);
      if(file)return {file,line:Number.isInteger(line)&&line>0&&line<=1000000?line:0,column:Number.isInteger(column)&&column>0&&column<=1000000?column:0};
    }catch{}
    return null;
  }
  function diagnostic(kind,event){
    let site=null,name='other';
    try{
      const error=kind==='script'?event.error:event.reason;
      if(errorNames.includes(error?.name))name=error.name;
      if(kind==='script')site=errorSite(event.filename,event.lineno,event.colno);
      if(!site&&typeof error?.stack==='string'){
        for(const frame of error.stack.slice(0,12000).matchAll(/(https?:\/\/[^\s()]+):(\d+):(\d+)/g)){
          site=errorSite(frame[1],Number(frame[2]),Number(frame[3]));if(site)break;
        }
      }
    }catch{} // Host objects or custom rejection values must not break reporting.
    return [page,site?.file||'unknown',site?.line||0,site?.column||0,name].join(':');
  }
  function fault(kind,event){
    if(!enabled||dead||faultBudget<=0)return;faultBudget--;
    const detail=diagnostic(kind,event),key=day()+'_'+version+'_'+kind+'_'+screen()+'_'+detail,item=faults[key]||(faults[key]={day:day(),kind,screen:screen(),diagnostic:detail,count:0,failures:0});item.count++;schedule();
  }
  async function flushFaults(){
    const entries=Object.entries(faults);faults={};
    for(const [key,item] of entries){
      try{await db.ref('monitor/errors/'+uid+'_'+key).transaction(old=>({uid,day:item.day,version,kind:item.kind,screen:item.screen,diagnostic:item.diagnostic,count:Math.min(1000,(old?.count||0)+item.count),updatedAt:firebase.database.ServerValue.TIMESTAMP}));}
      catch{if(++item.failures<3){const next=faults[key];if(next)next.count+=item.count;else faults[key]=item;}}
    }
  }
  async function flush(){
    timer=null;if(busy||!db||!uid||dead)return;busy=true;
    await flushFaults();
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
  let shared=null,connecting=null;
  function bind(database,userId){shared={db:database,uid:userId};if(!enabled||db)return;db=database;uid=userId;if(Object.keys(pending).length&&!timer)timer=setTimeout(flush,0);}
  function track(name){if(events.includes(name))count('events',name);}
  function load(file){return new Promise((resolve,reject)=>{const script=document.createElement('script');script.src=new URL(file,base).href;script.onload=resolve;script.onerror=reject;document.head.append(script);});}
  // One anonymous connection per page, shared with explicit actions such as sending feedback.
  function connect(){
    if(shared)return Promise.resolve(shared);
    return connecting||(connecting=(async()=>{
      if(!window.firebase?.apps?.length){
        for(const file of ['vendor/firebase-app-compat.js','vendor/firebase-auth-compat.js','vendor/firebase-database-compat.js','vendor/firebase-app-check-compat.js','config/app-check.js?v=123','assets/js/app-check.js?v=123'])await load(file);
        firebase.initializeApp(window.AvalonFirebase);window.AvalonAppCheck.activate(firebase);
      }
      const auth=firebase.auth(),user=auth.currentUser||(await auth.signInAnonymously()).user;
      return shared||(shared={db:firebase.database(),uid:user.uid});
    })().catch(error=>{connecting=null;throw error;}));
  }
  async function bootContent(){
    if(!enabled||page==='home')return;
    try{const link=await connect();bind(link.db,link.uid);}catch{} // Public content remains usable when reporting services are blocked.
  }
  if(enabled){
    count('views',page);
    window.AvalonAnalytics=window.AvalonAnalytics||{track};
    document.addEventListener('click',event=>{
      const el=event.target.closest('button,a');if(!el)return;
      const action=({homeCreate:'create_tab',homeJoin:'join_tab',create:'create_submit',join:'join_submit',theme:'theme_change'})[el.dataset.a];
      if(action){count('clicks',action);return;}
      if(el.matches('.tutorial-entry-button')){count('clicks','tutorial_open');if(el.tagName==='A')flush();return;}
      if(el.matches('[data-theme-toggle]')){count('clicks','theme_change');return;}
      // Account and rating choices: counts only, never who chose or what they typed.
      const choice=el.matches('.join-account-rail [data-account-home="login"]')?'invite_signin':el.matches('[data-account-home="login"],[data-account="login"]')?'account_signin':el.matches('[data-account-home="guest"],[data-account="guest"]')?'account_guest':el.matches('[data-account-save]')?'game_save':el.matches('[data-account-dismiss]')?'game_save_later':el.matches('[data-fb-skip],[data-fb-never]')?'rating_skip':'';
      if(choice){count('clicks',choice);return;}
      if(el.tagName==='A')try{
        const url=new URL(el.href,location.href);
        if(url.origin===location.origin){if(url.pathname===location.pathname&&url.search===location.search)return;let name=pageKind(url.pathname.slice(base.pathname.length));
          if(/\/(?:privacy|unofficial-notice|support)\/$/.test(url.pathname))name=url.pathname.includes('privacy')?'privacy':url.pathname.includes('support')?'about':'terms';
          const key=({home:'home_open',guide:'guide_open',about:'about_open',privacy:'privacy_open',terms:'terms_open'})[name];if(key){count('clicks',key);flush();}
        }else if(url.hostname==='paypal.me'||url.hostname==='www.paypal.me'||(url.hostname==='www.paypal.com'&&url.pathname.startsWith('/paypalme/'))){count('clicks','support_open');flush();}
      }catch{}
    },true);
    document.addEventListener('change',event=>{if(event.target.matches('[data-site-language],#siteLanguage'))count('clicks','language_change');});
    window.addEventListener('error',event=>{
      // Compare parsed origins: a hostname sharing our prefix is still external.
      if(event.filename){try{if(new URL(event.filename).origin!==location.origin)return;}catch{return;}}
      fault('script',event);
    });
    window.addEventListener('unhandledrejection',event=>fault('promise',event));
    document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')flush();});
    window.addEventListener('online',()=>{for(const [key,item]of Object.entries(deferred)){item.failures=0;merge(key,item);delete deferred[key];}retryAt=0;schedule();});
    window.addEventListener('pagehide',()=>{flush();dead=true;});
    window.addEventListener('pageshow',event=>{if(event.persisted){dead=false;retryAt=0;count('views',page);schedule();}});
    if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bootContent,{once:true});else bootContent();
  }
  return {bind,track,pageKind,connect};
})();
