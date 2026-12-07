/* Private read-only operations. Synthetic preview is allowed on loopback only. */
(() => {
  'use strict';
  const $=id=>document.getElementById(id),params=new URLSearchParams(location.search),M=window.AvalonAdminModel,copy=window.AvalonAdminCopy;
  const languages={zh:'简体中文','zh-TW':'繁體中文',en:'English',ja:'日本語',ko:'한국어',es:'Español',pt:'Português',ru:'Русский',vi:'Tiếng Việt'};
  const languageFlags={en:'🇬🇧',zh:'🇨🇳','zh-TW':'🇹🇼',ru:'🇷🇺',es:'🇪🇸',pt:'🇵🇹',vi:'🇻🇳',ja:'🇯🇵',ko:'🇰🇷'},C=window.AvalonCountries;
  const demo=params.get('demo')==='1'&&['localhost','127.0.0.1','[::1]'].includes(location.hostname);
  let lang=Object.hasOwn(copy,params.get('lang'))?params.get('lang'):'zh',pane='overview',rooms={},health={},presence=new Map(),stops=[],roomStops=new Map();
  let auth=null,db=null,connected=false,loaded=false,epoch=0,historyEpoch=0,updated=0,busy=false,dialogStop=null,dialogEpoch=0,messageKey='',lastReport=null,lastShared=new Map(),pages={tables:1,rooms:1,members:1,feedback:1,visitCountries:1,gameCountries:1},fullAt=0;
  // Time zone for dates and reporting days: Malaysia (the project's home) or this device.
  const deviceZone=(()=>{try{return Intl.DateTimeFormat().resolvedOptions().timeZone||M.home;}catch{return M.home;}})();
  const homeDay=new Intl.DateTimeFormat('en-CA',{timeZone:M.home,year:'numeric',month:'2-digit',day:'2-digit'});
  let zoneChoice='home';try{zoneChoice=localStorage.getItem('lwav.opsZone')==='device'?'device':'home';}catch{}
  M.setZone(zoneChoice==='device'?deviceZone:M.home);
  let period=M.range(7),history={games:pageState(),lobbies:pageState(),traffic:pageState(),participants:pageState(),errors:pageState()};
  function pageState(){return {items:{},cursor:null,more:false,pages:0};}
  let feedback=feedbackState();
  function feedbackState(){return {items:{},done:{},ready:false,unavailable:false};}
  let members={items:{},ready:false,unavailable:false};
  const paths={
    growth:'<path d="M12 21v-9"/><path d="M12 12c0-4 3-7 8-7 0 4-3 7-8 7Z"/><path d="M12 14c0-3-2-5-7-5 0 3 2 5 7 5Z"/>',
    globe:'<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
    overview:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    traffic:'<path d="M3 3v18h18M7 14l5-5 4 3 5-8"/><path d="M16 4h5v5"/>',
    rooms:'<path d="M3 21h18M5 21V5l10-2v18M15 8h4v13M11 12h.01"/>',
    analysis:'<path d="M3 21h18M6 17v-5M12 17V5M18 17V9"/>',
    health:'<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/><path d="M3 12h4l2-4 3 8 2-4h7"/>',
    sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.93 4.93l1.42 1.42M17.65 17.65l1.42 1.42M4.93 19.07l1.42-1.42M17.65 6.35l1.42-1.42"/>',moon:'<path d="M20.9 13a9 9 0 0 1-9.9-9.9A9 9 0 1 0 20.9 13Z"/>',logout:'<path d="M9 3H5v18h4M9 12h12m-4-4 4 4-4 4"/>',
    refresh:'<path d="M20 7v5h-5M4 17v-5h5"/><path d="M5.5 7a8 8 0 0 1 13-2L20 7M4 17l1.5 2a8 8 0 0 0 13-2"/>',
    arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',chevron:'<path d="m7 10 5 5 5-5"/>',
    info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/>',
    eye:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    users:'<circle cx="9" cy="8" r="3"/><path d="M3 21v-2a6 6 0 0 1 12 0v2M16 5a3 3 0 0 1 0 6M21 21v-2a6 6 0 0 0-3-5"/>',
    cursor:'<path d="m4 3 6 18 3-7 7-3Z"/>',play:'<path d="m8 4 12 8-12 8Z"/>',
    check:'<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
    warn:'<path d="m12 3 10 18H2Z"/><path d="M12 9v5M12 17h.01"/>',
    settings:'<path d="M3 7h18M3 17h18"/><circle cx="9" cy="7" r="3"/><circle cx="15" cy="17" r="3"/>',
    message:'<path d="M4 5h16v11H8l-4 4Z"/><path d="M8 9h8M8 12h5"/>',
    lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>'
  };
  const icon=name=>'<svg class="op-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+(paths[name]||paths.analysis)+'</svg>';
  const t=k=>copy[lang][k]||k;
  const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const num=n=>new Intl.NumberFormat(lang,{maximumFractionDigits:1}).format(n);
  const minutes=n=>n==null?'—':new Intl.NumberFormat(lang,{style:'unit',unit:'minute',unitDisplay:'short',maximumFractionDigits:1}).format(n);
  const percent=(a,b)=>b?new Intl.NumberFormat(lang,{style:'percent',maximumFractionDigits:0}).format(a/b)+' · '+num(a)+' / '+num(b):'— · 0 / 0';
  const pct=x=>new Intl.NumberFormat(lang,{style:'percent',maximumFractionDigits:0}).format(x);
  const validResults=g=>typeof g?.results==='string'&&/^[SF]{1,5}$/.test(g.results);
  // One mark per resolved quest: ✓ success, ✗ failure, with the fail-card count in the label.
  function questMarks(g){if(!validResults(g))return '';return '<span class="quest-marks" role="img" aria-label="'+esc([...g.results].map((r,i)=>t('questShort').replace('{0}',i+1)+' '+t(r==='S'?'questSuccess':'questFail')).join(' · '))+'">'+[...g.results].map((r,i)=>'<i class="'+(r==='S'?'ok':'fail')+'" title="'+esc(t('questShort').replace('{0}',i+1)+' · '+t(r==='S'?'questSuccess':'questFail')+(r==='F'?' · '+t('failCards').replace('{0}',num(Number(String(g.fails||'')[i])||0)):''))+'">'+(r==='S'?'✓':'✗')+'</i>').join('')+'</span>';}
  const date=at=>at?new Intl.DateTimeFormat(lang,{timeZone:M.zone(),month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false}).format(at):'—';
  const phase=r=>copy[lang]['phase_'+r.phase]||t('unknown');
  const empty=()=>'<p class="empty">'+esc(t('empty'))+'</p>';
  const rendered=new Map();
  function html(id,value){if(rendered.get(id)!==value){$(id).innerHTML=value;rendered.set(id,value);}}
  function message(key){
    messageKey=key;const node=$('message'),gate=$('gate');
    if(gate.hidden){if(node.nextElementSibling!==$('dashboard'))$('dashboard').before(node);}else if(node.parentElement!==gate)gate.append(node);
    node.hidden=!key;const text=key?t(key):'';if(node.textContent!==text)node.textContent=text;
    node.dataset.tone=['loading','historyLoading','authLoading'].includes(key)?'loading':key==='refreshFailed'?'warning':'error';
  }
  // Each cell carries its column name so narrow screens can stack rows as labelled cards.
  function table(heads,rows){return rows.length?'<div class="table-wrap"><table><thead><tr>'+heads.map(k=>'<th scope="col">'+esc(t(k))+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map((cell,i)=>'<td data-label="'+esc(t(heads[i]))+'">'+cell+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>':empty();}
  // A small trend line under a figure; days without data sit on the baseline.
  function spark(values){
    if(!values||values.length<2)return '';
    const max=Math.max(1,...values),w=120,h=28,step=w/(values.length-1),points=values.map((v,i)=>[i*step,h-2-v/max*(h-6)]);
    const last=points[points.length-1];
    return '<svg class="spark" viewBox="-2 0 '+(w+4)+' '+h+'" preserveAspectRatio="none" aria-hidden="true" focusable="false"><polyline points="'+points.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join(' ')+'"/><circle cx="'+last[0].toFixed(1)+'" cy="'+last[1].toFixed(1)+'" r="2.5"/></svg>';
  }
  function metric(label,value,note='',cls='',series=null){const glyph=({pageViews:'eye',sessions:'users',clicks:'cursor',startedStage:'play',endedStage:'check',median:'clock',completion:'check',goodRate:'analysis',rematch:'refresh',engagement:'cursor',createConversion:'rooms',readErrors:'warn',writeErrors:'warn',reconnects:'refresh',sample:'users',reportingRooms:'rooms',tablesPlayed:'rooms',uniquePlayers:'users',visitors:'eye',seatedRate:'play',perTable:'refresh',newPlayers:'growth',returnRate:'refresh',inviteFactor:'users',readyWait:'clock'})[label]||'analysis';return '<article class="metric'+(cls?' '+cls:'')+'"><div class="metric-heading"><span class="metric-icon">'+icon(glyph)+'</span><span>'+esc(t(label))+'</span></div><b>'+esc(value)+'</b><small>'+esc(note)+'</small>'+spark(series)+'</article>';}
  // Ratios over fewer than ten items are dimmed and labelled, so a single game never reads as a trend.
  function ratioMetric(label,a,b,note='',series=null){const low=b>0&&b<10;return metric(label,b?new Intl.NumberFormat(lang,{style:'percent',maximumFractionDigits:0}).format(a/b):'—',num(a)+' / '+num(b)+(note?' · '+note:'')+(low?' · '+t('lowSample'):''),low?'low-sample':'',series);}
  function change(current,before){if(before==null)return '';if(!before)return current?t('noBaseline'):'';const d=(current-before)/before;return t('vsPrevious').replace('{0}',(d>0?'+':'')+new Intl.NumberFormat(lang,{style:'percent',maximumFractionDigits:0}).format(d));}
  function joined(...parts){return parts.filter(Boolean).join(' · ');}
  function gameDuration(g){return g.ended>0&&g.ended>=g.started?minutes((g.ended-g.started)/60000):g.status==='end'?t('untimed'):'—';}
  function phaseDuration(r){return minutes(r.progressedAt?(Date.now()-r.progressedAt)/60000:null);}
  function bars(rows,labelKey,dual=false,labels=['startedChart','endedChart']){
    if(!rows.length)return empty();
    if(rows.length>45){const size=Math.ceil(rows.length/30),groups=[];for(let i=0;i<rows.length;i+=size){const group=rows.slice(i,i+size);groups.push({label:group[0].label+'–'+group[group.length-1].label,axis:group[0].label,a:group.reduce((n,r)=>n+r.a,0),b:group.reduce((n,r)=>n+(r.b||0),0)});}rows=groups;}
    const maximum=Math.max(1,...rows.flatMap(r=>[r.a,dual?r.b||0:0])),power=10**Math.floor(Math.log10(maximum)),max=Math.ceil(maximum/power)*power;
    const width=620,height=225,bottom=180,step=540/rows.length;
    const svg=rows.map((r,i)=>{
      const x=52+i*step+step*.13,w=Math.max(2,step*(dual?.29:.62)),h=r.a/max*140,h2=(r.b||0)/max*140;
      const tip=r.label+' · '+t(labels[0])+': '+num(r.a)+(dual?' · '+t(labels[1])+': '+num(r.b):'');
      const show=rows.length<=7||i%Math.ceil(rows.length/6)===0||i===rows.length-1;
      return '<g data-tip="'+esc(tip)+'" tabindex="'+(i===0?'0':'-1')+'" role="img" aria-label="'+esc(tip)+'"><rect class="chart-hit" x="'+(52+i*step)+'" y="28" width="'+step+'" height="160" fill="transparent"/>'
        +'<rect class="bar-start" x="'+x+'" y="'+(bottom-h)+'" width="'+w+'" height="'+h+'" rx="3"/>'
        +(dual?'<rect class="bar-end" x="'+(x+w+2)+'" y="'+(bottom-h2)+'" width="'+w+'" height="'+h2+'" rx="3"/>':'')
        +(show?'<text text-anchor="middle" x="'+(52+i*step+step/2)+'" y="211">'+esc(r.axis||r.label)+'</text>':'')+'</g>';
    }).join('');
    const grid=[0,.5,1].map(f=>'<line class="grid-line" x1="52" x2="600" y1="'+(bottom-f*140)+'" y2="'+(bottom-f*140)+'"/><text text-anchor="end" x="40" y="'+(bottom-f*140+4)+'">'+esc(num(max*f))+'</text>').join('');
    return '<svg class="chart" viewBox="0 0 '+width+' '+height+'" role="group" aria-label="'+esc(t(labelKey)+' · '+t('chartKeyboard'))+'">'+grid+svg+'</svg>'
      +(dual?'<div class="legend"><span>'+esc(t(labels[0]))+'</span><span>'+esc(t(labels[1]))+'</span></div>':'')
      +'<details class="chart-table"><summary>'+esc(t('viewData'))+'</summary>'+table(dual?['time',labels[0],labels[1]]:['time','number'],rows.map(r=>[esc(r.label),num(r.a),...(dual?[num(r.b)]:[])]))+'</details>';
  }
  function breakdown(values){
    const rows=Object.entries(values),max=Math.max(1,...rows.map(([,n])=>n));
    return rows.length?'<div class="breakdown">'+rows.map(([key,value])=>'<div class="breakdown-row"><span>'+esc(key)+'</span><i aria-hidden="true"><b style="width:'+value/max*100+'%"></b></i><span>'+num(value)+'</span></div>').join('')+'</div>':empty();
  }
  function rank(label,value,max){return '<div class="rank-label"><span>'+esc(label)+'</span><i aria-hidden="true"><b style="width:'+(max?value/max*100:0)+'%"></b></i></div>';}
  function countryName(code){if(code==='ZZ')return t('countryUnknown');try{return new Intl.DisplayNames([lang],{type:'region'}).of(code);}catch{return code;}}
  function countryLabel(value){
    const code=C.normalize(value),name=countryName(code);
    return '<span class="country-label"><span aria-hidden="true">'+(C.flag(code)||icon('globe'))+'</span>'+esc(name)+'</span>';
  }
  function countryList(result,label,pageName){
    if(!result.total)return empty();
    const rows=Object.entries(result.counts).sort(([a,x],[b,y])=>a==='ZZ'?1:b==='ZZ'?-1:y-x);
    return '<p class="note">'+esc(t('knownCoverage'))+' · '+esc(percent(result.known,result.total))+'</p>'+(p=>table(['country',label,'gameShare'],p.slice.map(([code,n])=>[countryLabel(code),num(n),esc(percent(n,result.total))]))+p.nav)(pageName?paged(pageName,rows):{slice:rows,nav:''})+(result.known===0?'<p class="note">'+esc(t('countryEmpty'))+'</p>':'');
  }
  function onlineOrigins(code){const state=presence.get(code);return M.audience(state?.audience||{},state?.uids.size||0,state?.uids||new Set());}
  function originBadges(code){const data=onlineOrigins(code);return Object.entries(data.counts).sort(([,a],[,b])=>b-a).map(([country,n])=>'<span class="origin-badge">'+countryLabel(country)+' <b>'+num(n)+'</b></span>').join('')||'—';}
  function action(r){return '<button class="row-action" data-room="'+esc(r.code)+'" data-gid="'+esc(r.gid||'')+'">'+esc(t('details'))+'</button>';}
  // A quiet room nobody is connected to: an unfinished game is possibly interrupted, while a lobby
  // after finished games is a table that broke up, and a lobby that never had a second player is empty.
  function roomState(r){
    const p=presence.get(r.code),quiet=r.status!=='end'&&p?.ready&&!p.uids.size&&Date.now()-r.updatedAt>1800000;
    if(!quiet)return r.status;if(r.status==='play')return 'suspected';
    if(r.previousGid||Object.values(history.games.items).some(g=>g.code===r.code&&g.created===r.created))return 'state_closed';
    return (Number(r.players)||0)<=1?'state_empty':'state_unfilled';
  }
  function roomPill(r){const s=roomState(r);return '<span class="pill '+esc(s.replace('state_',''))+'">'+esc(t(s))+'</span>'+(r.internal===true?'<span class="pill own">'+esc(t('ownRoom'))+'</span>':'');}
  function suspected(r){return roomState(r)==='suspected';}
  function gone(r){const p=presence.get(r.code);return !!p?.hostReady&&p.host==null;}
  function render(){
    document.documentElement.lang=lang==='zh'?'zh-CN':lang;
    document.querySelectorAll('[data-copy]').forEach(el=>el.textContent=t(el.dataset.copy));
    const dark=document.documentElement.dataset.theme==='dark';
    $('theme').querySelector('[data-icon]').dataset.icon=dark?'sun':'moon';
    $('theme').setAttribute('aria-pressed',String(dark));$('theme').title=t('theme');
    document.querySelectorAll('[data-icon]').forEach(el=>{if(el.dataset.renderedIcon!==el.dataset.icon){el.innerHTML=icon(el.dataset.icon);el.dataset.renderedIcon=el.dataset.icon;}});
    $('page-description').textContent=t(pane+'Description');
    $('page-title').textContent=t(pane);$('logout').setAttribute('aria-label',t('logout'));$('logout').title=t('logout');message(messageKey);
    $('range').setAttribute('aria-label',t('range'));$('room-state').setAttribute('aria-label',t('status'));$('game-players').setAttribute('aria-label',t('players'));$('theme').setAttribute('aria-label',t('theme'));$('navigation').setAttribute('aria-label',t('readOnly'));$('close-dialog').setAttribute('aria-label',t('close'));
    $('mark').src='../assets/brand-mark-'+(document.documentElement.dataset.theme==='dark'?'light':'dark')+'.svg';
    $('connection').textContent=demo?t('preview'):t(connected?'connected':'disconnected');$('connection').classList.toggle('offline',!connected&&!demo);
    document.querySelectorAll('[data-pane]').forEach(el=>{if(el.dataset.pane===pane)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current');});
    document.querySelectorAll('[data-panel]').forEach(el=>el.hidden=el.dataset.panel!==pane);
    // Live rooms ignore the date range, so the date controls are hidden there.
    $('toolbar').hidden=['rooms','feedback','members'].includes(pane);$('coverage-row').hidden=['rooms','feedback','members'].includes(pane);renderFeedback();renderMembers();
    // Date fields appear only for a custom range; presets need one control.
    $('toolbar').classList.toggle('custom',$('range').value==='custom');
    const zoneName=z=>z===M.home?t('zoneMalaysia'):z.replace(/_/g,' ');
    html('zone','<option value="home">'+esc(t('zoneMalaysia')+' · '+utcFor(M.home))+'</option><option value="device">'+esc(t('zoneDevice')+' · '+zoneName(deviceZone)+' · '+utcFor(deviceZone))+'</option>');if($('zone').value!==zoneChoice)$('zone').value=zoneChoice;$('zone').disabled=busy;
    $('zone-note').textContent=t('zoneNote').replace('{0}',zoneName(M.zone())+' ('+M.utcLabel()+')')+(M.zone()===M.home?'':' · '+t('zoneVisitsNote'));
    $('date-start').max=M.day(Date.now());$('date-end').max=M.day(Date.now());
    $('date-pending').hidden=$('date-start').value===M.day(period.start)&&$('date-end').value===M.day(period.end);
    $('apply-dates').disabled=busy;
    $('refresh').disabled=busy;$('refresh').hidden=$('dashboard').hidden;$('refresh').title=t('refreshTitle');$('more').disabled=busy;$('range').disabled=busy;
    if(!loaded)return;
    $('updated').textContent=t('lastUpdate')+' · '+date(updated)+' · '+t('autoRefresh');
    const more=Object.values(history).some(p=>p.more),gs=history.games.items,ls=history.lobbies.items,tr=history.traffic.items,seats=history.participants.items;
    const report=M.report(gs,ls,period,Date.now(),seats),visits=M.traffic(tr,period);
    // The owner's own rooms never count as live activity or alerts.
    // A summary outlives its room when the host leaves an empty lobby or the room is cleaned up:
    // once the room's game record is confirmed gone, the room no longer exists and is not listed.
    const everyLive=Object.values(rooms).filter(r=>r.expires>Date.now()&&!gone(r)).sort((a,b)=>b.updatedAt-a.updatedAt),live=everyLive.filter(r=>r.internal!==true);
    // The previous window is loaded with the period; it is compared only when nothing is left unloaded.
    const before=more?null:M.previous(period),pastReport=before&&M.report(gs,ls,before,Date.now(),seats),pastVisits=before&&M.traffic(tr,before);
    const trafficInPeriod=Object.values(tr).filter(r=>M.visitDay(r)>=M.day(period.start)&&M.visitDay(r)<=M.day(period.end)).length;
    $('coverage').textContent=joined(t(more?'partial':'complete'),t('totalGames')+' '+num(report.started),t('trafficRecords')+' '+num(trafficInPeriod),t('countriesRecorded')+' '+num(Object.keys(seats).length),report.own?t('ownHosted').replace('{0}',num(report.own)):'');
    $('coverage').classList.toggle('partial',more);$('more').hidden=!more;
    const identities=new Set(live.flatMap(r=>[...(presence.get(r.code)?.uids||[])])),ready=live.every(r=>presence.get(r.code)?.ready);
    html('metrics',
      metric('tablesPlayed',num(report.played),joined(t('tablesNote').replace('{0}',num(report.done)).replace('{1}',report.perTable==null?'—':num(report.perTable)),change(report.played,pastReport?.played)),'',report.days.map(d=>d.tables))
      +metric('uniquePlayers',num(report.people),joined(t('playersNote').replace('{0}',num(report.seats)),change(report.people,pastReport?.people)),'',report.days.map(d=>d.seats))
      +metric('visitors',num(visits.browsers),joined(t('visitorsNote').replace('{0}',num(visits.sessions)).replace('{1}',num(visits.views)),change(visits.browsers,pastVisits?.browsers)),'',visits.days.map(d=>d.sessions))
      +ratioMetric('seatedRate',visits.seated,visits.sessions,'',visits.days.map(d=>d.sessions?d.seated/d.sessions:0)));
    const people={};for(const state of presence.values())for(const uid of state.uids){const value=state.audience?.[uid]||{country:'ZZ',updatedAt:0};if(!people[uid]||people[uid].updatedAt<value.updatedAt)people[uid]=value;}
    const liveCountries=new Set(Object.values(people).map(p=>C.normalize(p.country)).filter(code=>code!=='ZZ')).size;
    html('live-strip','<span class="live-label">'+icon('health')+esc(t('liveNow'))+'</span><span>'+esc(t('online'))+' <b>'+esc(ready?num(identities.size):'…')+'</b></span><span>'+esc(t('active'))+' <b>'+esc(ready?num(live.filter(r=>presence.get(r.code)?.uids.size>0).length):'…')+'</b></span><span>'+esc(t('liveCountries'))+' <b>'+esc(ready?num(liveCountries):'…')+'</b></span>');
    const trafficRows=visits.days.map(d=>({label:d.day.slice(5),a:d.views,b:d.clicks}));
    html('overview-traffic',bars(visits.days.map(d=>({label:d.day.slice(5),a:d.sessions})),'trafficTrend',false,['sessions']));
    html('traffic-trend',bars(trafficRows,'trafficTrend',true,['pageViews','clicks']));
    html('traffic-metrics',metric('visitors',num(visits.browsers),change(visits.browsers,pastVisits?.browsers),'',visits.days.map(d=>d.sessions))+metric('sessions',num(visits.sessions),change(visits.sessions,pastVisits?.sessions))+metric('pageViews',num(visits.views),joined('PV',change(visits.views,pastVisits?.views)),'',visits.days.map(d=>d.views))+ratioMetric('seatedRate',visits.seated,visits.sessions,'',visits.days.map(d=>d.sessions?d.seated/d.sessions:0)));
    html('page-ranking',table(['pageRanking','pageViews','sessions'],visits.pages.map(r=>[rank(t(r.name),r.count,visits.pages[0]?.count),num(r.count),num(r.sessions)])));
    html('click-ranking',table(['buttonLabel','clicks','countSessions','shareOfSessions'],visits.buttons.map(r=>[rank(t('click_'+r.name),r.count,visits.buttons[0]?.count),num(r.count),num(r.sessions),esc(percent(r.sessions,visits.sessions))])));
    html('sources',Object.keys(visits.sources).length?table(['sources','sessions','joinedConversion','createConversion'],Object.entries(visits.sources).sort(([,a],[,b])=>b-a).map(([key,n])=>[rank(t(key),n,Math.max(...Object.values(visits.sources))),num(n),esc(percent(visits.sourceJoined?.[key]||0,n)),esc(percent(visits.sourceRooms?.[key]||0,n))])):empty());
    html('screens',breakdown(Object.fromEntries(Object.entries(visits.screens).map(([key,n])=>[t(key),n]))));
    html('returning',visits.browsers?breakdown({[t('uniqueBrowsers')]:visits.browsers,[t('returning')]:visits.returning})+'<p class="note">'+esc(t('returning')+' · '+percent(visits.returning,visits.browsers))+'</p>':empty());
    html('languages',breakdown(Object.fromEntries(Object.entries(visits.languages).sort(([,a],[,b])=>b-a).map(([key,n])=>[languages[key]||t('unknown'),n]))));
    html('event-results',visits.sessions?flow('flowCreate',['create_tab','create_submit','room_created'],visits.createFlow)+flow('flowJoin',['join_tab','join_submit','room_joined'],visits.joinFlow)+flow('flowTutorial',['tutorial_open','tutorial_completed','tutorial_to_room'],visits.tutorialFlow)
      +table(['eventsLabel','number'],Object.entries(visits.events).filter(([,n])=>n>0).map(([key,n])=>[esc(t('click_'+key)),num(n)])):empty());
    html('trend',bars(report.days.map(d=>({label:d.day.slice(5),a:d.starts,b:d.ends})),'trend',true));
    // Each room once: created, joined by someone else, five seated, started, finished, played again.
    const stages=['stage_created','stage_joined','stage_ready','stage_started','stage_finished','stage_rematch'];
    html('funnel',funnelHTML(stages,report.rooms)+(report.unlinked?'<p class="note funnel-gap">'+esc(t('funnelUnlinked').replace('{0}',num(report.unlinked)))+'</p>':''));
    html('insights',insights(report,visits,M.origins(report.games,seats)));
    const n=$('game-players').value,shown=report.tables.filter(r=>!n||String(r.players)===n);
    lastShared=M.sharedPlayers(report.tables);
    html('recent-tables',report.tables.length?'<div class="table-cards">'+report.tables.slice(0,3).map(tableCard).join('')+'</div>':empty());
    const tablePage=paged('tables',shown);
    html('tables',shown.length?'<div class="table-cards" data-games="'+shown.reduce((n,r)=>n+r.games.length,0)+'" data-tables="'+shown.length+'">'+tablePage.slice.map(tableCard).join('')+'</div>'+tablePage.nav:empty());
    const alerts=[];
    for(const r of live){const p=presence.get(r.code),state=roomState(r),keys=[];
      if(state==='suspected')keys.push('suspected');
      else if(state==='state_unfilled')keys.push('state_unfilled');
      else if(r.status==='play'&&p?.ready&&p.hostReady&&!p.uids.has(p.host))keys.push('hostOffline');
      if(r.status==='play'&&Date.now()-r.progressedAt>1200000)keys.push('stalled');
      if(keys.length)alerts.push([r,keys]);
    }
    html('alerts',alerts.length?alerts.map(([r,keys])=>'<div class="alert"><code>'+esc(r.code)+'</code> · '+esc(keys.map(t).join(' · '))+' · '+esc(phase(r)+' · '+t('players')+' '+(Number(r.players)||0))+' '+action(r)+'</div>').join(''):'<p class="empty">'+esc(t('noAlerts'))+'</p>');
    const filter=$('filter').value.trim().toUpperCase(),state=$('room-state').value,own=everyLive.length-live.length;
    // By default only rooms in use are listed; broken-up tables and empty rooms fold into one line.
    const resting=r=>['state_closed','state_empty'].includes(roomState(r));
    // The owner's own rooms are listed and labelled, but stay out of every figure and alert.
    const byCode=everyLive.filter(r=>r.code.includes(filter)),folded=state?0:byCode.filter(resting).length;
    const matching=byCode.filter(r=>state==='all'||(state?roomState(r)===state:!resting(r))),roomPage=paged('rooms',matching),selected=roomPage.slice;
    html('rooms','<div class="room-table">'+table(['room','status','phase','players','roomOrigins','time','expiresLabel','details'],selected.map(r=>['<code>'+esc(r.code)+'</code>',''+roomPill(r)+'',esc(phase(r)+(r.status==='end'?'':' · '+phaseDuration(r))),esc((presence.get(r.code)?.ready?presence.get(r.code).uids.size:'…')+' / '+r.players),originBadges(r.code),esc(date(r.started||r.lobbyStarted||r.created)),expiry(r),action(r)]))+'</div><div class="room-cards">'+(selected.length?selected.map(r=>'<article class="room-card"><div><code>'+esc(r.code)+'</code>'+roomPill(r)+'</div><p>'+esc(phase(r)+(r.status==='end'?'':' · '+phaseDuration(r)))+' · '+esc(t('players'))+' '+esc((presence.get(r.code)?.ready?presence.get(r.code).uids.size:'…')+' / '+r.players)+'</p><div class="room-origin-badges">'+originBadges(r.code)+'</div><p>'+esc(date(r.started||r.created))+' · '+esc(t('expiresLabel'))+' '+expiry(r)+'</p>'+action(r)+'</article>').join(''):empty())+'</div>'+roomPage.nav+(folded?'<p class="folded-rooms">'+esc(t('foldedRooms').replace('{0}',num(folded)))+' <button class="text-action" data-show-all>'+esc(t('showFolded'))+'</button></p>':'')+(own?'<p class="note">'+esc(t('ownRoomsNote').replace('{0}',num(own)))+'</p>':''));
    const known=report.games.filter(g=>g.status==='end'&&['good','evil'].includes(g.winner));
    html('quality',ratioMetric('completion',report.done,report.started)+metric('median',minutes(report.median),report.untimed?t('untimedNote').replace('{0}',num(report.untimed)):'')+ratioMetric('goodRate',report.good,known.length)+metric('perTable',report.perTable==null?'—':num(report.perTable),report.played?t('mostGamesNote').replace('{0}',num(report.mostGames)):''));
    const sizes=[5,6,7,8,9,10].filter(k=>report.distribution[k]);
    html('distribution',sizes.length?'<div class="party-sizes">'+sizes.map(k=>{const count=report.distribution[k];return '<div class="party-size"><b>'+esc(t('sizeGame').replace('{0}',k))+'</b><span>'+esc(t('gameCountValue').replace('{0}',num(count)))+'</span><i aria-hidden="true"><em style="width:'+(report.started?count/report.started*100:0)+'%"></em></i><small>'+esc(percent(count,report.started))+'</small></div>';}).join('')+'</div><p class="note">'+esc(t('waitMedian'))+' · '+esc(minutes(report.waitMedian))+'</p>':empty());
    const recorded=report.games.filter(validResults).length;
    html('quest-results',recorded?'<p class="note">'+esc(t('questRecorded').replace('{0}',num(recorded)).replace('{1}',num(report.games.length)))+'</p>'+table(['quest','sample','questFailRate','failCardsAvg'],report.questStats.filter(q=>q.played).map((q,i)=>[esc(t('questShort').replace('{0}',num(i+1))),num(q.played),'<span class="cohort-cell fail-rate" style="--level:'+(q.failed/q.played).toFixed(2)+'">'+esc(percent(q.failed,q.played))+'</span>',esc(q.failed?num(Math.round(q.cards/q.failed*10)/10):'—')])):'<p class="empty">'+esc(t('questNone'))+'</p>');
    html('lobby-fill',breakdown(Object.fromEntries([1,2,3,4,5].filter(k=>report.unfilled[k]).map(k=>[t(k===5?'seatsFive':'seatsValue').replace('{0}',k),report.unfilled[k]]))));
    html('stalled',breakdown(Object.fromEntries(Object.entries(report.stalled).sort(([,a],[,b])=>b-a).map(([key,n])=>[copy[lang]['phase_'+key]||t('unknown'),n]))));
    html('hours',bars(report.hours.map((a,h)=>({label:String(h).padStart(2,'0'),a})),'hours'));
    // One row per full line-up: the same chosen roles at a different table size is a different line-up.
    const lineups=new Map();for(const g of report.games){const key=(Number(g.players)||0)+'|'+(typeof g.modules==='string'?M.combo(g):'?'),row=lineups.get(key)||{g,games:0,done:0,good:0};row.games++;if(g.status==='end'){row.done++;if(g.winner==='good')row.good++;}lineups.set(key,row);}
    html('modules',table(['gameRulesLabel','sample','goodRate'],[...lineups.values()].sort((a,b)=>b.games-a.games||(Number(a.g.players)||0)-(Number(b.g.players)||0)).map(row=>[lineupHTML(row.g),num(row.games),esc(percent(row.good,row.done))])));
    const countries=Object.entries(visits.countries).sort(([a,x],[b,y])=>a==='ZZ'?1:b==='ZZ'?-1:y.sessions-x.sessions);
    const knownCountries=visits.sessions-(visits.countries.ZZ?.sessions||0);
    const warn=visits.sessions>=10&&(visits.countries.ZZ?.sessions||0)/visits.sessions>=.2?'<p class="coverage-warn">'+icon('warn')+'<span>'+esc(t('unknownWarn'))+'</span></p>':'';
    html('visit-origins',visits.sessions?warn+'<p class="note">'+esc(t('knownCoverage'))+' · '+esc(percent(knownCountries,visits.sessions))+'</p>'+(p=>table(['country','sessions','pageViews','clicks'],p.slice.map(([code,r])=>[countryLabel(code),num(r.sessions),num(r.views),num(r.clicks)]))+p.nav)(paged('visitCountries',countries))+(knownCountries===0?'<p class="note">'+esc(t('countryEmpty'))+'</p>':''):empty());
    html('game-origins',countryList(M.origins(report.games,seats),'gameSeats','gameCountries'));
    html('live-origins',countryList(M.audience(people,Object.keys(people).length),'online'));
    const errors=Object.values(health),totals=kind=>errors.length?num(errors.reduce((sum,h)=>sum+(h[kind]||0),0)):'—';
    html('health-metrics',metric('readErrors',totals('read'))+metric('writeErrors',totals('write'))+metric('reconnects',totals('reconnect'))+metric('reportingRooms',num(errors.length)));
    const clientErrors=M.errors(history.errors.items,period);
    const errorDetail=g=>{
      if(!g.diagnostic)return '<small class="error-detail">'+esc(t('errorLegacy'))+'</small>';
      const [page,file,line,column,name]=g.diagnostic.split(':');
      const source=file==='unknown'?t('errorLocationUnknown'):file==='inline'?t('errorInline'):file+'.js';
      return '<small class="error-detail">'+esc(t(page))+' · '+esc(source)+(Number(line)>0?':'+esc(line)+(Number(column)>0?':'+esc(column):''):'')+(name!=='other'?' · '+esc(name):'')+'</small>';
    };
    html('client-errors',history.errors.unavailable?'<p class="empty">'+esc(t('errorsUnavailable'))+'</p>':clientErrors.total?'<p class="note">'+esc(t('clientErrors')+' · '+num(clientErrors.total))+'</p>'+table(['versionLabel','errorKind','screenLabel','number','lastSeen'],clientErrors.groups.map(g=>['<code>'+esc(g.version)+'</code>',esc(t('error_'+g.kind))+errorDetail(g),esc(t(g.screen)),num(g.count),esc(date(g.last))])):empty());
    html('health','<p class="note">'+esc(t('reconnectDiagnosticsNote'))+'</p>'+table(['room','readErrors','writeErrors','reconnects','foregroundReconnects','backgroundReconnects','unknownReconnects','foregroundLong','returnedVisible','disconnectTotal','disconnectMax','time'],errors.sort((a,b)=>b.updatedAt-a.updatedAt).map(h=>{
      const d=h.diagnostics, count=k=>d?num(d[k]):'—', duration=k=>d?num(d[k])+' '+t('secondsUnit'):'—';
      return ['<code>'+esc(h.code)+'</code>',num(h.read),num(h.write),num(h.reconnect),count('foreground'),count('background'),count('unknown'),count('foregroundLong'),count('returnedVisible'),duration('totalSeconds'),duration('maxSeconds'),esc(date(h.updatedAt))];
    })));

    renderGrowth(report,visits,gs,seats);
    lastReport=report;
  }
  // Growth and retention: new and returning players, invites, waits, sources and play hours.
  function renderGrowth(report,visits,gs,seats){
    const crowd=M.players(gs,seats,period,Date.now()),invites=visits.sourceJoined.invite||0,made=report.rooms[0],w=report.waits;
    html('growth-metrics',
      metric('newPlayers',num(crowd.newcomers),crowd.current?t('newPlayersNote').replace('{0}',percent(crowd.newcomers,crowd.current)).replace('{1}',num(period.days)):'')
      +ratioMetric('returnRate',crowd.returned,crowd.earlier,t('returnRateNote'))
      +metric('inviteFactor',made?num(Math.round(invites/made*10)/10):'—',t('inviteFactorNote').replace('{0}',num(invites)).replace('{1}',num(made)).replace('{2}',num(visits.events.invite_shared||0)))
      +metric('readyWait',minutes(w.ready.p50),w.ready.n?'P75 '+minutes(w.ready.p75)+' · P90 '+minutes(w.ready.p90):''));
    html('journey',visits.sessions?funnelHTML(['journey_visit','journey_try','journey_seated','journey_started','journey_completed','journey_rematch'],visits.journey):empty());
    const cell=(n,size)=>n==null?'<span class="cohort-cell pending" title="'+esc(t('cohortPending'))+'">—</span>':'<span class="cohort-cell" style="--level:'+(size?(n/size).toFixed(2):0)+'">'+esc(percent(n,size))+'</span>';
    const groups=crowd.cohorts.filter(c=>c.size>0),sum=key=>{const ripe=groups.filter(c=>c[key]!=null);return ripe.length?[ripe.reduce((n,c)=>n+c[key],0),ripe.reduce((n,c)=>n+c.size,0)]:[null,0];};
    const total=['d1','d3','d7'].map(sum);
    html('cohorts',groups.length?'<div class="cohort-table">'+table(['cohortDay','newPlayers','retainD1','retainD3','retainD7'],[['<b>'+esc(t('allCohorts'))+'</b>','<b>'+esc(num(crowd.newcomers))+'</b>',...total.map(([n,size])=>cell(n,size))],...groups.map(c=>[esc(c.day.slice(5)),num(c.size),cell(c.d1,c.size),cell(c.d3,c.size),cell(c.d7,c.size)])])+'</div>':empty());
    html('waits',w.ready.n||w.start.n?table(['waitMetric','waitP50','waitP75','waitP90','sample'],[['waitReady',w.ready],['waitStart',w.start]].map(([k,q])=>[esc(t(k)),esc(minutes(q.p50)),esc(minutes(q.p75)),esc(minutes(q.p90)),num(q.n)])):empty());
    const sources=Object.entries(visits.sources).sort(([,a],[,b])=>b-a);
    html('channels',sources.length?table(['sources','sessions','seatedLabel','startedLabel','completedLabel'],sources.map(([key,n])=>[esc(t(key)),num(n),esc(percent(visits.sourceSeated[key]||0,n)),esc(percent(visits.sourceStarted[key]||0,n)),esc(percent(visits.sourceCompleted[key]||0,n))])):empty());
    html('heatmap',heatmap(M.hourCountry(report.games,seats)));
  }
  // Funnel steps with the share kept from the first step; the step that loses the most is marked.
  function funnelHTML(labels,counts){
    const base=counts[0]||0,drops=counts.map((n,i)=>i?Math.max(0,counts[i-1]-n):0),worst=Math.max(0,...drops);
    return labels.map((k,i)=>{const n=counts[i]||0,lost=drops[i],top=lost>0&&lost===worst;
      return '<div class="funnel-row'+(top?' worst':'')+'"><span>'+esc(t(k))+'</span><b>'+esc(num(n))+' <small>'+esc(base?pct(n/base):'—')+'</small></b><i aria-hidden="true"><span style="width:'+(base?Math.min(100,n/base*100):0)+'%"></span></i>'+(lost>0?'<em class="drop">'+esc(t(top?'dropWorst':'dropLabel').replace('{0}',num(lost)))+'</em>':'')+'</div>';}).join('');
  }
  // Countries (most seats first, unknown last) by hour of game start; darker cells hold more seats.
  function heatmap(rows){
    const all=Object.entries(rows).map(([code,hours])=>({code,hours,total:hours.reduce((a,b)=>a+b,0)})).filter(r=>r.total>0);
    const shown=all.filter(r=>r.code!=='ZZ').sort((a,b)=>b.total-a.total).slice(0,8).concat(all.filter(r=>r.code==='ZZ'));
    if(!shown.length)return empty();
    const max=Math.max(1,...shown.flatMap(r=>r.hours)),left=104,size=21,gap=2,rowH=26,top=4,width=left+24*size+8,height=top+shown.length*rowH+26;
    const cells=shown.map((r,y)=>{const label=(C.flag(r.code)?C.flag(r.code)+' ':'')+(r.code==='ZZ'?t('countryUnknown'):r.code);
      return '<text x="'+(left-10)+'" y="'+(top+y*rowH+17)+'" text-anchor="end">'+esc(label)+'</text>'+r.hours.map((n,h)=>{const tip=t('heatCell').replace('{0}',countryName(r.code)).replace('{1}',String(h).padStart(2,'0')).replace('{2}',num(n));
        return '<g data-tip="'+esc(tip)+'" tabindex="'+(y===0&&h===0?'0':'-1')+'" role="img" aria-label="'+esc(tip)+'"><rect class="'+(n?'heat-cell':'heat-empty')+'" x="'+(left+h*size)+'" y="'+(top+y*rowH)+'" width="'+(size-gap)+'" height="'+(rowH-gap)+'" rx="3"'+(n?' fill-opacity="'+(0.35+0.65*n/max).toFixed(2)+'"':'')+'/></g>';}).join('');}).join('');
    const axis=[0,3,6,9,12,15,18,21].map(h=>'<text x="'+(left+h*size+(size-gap)/2)+'" y="'+(height-6)+'" text-anchor="middle">'+String(h).padStart(2,'0')+'</text>').join('');
    return '<div class="heat-wrap"><svg class="chart heat" viewBox="0 0 '+width+' '+height+'" role="group" aria-label="'+esc(t('heatTitle')+' · '+t('chartKeyboard'))+'">'+cells+axis+'</svg></div>';
  }
  // "7-player game", then every seat by side: chosen roles plus plain Servants / Minions.
  function lineupHTML(g){
    const head='<b>'+esc(t('sizeGame').replace('{0}',num(Number(g.players)||0)))+'</b>',l=M.lineup(g);
    if(!l)return '<span class="game-rules">'+head+'<span>'+esc(t('unknown'))+'</span></span>';
    const name=r=>copy[lang]['role_'+r]||copy[lang]['module_'+r]||r;
    const list=(roles,plain,n)=>roles.map(name).concat(n?[name(plain)+(n>1?' ×'+n:'')]:[]).join(t('listSep'));
    return '<span class="game-rules">'+head
      +'<span class="lineup-good"><em>'+esc(t('lineupGood').replace('{0}',num(l.goodCount)))+'</em>'+esc(list(l.good,'servant',l.servants))+'</span>'
      +'<span class="lineup-evil"><em>'+esc(t('lineupEvil').replace('{0}',num(l.evilCount)))+'</em>'+esc(list(l.evil,'minion',l.minions))+'</span>'
      +(l.extras.length?'<span><em>'+esc(t('lineupExtras'))+'</em>'+esc(l.extras.map(name).join(t('listSep')))+'</span>':'')+'</span>';
  }
  // Sessions reaching each step of the create or join path, with the share kept from the first step.
  function flow(title,steps,counts){
    const base=counts[0]||0;
    return '<div class="flow"><h3>'+esc(t(title))+'</h3><ol>'+steps.map((name,i)=>'<li><span>'+esc(t('click_'+name))+'</span><b>'+esc(num(counts[i]))+'</b>'+(i&&base?'<small>'+esc(new Intl.NumberFormat(lang,{style:'percent',maximumFractionDigits:0}).format(counts[i]/base))+'</small>':'')+'</li>').join('')+'</ol></div>';
  }
  // Plain-language observations drawn only from the loaded figures.
  function insights(report,visits,seatOrigins){
    const items=[],lonely=report.rooms[0]-report.rooms[1];
    if(lonely>0)items.push(['warn',t('insight_lonely').replace('{0}',num(lonely)).replace('{1}',num(report.rooms[0]))]);
    if(report.played)items.push(['refresh',t('insight_rematch').replace('{0}',num(report.perTable)).replace('{1}',num(report.mostGames))]);
    const invited=visits.sources.invite||0;
    if(visits.events.invite_shared)items.push(['users',t('insight_invite').replace('{0}',num(visits.events.invite_shared||0)).replace('{1}',num(invited)).replace('{2}',num(visits.sourceJoined.invite||0))]);
    if(visits.joinTried)items.push(['cursor',t('insight_join').replace('{0}',num(visits.joinTries)).replace('{1}',num(visits.joinTried)).replace('{2}',num(visits.joinTriedOk))]);
    const unknownVisits=visits.countries.ZZ?.sessions||0,unknownSeats=seatOrigins.total-seatOrigins.known;
    if(visits.sessions+seatOrigins.total>=10&&(unknownVisits/Math.max(1,visits.sessions)>=.2||unknownSeats/Math.max(1,seatOrigins.total)>=.2))items.push(['globe',t('insight_unknown').replace('{0}',visits.sessions?pct(unknownVisits/visits.sessions):'—').replace('{1}',seatOrigins.total?pct(unknownSeats/seatOrigins.total):'—')]);
    for(const h of Object.values(health)){if(h.diagnostics?.foregroundLong>0)items.push(['health',t('insight_foregroundReconnect').replace('{0}',h.code).replace('{1}',num(h.diagnostics.foregroundLong))]);}
    return items.length?'<ul class="insights">'+items.map(([glyph,text])=>'<li>'+icon(glyph)+'<span>'+esc(text)+'</span></li>').join('')+'</ul>':'<p class="empty">'+esc(t('insight_none'))+'</p>';
  }
  function winStrip(games){return '<span class="win-strip" aria-hidden="true">'+games.map(g=>'<i class="'+(g.status!=='end'?'open':g.winner==='good'?'good':g.winner==='evil'?'evil':'open')+'"></i>').join('')+'</span>';}
  function span(r){const a=date(r.first),b=new Intl.DateTimeFormat(lang,{timeZone:M.zone(),hour:'2-digit',minute:'2-digit',hour12:false}).format(r.last);return a+' – '+b;}
  // Players at this table who also played another loaded table (same anonymous browser).
  // Names the other tables directly: "Same players: EK76B · 4", at most two, then "+N tables".
  function sharedPill(r){const s=lastShared.get(r.key);if(!s?.tables.length)return '';
    const shown=s.tables.slice(0,2).map(o=>t('sharedItem').replace('{0}',o.code).replace('{1}',num(o.count))),more=s.tables.length-shown.length;
    return '<span class="pill shared" title="'+esc(s.tables.map(o=>o.code).join(' · '))+'">'+esc(t('sharedLabel')+t('sharedColon')+shown.join(t('sharedJoin'))+(more?t('sharedJoin')+t('sharedMore').replace('{0}',num(more)):''))+'</span>';}
  function sharedText(r){const s=lastShared.get(r.key);return s?.tables.length?s.tables.map(o=>t('sharedItem').replace('{0}',o.code+' '+date(o.first)).replace('{1}',num(o.count))).join(' / '):t('sharedNone');}
  function tableCard(r){
    return '<button class="table-card" data-table="'+esc(r.key)+'" data-players="'+esc(r.players)+'"><span class="table-head"><code>'+esc(r.code)+'</code><span>'+esc(span(r))+'</span>'+(r.recovered?'<span class="pill recovered">'+esc(t('recovered'))+'</span>':'')+sharedPill(r)+'</span>'
      +'<span class="table-stats"><span><b>'+esc(num(r.games.length))+'</b> '+esc(t('gamesLabel'))+'</span><span><b>'+esc(num(r.people))+'</b> '+esc(t('peopleLabel'))+'</span></span>'
      +'<span class="table-times"><span>'+esc(t('totalPlay'))+' <b>'+esc(r.timed?minutes(r.play):'—')+'</b></span><span>'+esc(t('avgGame'))+' <b>'+esc(minutes(r.avg))+'</b></span></span>'
      +'<span class="table-result">'+winStrip(r.games)+'<span>'+esc(t('good')+' '+num(r.good)+' · '+t('evil')+' '+num(r.evil))+'</span></span></button>';
  }
  // Start-to-end bars for each game at a table, on one time axis.
  function gantt(r){
    const start=r.first,end=Math.max(r.last,start+60000),w=600,row=30,top=8,height=top+r.games.length*row+24,x=v=>40+(v-start)/(end-start)*(w-50);
    const clock=at=>new Intl.DateTimeFormat(lang,{timeZone:M.zone(),hour:'2-digit',minute:'2-digit',hour12:false}).format(at);
    const bars=r.games.map((g,i)=>{const a=x(g.started),b=g.ended>=g.started&&g.ended>0?x(g.ended):x(g.progressedAt||g.started)+3,y=top+i*row,tip=t('gameNumber').replace('{0}',i+1)+' · '+clock(g.started)+' · '+gameDuration(g)+' · '+(g.winner?t(g.winner):t(g.status));
      return '<g data-tip="'+esc(tip)+'" tabindex="'+(i?'-1':'0')+'" role="img" aria-label="'+esc(tip)+'"><rect class="chart-hit" x="0" y="'+y+'" width="'+w+'" height="'+row+'" fill="transparent"/><text x="30" y="'+(y+20)+'" text-anchor="end">'+(i+1)+'</text><rect class="gantt-'+(g.winner||'open')+'" x="'+a.toFixed(1)+'" y="'+(y+4)+'" width="'+Math.max(3,b-a).toFixed(1)+'" height="'+(row-12)+'" rx="3"/></g>';}).join('');
    const ticks=[start,(start+end)/2,end].map(v=>'<text x="'+x(v).toFixed(1)+'" y="'+(height-6)+'" text-anchor="middle">'+esc(clock(v))+'</text>').join('');
    return '<svg class="chart gantt" viewBox="0 0 '+w+' '+height+'" role="group" aria-label="'+esc(t('timelineChart')+' · '+t('chartKeyboard'))+'">'+bars+ticks+'</svg><div class="legend gantt-legend"><span class="good">'+esc(t('good'))+'</span><span class="evil">'+esc(t('evil'))+'</span></div>';
  }
  function showTable(key){
    const r=(lastReport?.tables||[]).find(r=>r.key===key);if(!r)return;
    closeDetail();$('room-dialog').dataset.mode='table';
    $('detail-title').textContent=t('tableDetail').replace('{0}',r.code);
    const h=health[r.code],fields=[['startTime',span(r)],['peopleLabel',num(r.people)],['gamesLabel',num(r.done)+' / '+num(r.games.length)],['totalPlay',r.timed?minutes(r.play):t('untimed')],['avgGame',minutes(r.avg)],['gapMedian',minutes(r.gapMedian)],['result',t('good')+' '+num(r.good)+' · '+t('evil')+' '+num(r.evil)],['reconnects',h?num(h.reconnect):'—'],['gameRulesLabel',{html:[...new Map(r.games.map(g=>[(Number(g.players)||0)+'|'+(typeof g.modules==='string'?M.combo(g):'?'),g])).values()].map(lineupHTML).join('')}],['sharedLabel',sharedText(r)]];
    html('detail-summary','<div class="detail-grid">'+fields.map(([k,v])=>v&&v.html?'<div class="detail-lineup"><small>'+esc(t(k))+'</small>'+v.html+'</div>':'<div><small>'+esc(t(k))+'</small><b>'+esc(v)+'</b></div>').join('')+'</div><p class="note shared-note">'+esc(t('sharedNote'))+'</p>');
    html('table-gantt',gantt(r));
    html('table-games',table(['gameNumberLabel','startTime','gameRulesLabel','durationLabel','questsLabel','result','gapLabel','timeline'],r.games.map((g,i)=>{const prev=r.games[i-1],gap=prev&&prev.ended>0&&g.started>=prev.ended?minutes((g.started-prev.ended)/60000):'—';
      return [esc(t('gameNumber').replace('{0}',num(i+1))),esc(date(g.started))+(g.version==='0'?' <span class="pill recovered">'+esc(t('recovered'))+'</span>':''),lineupHTML(g),esc(gameDuration(g)),(validResults(g)?questMarks(g):esc(g.quest>=0?t('questsValue').replace('{0}',num((Number(g.quest)||0)+1)):'—')),'<span class="result '+esc(g.winner||'open')+'">'+esc(g.winner?t(g.winner):t(g.status))+'</span>',esc(gap),'<button class="row-action" data-phases="'+esc(g.code+'|'+g.gid)+'" aria-expanded="false">'+esc(t('phasesShow'))+'</button>'];}))+'<div id="phase-detail" class="phase-detail" aria-live="polite"></div>');
    html('detail-countries',countryList({counts:r.countries,total:r.people,known:r.people-(r.countries.ZZ||0)},'peopleLabel'));
    if(!$('room-dialog').open)$('room-dialog').showModal();
  }
  async function showPhases(button){
    const [code,gid]=button.dataset.phases.split('|');if(!/^[A-Z0-9]{4,8}$/.test(code)||!/^[A-Z0-9]{8}$/.test(gid))return;
    const target=$('phase-detail'),open=button.getAttribute('aria-expanded')==='true',generation=dialogEpoch;
    document.querySelectorAll('[data-phases]').forEach(b=>{b.setAttribute('aria-expanded','false');b.textContent=t('phasesShow');});
    if(open){target.replaceChildren();return;}
    button.setAttribute('aria-expanded','true');button.textContent=t('phasesHide');
    const index=[...document.querySelectorAll('[data-phases]')].indexOf(button)+1,head='<h3>'+esc(t('gameNumber').replace('{0}',index))+' · '+esc(t('timeline'))+'</h3>';
    const game=history.games.items[code+'_'+gid],until=game?.ended>0?game.ended:(game?.progressedAt||0);
    if(demo){target.innerHTML=head+timelineHTML(demoTimeline(game?.started||Date.now()-1500000),until,game);return;}
    target.innerHTML=head+'<p class="empty">'+esc(t('loading'))+'</p>';
    try{const snap=await db.ref('monitor/timeline/'+code+'/'+gid).orderByChild('at').limitToLast(200).once('value');if(generation===dialogEpoch&&button.getAttribute('aria-expanded')==='true')target.innerHTML=head+timelineHTML(snap.val(),until,game);}
    catch{if(generation===dialogEpoch)target.innerHTML=head+'<p class="empty">'+esc(t('timelineError'))+'</p>';}
  }
  // One page of a long list, with previous/next controls; the page is clamped when the list shrinks.
  const pageSize={tables:12,rooms:20,members:20,feedback:20,visitCountries:15,gameCountries:15};
  function paged(name,items){
    const size=pageSize[name],count=Math.max(1,Math.ceil(items.length/size));pages[name]=Math.min(Math.max(1,pages[name]),count);
    const page=pages[name],slice=items.slice((page-1)*size,page*size);
    const nav=count>1?'<nav class="pager" aria-label="'+esc(t('pageStatus').replace('{0}',page).replace('{1}',count).replace('{2}',num(items.length)))+'"><button data-page="'+name+'" data-step="-1"'+(page===1?' disabled':'')+'>'+esc(t('pagePrev'))+'</button><span>'+esc(t('pageStatus').replace('{0}',num(page)).replace('{1}',num(count)).replace('{2}',num(items.length)))+'</span><button data-page="'+name+'" data-step="1"'+(page===count?' disabled':'')+'>'+esc(t('pageNext'))+'</button></nav>':'';
    return {slice,nav};
  }
  // When a room's expiry marker runs out, relative to now ("in 5 hours").
  function expiry(r){
    const left=r.expires-Date.now(),rtf=new Intl.RelativeTimeFormat(lang,{numeric:'auto'});
    const text=left<3600000?rtf.format(Math.max(1,Math.round(left/60000)),'minute'):left<172800000?rtf.format(Math.round(left/3600000),'hour'):rtf.format(Math.round(left/86400000),'day');
    return '<span class="expiry" title="'+esc(date(r.expires))+'">'+esc(text)+'</span>';
  }
  // Player feedback, newest first. Player text is escaped and shown as written.
  const feedbackId=id=>/^[A-Za-z0-9_-]{20}$/.test(id);
  const pictures=new Map();
  // Members: owner-only summary written by each signed-in player (no email, gender, birthday or game content).
  const DAY=86400000;
  function memberStatus(m){const age=Date.now()-(Number(m.lastSeen)||0);return age<DAY?'memberToday':age<7*DAY?'memberWeek':age<30*DAY?'memberMonth':'memberDormant';}
  function memberItems(){return Object.entries(members.items||{}).filter(([id,m])=>/^[A-Za-z0-9_-]{6,128}$/.test(id)&&m&&typeof m==='object').sort((a,b)=>(b[1].lastSeen||0)-(a[1].lastSeen||0));}
  function memberAvatar(m){const role=typeof m.avatar==='string'&&/^[a-z]+$/.test(m.avatar)?m.avatar:'';const name=String(m.nickname||'?');
    return role?'<img class="member-avatar" src="../assets/roles/'+esc({lancelotGood:'lancelot-good',lancelotEvil:'lancelot-evil'}[role]||role)+'.webp" alt="" loading="lazy">':'<span class="member-avatar">'+esc(name.slice(0,1).toUpperCase())+'</span>';}
  function memberCard([id,m],openMembers){
    const st=memberStatus(m),games=Number(m.games)||0,wins=Number(m.wins)||0,name=typeof m.nickname==='string'&&m.nickname?m.nickname:t('memberNoName');
    const lang=languages[m.language]?(languageFlags[m.language]||'')+' '+languages[m.language]:'—',country=typeof m.country==='string'&&/^[A-Z]{2}$/.test(m.country)?countryName(m.country):'—';
    const rate=games?new Intl.NumberFormat(document.documentElement.lang,{style:'percent',maximumFractionDigits:0}).format(wins/games):'—';
    const row=(k,v)=>'<div><dt>'+esc(t(k))+'</dt><dd>'+v+'</dd></div>';
    return '<li class="member-item"><details data-member="'+esc(id)+'"'+(openMembers.has(id)?' open':'')+'><summary>'+memberAvatar(m)+'<span class="member-name"><b>'+esc(name)+'</b><small>'+esc(t('memberLastSeen'))+' '+esc(date(m.lastSeen))+'</small></span><span class="pill member-'+st+'">'+esc(t(st))+'</span><span class="member-games">'+esc(num(games))+' '+esc(t('memberGamesShort'))+'</span></summary>'
      +'<dl class="member-detail">'+row('memberJoined',esc(date(m.createdAt)))+row('memberLastSeen',esc(date(m.lastSeen)))+row('memberSignIns',esc(num(Number(m.signIns)||0)))+row('memberGames',esc(num(games)))+row('memberWins',esc(num(wins))+' · '+esc(rate))+row('memberLastGame',m.lastGame?esc(date(m.lastGame)):'—')+row('memberLanguage',esc(lang))+row('memberCountry',esc(country))+row('memberId','<code>'+esc(id.slice(0,8))+'…</code>')+'</dl></details></li>';
  }
  function renderMembers(){
    if(pane!=='members')return;
    const all=memberItems(),age=m=>Date.now()-(Number(m.lastSeen)||0),week=all.filter(([,m])=>age(m)<7*DAY).length,fresh=all.filter(([,m])=>Date.now()-(Number(m.createdAt)||0)<7*DAY).length,games=all.reduce((n,[,m])=>n+(Number(m.games)||0),0);
    html('member-metrics',metric('membersTotal',num(all.length))+metric('membersActive',num(week),t('membersActiveNote'))+metric('membersNew',num(fresh),t('membersActiveNote'))+metric('membersGames',num(games)));
    const q=$('member-search').value.trim().toLowerCase(),filter=$('member-filter').value;
    const list=all.filter(([,m])=>(!q||String(m.nickname||'').toLowerCase().includes(q))&&(filter==='all'||memberStatus(m)===filter));
    const openMembers=new Set([...document.querySelectorAll('#member-list details[open]')].map(d=>d.dataset.member));
    html('member-list',!members.ready?'<p class="empty">'+esc(t('loading'))+'</p>':members.unavailable?'<p class="empty">'+esc(t('membersUnavailable'))+'</p>':list.length?(p=>'<ul class="member-list">'+p.slice.map(e=>memberCard(e,openMembers)).join('')+'</ul>'+p.nav)(paged('members',list)):'<p class="empty">'+esc(t('membersEmpty'))+'</p>');
  }
  function feedbackItems(){return Object.entries(feedback.items||{}).filter(([id,f])=>feedbackId(id)&&f&&typeof f==='object').sort((a,b)=>(b[1].at||0)-(a[1].at||0));}
  function feedbackCard([id,f]){
    const done=!!feedback.done[id],rating=Number(f.rating)||0,email=typeof f.email==='string'&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)?f.email:'';
    const stars=rating?'<span class="feedback-stars" role="img" aria-label="'+esc(t('feedbackStars').replace('{0}',rating))+'">'+'★'.repeat(rating)+'<i>'+'★'.repeat(5-rating)+'</i></span>':'';
    const kind=copy[lang]['feedbackKind_'+f.kind]?t('feedbackKind_'+f.kind):t('feedbackKind_other');
    const source=f.source==='game'?t('feedbackFromGame').replace('{0}',num(Number(f.players)||0)):t('feedbackFromAbout');
    const device=['phone','tablet','desktop'].includes(f.device)?t('feedbackDevice_'+f.device):'';
    const picture=f.image===true?(pictures.get(id)?'<a class="feedback-picture" href="'+esc(pictures.get(id))+'" target="_blank" rel="noopener"><img src="'+esc(pictures.get(id))+'" alt="'+esc(t('feedbackImage'))+'"></a>':'<button class="feedback-show" data-fb-picture="'+id+'">'+esc(t('feedbackShowImage'))+'</button>'):'';
    const name=typeof f.name==='string'?f.name:'';
    const contact=email?(name?'<b>'+esc(name)+'</b> · ':'')+'<a href="mailto:'+esc(email)+'?subject='+encodeURIComponent('Play Avalon Now')+'">'+esc(email)+'</a>':name?'<b>'+esc(name)+'</b> · <span class="note">'+esc(t('feedbackNoContact'))+'</span>':'<span class="note">'+esc(t('feedbackNoContact'))+'</span>';
    const text=typeof f.message==='string'&&f.message?'<p class="feedback-text">'+esc(f.message)+'</p>':'<p class="feedback-text note">'+esc(t('feedbackNoText'))+'</p>';
    return '<li class="feedback-item'+(done?' done':'')+'"><div class="feedback-meta">'+stars+'<span class="tag">'+esc(kind)+'</span><span>'+esc(source)+'</span><time>'+esc(date(f.at))+'</time></div>'+text+picture
      +'<div class="feedback-contact">'+contact+'</div><div class="feedback-foot"><span class="note">'+esc([(languageFlags[f.language]||'')+' '+(languages[f.language]||''),f.version?t('feedbackVersion')+' v'+f.version:'',device?t('feedbackDevice')+' '+device:''].filter(x=>x.trim()).join(' · '))+'</span>'
      +'<span class="feedback-actions"><button data-fb-toggle="'+id+'">'+esc(t(done?'feedbackMarkNew':'feedbackMarkDone'))+'</button><button class="danger" data-fb-remove="'+id+'">'+esc(t('feedbackDelete'))+'</button></span></div></li>';
  }
  function renderFeedback(){
    const all=feedbackItems(),unread=all.filter(([id])=>!feedback.done[id]),rated=all.filter(([,f])=>Number(f.rating)>0);
    const average=rated.length?rated.reduce((sum,[,f])=>sum+Number(f.rating),0)/rated.length:null;
    $('feedback-badge').hidden=!unread.length;$('feedback-badge').textContent=unread.length>99?'99+':String(unread.length);
    if(pane!=='feedback')return;
    html('feedback-metrics',metric('feedbackCount',num(all.length))+metric('feedbackUnread',num(unread.length))+metric('feedbackAverage',average==null?'—':num(Math.round(average*10)/10)+' ★',t('feedbackRated')+' · '+num(rated.length)));
    const list=$('feedback-filter').value==='all'?all:unread;
    html('feedback-list',!feedback.ready?'<p class="empty">'+esc(t('loading'))+'</p>':feedback.unavailable?'<p class="empty">'+esc(t('feedbackUnavailable'))+'</p>':list.length?(p=>'<ul class="feedback-list">'+p.slice.map(feedbackCard).join('')+'</ul>'+p.nav)(paged('feedback',list)):'<p class="empty">'+esc(t('feedbackEmpty'))+'</p>');
  }
  // Pictures load only when asked for, so the list stays light on the free download quota.
  function showPicture(id){
    if(!feedbackId(id)||pictures.has(id))return;
    if(demo){pictures.set(id,'data:image/svg+xml;utf8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180"><rect width="320" height="180" fill="#ddd"/><text x="160" y="96" font-size="18" text-anchor="middle" fill="#555">screenshot</text></svg>'));render();return;}
    if(!db)return;
    db.ref('feedbackImage/'+id).get().then(s=>{const v=s.val();if(typeof v==='string'&&v.startsWith('data:image/jpeg;base64,')){pictures.set(id,v);render();}}).catch(()=>message('feedbackDeleteFailed'));
  }
  function changeFeedback(id,removing){
    if(!feedbackId(id))return;
    if(demo){if(removing){delete feedback.items[id];delete feedback.done[id];pictures.delete(id);}else if(feedback.done[id])delete feedback.done[id];else feedback.done[id]=true;render();return;}
    if(!db)return;
    (removing?db.ref().update({['feedback/'+id]:null,['feedbackDone/'+id]:null,['feedbackImage/'+id]:null}):db.ref('feedbackDone/'+id).set(feedback.done[id]?null:true)).catch(()=>message('feedbackDeleteFailed'));
  }
  function closeDetail(){++dialogEpoch;if(dialogStop){dialogStop();dialogStop=null;}}
  function stop(){
    rendered.clear();++epoch;++historyEpoch;stops.splice(0).forEach(off=>off());roomStops.forEach(off=>off());roomStops.clear();presence.clear();closeDetail();if($('room-dialog').open)$('room-dialog').close();
    rooms={};health={};feedback=feedbackState();history={games:pageState(),lobbies:pageState(),traffic:pageState(),participants:pageState(),errors:pageState()};loaded=false;busy=false;connected=false;updated=0;
    $('dashboard').hidden=true;$('navigation').hidden=true;$('gate').hidden=false;
    for(const id of ['rooms','tables','recent-tables','insights','table-gantt','table-games','metrics','alerts','quality','trend','funnel','health','health-metrics','modules','timeline','detail-summary','hours','distribution','coverage','live-strip','overview-traffic','traffic-trend','traffic-metrics','page-ranking','click-ranking','sources','screens','event-results','visit-origins','live-origins','game-origins','detail-countries','returning','languages','lobby-fill','stalled','client-errors','growth-metrics','journey','cohorts','waits','channels','heatmap','quest-results'])$(id).replaceChildren();
  }
  function failed(){stop();message('failure');}
  function watchPresence(){
    const keep=new Set(Object.values(rooms).filter(r=>r.expires>Date.now()&&/^[A-Z0-9]{4,8}$/.test(r.code)).map(r=>r.code));
    roomStops.forEach((off,code)=>{if(!keep.has(code)){off();roomStops.delete(code);presence.delete(code);}});
    for(const code of keep){const r=rooms[code],scope=r.gid||'lobby-'+(r.lobbyStarted||r.created);
      if(roomStops.has(code)&&presence.get(code)?.scope===scope)continue;
      if(roomStops.has(code)){roomStops.get(code)();roomStops.delete(code);}
      const state={uids:new Set(),host:null,ready:false,hostReady:false,audience:{},scope},generation=epoch;presence.set(code,state);
      const online=db.ref('rooms/'+code+'/online'),host=db.ref('rooms/'+code+'/game/host'),audience=db.ref('monitor/audience/'+code+'/'+scope);
      const onOnline=s=>{if(epoch!==generation)return;state.uids=new Set(Object.keys(s.val()||{}));state.ready=true;render();};
      const onHost=s=>{if(epoch!==generation)return;state.host=s.val();state.hostReady=true;render();};
      const onAudience=s=>{if(epoch===generation){state.audience=s.val()||{};render();}};
      const onError=()=>{if(epoch===generation)failed();};
      roomStops.set(code,()=>{online.off('value',onOnline);host.off('value',onHost);audience.off('value',onAudience);});online.on('value',onOnline,onError);host.on('value',onHost,onError);audience.on('value',onAudience,()=>{if(epoch===generation){state.audience={};render();}});
    }
  }
  async function loadPage(name,generation,state=history[name],selected=period){
    const byDay=name==='traffic'||name==='errors',order=byDay?'day':name==='lobbies'?'created':'started',from=M.previous(selected).start;
    // Day-keyed records use Malaysia days; another zone can reach one day either side.
    const pad=M.zone()===M.home?0:86400000;
    let query=db.ref('monitor/'+name).orderByChild(order).startAt(byDay?homeDay.format(from-pad):from);
    query=state.cursor?query.endAt(state.cursor.value,state.cursor.key):query.endAt(byDay?homeDay.format(selected.end+pad):selected.end);
    const snap=await query.limitToLast(500).once('value');if(generation!==historyEpoch)return;
    const rows=Object.entries(snap.val()||{}).sort(([a,x],[b,y])=>(x[order]<y[order]?-1:x[order]>y[order]?1:0)||(a<b?-1:a>b?1:0));
    for(const [id,row] of rows)state.items[id]=row;
    state.pages++;const first=rows[0];state.more=rows.length===500&&(!state.cursor||first?.[0]!==state.cursor.key);
    state.cursor=first?{value:first[1][order],key:first[0]}:state.cursor;
  }
  // The last day of records (two days for day-keyed ones), newest first, capped like any page.
  async function loadRecent(name,generation,selected){
    const byDay=name==='traffic'||name==='errors',order=byDay?'day':name==='lobbies'?'created':'started',pad=M.zone()===M.home?0:86400000;
    const from=Math.max(M.previous(selected).start,Date.now()-86400000-(byDay?86400000:0));
    const query=db.ref('monitor/'+name).orderByChild(order).startAt(byDay?homeDay.format(from-pad):from).endAt(byDay?homeDay.format(selected.end+pad):selected.end);
    const snap=await query.limitToLast(500).once('value');if(generation!==historyEpoch)return [];
    return Object.entries(snap.val()||{});
  }
  // Error counts are optional: before their rules are published, reading them must not break the dashboard.
  function optional(name,work,state){return name==='errors'?work.catch(()=>{state.unavailable=true;state.more=false;}):work;}
  async function loadHistory(reset=false,useInputs=true){
    if(demo){try{period=M.between(useInputs?$('date-start').value:M.day(period.start),useInputs?$('date-end').value:M.day(period.end));updated=Date.now();message('');}catch(e){message(e.message==='dateTooLong'?'dateTooLong':'dateInvalid');}render();return;}
    if(busy)return;busy=true;
    if(reset){let selected;try{selected=M.between(useInputs?$('date-start').value:M.day(period.start),useInputs?$('date-end').value:M.day(period.end));}catch(e){busy=false;message(e.message==='dateTooLong'?'dateTooLong':'dateInvalid');render();return;}history={games:pageState(),lobbies:pageState(),traffic:pageState(),participants:pageState(),errors:pageState()};period=selected;}
    const generation=++historyEpoch,session=epoch;message('historyLoading');render();
    try{
      if(!demo)await Promise.all(['games','lobbies','traffic','participants','errors'].filter(name=>reset||history[name].more).map(name=>optional(name,loadPage(name,generation),history[name])));
      if(session!==epoch||generation!==historyEpoch)return;
      loaded=true;updated=fullAt=Date.now();message('');
    }catch{if(session===epoch)failed();}
    finally{if(session===epoch){busy=false;render();}}
  }
  async function refreshHistory(){
    // Refresh the same loaded depth atomically; leave date drafts and open details alone.
    if(demo||!loaded||!connected||busy||document.visibilityState==='hidden'||$('room-dialog').open)return;
    if($('date-start').value!==M.day(period.start)||$('date-end').value!==M.day(period.end))return;
    if(document.activeElement?.closest('.filter-controls'))return;
    busy=true;const session=epoch,generation=++historyEpoch;
    const draftStart=$('date-start').value,draftEnd=$('date-end').value;
    const selected=$('range').value==='custom'?period:M.range(Number($('range').value));
    // Within the same reporting days, only recent records can still change: re-read that
    // window and merge it, instead of downloading every loaded page each minute.
    // A full reload still runs every 30 minutes, after a day boundary or on demand.
    if(Date.now()-fullAt<1800000&&M.day(selected.start)===M.day(period.start)&&selected.days===period.days&&!Object.values(history).some(p=>p.more)){
      try{
        const recent=await Promise.all(Object.keys(history).map(name=>optional(name,loadRecent(name,generation,selected),{}).then(rows=>[name,rows||[]])));
        if(session!==epoch||generation!==historyEpoch)return;
        if($('date-start').value!==draftStart||$('date-end').value!==draftEnd)return;
        const next={};for(const [name,rows] of recent){next[name]={...history[name],items:{...history[name].items}};for(const [id,row] of rows)next[name].items[id]=row;}
        history=next;period=selected;updated=Date.now();message('');
      }catch(error){if(session===epoch){if(/permission.denied/i.test(error?.code||''))failed();else message('refreshFailed');}}
      finally{if(session===epoch){busy=false;render();}}
      return;
    }
    const next={games:pageState(),lobbies:pageState(),traffic:pageState(),participants:pageState(),errors:pageState()};
    try{
      await Promise.all(Object.keys(next).map(async name=>{
        for(let i=0;i<Math.max(1,history[name].pages);i++){
          await optional(name,loadPage(name,generation,next[name],selected),next[name]);
          if(session!==epoch||generation!==historyEpoch||!next[name].more)break;
        }
      }));
      if(session!==epoch||generation!==historyEpoch)return;
      if($('date-start').value!==draftStart||$('date-end').value!==draftEnd)return;
      history=next;period=selected;updated=fullAt=Date.now();
      if($('range').value!=='custom')presetDates();
      message('');
    }catch(error){if(session===epoch){if(/permission.denied/i.test(error?.code||''))failed();else message('refreshFailed');}}
    finally{if(session===epoch){busy=false;render();}}
  }
  async function signedIn(user){
    stop();const generation=epoch;$('logout').hidden=!user;if(!user){message('');render();return;}message('loading');
    try{
      const token=await user.getIdTokenResult(true);if(generation!==epoch)return;
      if(token.claims.admin!==true){message('denied');return;}
      $('gate').hidden=true;$('dashboard').hidden=false;$('navigation').hidden=false;
      for(const [key,query] of [['rooms',db.ref('monitor/rooms').orderByChild('updatedAt').limitToLast(100)],['health',db.ref('monitor/health').orderByChild('updatedAt').limitToLast(100)]]){
        const fn=s=>{if(epoch!==generation)return;if(key==='rooms'){rooms=s.val()||{};watchPresence();}else health=s.val()||{};render();};
        stops.push(()=>query.off('value',fn));query.on('value',fn,()=>{if(epoch===generation)failed();});
        if(epoch!==generation)return;
      }
      // Feedback is optional: before its rules are published, reading it must not break the dashboard.
      const feedbackQuery=db.ref('feedback').orderByChild('at').limitToLast(200),doneRef=db.ref('feedbackDone');
      const onFeedback=s=>{if(epoch===generation){feedback.items=s.val()||{};feedback.ready=true;feedback.unavailable=false;render();}};
      const onDone=s=>{if(epoch===generation){feedback.done=s.val()||{};render();}};
      stops.push(()=>{feedbackQuery.off('value',onFeedback);doneRef.off('value',onDone);});
      feedbackQuery.on('value',onFeedback,()=>{if(epoch===generation){feedback.ready=true;feedback.unavailable=true;render();}});doneRef.on('value',onDone,()=>{});
      // Members are optional too: before the account rules are published the list stays empty.
      const membersQuery=db.ref('playerMembers').orderByChild('lastSeen').limitToLast(500);
      const onMembers=v=>{if(epoch===generation){members={items:v.val()||{},ready:true,unavailable:false};render();}};
      stops.push(()=>membersQuery.off('value',onMembers));membersQuery.on('value',onMembers,()=>{if(epoch===generation){members={items:{},ready:true,unavailable:true};render();}});
      const ref=db.ref('.info/connected'),fn=s=>{if(generation===epoch){connected=!!s.val();render();}};stops.push(()=>ref.off('value',fn));ref.on('value',fn);
      await loadHistory(true);
    }catch{if(generation===epoch)failed();}
  }
  // A game's public phases on one time axis: colour shows the phase, dots mark rejected proposals,
  // and a per-quest table gives proposals and time. The raw records stay available below.
  const phaseGroup=p=>['propose','vote','quest','assassin'].includes(p)?p:'other';
  function timelineHTML(events,until=Date.now(),game=null){
    const rows=Object.values(events||{}).filter(e=>e&&e.at>0).sort((a,b)=>a.at-b.at);
    if(!rows.length)return '<p class="empty">'+esc(t('noTimeline'))+'</p>';
    const list='<ol class="timeline">'+rows.map(e=>'<li><b>'+esc(phase(e))+'</b><time>'+esc(date(e.at))+'</time><small>'+esc(t('quest')+' '+(e.quest+1)+' · '+t('attempt')+' '+e.attempt)+'</small></li>').join('')+'</ol>';
    const last=rows[rows.length-1],end=last.phase==='end'?last.at:Math.max(last.at,until||0);
    const segs=rows.map((e,i)=>({...e,from:e.at,to:i<rows.length-1?rows[i+1].at:end})).filter(e=>e.phase!=='end'&&e.to>e.from);
    if(!segs.length)return list;
    const start=segs[0].from,total=Math.max(1,end-start),w=600,x=v=>8+(v-start)/total*(w-16),clock=at=>new Intl.DateTimeFormat(lang,{timeZone:M.zone(),hour:'2-digit',minute:'2-digit',hour12:false}).format(at);
    const rowName=key=>key==='assassin'?t('phase_assassin'):t('questShort').replace('{0}',num(key+1));
    const quests=new Map();
    for(const e of segs){const key=e.phase==='assassin'?'assassin':Number(e.quest)||0,q=quests.get(key)||{key,time:0,attempts:0,from:e.from};q.time+=e.to-e.from;if(e.phase==='propose'||e.phase==='vote')q.attempts=Math.max(q.attempts,Number(e.attempt)||1);quests.set(key,q);}
    const refused=M.rejections(rows,game?.status==='end'),fifth=[...refused.values()].some(q=>q.fifth);
    const rejected=[...refused.values()].reduce((n,q)=>n+q.rejected,0),slow=segs.reduce((a,b)=>b.to-b.from>a.to-a.from?b:a);
    const label=e=>(e.phase==='assassin'?'':rowName(Number(e.quest)||0)+' · ')+phase(e)+(e.phase==='propose'||e.phase==='vote'?' · '+t('attempt')+' '+num(Number(e.attempt)||1):'');
    const bars=segs.map((e,i)=>{const tip=label(e)+' · '+minutes((e.to-e.from)/60000)+' · '+clock(e.from);
      return '<g data-tip="'+esc(tip)+'" tabindex="'+(i?'-1':'0')+'" role="img" aria-label="'+esc(tip)+'"><rect class="chart-hit" x="'+x(e.from).toFixed(1)+'" y="0" width="'+Math.max(2,x(e.to)-x(e.from)).toFixed(1)+'" height="46" fill="transparent"/><rect class="seg seg-'+phaseGroup(e.phase)+'" x="'+x(e.from).toFixed(1)+'" y="16" width="'+Math.max(2,x(e.to)-x(e.from)-1).toFixed(1)+'" height="22" rx="2"/>'+(e.phase==='propose'&&Number(e.attempt)>1?'<circle class="reject" cx="'+(x(e.from)+1).toFixed(1)+'" cy="7" r="4"/>':'')+(fifth&&i===segs.length-1&&e.phase==='vote'?'<circle class="reject" cx="'+(x(e.to)-1).toFixed(1)+'" cy="7" r="4"/>':'')+'</g>';}).join('');
    let lastLabel=-Infinity;
    // Every quest gets a boundary line; its label shortens to the bare number when quests sit close together.
    const ordered=[...quests.values()].sort((a,b)=>a.from-b.from),marks=ordered.map((q,i)=>{const at=x(q.from),next=i<ordered.length-1?x(ordered[i+1].from):w,room=Math.min(next-at,w-at),line='<line class="quest-mark" x1="'+at.toFixed(1)+'" x2="'+at.toFixed(1)+'" y1="14" y2="42"/>';
      if(at-lastLabel<(q.key==='assassin'?40:18))return line;const text=q.key==='assassin'||room>=80&&at-lastLabel>=80?rowName(q.key):num(q.key+1);lastLabel=at;return line+'<text x="'+(at+2).toFixed(1)+'" y="60">'+esc(text)+'</text>';}).join('');
    const legend='<div class="legend phase-legend">'+['propose','vote','quest','assassin','other'].filter(k=>segs.some(e=>phaseGroup(e.phase)===k)).map(k=>'<span class="'+k+'">'+esc(k==='other'?t('phaseOther'):t('phase_'+k))+'</span>').join('')+(rejected?'<span class="reject">'+esc(t('rejectMark'))+'</span>':'')+'</div>';
    const summary='<p class="timeline-summary">'+esc(joined(t('timelineTotal').replace('{0}',minutes(total/60000)),t('timelineRejected').replace('{0}',num(rejected)),t('timelineSlowest').replace('{0}',label(slow)+' · '+minutes((slow.to-slow.from)/60000))))+'</p>';
    const dots=(n,all)=>'<span class="attempt-dots" aria-hidden="true">'+Array.from({length:n},(_,i)=>'<i'+(all||i<n-1?' class="reject"':'')+'></i>').join('')+'</span>';
    const outcome=key=>{if(key==='assassin'||!validResults(game)||!game.results[key])return '—';const ok=game.results[key]==='S';return '<span class="result '+(ok?'good':'evil')+'">'+(ok?'✓ ':'✗ ')+esc(t(ok?'questSuccess':'questFail'))+(ok?'':' · '+esc(t('failCards').replace('{0}',num(Number(String(game.fails||'')[key])||0))))+'</span>';};
    const perQuest=table(['quest','result','attemptsLabel','durationLabel','shareLabel'],[...quests.values()].sort((a,b)=>a.from-b.from).map(q=>[esc(rowName(q.key)),outcome(q.key),q.attempts?dots(q.attempts,refused.get(q.key)?.fifth)+esc(num(q.attempts)):'—',esc(minutes(q.time/60000)),esc(pct(q.time/total))]));
    return summary+'<svg class="chart phase-track" viewBox="0 0 '+w+' 66" role="group" aria-label="'+esc(t('timeline')+' · '+t('chartKeyboard'))+'">'+bars+marks+'</svg>'+legend+perQuest+'<details class="chart-table"><summary>'+esc(t('timelineRaw'))+'</summary>'+list+'</details>';
  }
  // Synthetic phases for the loopback preview: one rejected proposal on the second quest.
  function demoTimeline(start){
    const steps=[['propose',0,1,2],['vote',0,1,1],['quest',0,1,2],['propose',1,1,3],['vote',1,1,1],['propose',1,2,2],['vote',1,2,1],['quest',1,2,2],['propose',2,1,2],['vote',2,1,1],['quest',2,1,3],['assassin',2,1,2],['end',2,1,0]];
    let at=start;return steps.map(([phase,quest,attempt,mins])=>{const e={phase,at,quest,attempt};at+=mins*60000;return e;});
  }
  function showDetail(code,gid){
    if(!/^[A-Z0-9]{4,8}$/.test(code)||gid&&!/^[A-Z0-9]{8}$/.test(gid))return;
    closeDetail();const generation=dialogEpoch;$('room-dialog').dataset.mode='room';
    const r=gid?(rooms[code]?.gid===gid?rooms[code]:Object.values(history.games.items).find(g=>g.code===code&&g.gid===gid)):rooms[code];if(!r)return;
    $('detail-title').textContent=code+' · '+t('details');
    const p=presence.get(code),current=!gid||rooms[code]?.gid===gid,fields=[['status',t(current?roomState(r):r.status)],['phase',phase(r)],['players',current&&p?.ready?p.uids.size+' / '+r.players:r.players],['phaseDuration',r.status==='end'?'—':phaseDuration(r)],['summaryUpdated',date(r.updatedAt)],['hostStatus',rooms[code]?.gid===r.gid&&p?.ready&&p.hostReady?t(p.uids.has(p.host)?'hostOnline':'hostOffline'):t('unknown')],['startTime',date(r.started||r.lobbyStarted||r.created)],['durationLabel',gameDuration(r)]];
    // A live room can be opened in watch mode: the game page skips the automatic seat and the online marker.
    const watch=current&&rooms[code]&&['lobby','play','end'].includes(rooms[code].status)?'<p class="watch-row"><a class="text-action" href="'+esc(M.watchUrl(code,location.origin))+'" target="_blank" rel="noopener">'+icon('eye')+'<span>'+esc(t('watchRoom'))+'</span></a><small>'+esc(t('watchHint'))+'</small></p>':'';
    html('detail-summary','<div class="detail-grid">'+fields.map(([key,value])=>'<div><small>'+esc(t(key))+'</small><b>'+esc(value)+'</b></div>').join('')+'</div>'+watch);
    html('timeline',empty());if(!$('room-dialog').open)$('room-dialog').showModal();
    const scope=gid||'lobby-'+(r.lobbyStarted||r.created);
    // A game's origins come from its own participant records; only a lobby uses who is connected now.
    const seated=gid?Object.fromEntries(Object.values(history.participants.items).filter(p=>p.code===code&&p.gid===gid).map(p=>[p.uid,p])):null;
    const renderOrigin=people=>{if(generation!==dialogEpoch)return;const now=!gid&&presence.get(code);const result=now?M.audience(people,now.uids.size,now.uids):M.audience(people,r.players||0);html('detail-countries',countryList(result,now?'online':'gameSeats'));};
    renderOrigin(gid?seated:presence.get(code)?.audience||{});
    if(!demo&&!gid){const originRef=db.ref('monitor/audience/'+code+'/'+scope).limitToLast(10),onOrigin=s=>renderOrigin(s.val()||{});originRef.on('value',onOrigin,()=>renderOrigin({}));dialogStop=()=>originRef.off('value',onOrigin);}
    if(!gid){$('timeline').innerHTML='<p class="empty">'+esc(t('noTimeline'))+'</p>';return;}
    if(demo){$('timeline').innerHTML=timelineHTML(demoTimeline(Date.now()-1080000).filter(e=>e.at<=Date.now()).slice(0,7));return;}
    $('timeline').textContent=t('loading');
    const query=db.ref('monitor/timeline/'+code+'/'+gid).orderByChild('at').limitToLast(200);
    const fn=s=>{if(generation===dialogEpoch)$('timeline').innerHTML=timelineHTML(s.val(),Date.now(),r);};
    const previousStop=dialogStop;dialogStop=()=>{previousStop?.();query.off('value',fn);};query.on('value',fn,()=>{if(generation===dialogEpoch)$('timeline').textContent=t('timelineError');});
  }
  $('language').innerHTML=Object.entries(languages).filter(([id])=>Object.hasOwn(copy,id)).map(([id,label])=>'<option value="'+id+'" aria-label="'+label+'">'+languageFlags[id]+' '+label+'</option>').join('');$('language').value=lang;
  $('language').onchange=()=>{lang=$('language').value;params.set('lang',lang);historyURL();render();if($('room-dialog').open)$('room-dialog').close();};
  function historyURL(){window.history.replaceState(null,'','?'+params);}
  $('theme').onclick=()=>{document.documentElement.dataset.theme=document.documentElement.dataset.theme==='dark'?'light':'dark';try{localStorage.setItem('lwav.theme',JSON.stringify(document.documentElement.dataset.theme));}catch{}render();};
  try{const stored=JSON.parse(localStorage.getItem('lwav.theme'));document.documentElement.dataset.theme=['light','dark'].includes(stored)?stored:matchMedia('(prefers-color-scheme: light)').matches?'light':'dark';}catch{}
  $('filter').oninput=()=>{pages.rooms=1;render();};$('room-state').onchange=()=>{pages.rooms=1;render();};$('game-players').onchange=()=>{pages.tables=1;render();};
  function utcFor(zone){const current=M.zone();M.setZone(zone);const label=M.utcLabel();M.setZone(current);return label;}
  $('zone').onchange=()=>{zoneChoice=$('zone').value==='device'?'device':'home';try{localStorage.setItem('lwav.opsZone',zoneChoice);}catch{}
    M.setZone(zoneChoice==='device'?deviceZone:M.home);if($('room-dialog').open)$('room-dialog').close();
    if($('range').value==='custom')loadHistory(true);else{presetDates();loadHistory(true);}};
  function presetDates(){const selected=M.range(Number($('range').value));$('date-start').value=M.day(selected.start);$('date-end').value=M.day(selected.end);}
  presetDates();
  $('range').onchange=()=>{if($('range').value==='custom'){render();return;}presetDates();loadHistory(true);};
  for(const id of ['date-start','date-end'])$(id).oninput=()=>{$('range').value='custom';render();};
  $('apply-dates').onclick=()=>loadHistory(true);
  for(const id of ['member-search','member-filter'])$(id).addEventListener('input',()=>{pages.members=1;renderMembers();});
  $('refresh').onclick=()=>{if(!demo&&db&&loaded)watchPresence();const applied=$('date-start').value===M.day(period.start)&&$('date-end').value===M.day(period.end);if(applied&&$('range').value!=='custom'){presetDates();loadHistory(true);}else loadHistory(true,false);};$('more').onclick=()=>loadHistory();
  document.addEventListener('click',event=>{
    const tab=event.target.closest('[data-pane],[data-go]');if(tab){pane=tab.dataset.pane||tab.dataset.go;render();$('page-title').focus({preventScroll:true});document.querySelector('[data-pane="'+pane+'"]')?.scrollIntoView?.({block:'nearest',inline:'center'});if(tab.dataset.go)scrollTo(0,0);}
    const detail=event.target.closest('[data-room]');if(detail)showDetail(detail.dataset.room,detail.dataset.gid);
    const run=event.target.closest('[data-table]');if(run)showTable(run.dataset.table);
    const phases=event.target.closest('[data-phases]');if(phases)showPhases(phases);
    if(event.target.closest('[data-show-all]')){$('room-state').value='all';pages.rooms=1;render();}
    const toggle=event.target.closest('[data-fb-toggle]');if(toggle)changeFeedback(toggle.dataset.fbToggle,false);
    const pic=event.target.closest('[data-fb-picture]');if(pic)showPicture(pic.dataset.fbPicture);
    const remove=event.target.closest('[data-fb-remove]');if(remove&&confirm(t('feedbackDeleteConfirm')))changeFeedback(remove.dataset.fbRemove,true);
    const turn=event.target.closest('[data-page]');if(turn&&!turn.disabled){const panel=turn.closest('.panel');pages[turn.dataset.page]+=Number(turn.dataset.step);render();panel?.scrollIntoView({block:'start'});}
  });
  function tip(target,event){
    const node=target.closest?.('[data-tip]'),el=$('chart-tooltip');
    if(!node){el.hidden=true;return;}
    // An open modal dialog sits above the whole page, so a chart inside it needs the tooltip inside it too.
    const host=node.closest('dialog[open]')||document.body;if(el.parentElement!==host)host.append(el);
    el.textContent=node.dataset.tip;el.hidden=false;
    const rect=node.getBoundingClientRect(),left=event?.clientX??rect.left+rect.width/2,top=event?.clientY??rect.top;
    el.style.left=Math.max(8,Math.min(innerWidth-el.offsetWidth-8,left+12))+'px';el.style.top=Math.max(8,Math.min(innerHeight-el.offsetHeight-8,top-el.offsetHeight-12))+'px';
  }
  document.addEventListener('pointermove',event=>tip(event.target,event));
  document.addEventListener('focusin',event=>tip(event.target));
  document.addEventListener('focusout',()=>$('chart-tooltip').hidden=true);
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape')$('chart-tooltip').hidden=true;
    const point=event.target.closest?.('[data-tip]');
    if(point&&['ArrowLeft','ArrowRight','Home','End'].includes(event.key)){
      const rows=[...point.closest('svg').querySelectorAll('[data-tip]')],index=rows.indexOf(point),next=event.key==='Home'?0:event.key==='End'?rows.length-1:(index+(event.key==='ArrowRight'?1:-1)+rows.length)%rows.length;
      event.preventDefault();rows.forEach((row,i)=>row.setAttribute('tabindex',i===next?'0':'-1'));rows[next].focus();
    }
  });
  $('close-dialog').onclick=()=>$('room-dialog').close();$('room-dialog').addEventListener('close',closeDetail);
  $('logout').onclick=async()=>{stop();try{await auth.signOut();}catch{message('accessError');}};
  $('login').onclick=async()=>{if(!auth)return;message('authLoading');$('login').disabled=true;$('login').setAttribute('aria-busy','true');try{const generation=epoch,result=await auth.signInWithPopup(new firebase.auth.GoogleAuthProvider());if(generation===epoch&&result?.user)await signedIn(result.user);}catch{message('accessError');}finally{$('login').disabled=false;$('login').removeAttribute('aria-busy');}};
  $('feedback-filter').onchange=()=>{pages.feedback=1;render();};
  render();
  if(demo){
    {const now=Date.now(),h=3600000,m=(id,o)=>[id,Object.assign({createdAt:now-40*24*h,lastSeen:now-2*h,signIns:12,games:9,wins:5,lastGame:now-3*h,nickname:'',avatar:'',language:'zh',country:''},o)];
      members={ready:true,unavailable:false,items:Object.fromEntries([m('demoMemberAlex01',{nickname:'Alex',avatar:'merlin',country:'MY'}),m('demoMemberMira02',{nickname:'Mira',avatar:'morgana',lastSeen:now-3*24*h,signIns:4,games:3,wins:1,language:'en',country:'SG'}),m('demoMemberKai003',{nickname:'Kai',createdAt:now-2*24*h,lastSeen:now-20*h,signIns:2,games:1,wins:1,language:'ja'}),m('demoMemberLuna04',{nickname:'Luna',avatar:'percival',lastSeen:now-45*24*h,createdAt:now-90*24*h,signIns:30,games:42,wins:20,language:'zh-TW',country:'TW'}),...Array.from({length:24},(_,k)=>m('demoMemberGuest'+String(k).padStart(2,'0'),{nickname:'Player '+(k+1),avatar:['servant','minion','oberon',''][k%4],lastSeen:now-(k+1)*26*h,createdAt:now-(k+10)*24*h,signIns:1+k%6,games:k%11,wins:k%5,language:['zh','en','ja','zh-TW','es'][k%5],country:['','MY','SG','JP','US'][k%5]}))])};}
    {const now=Date.now(),sample=(n,f)=>['demoFeedback'+String(n).padStart(8,'0'),Object.assign({uid:'demo'+n,at:now-n*5400000,source:'game',rating:0,kind:'other',message:'',name:'',email:'',language:'zh',version:'96',players:7,device:'',image:false},f)];
      feedback={ready:true,unavailable:false,done:{demoFeedback00000003:true},items:Object.fromEntries([
        sample(1,{image:true,rating:5,message:'很好玩！希望可以加一个计时器，讨论太久的时候提醒一下。',name:'小明',email:'xiaoming@example.com',device:'phone'}),
        sample(2,{rating:4,players:6,language:'en',device:'tablet'}),
        sample(3,{source:'about',kind:'translation',players:0,language:'ja',message:'「派西维尔」の日本語表記が画面によって違います。',device:'desktop'}),
        sample(4,{rating:2,kind:'bug',players:8,message:'Host phone locked and the game froze for everyone. '.repeat(3).trim(),name:'Alex',language:'en',device:'phone'})])};}
    $('gate').hidden=true;$('dashboard').hidden=false;$('navigation').hidden=false;
    const now=Date.now();
    rooms={DEMO:{code:'DEMO',gid:'DEMO1234',status:'play',phase:'vote',players:7,created:now-3600000,started:now-1800000,updatedAt:now,progressedAt:now-1800000,expires:now+3600000,version:'55'},TEST:{code:'TEST',gid:'',status:'lobby',phase:'lobby',players:3,created:now-600000,updatedAt:now,progressedAt:now,expires:now+3600000,version:'49'}};
    // Fourteen synthetic tables: rematches share a room code and creation time.
    // They use only the days before today so the count never depends on the time of day.
    let i=0;
    for(let n=0;n<14;n++){
      const code=['DEMO','TEST','KQ7RD','M4XPA','ZW2NE','HB9TC','PL5UV','QA3MN','RT8VX','SB2KL','UC6PW','VD4JH','WE9FG','XF7TY'][n],created=period.start+(n%Math.max(1,period.days-1))*86400000+3600000*(n<7?19+n%3:13+n%3);let at=created+300000,previousGid='';
      for(let k=0;k<[5,1,3,2,4,1,2,1,2,3,1,2,1,2][n];k++,i++){
        const started=at,finished=n!==1,ended=started+(12+(i*7)%15)*60000,gid='DEMO'+String(i).padStart(4,'0');if(started>now)break;
        history.games.items[code+'_'+gid]={code,gid,created,status:finished?'end':'play',phase:finished?'end':['quest','vote','assassin'][i%3],progressedAt:started+600000,players:5+n%4,started,ended:finished&&i!==2?ended:0,winner:finished?(i%3?'good':'evil'):'',...(finished?(()=>{const results=(i%3?['SSS','SFSS','FSSFS']:['FFF','SFFF','FSFSF'])[i%3===0?0:(i%5)%3];return {results,fails:[...results].map((r,j)=>r==='F'?String(1+(i+j)%2):'0').join('')};})():{}),quest:2+i%3,modules:n%2?'merlin,percival,morgana,lady':'merlin,percival,morgana',version:i===2?'0':'66'}; // i=2: a recovered record without an end time
        for(let seat=0;seat<5;seat++)history.participants.items[code+'_'+gid+'_'+seat]={code,gid,uid:seat<2?'regular'+((n*2+seat)%9):seat===2?'fresh'+(n%4):code+'seat'+seat,started,country:['MY','CN','SG','GB','ZZ'][(n+seat)%5],updatedAt:started};
        if(i!==2)history.lobbies.items['sample'+i]={code,gid,created:k?at-60000:created,readyAt:started-60000,started,ended:finished?ended:0,peak:5+n%4,previousGid};
        previousGid=gid;at=ended+(2+i%4)*60000;
      }
    }
    for(let n=0;n<4;n++){const started=period.start-(n+2)*86400000+3600000*20,gid='PAST000'+n;history.games.items['PAST_'+gid]={code:'PAST',gid,created:started-300000,status:'end',phase:'end',progressedAt:started,players:5,started,ended:started+1200000,winner:'good',quest:3,modules:'merlin,percival,morgana',version:'66'};
      for(let seat=0;seat<5;seat++)history.participants.items['PAST_'+gid+'_'+seat]={code:'PAST',gid,uid:seat<3?'regular'+((n*3+seat)%9):'past'+n+seat,started,country:['MY','SG','CN','ZZ','MY'][seat],updatedAt:started};}
    for(let i=0;i<40;i++){const at=period.start-period.days*86400000+(i%7)*86400000+3600000*(8+i%12);history.traffic.items['before'+i]={uid:'earlier'+i,sid:'old'+i,day:M.day(at),firstAt:at,country:'MY',source:'direct',screen:'large',language:'zh',views:{home:2},clicks:{create_tab:1},events:{}};}
    for(let i=0;i<56;i++){
      const at=period.start+(i%7)*86400000+3600000*(8+i%12);if(at>now)continue;
      const made=i%4===0;
      history.traffic.items['sample'+i]={uid:'synthetic'+i%20,sid:'tab'+i,day:M.day(at),firstAt:at,country:['MY','SG','CN','US','JP','ZZ'][i%6],source:['direct','search','social','internal','invite'][i%5],screen:i%3?'small':'large',language:['zh','en','zh','ja','zh-TW'][i%5],views:{home:2+i%3,guide:i%2,about:i%5===0?1:0},clicks:{create_tab:1,join_tab:i%2,create_submit:made?1:0,guide_open:i%2,tutorial_open:i%3===0?1:0,account_signin:i%4===0?1:0,account_guest:i%4===1?1:0,invite_signin:i%15===0?1:0,game_save:made&&i%3===0?1:0,game_save_later:made&&i%3===1?1:0,rating_skip:i%7===0?1:0},events:{tutorial_completed:i%6===0?1:0,tutorial_to_room:i%12===0?1:0,room_created:made?1:0,room_joined:i%3===0?1:0,game_started:made||i%3===0?1:0,game_completed:(made||i%3===0)&&i%5!==1?1:0,rematch:made&&i%8===0?1:0,invite_shared:made?1:0}};
    }
    history.lobbies.items.waiting={code:'TEST',created:now-600000,updatedAt:now,readyAt:0,started:0,ended:0,peak:3};
    for(let i=0;i<14;i++){const at=period.start+(i%7)*86400000+3600000*(9+i);if(at<now-1800000)history.lobbies.items['empty'+i]={code:'IDLE',created:at,updatedAt:at+60000,readyAt:0,started:0,ended:0,peak:[1,1,1,2,2,3,4][i%7]};}
    for(let i=0;i<9;i++){const day=M.day(period.start+(i%7)*86400000);history.errors.items['sample'+i]={uid:'synthetic'+i,day,version:i%3?'56':'55',kind:i%4?'script':'promise',screen:i%2?'small':'large',count:1+i%3,updatedAt:period.start+(i%7)*86400000+3600000,...(i===0?{diagnostic:'about:public-ui:25:84:URIError'}:i===1?{diagnostic:'home:unknown:0:0:other'}:{})};}
    // A table that broke up and a room nobody joined: folded out of the default live list.
    rooms.ZW2NE={code:'ZW2NE',gid:'',status:'lobby',phase:'lobby',players:5,created:now-7200000,lobbyStarted:now-5400000,previousGid:'DEMO0009',updatedAt:now-5400000,progressedAt:now-5400000,expires:now+66*3600000,version:'66'};
    rooms.ALONE={code:'ALONE',gid:'',status:'lobby',phase:'lobby',players:1,created:now-18000000,updatedAt:now-18000000,progressedAt:now-18000000,expires:now+67*3600000,version:'66'};
    // A lobby whose host left it empty: the summary remains but the room is gone, so it is never listed.
    rooms.GONE={code:'GONE',gid:'',status:'lobby',phase:'lobby',players:1,created:now-900000,updatedAt:now-900000,progressedAt:now-900000,expires:now+5*3600000,version:'71'};presence.set('GONE',{uids:new Set(),host:null,ready:true,hostReady:true,audience:{}});
    // A lobby opened from the owner's marked browser: listed with a label, never counted.
    rooms.MINE={code:'MINE',gid:'',status:'lobby',phase:'lobby',players:2,created:now-300000,updatedAt:now,progressedAt:now,expires:now+6*3600000,version:'66',internal:true};presence.set('MINE',{uids:new Set(['own1','own2']),host:'own1',ready:true,hostReady:true,audience:{own1:{country:'MY'}}});
    for(const code of ['ZW2NE','ALONE'])presence.set(code,{uids:new Set(),host:'away',ready:true,hostReady:true,audience:{}});
    presence.set('DEMO',{uids:new Set(['a','b','c','d','e','f']),host:'absent',ready:true,hostReady:true,audience:{a:{country:'MY'},b:{country:'MY'},c:{country:'CN'},d:{country:'SG'},e:{country:'SG'}}});presence.set('TEST',{uids:new Set(['g','h','i']),host:'g',ready:true,hostReady:true,audience:{g:{country:'MY'},h:{country:'JP'}}});
    health={DEMO:{code:'DEMO',version:'55',read:1,write:0,reconnect:3,updatedAt:now}};loaded=true;updated=now;render();
  }else{
    try{const app=firebase.initializeApp(window.AvalonAdminFirebase,'avalon-monitor'),config=window.AvalonAppCheckConfig;
      if(config?.allowedHosts.includes(location.hostname))app.appCheck().activate(new firebase.appCheck.ReCaptchaEnterpriseProvider(config.siteKey),true);
      auth=app.auth();db=app.database();auth.setPersistence(firebase.auth.Auth.Persistence.SESSION).then(()=>auth.onAuthStateChanged(signedIn,failed)).catch(failed);
    }catch{message('failure');$('login').disabled=true;}
  }
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')refreshHistory();});
  const tick=setInterval(()=>{if(loaded){if(!demo){watchPresence();if(Date.now()-updated>=60000)refreshHistory();}render();}},30000);
  // Marks whichever area is scrolling so its scrollbar shows, then hides it again after a pause.
  const scrollTimers=new WeakMap();
  document.addEventListener('scroll',e=>{const el=e.target===document?document.documentElement:e.target;if(!(el instanceof Element))return;
    el.classList.add('is-scrolling');clearTimeout(scrollTimers.get(el));scrollTimers.set(el,setTimeout(()=>el.classList.remove('is-scrolling'),900));},{capture:true,passive:true});
  window.addEventListener('pagehide',()=>{clearInterval(tick);stop();});
})();
