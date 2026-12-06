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

  // Skipping hides the stars for this game only; "don't ask again" is the lasting opt-out.
  const skipped=new Set();
  // ask: show the stars; thanks: this game was rated; hidden: opted out, skipped or rated recently.
  function promptState(gid){
    const s=current();
    if(gid&&s.gid===gid&&s.sent)return 'thanks';
    if(gid&&skipped.has(gid))return 'hidden';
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
      +'<p class="fb-hint">'+esc(c.promptHint)+'</p><div class="fb-prompt-actions"><button type="button" class="btn ghost fb-skip" data-fb-skip="'+esc(gid)+'">'+esc(c.skip)+'</button><button type="button" class="btn ghost fb-never" data-fb-never>'+esc(c.never)+'</button></div></div>';
  }

  // The player picks phone, tablet or computer; the form only suggests one. No browser string is read for storage.
  const devices=['phone','tablet','desktop'];
  function guessDevice(){
    const ua=navigator.userAgent||'',touch=navigator.maxTouchPoints>1;
    if(/iPad/.test(ua)||(/Macintosh/.test(ua)&&touch)||(/Android/.test(ua)&&!/Mobile/.test(ua)))return 'tablet';
    if(/iPhone|iPod|Android|Mobile/.test(ua)||(touch&&innerWidth<760))return 'phone';
    return touch&&innerWidth<1100?'tablet':'desktop';
  }
  // One optional picture, re-encoded as a small JPEG so it fits the free database plan.
  const IMAGE_LIMIT=190000;
  function shrink(file){
    return new Promise((resolve,reject)=>{
      if(!file||!/^image\//.test(file.type))return reject(new Error('type'));
      const url=URL.createObjectURL(file),img=new Image();
      img.onload=()=>{URL.revokeObjectURL(url);
        for(const [side,quality] of [[1280,.72],[1024,.66],[800,.6],[640,.55],[480,.5]]){
          const scale=Math.min(1,side/Math.max(img.naturalWidth,img.naturalHeight)),canvas=document.createElement('canvas');
          canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
          const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
          const data=canvas.toDataURL('image/jpeg',quality);if(data.startsWith('data:image/jpeg;base64,')&&data.length<=IMAGE_LIMIT)return resolve(data);
        }
        reject(new Error('size'));};
      img.onerror=()=>{URL.revokeObjectURL(url);reject(new Error('decode'));};
      img.src=url;
    });
  }
  function clean(value,max){return String(value||'').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g,'').trim().slice(0,max);}
  const validEmail=value=>value===''||/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

  // The game page already holds an anonymous connection; content pages share the traffic connection.
  function connect(){
    if(window.AvalonFeedbackTransport)return Promise.resolve(window.AvalonFeedbackTransport);
    if(!window.AvalonTraffic?.connect)return Promise.reject(new Error('offline'));
    return window.AvalonTraffic.connect().then(({db,uid})=>({uid,key:()=>db.ref('feedback').push().key,
      send(id,record,image){const stamp=firebase.database.ServerValue.TIMESTAMP;return db.ref().update({['feedback/'+id]:Object.assign({},record,{at:stamp}),['feedbackGate/'+uid]:stamp,...(image?{['feedbackImage/'+id]:image}:{})});}}));
  }
  function withTimeout(work,ms){return Promise.race([work,new Promise((_,reject)=>setTimeout(()=>reject(new Error('timeout')),ms))]);}

  let dialog=null;
  function open({source='about',rating=0,gid='',players=0}={}){
    const c=words();if(!c)return;
    if(dialog?.open)dialog.close();
    dialog?.remove();
    const guess=guessDevice(),privacy=new URL('privacy-policy/'+routes[language()]+'/',base).href;
    dialog=document.createElement('dialog');dialog.className='fb-dialog';dialog.setAttribute('aria-labelledby','fbTitle');
    // Only the stars, the message, a picture and an email are on show; type, name and device sit under "More".
    dialog.innerHTML='<form class="fb-form" novalidate><div class="fb-head"><h2 id="fbTitle">'+esc(c.dialogTitle)+'</h2><button type="button" class="fb-close" data-fb-close aria-label="'+esc(c.cancel)+'">×</button></div>'
      +'<div class="fb-stars fb-rate" role="group" aria-label="'+esc(c.rating)+'">'+stars(rating,n=>'data-fb-rate="'+n+'" aria-pressed="'+(n===rating)+'"')+'</div>'
      +'<textarea name="message" rows="4" maxlength="2000" aria-label="'+esc(c.message)+'" placeholder="'+esc(c.messageHint)+'"></textarea>'
      +'<div class="fb-image"><label class="fb-attach"><input type="file" name="image" accept="image/*" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12.5 12.6 21a5.5 5.5 0 0 1-7.8-7.8l8.9-8.9a3.7 3.7 0 0 1 5.2 5.2l-8.9 8.9a1.8 1.8 0 0 1-2.6-2.6l8.2-8.2"/></svg>'+esc(c.imageAdd)+'</label><span class="fb-preview" hidden><img alt=""><button type="button" class="fb-attach" data-fb-unimage>'+esc(c.imageRemove)+'</button></span></div>'
      +'<input name="email" type="email" maxlength="120" autocomplete="email" inputmode="email" aria-label="'+esc(c.email)+'" placeholder="'+esc(c.emailHint)+'">'
      +'<details class="fb-more"><summary>'+esc(c.more)+'</summary><div class="fb-more-body">'
      +'<label class="fb-field"><span>'+esc(c.kind)+'</span><select name="kind">'+kinds.map(k=>'<option value="'+k+'"'+(k===(source==='game'?'other':'idea')?' selected':'')+'>'+esc(c.kinds[k])+'</option>').join('')+'</select></label>'
      +'<label class="fb-field"><span>'+esc(c.name)+'</span><input name="name" maxlength="40" autocomplete="name"></label>'
      +'<label class="fb-field"><span>'+esc(c.device)+'</span><select name="device">'+devices.map(d=>'<option value="'+d+'"'+(d===guess?' selected':'')+'>'+esc(c.devices[d])+'</option>').join('')+'<option value="">'+esc(c.devices.none)+'</option></select></label>'
      +'</div></details>'
      +'<p class="fb-error" role="alert" hidden></p>'
      +'<div class="fb-actions"><button type="submit" class="fb-button fb-primary button">'+esc(c.submit)+'</button><p class="fb-note">'+esc(c.privacy)+' <a href="'+esc(privacy)+'" target="_blank" rel="noopener">'+esc(c.privacyLink)+'</a></p></div></form>';
    document.body.append(dialog);
    let chosen=rating,picture='',reading=null;
    const form=dialog.querySelector('form'),error=dialog.querySelector('.fb-error'),submit=form.querySelector('[type=submit]');
    const fail=text=>{error.textContent=text;error.hidden=false;};
    dialog.addEventListener('click',event=>{
      if(event.target===dialog||event.target.closest('[data-fb-close]')){dialog.close();return;}
      const rate=event.target.closest('[data-fb-rate]');
      if(rate){chosen=Number(rate.dataset.fbRate)===chosen?0:Number(rate.dataset.fbRate);
        dialog.querySelectorAll('[data-fb-rate]').forEach(b=>{const n=Number(b.dataset.fbRate);b.classList.toggle('on',n<=chosen);b.setAttribute('aria-pressed',String(n===chosen));});}
    });
    const preview=dialog.querySelector('.fb-preview'),pick=dialog.querySelector('.fb-attach');
    const showPicture=data=>{picture=data;preview.hidden=!data;pick.hidden=!!data;preview.querySelector('img').src=data||'';};
    form.image.addEventListener('change',()=>{const file=form.image.files[0];form.image.value='';if(!file)return;error.hidden=true;
      reading=shrink(file).then(showPicture,()=>{showPicture('');fail(c.imageFailed);}).finally(()=>{reading=null;});});
    dialog.addEventListener('click',event=>{if(event.target.closest('[data-fb-unimage]'))showPicture('');});
    const node=dialog;node.addEventListener('close',()=>node.remove());
    form.addEventListener('submit',async event=>{
      event.preventDefault();error.hidden=true;
      const message=clean(form.message.value,2000),name=clean(form.name.value,40),email=clean(form.email.value,120),kind=kinds.includes(form.kind.value)?form.kind.value:'other';
      if(!chosen&&!message)return fail(c.needSomething);
      if(!validEmail(email)){form.email.focus();return fail(c.badEmail);}
      if(Date.now()-(current().lastSent||0)<GATE)return fail(c.tooSoon);
      submit.disabled=true;submit.textContent=c.sending;
      try{
        if(reading)await reading;
        const link=await withTimeout(connect(),15000),id=link.key();
        await withTimeout(link.send(id,{uid:link.uid,source:source==='game'?'game':'about',rating:chosen,kind,message,name,email,language:language(),version,players:source==='game'?Number(players)||0:0,device:devices.includes(form.device.value)?form.device.value:'',image:!!picture},picture),15000);
        save({lastSent:Date.now(),...(source==='game'&&gid?{gid,sent:true,at:Date.now()}:{})});
        form.innerHTML='<div class="fb-head"><h2 id="fbTitle">'+esc(c.thanks)+'</h2><button type="button" class="fb-close" data-fb-close aria-label="'+esc(c.cancel)+'">×</button></div><p class="fb-thanks">'+esc(c.thanksText)+'</p><div class="fb-actions fb-done-actions"><button type="button" class="fb-button fb-primary button" data-fb-close>'+esc(c.close)+'</button></div>';
        form.querySelector('.fb-primary').focus();notify();
      }catch(e){submit.disabled=false;submit.textContent=c.submit;fail(/PERMISSION_DENIED|permission/i.test(String(e?.code||e?.message||''))?c.tooSoon:c.failed);}
    });
    dialog.showModal();
    (rating?form.message:dialog.querySelector('[data-fb-rate]')).focus();
  }

  document.addEventListener('click',event=>{
    const star=event.target.closest('[data-fb-star]');
    if(star){open({source:'game',rating:Number(star.dataset.fbStar)||0,gid:star.dataset.fbGid||'',players:Number(star.dataset.fbPlayers)||0});return;}
    const skip=event.target.closest('[data-fb-skip]');
    if(skip){skipped.add(skip.dataset.fbSkip);notify();return;}
    if(event.target.closest('[data-fb-never]')){save({never:true});notify();return;}
    if(event.target.closest('[data-fb-open]'))open({source:'about'});
  });
  return {promptHTML,open,promptState};
})();
