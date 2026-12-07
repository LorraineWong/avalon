/* Optional player accounts use a separate Firebase app; game identity never changes. */
window.AvalonAccounts = (() => {
  'use strict';
  const model=window.AvalonAccountModel, KEY='lwav.account.device', SEEN='lwav.account.used', IGNORED='lwav.account.ignored', BADGE='lwav.account.badge';
  const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const load=key=>{try{return JSON.parse(localStorage.getItem(key)||'null');}catch{return null;}};
  let device=model.parse(load(KEY)),cloud=model.empty(),options=null,session=null,connecting=null,stopData=null,user=null;
  let authEpoch=0,deleting=false,deviceUnavailable=false,pendingRecordId=null,pendingAttempted=false;
  const dismissedPrompts=new Set();
  const attested=new WeakSet();
  let status='local',busy=false,message='',page=null,pageOpen=false,avatarOpen=false,avatarDraft=undefined,homeBusy=false,homeMessage='',prewarmed=false,messageSpot='profile',authKnown=!load(SEEN),tab='history',confirmation=null,lastFocus=null,draftProfile=null,appliedProfileUid=null,historyPage=1;
  const ignored=new Set((Array.isArray(load(IGNORED))?load(IGNORED):[]).filter(x=>typeof x==='string').slice(-50));
  const state=()=>options?.state?.()||{language:'en'};
  const words=()=>window.AvalonAccountCopy?.[state().language]||window.AvalonAccountCopy?.en;
  function persist(){try{localStorage.setItem(KEY,JSON.stringify(device));deviceUnavailable=false;return true;}catch{deviceUnavailable=true;message=words().storageError;return false;}}
  // A small sign-in badge lets the static guide and policy pages show the right account entry without Firebase.
  function rememberBadge(){if(!authKnown)return;try{if(user){const a=model.AVATARS.includes(cloud.avatar)?cloud.avatar.replace('Good','-good').replace('Evil','-evil'):null;localStorage.setItem(BADGE,JSON.stringify({avatar:a}));}else localStorage.removeItem(BADGE);}catch{}}
  function changed(){rememberBadge();paint();window.dispatchEvent(new CustomEvent('avalon-account'));savePendingRecord();}
  function source(){return user?cloud:device;}
  function forgetCurrent(){const id=state().game&&state().game.code+'_'+state().game.gid;if(id)ignored.add(id);try{localStorage.setItem(IGNORED,JSON.stringify([...ignored].slice(-50)));}catch{}}
  function firebaseSession(sdk){
    const config=window.AvalonAppCheckConfig;
    if(!config?.allowedHosts.includes(location.hostname))throw Error('host');
    const app=sdk.apps.find(a=>a.name==='avalon-player-account')||sdk.initializeApp(options.config,'avalon-player-account');
    // Each named app needs its own attestation before accessing Auth or Database.
    const appCheck=app.appCheck();
    if(!attested.has(app)){appCheck.activate(new sdk.appCheck.ReCaptchaEnterpriseProvider(config.siteKey),true);attested.add(app);}
    // Warm the verification token before the user opens the Google popup.
    appCheck.getToken().catch(()=>{});
    const auth=app.auth(),db=app.database();
    const provider=()=>{const p=new sdk.auth.GoogleAuthProvider();p.setCustomParameters({prompt:'select_account'});return p;};
    const ref=()=>db.ref('playerAccounts/'+auth.currentUser.uid);
    return {
      onUser:cb=>auth.onAuthStateChanged(u=>cb(u?{uid:u.uid,name:u.displayName||''}:null)),
      async login(){await appCheck.getToken();return auth.signInWithPopup(provider());},
      logout:()=>auth.signOut(),
      watch(cb,fail){const r=ref();r.on('value',s=>cb(model.parse(s.val()?.j)),fail);return()=>r.off();},
      async update(change){const result=await ref().transaction(value=>({j:JSON.stringify(model.apply(model.parse(value?.j),change))}));if(!result.committed)throw Error('not committed');return model.parse(result.snapshot.val()?.j);},
      // Operator-visible summary for the members list: counts and public profile fields only.
      async member(summary,signIn){const now=Date.now();await db.ref('playerMembers/'+auth.currentUser.uid).transaction(v=>Object.assign({},summary,{createdAt:v?.createdAt||now,lastSeen:now,signIns:Math.min(100000,(v?.signIns||0)+(signIn?1:0))}));},
      async removeAccount(){const u=auth.currentUser,token=await u.getIdTokenResult(true);await u.reauthenticateWithPopup(provider());await db.ref('playerMembers/'+u.uid).remove().catch(()=>{});await ref().remove();if(token.claims.admin===true){await auth.signOut();return {retainedIdentity:true};}await u.delete();return {retainedIdentity:false};}
    };
  }
  let memberKey='',memberSignedIn='';
  function memberSummary(){
    const rows=Object.values(cloud.history),p=cloud.profile||{};
    return {nickname:nickname()||'',avatar:cloud.avatar||'',language:p.language||'',country:p.country||'',games:rows.length,wins:rows.filter(r=>r.side===r.winner).length,lastGame:rows.reduce((m,r)=>Math.max(m,r.ended||0),0)};
  }
  // Best effort: the members list must never block or break the player's own account.
  function syncMember(){
    if(!user||status!=='ready'||typeof session?.member!=='function')return;
    const summary=memberSummary(),key=user.uid+':'+JSON.stringify(summary),signIn=memberSignedIn!==user.uid&&(()=>{try{const k='lwav.account.member.'+user.uid;if(sessionStorage.getItem(k))return false;sessionStorage.setItem(k,'1');return true;}catch{return true;}})();
    memberSignedIn=user.uid;
    if(key===memberKey&&!signIn)return;memberKey=key;
    Promise.resolve(session.member(summary,signIn)).catch(()=>{memberKey='';});
  }
  function listen(){
    const epoch=++authEpoch;stopData?.();stopData=null;cloud=model.empty();
    if(!user){historyPage=1;draftProfile=null;appliedProfileUid=null;status='local';tab='history';confirmation=null;avatarOpen=false;changed();return;}
    status='loading';changed();
    stopData=session.watch(value=>{if(epoch!==authEpoch)return;cloud=model.normalize(value);status='ready';if(appliedProfileUid!==user.uid){appliedProfileUid=user.uid;if(cloud.profile)options.applyProfile?.(cloud.profile);}changed();syncMember();},()=>{if(epoch!==authEpoch)return;status='error';message=words().cloudUnavailable;changed();});
  }
  function connect(){
    if(session)return Promise.resolve(session);
    return connecting||(connecting=(async()=>{
      try{
        session=window.AvalonAccountTransport||firebaseSession(await options.backend());
        session.onUser(value=>{user=value;authKnown=true;message='';if(value)homeMessage='';if(value)try{localStorage.setItem(SEEN,'true');}catch{}listen();});
        changed();return session;
      }catch(error){connecting=null;authKnown=true;status='error';message=words().cloudUnavailable;changed();throw error;}
    })());
  }
  async function update(change){
    if(user){if(status!=='ready')throw Error('unavailable');const uid=user.uid,value=await session.update(change);if(user?.uid!==uid)throw Error('changed');cloud=value;}
    else {device=model.apply(device,change);if(!persist())throw Error('storage');}
  }
  function failure(error){
    const code=error?.code||'';
    if(code.startsWith('appCheck/')||code==='auth/firebase-app-check-token-is-invalid')return words().verificationFailed;
    if(code==='auth/cancelled-popup-request')return '';
    if(code==='auth/popup-closed-by-user')return words().loginCancelled;
    if(code==='auth/popup-blocked')return words().popupBlocked;
    if(code==='auth/requires-recent-login')return words().deleteRecent;
    return words().error;
  }
  // Firebase notices a closed Google window only after several seconds. Once the page has
  // focus again and sign-in has not finished shortly after, report it as cancelled; a late
  // success still signs the player in through onUser.
  function watchedLogin(current){
    const login=current.login();login.catch(()=>{});
    let stop=()=>{};
    const cancelled=new Promise((_,reject)=>{
      let timer=0;
      const back=()=>{if(document.visibilityState==='hidden')return;clearTimeout(timer);timer=setTimeout(()=>reject(Object.assign(Error('cancelled'),{code:'auth/popup-closed-by-user'})),2500);};
      // The popup takes focus first; listen for the page getting it back only after that.
      const arm=setTimeout(()=>{window.addEventListener('focus',back);document.addEventListener('visibilitychange',back);},800);
      stop=()=>{clearTimeout(arm);clearTimeout(timer);window.removeEventListener('focus',back);document.removeEventListener('visibilitychange',back);};
    });
    return Promise.race([login,cancelled]).finally(()=>stop());
  }
  async function run(work){
    if(busy)return;busy=true;message='';paint();
    try{const announce=await work();message=status==='error'?words().cloudUnavailable:announce===false?'':typeof announce==='string'?announce:words().saved;}catch(error){message=failure(error);}
    finally{busy=false;changed();}
  }
  // Sign-in started from the home card or the end-of-game prompt stays on the current screen.
  async function quickLogin(){
    if(homeBusy)return;homeBusy=true;homeMessage='';window.dispatchEvent(new CustomEvent('avalon-account'));
    try{await watchedLogin(await connect());}catch(error){homeMessage=failure(error);}
    finally{homeBusy=false;changed();}
  }
  const GUEST='lwav.account.guest';
  function guestChosen(){try{return sessionStorage.getItem(GUEST)==='1';}catch{return false;}}
  function chooseGuest(value){try{if(value)sessionStorage.setItem(GUEST,'1');else sessionStorage.removeItem(GUEST);}catch{}window.dispatchEvent(new CustomEvent('avalon-account'));}
  function savePendingRecord(){
    if(!pendingRecordId||pendingAttempted||busy||!user||status!=='ready')return;
    const id=pendingRecordId,record=device.history[id];if(!record){pendingRecordId=null;return;}
    if(cloud.history[id]){pendingRecordId=null;message=words().recordSaved;paint();return;}
    pendingAttempted=true;
    run(async()=>{await update({type:'history',records:{[id]:record}});if(pendingRecordId===id)pendingRecordId=null;return words().recordSaved;});
  }
  function nickname(){return (cloud.profile?.nickname||Array.from((user?.name||'').trim()).slice(0,12).join('')||options?.nickname?.()||'').trim();}
  // gate: choose Google or guest first; signed: play under the profile nickname; guest: the nickname form.
  function home(lang){
    const c=window.AvalonAccountCopy?.[lang]||words();
    if(!c)return {mode:'guest',html:''};
    const note=homeMessage?'<p class="home-account-message" role="status">'+esc(homeMessage)+'</p>':'';
    if(user)return {mode:'signed',nickname:nickname(),html:'<div class="home-account-identity"><span class="account-avatar" aria-hidden="true">'+avatarHTML(cloud.avatar)+'</span><div><small>'+esc(c.homeWelcome)+'</small><strong>'+esc(nickname()||c.title)+'</strong></div><button type="button" class="btn home-account-link" data-account-open>'+icon('guest')+esc(c.title)+'</button></div>'};
    if(!guestChosen()&&(authKnown||!load(SEEN))){
      const waiting=homeBusy||!authKnown;
      return {mode:'gate',html:'<div class="home-gate"><h2>'+esc(c.homeGateTitle)+'</h2><p>'+esc(c.homeGateBody)+'</p><button type="button" class="btn account-google" data-account-home="login"'+(waiting?' disabled':'')+'>'+googleIcon+'<span>'+esc(waiting?c.busy:session?.preview||window.AvalonAccountTransport?.preview?c.previewLogin:c.login)+'</span></button><p class="home-gate-note">'+esc(c.firstSignIn)+'</p><div class="home-gate-or"><span>'+esc(c.or)+'</span></div><button type="button" class="btn account-guest" data-account-home="guest">'+esc(c.continueGuest)+icon('arrow')+'</button>'+note+'</div>'};
    }
    return {mode:'guest',html:'<div class="home-account-rail"><div><strong>'+esc(c.guestRail)+'</strong><p>'+esc(c.guestRailHint)+'</p></div><button type="button" class="btn home-account-link" data-account-home="login"'+(homeBusy||!authKnown?' disabled':'')+'>'+googleIcon+esc(homeBusy?c.busy:c.loginEntry)+'</button></div>'+note};
  }
  function homeHTML(lang){return home(lang).html;}
  // Players who arrive by invite link or QR code skip the home choice; offer sign-in beside the seat form.
  function join(lang){
    const c=window.AvalonAccountCopy?.[lang]||words();
    if(!c)return {mode:'guest',html:''};
    if(user)return {mode:'signed',nickname:nickname(),html:''};
    const note=homeMessage?'<p class="home-account-message" role="status">'+esc(homeMessage)+'</p>':'';
    return {mode:'guest',html:'<div class="home-account-rail join-account-rail"><div><strong>'+esc(c.inviteRailTitle)+'</strong><p>'+esc(c.inviteRailHint)+'</p></div><button type="button" class="btn home-account-link" data-account-home="login"'+(homeBusy||!authKnown?' disabled':'')+'>'+googleIcon+esc(homeBusy?c.busy:c.loginEntry)+'</button></div>'+note};
  }
  function promptHTML(lang){
    const c=window.AvalonAccountCopy?.[lang]||words(),record=model.fromGame(state().game,state().playerId);
    if(!record||dismissedPrompts.has(record.id)||ignored.has(record.id))return '';
    const saved=!!(user&&cloud.history[record.id]);
    if(saved)return '<section class="account-end account-end-saved"><div><strong>'+icon('history')+esc(c.endSavedTitle)+'</strong><p>'+esc(c.endSavedHint)+'</p></div><div class="account-actions"><button type="button" class="btn ghost" data-account-open>'+esc(c.endRecords)+'</button></div></section>';
    const waiting=homeBusy||busy||(user&&status!=='ready'),message=homeMessage||(user&&status==='error'?c.cloudUnavailable:'');
    // Warm the sign-in client once so the button can open Google's popup straight from the tap.
    if(!user&&!session&&!connecting&&!prewarmed){prewarmed=true;setTimeout(()=>connect().catch(()=>{}),0);}
    return '<section class="account-end"><div><strong>'+icon('history')+esc(c.endSaveTitle)+'</strong><p>'+esc(user?c.endSavedHint:c.endSaveHint)+'</p>'+(user?'':'<ul class="account-end-benefits">'+[c.endBenefitRounds,c.endBenefitDevices,c.endBenefitAvatar].map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>')+'</div><div class="account-actions"><button type="button" class="btn pri'+(user?'':' account-end-login')+'" data-account-save="current"'+(waiting?' disabled':'')+'>'+(user?'':googleIcon)+esc(waiting?c.busy:user?c.saveCurrent:c.endSaveAction)+'</button><button type="button" class="btn ghost" data-account-dismiss>'+esc(c.notNow)+'</button>'+(user&&status==='error'?'<button type="button" class="btn ghost" data-account-retry>'+esc(c.retry)+'</button>':'')+'</div>'+(message?'<p class="account-end-message" role="status">'+esc(message)+'</p>':'')+'</section>';
  }
  function observe(game,pid){
    const record=model.fromGame(game,pid);if(!record||ignored.has(record.id)||device.history[record.id])return;
    device=model.apply(device,{type:'history',records:{[record.id]:record}});persist();
    // Previously saved guest games are uploaded only with the explicit upload action.
    if(user&&status==='ready'&&!deleting){const uid=user.uid;session.update({type:'history',records:{[record.id]:record}}).then(value=>{if(user?.uid===uid){cloud=value;changed();}},()=>{if(user?.uid===uid){message=words().cloudUnavailable;changed();}});}
    if(pageOpen)paint();
  }
  const button=(action,label,kind='',disabled=false)=>'<button type="button" class="btn '+kind+'" data-account="'+action+'"'+(disabled||busy?' disabled':'')+'>'+esc(label)+'</button>';
  function entryHTML(lang){const c=window.AvalonAccountCopy?.[lang]||words();return c?'<button type="button" class="btn account-entry" data-account-open aria-label="'+esc(user?c.title:c.loginEntry)+'">'+(user&&cloud.avatar?avatarHTML(cloud.avatar):icon('guest'))+'<span>'+esc(user?c.title:c.loginEntry)+'</span></button>':'';}
  const icons={
    profile:'<circle cx="12" cy="8" r="3"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/>',
    history:'<path d="M8 3h8l3 3v15H5V3z"/><path d="M15 3v5h4M8 12h8M8 16h5"/>',
    presets:'<path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="3"/><circle cx="15" cy="17" r="3"/>',
    preferences:'<circle cx="12" cy="12" r="4"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/>',
    data:'<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/>',
    close:'<path d="m6 6 12 12M6 18 18 6"/>',
    guest:'<circle cx="12" cy="8" r="3"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/>',
    arrow:'<path d="M5 12h14m-5-5 5 5-5 5"/>',
    cloud:'<path d="M7 18h10a4 4 0 0 0 .5-7.97A6 6 0 0 0 6.1 10.5 3.75 3.75 0 0 0 7 18z"/><path d="m4 4 16 16"/>'
  };
  const icon=name=>'<svg class="account-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(icons[name]||icons.history)+'</svg>';
  const googleIcon='<svg class="account-google-icon" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6C44.4 38.03 46.98 31.89 46.98 24.55Z"/><path fill="#FBBC05" d="M10.53 28.59A14.41 14.41 0 0 1 9.75 24c0-1.59.27-3.13.76-4.59l-7.98-6.19A23.87 23.87 0 0 0 0 24c0 3.87.93 7.53 2.56 10.78l7.97-6.19Z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.91-5.8l-7.73-6c-2.15 1.45-4.92 2.3-8.18 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z"/></svg>';
  function identityHTML(){
    const c=words();
    if(user)return '<section class="account-profile"><span class="account-avatar" aria-hidden="true">'+avatarHTML(cloud.avatar)+'</span><div><p class="account-user">'+esc(cloud.profile?.nickname||user.name||c.title)+'</p><p class="account-profile-provider">'+googleIcon+' Google</p></div>'+'</section>';
    const mark=document.documentElement.dataset.theme==='dark'?'light':'dark';
    return '<section class="account-welcome"><div class="account-intro"><div class="account-wordmark"><img src="assets/brand-mark-'+mark+'.svg?v=122" width="36" height="36" data-brand-mark="assets/" alt=""/><span>AVALON</span></div><h3>'+esc(c.welcomeTitle)+'</h3><p>'+esc(c.welcomeBody)+'</p><ul class="account-benefits">'+['history','profile'].map(k=>'<li>'+icon(k)+'<span>'+esc(c[k])+'</span></li>').join('')+'</ul></div><div class="account-signin"><span class="account-signin-symbol" aria-hidden="true">'+icon('guest')+'</span><p class="account-signin-hint">'+esc(c.guestHint)+'</p><button type="button" class="btn account-google" data-account="login"'+(!session||busy?' disabled':'')+'>'+googleIcon+'<span>'+esc(session?.preview?c.previewLogin:c.login)+'</span></button><button type="button" class="btn account-guest" data-account="guest">'+esc(c.continueGuest)+icon('arrow')+'</button><p class="account-first-signin">'+esc(c.firstSignIn)+'</p><p class="account-private">'+icon('data')+esc(c.privateLabel)+'</p></div></section>';
  }
  function avatarHTML(value){
    if(model.AVATARS.includes(value)){const file=value.replace('Good','-good').replace('Evil','-evil');return '<img src="assets/roles/'+file+'.webp" alt="" width="72" height="72" loading="lazy"/>';}
    return '<span>'+esc(Array.from((cloud.profile?.nickname||user?.name||words().title).trim())[0]?.toLocaleUpperCase()||'A')+'</span>';
  }
  function avatarPickerHTML(){
    const c=words(),chosen=avatarDraft===undefined?cloud.avatar||null:avatarDraft,off=busy||status!=='ready'?' disabled':'';
    const choice=(value,label)=>'<button type="button" data-account="pick-'+(value||'default')+'" aria-pressed="'+(chosen===value)+'"'+off+'>'+avatarHTML(value)+'<span>'+esc(label)+'</span>'+((cloud.avatar||null)===value?'<small>'+esc(c.avatarCurrent)+'</small>':'')+'</button>';
    return '<div class="account-avatar-modal" data-account="avatar-backdrop"><section class="account-avatar-picker" role="dialog" aria-modal="true" aria-labelledby="avatarDialogTitle"><header><h2 id="avatarDialogTitle" tabindex="-1">'+esc(c.chooseAvatar)+'</h2><button type="button" class="account-dialog-close" data-account="avatar-cancel" aria-label="'+esc(c.cancel)+'">'+icon('close')+'</button></header><p class="account-note">'+esc(c.avatarHint)+'</p><div class="account-avatar-grid">'+choice(null,c.initials)+model.AVATARS.map(role=>choice(role,options.roleName(role))).join('')+'</div><footer>'+button('avatar-cancel',c.cancel,'ghost')+button('avatar-save',c.saveAvatar,'pri',status!=='ready'||chosen===(cloud.avatar||null))+'</footer></section></div>';
  }
  function roundsHTML(r,name){
    const c=words(),fill=(text,n)=>String(text).replace('{0}',n),qs=[...new Set(r.rounds.map(x=>x.q))].sort((a,b)=>a-b);
    const chip=(seat,cls='')=>'<span class="account-round-chip'+cls+'">'+esc(name(seat))+'</span>';
    return '<ol class="account-quests">'+qs.map(q=>{
      const res=r.quests[q]?.result,state=res==='S'?'success':res==='F'?'failure':'';
      return '<li class="account-quest-block '+state+'"><div class="account-quest-head"><strong>'+esc(fill(c.questN,q+1))+'</strong>'+(state?'<span class="account-badge '+state+'">'+esc(state==='success'?c.questSuccess:c.questFail)+'</span>':'')+'</div><ol class="account-rounds">'+r.rounds.filter(x=>x.q===q).map(x=>
        '<li class="'+(x.ok?'approved':'rejected')+'"><div class="account-round-head"><span>'+esc(fill(c.attemptN,x.att))+'</span><span class="account-badge '+(x.ok?'approved':'rejected')+'">'+esc(x.ok?c.teamApproved:c.teamRejected)+'</span></div>'
        +'<dl>'+(x.leader?'<div><dt>'+esc(c.leader)+'</dt><dd>'+chip(x.leader,' leader')+'</dd></div>':'')+'<div><dt>'+esc(c.team)+'</dt><dd>'+x.team.map(n=>chip(n)).join('')+'</dd></div><div><dt>'+esc(c.votes)+'</dt><dd>'+x.votes.map((yes,i)=>'<span class="account-vote '+(yes?'yes':'no')+'" title="'+esc(yes?c.voteYes:c.voteNo)+'"><b aria-hidden="true">'+(yes?'✓':'×')+'</b>'+esc(name(i+1))+'<span class="sr-only"> '+esc(yes?c.voteYes:c.voteNo)+'</span></span>').join('')+'</dd></div></dl></li>').join('')+'</ol></li>';
    }).join('')+'</ol>';
  }
  function historyHTML(){
    const c=words(),rows=Object.values(source().history).sort((a,b)=>b.ended-a.ended),pageSize=8,total=Math.max(1,Math.ceil(rows.length/pageSize));
    historyPage=Math.max(1,Math.min(historyPage,total));
    const shown=rows.slice((historyPage-1)*pageSize,historyPage*pageSize);
    return (pendingRecordId&&device.history[pendingRecordId]?'<div class="account-pending-save"><p>'+esc(c.endSaveHint)+'</p>'+button('save-current',c.saveCurrent,'pri',status!=='ready')+'</div>':'')+'<p class="account-note">'+esc(c.historyLimit)+'</p>'+(()=>{const waiting=Object.keys(device.history).filter(id=>!cloud.history[id]&&id!==pendingRecordId).length;return waiting&&status==='ready'?'<div class="account-device-games"><div><strong>'+esc(c.deviceGames.replace('{0}',new Intl.NumberFormat(document.documentElement.lang).format(waiting)))+'</strong><p>'+esc(c.deviceGamesHint)+'</p></div>'+button('upload',c.deviceGamesAction)+'</div>':'';})()
      +(rows.length?'<div class="account-history-list">'+shown.map(r=>{
        const name=seat=>r.players.find(p=>p.seat===seat)?.nickname||c.seat+' '+seat;
        const person=p=>'<span class="account-player-chip"><span>'+p.seat+'</span>'+esc(p.nickname||c.seat+' '+p.seat)+(p.self?' <small>'+esc(c.you)+'</small>':'')+'</span>';
        const won=r.side===r.winner;
        const lang=document.documentElement.lang,when=new Intl.DateTimeFormat(lang,{dateStyle:'medium',timeStyle:'short'}).format(r.ended),mins=r.started?new Intl.NumberFormat(lang,{style:'unit',unit:'minute',unitDisplay:'short'}).format(Math.max(1,Math.round((r.ended-r.started)/60000))):'';
        const quests='<div class="account-quest-strip" role="list">'+r.quests.map((q,i)=>{const st=q.result==='S'?'success':q.result==='F'?'failure':'';return '<span role="listitem" class="account-quest '+st+'" title="'+esc(c.questN.replace('{0}',i+1)+(st?' · '+(st==='success'?c.questSuccess:c.questFail):''))+'" aria-label="'+esc(c.questN.replace('{0}',i+1)+(st?' · '+(st==='success'?c.questSuccess:c.questFail):''))+'">'+(q.result==='S'?'✓':q.result==='F'?'×':i+1)+'</span>';}).join('')+'</div>';
        return '<article class="account-record '+(won?'is-win':'is-loss')+'"><div class="account-record-row"><span class="account-role-portrait">'+avatarHTML(r.role)+'</span><div class="account-record-main"><div class="account-record-title"><strong class="account-result '+(won?'account-win':'account-loss')+'">'+esc(won?c.win:c.loss)+'</strong><b>'+esc(options.roleName(r.role))+'</b><span class="account-room">'+esc(c.room)+' <span>'+esc(r.room)+'</span></span></div><p class="account-record-meta"><time datetime="'+new Date(r.ended).toISOString()+'">'+esc(when)+'</time><span>'+r.n+' '+esc(c.players)+'</span>'+(mins?'<span>'+esc(c.duration)+' '+esc(mins)+'</span>':'')+'</p></div>'+quests+'</div><div class="account-played-with"><span class="account-eyebrow">'+esc(c.playedWith)+'</span><div class="account-roster">'+(r.players.length?r.players.map(person).join(''):esc(c.noNames))+'</div></div><details data-record="'+esc(r.id)+'"><summary>'+esc(c.details)+'</summary>'+roundsHTML(r,name)+'</details></article>';
      }).join('')+'</div>'+paginationHTML(total,rows.length,pageSize):'<div class="account-empty"><span class="account-empty-symbol">'+icon('history')+'</span><h3>'+esc(c.emptyTitle)+'</h3><p>'+esc(c.emptyHint)+'</p></div>');
  }
  function paginationHTML(total,count,size){
    if(total<2)return '';
    const c=words(),number=n=>new Intl.NumberFormat(document.documentElement.lang).format(n);
    const pageButton=(n,label,disabled=false,current=false)=>'<button type="button" class="btn" data-account="history-page-'+n+'"'+(disabled?' disabled':'')+(current?' aria-current="page"':'')+' aria-label="'+esc(label===c.previous||label===c.next?label:c.page+' '+number(n))+'">'+esc(label)+'</button>';
    return '<nav class="account-pagination" aria-label="'+esc(c.pagination)+'"><p>'+number((historyPage-1)*size+1)+'–'+number(Math.min(historyPage*size,count))+' / '+number(count)+'</p><div>'+pageButton(historyPage-1,c.previous,historyPage===1)+Array.from({length:total},(_,i)=>pageButton(i+1,number(i+1),false,i+1===historyPage)).join('')+pageButton(historyPage+1,c.next,historyPage===total)+'</div></nav>';
  }
  function profileHTML(){
    const c=words(),p=draftProfile||Object.assign({language:state().language,country:''},cloud.profile,{nickname:cloud.profile?.nickname||nickname()});
    let regions;try{regions=new Intl.DisplayNames([document.documentElement.lang],{type:'region'});}catch{}
    const countries=(window.AvalonCountries?.codes||[]).map(code=>[code,regions?.of(code)||code]).sort((a,b)=>a[1].localeCompare(b[1]));
    const langs={en:'English',zh:'简体中文','zh-TW':'繁體中文',ru:'Русский',es:'Español',pt:'Português',vi:'Tiếng Việt',ja:'日本語',ko:'한국어'};
    return '<div class="account-profile-editor"><div class="account-avatar-edit"><span class="account-avatar">'+avatarHTML(cloud.avatar)+'</span><div><h3>'+esc(c.chooseAvatar)+'</h3>'+button('avatar-picker',c.changeAvatar)+'</div>'+statusHTML('avatar')+'</div><form class="account-profile-form"><label>'+esc(c.nickname)+'<input class="input" name="nickname" maxlength="12" required autocomplete="nickname" value="'+esc(p.nickname)+'" aria-describedby="profileHint"></label><p id="profileHint" class="account-note">'+esc(c.profileHint)+'</p><div class="account-profile-fields"><label>'+esc(c.language)+'<select class="input" name="language">'+Object.entries(langs).map(([v,label])=>'<option value="'+v+'"'+(v===p.language?' selected':'')+'>'+label+'</option>').join('')+'</select></label><label>'+esc(c.country)+'<select class="input" name="country"><option value="">'+esc(c.countryEmpty)+'</option>'+countries.map(([v,label])=>'<option value="'+v+'"'+(v===p.country?' selected':'')+'>'+esc(label)+'</option>').join('')+'</select></label></div><p class="account-note">'+esc(c.countryHint)+'</p><div class="account-profile-fields"><label>'+esc(c.gender)+'<select class="input" name="gender"><option value="">'+esc(c.genderEmpty)+'</option>'+['female','male','nonbinary'].map(v=>'<option value="'+v+'"'+(v===p.gender?' selected':'')+'>'+esc(c[v])+'</option>').join('')+'</select></label><label>'+esc(c.birthday)+'<input type="date" class="input" name="birthday" min="1900-01-01" max="'+model.today()+'" value="'+esc(p.birthday||'')+'"></label></div><p class="account-note">'+esc(c.personalHint)+'</p><div class="account-profile-save"><button type="submit" class="btn pri"'+(busy||status!=='ready'?' disabled':'')+'>'+esc(c.saveProfile)+'</button>'+statusHTML('profile')+'</div></form></div>'+(avatarOpen?avatarPickerHTML():'');
  }
  function cloudNoticeHTML(){if(status!=='error')return '';const c=words();return '<div class="account-cloud-notice" role="alert">'+icon('cloud')+'<div><strong>'+esc(c.cloudTitle)+'</strong><p>'+esc(c.cloudHint)+'</p></div>'+button('retry',c.retry,'account-cloud-retry')+'</div>';}
  function statusHTML(spot){if(spot&&spot!==messageSpot&&!busy)return '';const c=words(),text=busy||status==='loading'?c.busy:deviceUnavailable?c.storageError:status==='error'&&message===c.cloudUnavailable?'':message;return '<p class="account-status" role="status">'+esc(text)+'</p>';}
  function pageActive(){return pageOpen;}
  function paint(){
    if(!pageOpen||!page)return;
    const c=words(),focused=page.contains(document.activeElement)?document.activeElement?.getAttribute('data-account'):null;
    document.title=c.title+' | Play Avalon Now';
    const nav='<nav class="account-tabs" aria-label="'+esc(c.title)+'">'+['history','profile'].map(k=>'<button type="button" data-account="tab-'+k+'" aria-current="'+(k===tab?'page':'false')+'">'+icon(k)+'<span>'+esc(c[k])+'</span></button>').join('')+'</nav>';
    const content=!user?'':tab==='history'?historyHTML():profileHTML();
    const html=(window.AvalonShell?.header(state().language,'./','','')||'')+'<main class="account-main" aria-labelledby="accountTitle"><div class="account-page-heading">'+'<button type="button" class="text-navigation account-back" data-account="close">'+esc(c.backToGame)+'</button><h1 id="accountTitle" tabindex="-1">'+esc(c.title)+'</h1><p>'+esc(c.accountIntro)+'</p></div>'+(session?.preview?'<p class="account-preview">'+esc(c.preview)+'</p>':'')+(user?'<div class="account-workspace"><aside class="account-sidebar">'+identityHTML()+nav+button('logout',c.logout,'account-signout')+'<p class="account-private">'+icon('data')+esc(c.privateLabel)+'</p></aside><section class="account-content" aria-label="'+esc(c[tab])+'">'+('<h2>'+esc(c[tab])+'</h2>')+cloudNoticeHTML()+content+(tab==='profile'?'':statusHTML())+'</section></div>':cloudNoticeHTML()+identityHTML()+statusHTML())+'</main>'+(window.AvalonShell?.footer(state().language,'./')||'');
    const active=page.contains(document.activeElement)?document.activeElement:null,field=active?.getAttribute('name'),selection=active?.selectionStart;
    const expanded=[...page.querySelectorAll('details[data-record][open]')].map(x=>x.dataset.record);
    page.innerHTML=html;
    for(const detail of page.querySelectorAll('details[data-record]'))detail.open=expanded.includes(detail.dataset.record);
    if(field){const next=page.querySelector('[name="'+field+'"]');next?.focus({preventScroll:true});if(next?.tagName==='INPUT'&&next.type!=='date')next.setSelectionRange(selection,selection);}
    else if(focused)page.querySelector('[data-account="'+focused+'"]')?.focus({preventScroll:true});
    document.body.classList.toggle('account-dialog-open',avatarOpen);
  }

  function close(push=true){
    if(push&&history.state?.avalonAccount){history.back();return;}
    if(push){const url=new URL(location.href);url.searchParams.delete('view');history.replaceState(history.state,'',url.pathname+url.search+url.hash);}
    pageOpen=false;avatarOpen=false;if(page)page.hidden=true;
    document.body.classList.remove('account-center-active');
    document.querySelector('meta[data-account-robots]')?.remove();
    window.dispatchEvent(new CustomEvent('avalon-account'));
    if(lastFocus?.isConnected)lastFocus.focus({preventScroll:true});
  }
  function open(push=true){
    if(!options||pageOpen)return;
    lastFocus=document.activeElement;confirmation=null;message='';
    const url=new URL(location.href);
    if(push){url.searchParams.set('view','account');history.pushState({avalonAccount:true},'',url.pathname+url.search+url.hash);}
    if(!page){page=document.createElement('div');page.className='account-center';page.id='accountCenter';document.body.append(page);
      page.addEventListener('click',event=>{const link=event.target.closest('a');if(link&&new URL(link.href).origin===location.origin&&new URL(link.href).pathname===new URL('./',document.baseURI).pathname){event.preventDefault();close();return;}const target=event.target.closest('[data-account]');if(target?.dataset.account==='avatar-backdrop'&&target!==event.target)return;if(target&&!target.disabled)action(target.dataset.account);});
      page.addEventListener('keydown',event=>{if(event.key==='Escape'&&avatarOpen){event.preventDefault();action('avatar-cancel');}});
      page.addEventListener('input',captureProfile);page.addEventListener('change',captureProfile);page.addEventListener('submit',event=>{event.preventDefault();captureProfile();action('save-profile');});}
    pageOpen=true;page.hidden=false;document.body.classList.add('account-center-active');
    if(!document.querySelector('meta[data-account-robots]')){const meta=document.createElement('meta');meta.name='robots';meta.content='noindex';meta.dataset.accountRobots='';document.head.append(meta);}
    paint();page.querySelector('#accountTitle')?.focus({preventScroll:true});window.scrollTo(0,0);connect().then(savePendingRecord).catch(()=>{});
  }
  function captureProfile(){const form=page?.querySelector('.account-profile-form');if(form)draftProfile={nickname:form.elements.nickname.value,language:form.elements.language.value,country:form.elements.country.value,gender:form.elements.gender.value,birthday:form.elements.birthday.value};}
  function action(value){
    if(value==='close'||value==='guest'){close();return;}
    if(busy)return;
    if(!user&&!['login','retry'].includes(value))return;
    if(/^history-page-\d+$/.test(value)){historyPage=Number(value.slice(13));paint();page.querySelector('.account-content')?.scrollIntoView({block:'start'});page.querySelector('.account-pagination [aria-current="page"]')?.focus({preventScroll:true});return;}
    if(value==='save-current'){pendingAttempted=false;savePendingRecord();return;}
    if(value==='avatar-picker'){avatarOpen=true;avatarDraft=undefined;confirmation=null;message='';paint();(page.querySelector('.account-avatar-picker [aria-pressed="true"]')||page.querySelector('#avatarDialogTitle'))?.focus({preventScroll:true});return;}
    if(value==='avatar-cancel'||value==='avatar-backdrop'){avatarOpen=false;avatarDraft=undefined;paint();page.querySelector('[data-account="avatar-picker"]')?.focus({preventScroll:true});return;}
    if(value.startsWith('pick-')){avatarDraft=value==='pick-default'?null:value.slice(5);paint();page.querySelector('[data-account="'+value+'"]')?.focus({preventScroll:true});return;}
    if(value.startsWith('tab-')){tab=value.slice(4);avatarOpen=false;confirmation=null;message='';paint();return;}
    run(async()=>{
      if(value==='login'){await watchedLogin(await connect());return false;}
      if(value==='logout'){await session.logout();return false;}
      if(value==='retry'){if(session)listen();else await connect();return false;}
      messageSpot=value==='avatar-save'?'avatar':'profile';
      if(value==='avatar-save'){if(avatarDraft!==undefined)await update({type:'avatar',value:avatarDraft});avatarOpen=false;avatarDraft=undefined;return;}
      if(value==='upload'){await update({type:'history',records:device.history});return;}
      if(value==='save-profile'){const profile=model.profile(draftProfile);if(!profile?.nickname)throw Error('profile');await update({type:'profile',value:profile});draftProfile=null;options.applyProfile?.(profile);return;}
    });
  }
  document.addEventListener('click',event=>{
    if(event.target.closest?.('[data-account-dismiss]')){const record=model.fromGame(state().game,state().playerId);if(record)dismissedPrompts.add(record.id);window.dispatchEvent(new CustomEvent('avalon-account'));return;}
    const home=event.target.closest?.('[data-account-home]');
    if(home&&!home.disabled){if(home.dataset.accountHome==='guest')chooseGuest(true);else{chooseGuest(false);quickLogin();}return;}
    if(event.target.closest?.('[data-account-retry]')){pendingAttempted=false;homeMessage='';if(session)listen();return;}
    const save=event.target.closest?.('[data-account-save]');
    if(save&&!save.disabled){const record=model.fromGame(state().game,state().playerId);pendingRecordId=record?.id||null;pendingAttempted=false;if(user)savePendingRecord();else quickLogin();return;}
    const target=event.target.closest?.('[data-account-open]');
    if(target)open();
  });
  window.addEventListener('popstate',()=>{if(new URLSearchParams(location.search).get('view')==='account'){if(!pageOpen)open(false);}else if(pageOpen)close(false);});
  // The role portrait a signed-in player chose, as its file name, for their seat in a room.
  function seatAvatar(){return user&&model.AVATARS.includes(cloud.avatar)?cloud.avatar.replace('Good','-good').replace('Evil','-evil'):'';}
  return {entryHTML,seatAvatar,home,join,homeHTML,promptHTML,open,observe,firebaseSession,pageActive,refresh:paint,bind(value){options=value;if(typeof location.search==='string'&&new URLSearchParams(location.search).get('view')==='account')open(false);if(load(SEEN))connect().catch(()=>{});}};
})();
