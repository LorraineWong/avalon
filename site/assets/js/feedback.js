/* Player feedback: a post-game rating prompt and a feedback form shared by the game and the About page.
 * Each submission writes one record to feedback/<push id>; only the owner can read it.
 * Nothing is sent until the player presses Send. Feedback text is stored as written, never translated. */
window.AvalonFeedback = (() => {
  'use strict';
  const base=new URL('../../',document.currentScript.src);
  const version=(()=>{try{const v=new URL(document.currentScript.src).searchParams.get('v');return /^[0-9]{1,6}$/.test(v||'')?v:'0';}catch{return '0';}})();
  const KEY='lwav.feedback',QUIET=7*86400000,GATE=600000;
  const routes={en:'en',zh:'zh-cn','zh-TW':'zh-tw',ru:'ru',es:'es',pt:'pt',vi:'vi',ja:'ja',ko:'ko'};
  const kinds=['idea','bug','translation','other'];
  const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function language(){const tag=document.documentElement.lang;return ({'zh-CN':'zh','zh-cn':'zh','zh-TW':'zh-TW','zh-tw':'zh-TW'})[tag]||(routes[tag]?tag:'en');}
  function words(){const all=window.AvalonFeedbackCopy||{};return all[language()]||all.en;}
  function stored(){try{const value=JSON.parse(localStorage.getItem(KEY)||'{}');return value&&typeof value==='object'?value:{};}catch{return {};}}
  function save(patch){const next=Object.assign(stored(),patch);try{localStorage.setItem(KEY,JSON.stringify(next));}catch{}memory=next;return next;}
  let memory=null;
  const current=()=>memory||stored();
  function notify(){window.dispatchEvent(new CustomEvent('avalon-feedback'));}

  // ask: show the stars; thanks: this game was rated; hidden: opted out or rated recently.
  function promptState(gid){
    const s=current();
    if(gid&&s.gid===gid&&s.sent)return 'thanks';
    if(s.never)return 'hidden';
    if(s.sent&&Date.now()-(s.at||0)<QUIET)return 'hidden';
    return 'ask';
  }
  function stars(selected,attrs){
    const c=words();
    return [1,2,3,4,5].map(n=>'<button type="button" class="fb-star'+(n<=selected?' on':'')+'" '+attrs(n)+' aria-label="'+esc(c.star.replace('{0}',n))+'"><span aria-hidden="true">★</span></button>').join('');
  }
  function promptHTML({gid='',players=0}={}){
    const c=words(),state=promptState(gid);
    if(!c||state==='hidden'||!/^[A-Za-z0-9]{1,8}$/.test(gid))return '';
    if(state==='thanks')return '<div class="fb-prompt fb-done" role="status"><span aria-hidden="true">★</span> '+esc(c.thanks)+'</div>';
    const n=Number(players)>=5&&Number(players)<=10?Number(players):0;
    return '<div class="fb-prompt"><p class="fb-title">'+esc(c.promptTitle)+'</p>'
      +'<div class="fb-stars" role="group" aria-label="'+esc(c.promptTitle)+'">'+stars(0,i=>'data-fb-star="'+i+'" data-fb-gid="'+esc(gid)+'" data-fb-players="'+n+'"')+'</div>'
      +'<p class="fb-hint">'+esc(c.promptHint)+'</p><button type="button" class="fb-never" data-fb-never>'+esc(c.never)+'</button></div>';
  }

  // Coarse device type only, never the raw browser string.
  function device(){
    const ua=navigator.userAgent||'';
    const os=/iPhone|iPad|iPod/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1)?'ios':/Android/.test(ua)?'android':/Windows/.test(ua)?'windows':/Mac OS X/.test(ua)?'mac':/Linux/.test(ua)?'linux':'other';
    const browser=/SamsungBrowser/.test(ua)?'samsung':/Edg\//.test(ua)?'edge':/Firefox|FxiOS/.test(ua)?'firefox':/Chrome|CriOS/.test(ua)?'chrome':/Safari/.test(ua)?'safari':'other';
    return os+'/'+browser+'/'+(innerWidth<760?'small':innerWidth<1100?'medium':'large');
  }
  function deviceLabel(value){
    const names={ios:'iOS',android:'Android',windows:'Windows',mac:'macOS',linux:'Linux',safari:'Safari',chrome:'Chrome',firefox:'Firefox',edge:'Edge',samsung:'Samsung Internet',other:'—'};
    const [os,browser]=value.split('/');return names[os]+' · '+names[browser];
  }
  function clean(value,max){return String(value||'').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g,'').trim().slice(0,max);}
  const validEmail=value=>value===''||/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

  // The game page already holds an anonymous connection; content pages share the traffic connection.
  function connect(){
    if(window.AvalonFeedbackTransport)return Promise.resolve(window.AvalonFeedbackTransport);
    if(!window.AvalonTraffic?.connect)return Promise.reject(new Error('offline'));
    return window.AvalonTraffic.connect().then(({db,uid})=>({uid,key:()=>db.ref('feedback').push().key,
      send(id,record){const stamp=firebase.database.ServerValue.TIMESTAMP;return db.ref().update({['feedback/'+id]:Object.assign({},record,{at:stamp}),['feedbackGate/'+uid]:stamp});}}));
  }
  function withTimeout(work,ms){return Promise.race([work,new Promise((_,reject)=>setTimeout(()=>reject(new Error('timeout')),ms))]);}

  let dialog=null;
  function open({source='about',rating=0,gid='',players=0}={}){
    const c=words();if(!c)return;
    if(dialog?.open)dialog.close();
    dialog?.remove();
    const info=device(),privacy=new URL('privacy-policy/'+routes[language()]+'/',base).href;
    dialog=document.createElement('dialog');dialog.className='fb-dialog';dialog.setAttribute('aria-labelledby','fbTitle');
    dialog.innerHTML='<form class="fb-form" novalidate><div class="fb-head"><h2 id="fbTitle">'+esc(c.dialogTitle)+'</h2><button type="button" class="fb-close" data-fb-close aria-label="'+esc(c.cancel)+'">×</button></div>'
      +'<fieldset class="fb-field"><legend>'+esc(c.rating)+'</legend><div class="fb-stars fb-rate">'+stars(rating,n=>'data-fb-rate="'+n+'" aria-pressed="'+(n===rating)+'"')+'</div></fieldset>'
      +'<label class="fb-field"><span>'+esc(c.kind)+'</span><select name="kind">'+kinds.map(k=>'<option value="'+k+'"'+(k===(source==='game'?'other':'idea')?' selected':'')+'>'+esc(c.kinds[k])+'</option>').join('')+'</select></label>'
      +'<label class="fb-field"><span>'+esc(c.message)+'</span><textarea name="message" rows="4" maxlength="2000" placeholder="'+esc(c.messageHint)+'"></textarea></label>'
      +'<div class="fb-pair"><label class="fb-field"><span>'+esc(c.name)+'</span><input name="name" maxlength="40" autocomplete="name"></label>'
      +'<label class="fb-field"><span>'+esc(c.email)+'</span><input name="email" type="email" maxlength="120" autocomplete="email" inputmode="email"></label></div>'
      +'<p class="fb-note">'+esc(c.contactHint)+'</p>'
      +'<label class="fb-check"><input type="checkbox" name="device" checked><span>'+esc(c.device)+' <b>'+esc(deviceLabel(info))+'</b></span></label>'
      +'<p class="fb-note">'+esc(c.privacy)+' <a href="'+esc(privacy)+'" target="_blank" rel="noopener">'+esc(c.privacyLink)+'</a></p>'
      +'<p class="fb-error" role="alert" hidden></p>'
      +'<div class="fb-actions"><button type="button" class="fb-button" data-fb-close>'+esc(c.cancel)+'</button><button type="submit" class="fb-button fb-primary button">'+esc(c.submit)+'</button></div></form>';
    document.body.append(dialog);
    let chosen=rating;
    const form=dialog.querySelector('form'),error=dialog.querySelector('.fb-error'),submit=form.querySelector('[type=submit]');
    const fail=text=>{error.textContent=text;error.hidden=false;};
    dialog.addEventListener('click',event=>{
      if(event.target===dialog||event.target.closest('[data-fb-close]')){dialog.close();return;}
      const rate=event.target.closest('[data-fb-rate]');
      if(rate){chosen=Number(rate.dataset.fbRate)===chosen?0:Number(rate.dataset.fbRate);
        dialog.querySelectorAll('[data-fb-rate]').forEach(b=>{const n=Number(b.dataset.fbRate);b.classList.toggle('on',n<=chosen);b.setAttribute('aria-pressed',String(n===chosen));});}
    });
    const node=dialog;node.addEventListener('close',()=>node.remove());
    form.addEventListener('submit',async event=>{
      event.preventDefault();error.hidden=true;
      const message=clean(form.message.value,2000),name=clean(form.name.value,40),email=clean(form.email.value,120),kind=kinds.includes(form.kind.value)?form.kind.value:'other';
      if(!chosen&&!message)return fail(c.needSomething);
      if(!validEmail(email)){form.email.focus();return fail(c.badEmail);}
      if(Date.now()-(current().lastSent||0)<GATE)return fail(c.tooSoon);
      submit.disabled=true;submit.textContent=c.sending;
      try{
        const link=await withTimeout(connect(),15000),id=link.key();
        await withTimeout(link.send(id,{uid:link.uid,source:source==='game'?'game':'about',rating:chosen,kind,message,name,email,language:language(),version,players:source==='game'?Number(players)||0:0,device:form.device.checked?info:''}),15000);
        save({lastSent:Date.now(),...(source==='game'&&gid?{gid,sent:true,at:Date.now()}:{})});
        form.innerHTML='<div class="fb-head"><h2 id="fbTitle">'+esc(c.thanks)+'</h2><button type="button" class="fb-close" data-fb-close aria-label="'+esc(c.cancel)+'">×</button></div><div class="fb-actions"><button type="button" class="fb-button fb-primary button" data-fb-close>OK</button></div>';
        form.querySelector('.fb-primary').focus();notify();
      }catch(e){submit.disabled=false;submit.textContent=c.submit;fail(/PERMISSION_DENIED|permission/i.test(String(e?.code||e?.message||''))?c.tooSoon:c.failed);}
    });
    dialog.showModal();
    (rating?form.message:dialog.querySelector('[data-fb-rate]')).focus();
  }

  document.addEventListener('click',event=>{
    const star=event.target.closest('[data-fb-star]');
    if(star){open({source:'game',rating:Number(star.dataset.fbStar)||0,gid:star.dataset.fbGid||'',players:Number(star.dataset.fbPlayers)||0});return;}
    if(event.target.closest('[data-fb-never]')){save({never:true});notify();return;}
    if(event.target.closest('[data-fb-open]'))open({source:'about'});
  });
  return {promptHTML,open,promptState};
})();
