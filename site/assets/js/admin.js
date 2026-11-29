/* Private read-only operations. Synthetic preview is allowed on loopback only. */
(() => {
  'use strict';
  const $=id=>document.getElementById(id),params=new URLSearchParams(location.search),M=window.AvalonAdminModel,copy=window.AvalonAdminCopy;
  const languages={zh:'简体中文','zh-TW':'繁體中文',en:'English',ja:'日本語',ko:'한국어',es:'Español',pt:'Português',ru:'Русский',vi:'Tiếng Việt'};
  const languageFlags={en:'🇬🇧',zh:'🇨🇳','zh-TW':'🇹🇼',ru:'🇷🇺',es:'🇪🇸',pt:'🇵🇹',vi:'🇻🇳',ja:'🇯🇵',ko:'🇰🇷'},C=window.AvalonCountries;
  const demo=params.get('demo')==='1'&&['localhost','127.0.0.1','[::1]'].includes(location.hostname);
  let lang=Object.hasOwn(copy,params.get('lang'))?params.get('lang'):'zh',pane='overview',rooms={},health={},presence=new Map(),stops=[],roomStops=new Map();
  let auth=null,db=null,connected=false,loaded=false,epoch=0,historyEpoch=0,updated=0,busy=false,dialogStop=null,dialogEpoch=0,messageKey='';
  let period=M.range(7),history={games:pageState(),lobbies:pageState(),traffic:pageState(),participants:pageState(),errors:pageState()};
  function pageState(){return {items:{},cursor:null,more:false,pages:0};}
  const paths={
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
    lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>'
  };
  const icon=name=>'<svg class="op-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+(paths[name]||paths.analysis)+'</svg>';
  const t=k=>copy[lang][k]||k;
  const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const num=n=>new Intl.NumberFormat(lang,{maximumFractionDigits:1}).format(n);
  const minutes=n=>n==null?'—':new Intl.NumberFormat(lang,{style:'unit',unit:'minute',unitDisplay:'short',maximumFractionDigits:1}).format(n);
  const percent=(a,b)=>b?new Intl.NumberFormat(lang,{style:'percent',maximumFractionDigits:0}).format(a/b)+' · '+num(a)+' / '+num(b):'— · 0 / 0';
  const date=at=>at?new Intl.DateTimeFormat(lang,{timeZone:'Asia/Kuala_Lumpur',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false}).format(at):'—';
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
  function table(heads,rows){return rows.length?'<div class="table-wrap"><table><thead><tr>'+heads.map(k=>'<th scope="col">'+esc(t(k))+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(cell=>'<td>'+cell+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>':empty();}
  function metric(label,value,note='',cls=''){const glyph=({pageViews:'eye',sessions:'users',clicks:'cursor',startedStage:'play',endedStage:'check',median:'clock',completion:'check',goodRate:'analysis',rematch:'refresh',engagement:'cursor',createConversion:'rooms',readErrors:'warn',writeErrors:'warn',reconnects:'refresh',sample:'users',reportingRooms:'rooms'})[label]||'analysis';return '<article class="metric'+(cls?' '+cls:'')+'"><div class="metric-heading"><span class="metric-icon">'+icon(glyph)+'</span><span>'+esc(t(label))+'</span></div><b>'+esc(value)+'</b><small>'+esc(note)+'</small></article>';}
  // Ratios over fewer than ten items are dimmed and labelled, so a single game never reads as a trend.
  function ratioMetric(label,a,b,note=''){const low=b>0&&b<10;return metric(label,b?new Intl.NumberFormat(lang,{style:'percent',maximumFractionDigits:0}).format(a/b):'—',num(a)+' / '+num(b)+(note?' · '+note:'')+(low?' · '+t('lowSample'):''),low?'low-sample':'');}
  function change(current,before){if(before==null)return '';if(!before)return current?t('previousZero'):'';const d=(current-before)/before;return t('vsPrevious').replace('{0}',(d>0?'+':'')+new Intl.NumberFormat(lang,{style:'percent',maximumFractionDigits:0}).format(d));}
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
  function countryLabel(value){
    const code=C.normalize(value);let name=t('countryUnknown');
    if(code!=='ZZ')try{name=new Intl.DisplayNames([lang],{type:'region'}).of(code);}catch{name=code;}
    return '<span class="country-label"><span aria-hidden="true">'+(C.flag(code)||icon('globe'))+'</span>'+esc(name)+'</span>';
  }
  function countryList(result,label){
    if(!result.total)return empty();
    const rows=Object.entries(result.counts).sort(([a,x],[b,y])=>a==='ZZ'?1:b==='ZZ'?-1:y-x);
    return '<p class="note">'+esc(t('knownCoverage'))+' · '+esc(percent(result.known,result.total))+'</p>'+table(['country',label,'gameShare'],rows.map(([code,n])=>[countryLabel(code),num(n),esc(percent(n,result.total))]))+(result.known===0?'<p class="note">'+esc(t('countryEmpty'))+'</p>':'');
  }
  function onlineOrigins(code){const state=presence.get(code);return M.audience(state?.audience||{},state?.uids.size||0,state?.uids||new Set());}
  function originBadges(code){const data=onlineOrigins(code);return Object.entries(data.counts).sort(([,a],[,b])=>b-a).map(([country,n])=>'<span class="origin-badge">'+countryLabel(country)+' <b>'+num(n)+'</b></span>').join('')||'—';}
  function action(r){return '<button class="row-action" data-room="'+esc(r.code)+'" data-gid="'+esc(r.gid||'')+'">'+esc(t('details'))+'</button>';}
  function roomPill(r){const s=suspected(r);return '<span class="pill '+(s?'suspected':esc(r.status))+'">'+esc(t(s?'suspected':r.status))+'</span>';}
  function suspected(r){const p=presence.get(r.code);return r.status!=='end'&&p?.ready&&!p.uids.size&&Date.now()-r.updatedAt>1800000;}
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
    $('toolbar').hidden=pane==='rooms';$('coverage-row').hidden=pane==='rooms';
    $('date-start').max=M.day(Date.now());$('date-end').max=M.day(Date.now());
    $('date-pending').hidden=$('date-start').value===M.day(period.start)&&$('date-end').value===M.day(period.end);
    $('apply-dates').disabled=busy;
    $('refresh').disabled=busy;$('more').disabled=busy;$('range').disabled=busy;
    if(!loaded)return;
    $('updated').textContent=t('lastUpdate')+' · '+date(updated)+' · '+t('autoRefresh');
    const more=Object.values(history).some(p=>p.more),gs=history.games.items,ls=history.lobbies.items,tr=history.traffic.items;
    const report=M.report(gs,ls,period),visits=M.traffic(tr,period),live=Object.values(rooms).filter(r=>r.expires>Date.now()).sort((a,b)=>b.updatedAt-a.updatedAt);
    // The previous window is loaded with the period; it is compared only when nothing is left unloaded.
    const before=more?null:M.previous(period),pastReport=before&&M.report(gs,ls,before),pastVisits=before&&M.traffic(tr,before);
    const trafficInPeriod=Object.values(tr).filter(r=>r.day>=M.day(period.start)&&r.day<=M.day(period.end)).length;
    $('coverage').textContent=joined(t(more?'partial':'complete'),t('totalGames')+' '+num(report.started),t('trafficRecords')+' '+num(trafficInPeriod),t('countriesRecorded')+' '+num(Object.keys(history.participants.items).length),report.own?t('ownHosted').replace('{0}',num(report.own)):'');
    $('coverage').classList.toggle('partial',more);$('more').hidden=!more;
    const identities=new Set(live.flatMap(r=>[...(presence.get(r.code)?.uids||[])])),ready=live.every(r=>presence.get(r.code)?.ready);
    html('metrics',metric('pageViews',num(visits.views),joined('PV',change(visits.views,pastVisits?.views)))+metric('sessions',num(visits.sessions),change(visits.sessions,pastVisits?.sessions))+metric('clicks',num(visits.clicks),change(visits.clicks,pastVisits?.clicks))+metric('startedStage',num(report.started),change(report.started,pastReport?.started)));
    html('live-strip','<span class="live-label">'+icon('health')+esc(t('liveNow'))+'</span><span>'+esc(t('online'))+' <b>'+esc(ready?num(identities.size):'…')+'</b></span><span>'+esc(t('active'))+' <b>'+esc(ready?num(live.filter(r=>presence.get(r.code)?.uids.size>0).length):'…')+'</b></span>');
    const trafficRows=visits.days.map(d=>({label:d.day.slice(5),a:d.views,b:d.clicks}));
    html('overview-traffic',bars(trafficRows,'trafficTrend',true,['pageViews','clicks']));
    html('traffic-trend',bars(trafficRows,'trafficTrend',true,['pageViews','clicks']));
    html('traffic-metrics',metric('pageViews',num(visits.views),joined('PV',change(visits.views,pastVisits?.views)))+metric('sessions',num(visits.sessions),change(visits.sessions,pastVisits?.sessions))+ratioMetric('engagement',visits.engaged,visits.sessions)+ratioMetric('createConversion',visits.createdSessions,visits.homeSessions,t('homeCohort')));
    html('page-ranking',table(['pageRanking','pageViews','sessions'],visits.pages.map(r=>[rank(t(r.name),r.count,visits.pages[0]?.count),num(r.count),num(r.sessions)])));
    html('click-ranking',table(['buttonLabel','clicks','countSessions','shareOfSessions'],visits.buttons.map(r=>[rank(t('click_'+r.name),r.count,visits.buttons[0]?.count),num(r.count),num(r.sessions),esc(percent(r.sessions,visits.sessions))])));
    html('sources',Object.keys(visits.sources).length?table(['sources','sessions','createConversion'],Object.entries(visits.sources).sort(([,a],[,b])=>b-a).map(([key,n])=>[rank(t(key),n,Math.max(...Object.values(visits.sources))),num(n),esc(percent(visits.sourceRooms?.[key]||0,n))])):empty());
    html('screens',breakdown(Object.fromEntries(Object.entries(visits.screens).map(([key,n])=>[t(key),n]))));
    html('returning',visits.browsers?breakdown({[t('uniqueBrowsers')]:visits.browsers,[t('returning')]:visits.returning})+'<p class="note">'+esc(t('returning')+' · '+percent(visits.returning,visits.browsers))+'</p>':empty());
    html('languages',breakdown(Object.fromEntries(Object.entries(visits.languages).sort(([,a],[,b])=>b-a).map(([key,n])=>[languages[key]||t('unknown'),n]))));
    html('event-results',table(['eventsLabel','number'],Object.entries(visits.events).filter(([,n])=>n>0).map(([key,n])=>[esc(t('click_'+key)),num(n)])));
    html('trend',bars(report.days.map(d=>({label:d.day.slice(5),a:d.starts,b:d.ends})),'trend',true));
    const stages=['createdStage','readyStage','startedStage','endedStage'],base=report.funnel[0];
    html('funnel',stages.map((k,i)=>'<div class="funnel-row"><span>'+esc(t(k))+'</span><b>'+esc(num(report.funnel[i]))+' <small>'+esc(base?new Intl.NumberFormat(lang,{style:'percent',maximumFractionDigits:0}).format(report.funnel[i]/base):'—')+'</small></b><i aria-hidden="true"><span style="width:'+(base?report.funnel[i]/base*100:0)+'%"></span></i></div>').join('')+(report.unlinked?'<p class="note funnel-gap">'+esc(t('funnelUnlinked').replace('{0}',num(report.unlinked)))+'</p>':''));
    // One line per room; "possibly interrupted" already implies a stale summary.
    const alerts=[];
    for(const r of live){const p=presence.get(r.code),keys=[];
      if(suspected(r))keys.push('suspected');
      else if(r.status==='play'&&p?.ready&&p.hostReady&&!p.uids.has(p.host))keys.push('hostOffline');
      if(r.status==='play'&&Date.now()-r.progressedAt>1200000)keys.push('stalled');
      if(!keys.includes('suspected')&&r.status!=='end'&&Date.now()-r.updatedAt>1800000)keys.push('stale');
      if(keys.length)alerts.push([r,keys]);
    }
    html('alerts',alerts.length?alerts.map(([r,keys])=>'<div class="alert"><code>'+esc(r.code)+'</code> · '+esc(keys.map(t).join(' · '))+' '+action(r)+'</div>').join(''):'<p class="empty">'+esc(t('noAlerts'))+'</p>');
    const filter=$('filter').value.trim().toUpperCase(),state=$('room-state').value;
    const selected=live.filter(r=>r.code.includes(filter)&&(!state||(state==='suspected'?suspected(r):r.status===state)));
    html('rooms','<div class="room-table">'+table(['room','status','phase','players','roomOrigins','time','details'],selected.map(r=>['<code>'+esc(r.code)+'</code>',''+roomPill(r)+'',esc(phase(r)+' · '+phaseDuration(r)),esc((presence.get(r.code)?.ready?presence.get(r.code).uids.size:'…')+' / '+r.players),originBadges(r.code),esc(date(r.started||r.lobbyStarted||r.created)),action(r)]))+'</div><div class="room-cards">'+(selected.length?selected.map(r=>'<article class="room-card"><div><code>'+esc(r.code)+'</code>'+roomPill(r)+'</div><p>'+esc(phase(r)+' · '+phaseDuration(r))+' · '+esc(t('players'))+' '+esc((presence.get(r.code)?.ready?presence.get(r.code).uids.size:'…')+' / '+r.players)+'</p><div class="room-origin-badges">'+originBadges(r.code)+'</div><p>'+esc(date(r.started||r.created))+'</p>'+action(r)+'</article>').join(''):empty())+'</div>');
    const known=report.games.filter(g=>g.status==='end'&&['good','evil'].includes(g.winner));
    html('quality',ratioMetric('completion',report.done,report.started)+metric('median',minutes(report.median),report.untimed?t('untimedNote').replace('{0}',num(report.untimed)):'')+ratioMetric('goodRate',report.good,known.length)+ratioMetric('rematch',report.rematches,report.done));
    html('distribution','<div class="party-sizes">'+[5,6,7,8,9,10].map(n=>{const count=report.distribution[n]||0;return '<div class="party-size"><b>'+esc(t('sizeGame').replace('{0}',n))+'</b><span>'+esc(t('gameCountValue').replace('{0}',num(count)))+'</span><i aria-hidden="true"><em style="width:'+(report.started?count/report.started*100:0)+'%"></em></i><small>'+esc(percent(count,report.started))+'</small></div>';}).join('')+'</div><p class="note">'+esc(t('waitMedian'))+' · '+esc(minutes(report.waitMedian))+'</p>');
    html('lobby-fill',breakdown(Object.fromEntries([1,2,3,4,5].filter(k=>report.unfilled[k]).map(k=>[t(k===5?'seatsFive':'seatsValue').replace('{0}',k),report.unfilled[k]]))));
    html('stalled',breakdown(Object.fromEntries(Object.entries(report.stalled).sort(([,a],[,b])=>b-a).map(([key,n])=>[copy[lang]['phase_'+key]||t('unknown'),n]))));
    html('hours',bars(report.hours.map((a,h)=>({label:String(h).padStart(2,'0'),a})),'hours'));
    html('modules',table(['moduleLabel','sample','goodRate'],Object.entries(report.modules).map(([key,row])=>[esc(copy[lang]['module_'+key]||key),num(row.games),esc(percent(row.good,row.done))])));
    const n=$('game-players').value;
    html('games',table(['room','players','status','time','result','details'],report.games.filter(g=>!n||String(g.players)===n).sort((a,b)=>b.started-a.started).map(g=>['<code>'+esc(g.code)+'</code>',num(g.players),esc(t(g.status)),esc(date(g.started)+' / '+gameDuration(g))+(g.version==='0'?' <span class="pill recovered">'+esc(t('recovered'))+'</span>':''),esc(g.winner?t(g.winner):'—'),action(g)])));
    const countries=Object.entries(visits.countries).sort(([a,x],[b,y])=>a==='ZZ'?1:b==='ZZ'?-1:y.sessions-x.sessions);
    const knownCountries=visits.sessions-(visits.countries.ZZ?.sessions||0);
    html('visit-origins',visits.sessions?'<p class="note">'+esc(t('knownCoverage'))+' · '+esc(percent(knownCountries,visits.sessions))+'</p>'+table(['country','sessions','pageViews','clicks'],countries.map(([code,r])=>[countryLabel(code),num(r.sessions),num(r.views),num(r.clicks)]))+(knownCountries===0?'<p class="note">'+esc(t('countryEmpty'))+'</p>':''):empty());
    html('game-origins',countryList(M.origins(report.games,history.participants.items),'gameSeats'));
    const people={};for(const state of presence.values())for(const uid of state.uids){const value=state.audience?.[uid]||{country:'ZZ',updatedAt:0};if(!people[uid]||people[uid].updatedAt<value.updatedAt)people[uid]=value;}
    html('live-origins',countryList(M.audience(people,Object.keys(people).length),'online'));
    const errors=Object.values(health),totals=kind=>errors.length?num(errors.reduce((sum,h)=>sum+(h[kind]||0),0)):'—';
    html('health-metrics',metric('readErrors',totals('read'))+metric('writeErrors',totals('write'))+metric('reconnects',totals('reconnect'))+metric('reportingRooms',num(errors.length)));
    const clientErrors=M.errors(history.errors.items,period);
    html('client-errors',history.errors.unavailable?'<p class="empty">'+esc(t('errorsUnavailable'))+'</p>':clientErrors.total?'<p class="note">'+esc(t('clientErrors')+' · '+num(clientErrors.total))+'</p>'+table(['versionLabel','errorKind','screenLabel','number','lastSeen'],clientErrors.groups.map(g=>['<code>'+esc(g.version)+'</code>',esc(t('error_'+g.kind)),esc(t(g.screen)),num(g.count),esc(date(g.last))])):empty());
    html('health',table(['room','readErrors','writeErrors','reconnects','time'],errors.sort((a,b)=>b.updatedAt-a.updatedAt).map(h=>['<code>'+esc(h.code)+'</code>',num(h.read),num(h.write),num(h.reconnect),esc(date(h.updatedAt))])));
  }
  function closeDetail(){++dialogEpoch;if(dialogStop){dialogStop();dialogStop=null;}}
  function stop(){
    rendered.clear();++epoch;++historyEpoch;stops.splice(0).forEach(off=>off());roomStops.forEach(off=>off());roomStops.clear();presence.clear();closeDetail();if($('room-dialog').open)$('room-dialog').close();
    rooms={};health={};history={games:pageState(),lobbies:pageState(),traffic:pageState(),participants:pageState(),errors:pageState()};loaded=false;busy=false;connected=false;updated=0;
    $('dashboard').hidden=true;$('navigation').hidden=true;$('gate').hidden=false;
    for(const id of ['rooms','games','metrics','alerts','quality','trend','funnel','health','health-metrics','modules','timeline','detail-summary','hours','distribution','coverage','live-strip','overview-traffic','traffic-trend','traffic-metrics','page-ranking','click-ranking','sources','screens','event-results','visit-origins','live-origins','game-origins','detail-countries','returning','languages','lobby-fill','stalled','client-errors'])$(id).replaceChildren();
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
    let query=db.ref('monitor/'+name).orderByChild(order).startAt(byDay?M.day(from):from);
    query=state.cursor?query.endAt(state.cursor.value,state.cursor.key):query.endAt(byDay?M.day(selected.end):selected.end);
    const snap=await query.limitToLast(500).once('value');if(generation!==historyEpoch)return;
    const rows=Object.entries(snap.val()||{}).sort(([a,x],[b,y])=>(x[order]<y[order]?-1:x[order]>y[order]?1:0)||(a<b?-1:a>b?1:0));
    for(const [id,row] of rows)state.items[id]=row;
    state.pages++;const first=rows[0];state.more=rows.length===500&&(!state.cursor||first?.[0]!==state.cursor.key);
    state.cursor=first?{value:first[1][order],key:first[0]}:state.cursor;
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
      loaded=true;updated=Date.now();message('');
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
      history=next;period=selected;updated=Date.now();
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
      const ref=db.ref('.info/connected'),fn=s=>{if(generation===epoch){connected=!!s.val();render();}};stops.push(()=>ref.off('value',fn));ref.on('value',fn);
      await loadHistory(true);
    }catch{if(generation===epoch)failed();}
  }
  function timelineHTML(events){
    const rows=Object.values(events||{}).sort((a,b)=>a.at-b.at);
    return rows.length?'<ol class="timeline">'+rows.map(e=>'<li><b>'+esc(phase(e))+'</b><time>'+esc(date(e.at))+'</time><small>'+esc(t('quest')+' '+(e.quest+1)+' · '+t('attempt')+' '+e.attempt)+'</small></li>').join(''):'<p class="empty">'+esc(t('noTimeline'))+'</p>';
  }
  function showDetail(code,gid){
    if(!/^[A-Z0-9]{4,8}$/.test(code)||gid&&!/^[A-Z0-9]{8}$/.test(gid))return;
    closeDetail();const generation=dialogEpoch;
    const r=gid?(rooms[code]?.gid===gid?rooms[code]:Object.values(history.games.items).find(g=>g.code===code&&g.gid===gid)):rooms[code];if(!r)return;
    $('detail-title').textContent=code+' · '+t('details');
    const p=presence.get(code),current=!gid||rooms[code]?.gid===gid,fields=[['status',t(current&&suspected(r)?'suspected':r.status)],['phase',phase(r)],['players',current&&p?.ready?p.uids.size+' / '+r.players:r.players],['phaseDuration',phaseDuration(r)],['summaryUpdated',date(r.updatedAt)],['hostStatus',rooms[code]?.gid===r.gid&&p?.ready&&p.hostReady?t(p.uids.has(p.host)?'hostOnline':'hostOffline'):t('unknown')],['startTime',date(r.started||r.lobbyStarted||r.created)],['durationLabel',gameDuration(r)]];
    html('detail-summary','<div class="detail-grid">'+fields.map(([key,value])=>'<div><small>'+esc(t(key))+'</small><b>'+esc(value)+'</b></div>').join('')+'</div>');
    html('timeline',empty());if(!$('room-dialog').open)$('room-dialog').showModal();
    const scope=gid||'lobby-'+(r.lobbyStarted||r.created);
    const renderOrigin=people=>{if(generation!==dialogEpoch)return;const current=!gid&&presence.get(code);const result=current?M.audience(people,current.uids.size,current.uids):M.audience(people,r.players||0);html('detail-countries',countryList(result,current?'online':'gameSeats'));};
    renderOrigin((!gid||rooms[code]?.gid===gid?presence.get(code)?.audience:null)||Object.fromEntries(Object.values(history.participants.items).filter(p=>p.code===code&&p.gid===gid).map(p=>[p.uid,p])));
    if(!demo){const originRef=db.ref('monitor/audience/'+code+'/'+scope).limitToLast(10),onOrigin=s=>renderOrigin(s.val()||{});originRef.on('value',onOrigin,()=>renderOrigin({}));dialogStop=()=>originRef.off('value',onOrigin);}
    if(!gid){$('timeline').innerHTML='<p class="empty">'+esc(t('noTimeline'))+'</p>';return;}
    if(demo){$('timeline').innerHTML=timelineHTML([{phase:'propose',at:r.started||Date.now()-900000,quest:0,attempt:1},{phase:r.phase||'end',at:Date.now()-600000,quest:0,attempt:1}]);return;}
    $('timeline').textContent=t('loading');
    const query=db.ref('monitor/timeline/'+code+'/'+gid).orderByChild('at').limitToLast(200);
    const fn=s=>{if(generation===dialogEpoch)$('timeline').innerHTML=timelineHTML(s.val());};
    const previousStop=dialogStop;dialogStop=()=>{previousStop?.();query.off('value',fn);};query.on('value',fn,()=>{if(generation===dialogEpoch)$('timeline').textContent=t('timelineError');});
  }
  $('language').innerHTML=Object.entries(languages).map(([id,label])=>'<option value="'+id+'" aria-label="'+label+'">'+languageFlags[id]+' '+label+'</option>').join('');$('language').value=lang;
  $('language').onchange=()=>{lang=$('language').value;params.set('lang',lang);historyURL();render();if($('room-dialog').open)$('room-dialog').close();};
  function historyURL(){window.history.replaceState(null,'','?'+params);}
  $('theme').onclick=()=>{document.documentElement.dataset.theme=document.documentElement.dataset.theme==='dark'?'light':'dark';try{localStorage.setItem('lwav.theme',JSON.stringify(document.documentElement.dataset.theme));}catch{}render();};
  try{const stored=JSON.parse(localStorage.getItem('lwav.theme'));document.documentElement.dataset.theme=['light','dark'].includes(stored)?stored:matchMedia('(prefers-color-scheme: light)').matches?'light':'dark';}catch{}
  $('filter').oninput=render;$('room-state').onchange=render;$('game-players').onchange=render;
  function presetDates(){const selected=M.range(Number($('range').value));$('date-start').value=M.day(selected.start);$('date-end').value=M.day(selected.end);}
  presetDates();
  $('range').onchange=()=>{if($('range').value==='custom'){render();return;}presetDates();loadHistory(true);};
  for(const id of ['date-start','date-end'])$(id).oninput=()=>{$('range').value='custom';render();};
  $('apply-dates').onclick=()=>loadHistory(true);
  $('refresh').onclick=()=>{const applied=$('date-start').value===M.day(period.start)&&$('date-end').value===M.day(period.end);if(applied&&$('range').value!=='custom'){presetDates();loadHistory(true);}else loadHistory(true,false);};$('more').onclick=()=>loadHistory();
  document.addEventListener('click',event=>{
    const tab=event.target.closest('[data-pane],[data-go]');if(tab){pane=tab.dataset.pane||tab.dataset.go;render();$('page-title').focus();}
    const detail=event.target.closest('[data-room]');if(detail)showDetail(detail.dataset.room,detail.dataset.gid);
  });
  function tip(target,event){
    const node=target.closest?.('[data-tip]'),el=$('chart-tooltip');
    if(!node){el.hidden=true;return;}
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
  render();
  if(demo){
    $('gate').hidden=true;$('dashboard').hidden=false;$('navigation').hidden=false;
    const now=Date.now();
    rooms={DEMO:{code:'DEMO',gid:'DEMO1234',status:'play',phase:'vote',players:7,created:now-3600000,started:now-1800000,updatedAt:now,progressedAt:now-1800000,expires:now+3600000,version:'55'},TEST:{code:'TEST',gid:'',status:'lobby',phase:'lobby',players:3,created:now-600000,updatedAt:now,progressedAt:now,expires:now+3600000,version:'49'}};
    for(let i=0;i<42;i++){
      const started=period.start+(i%7)*86400000+3600000*(10+i%12),ended=started+1800000+(i%4)*600000;
      if(started>now)continue;
      const code=i%2?'DEMO':'TEST',gid='DEMO'+String(i).padStart(4,'0'),finished=i%6!==0;
      history.games.items[code+'_'+gid]={code,gid,status:finished?'end':'play',phase:finished?'end':['quest','vote','assassin'][i%3],progressedAt:started+600000,players:5+i%6,started,ended:finished&&i!==1?ended:0,winner:finished?(i%3?'good':'evil'):'',modules:i%2?'merlin,percival,morgana,lady':'merlin,percival,morgana,excalibur',version:i===1?'0':'56'}; // i=1: a recovered record without an end time
      for(let seat=0;seat<5;seat++)history.participants.items[code+'_'+gid+'_'+seat]={code,gid,uid:'sample'+seat,started,country:['MY','CN','SG','GB','ZZ'][(i+seat)%5],updatedAt:started};
      if(i!==1)history.lobbies.items['sample'+i]={code,gid,created:started-600000,readyAt:started-300000,started,ended:finished?ended:0,previousGid:i>1?'DEMO'+String(i-2).padStart(4,'0'):''};
    }
    for(let i=0;i<40;i++){const at=period.start-period.days*86400000+(i%7)*86400000+3600000*(8+i%12);history.traffic.items['before'+i]={uid:'earlier'+i,sid:'old'+i,day:M.day(at),firstAt:at,country:'MY',source:'direct',screen:'large',language:'zh',views:{home:2},clicks:{create_tab:1},events:{}};}
    for(let i=0;i<56;i++){
      const at=period.start+(i%7)*86400000+3600000*(8+i%12);if(at>now)continue;
      const made=i%4===0;
      history.traffic.items['sample'+i]={uid:'synthetic'+i%20,sid:'tab'+i,day:M.day(at),firstAt:at,country:['MY','SG','CN','US','JP','ZZ'][i%6],source:['direct','search','social','internal','invite'][i%5],screen:i%3?'small':'large',language:['zh','en','zh','ja','zh-TW'][i%5],views:{home:2+i%3,guide:i%2,about:i%5===0?1:0},clicks:{create_tab:1,join_tab:i%2,create_submit:made?1:0,guide_open:i%2},events:{room_created:made?1:0,room_joined:i%3===0?1:0}};
    }
    history.lobbies.items.waiting={code:'TEST',created:now-600000,updatedAt:now,readyAt:0,started:0,ended:0,peak:3};
    for(let i=0;i<14;i++){const at=period.start+(i%7)*86400000+3600000*(9+i);if(at<now-1800000)history.lobbies.items['empty'+i]={code:'IDLE',created:at,updatedAt:at+60000,readyAt:0,started:0,ended:0,peak:[1,1,1,2,2,3,4][i%7]};}
    for(let i=0;i<9;i++){const day=M.day(period.start+(i%7)*86400000);history.errors.items['sample'+i]={uid:'synthetic'+i,day,version:i%3?'56':'55',kind:i%4?'script':'promise',screen:i%2?'small':'large',count:1+i%3,updatedAt:period.start+(i%7)*86400000+3600000};}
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
  window.addEventListener('pagehide',()=>{clearInterval(tick);stop();});
})();
