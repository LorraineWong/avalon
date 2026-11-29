/* Pure reporting calculations, shared by the dashboard and offline tests. */
window.AvalonAdminModel = (() => {
  const ZONE='Asia/Kuala_Lumpur',DAY=86400000;
  const moduleNames=new Set(['merlin','percival','morgana','mordred','oberon','lancelot','lancelotSwitch','lunatic','brute','revealer','cleric','trickster','troublemaker','untrustworthy','lady','excalibur']);
  const dayFormat=new Intl.DateTimeFormat('en-CA',{timeZone:ZONE,year:'numeric',month:'2-digit',day:'2-digit'});
  const day=at=>dayFormat.format(at);
  function range(days,now=Date.now()){
    const key=day(now),start=Date.parse(key+'T00:00:00+08:00')-(days-1)*DAY;
    return {start,end:now,days};
  }
  function between(start,end,now=Date.now()){
    if(!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(start)||!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(end))throw Error('dateInvalid');
    const a=Date.parse(start+'T00:00:00+08:00'),b=Date.parse(end+'T00:00:00+08:00');
    if(!Number.isFinite(a)||!Number.isFinite(b)||day(a)!==start||day(b)!==end||a>b||b>now)throw Error('dateInvalid');
    const days=Math.round((b-a)/DAY)+1;if(days>3660)throw Error('dateTooLong');
    return {start:a,end:Math.min(now,b+DAY-1),days};
  }
  // The comparison window: the same number of days immediately before the period.
  function previous(period){return {start:period.start-period.days*DAY,end:period.start-1,days:period.days};}
  function report(games,lobbies,period,now=Date.now()){
    // Games and lobbies hosted from the owner's marked browser are excluded from every figure.
    const inGames=Object.values(games).filter(g=>g.started>=period.start&&g.started<=period.end),gs=inGames.filter(g=>g.internal!==true);
    const ls=Object.values(lobbies).filter(l=>l.created>=period.start&&l.created<=period.end&&l.internal!==true);
    const done=gs.filter(g=>g.status==='end'),durations=done.filter(g=>g.ended>=g.started&&g.started>0&&g.ended>0).map(g=>(g.ended-g.started)/60000).sort((a,b)=>a-b);
    const median=durations.length?(durations[Math.floor((durations.length-1)/2)]+durations[Math.floor(durations.length/2)])/2:null;
    const waiting=ls.filter(l=>l.started>=l.created&&l.started>0).map(l=>(l.started-l.created)/60000).sort((a,b)=>a-b);
    const distribution={},modules={},hours=Array(24).fill(0),versions=Object.create(null);
    for(const g of gs){
      distribution[g.players]=(distribution[g.players]||0)+1;
      const hour=Number(new Intl.DateTimeFormat('en-GB',{timeZone:ZONE,hour:'2-digit',hour12:false}).format(g.started));hours[hour]++;
      versions[g.version||'unknown']=(versions[g.version||'unknown']||0)+1;
      for(const name of new Set((g.modules||'').split(',').filter(name=>moduleNames.has(name)))){
        const item=modules[name]||{games:0,done:0,good:0};item.games++;if(g.status==='end'){item.done++;if(g.winner==='good')item.good++;}modules[name]=item;
      }
    }
    const days=Array.from({length:period.days},(_,i)=>({day:day(period.start+i*DAY),starts:0,ends:0}));
    for(const g of gs){const row=days.find(d=>d.day===day(g.started));if(row){row.starts++;if(g.status==='end')row.ends++;}}
    // Rematch denominator: ended games in this cohort, linked by an observed successor lobby.
    const followed=new Set(Object.values(lobbies).filter(l=>l.previousGid).map(l=>l.code+'_'+l.previousGid));
    // Games whose lobby was never observed (recovered snapshots, legacy clients) sit outside the funnel.
    const lobbyGames=new Set(Object.values(lobbies).filter(l=>l.gid).map(l=>l.code+'_'+l.gid));
    return {games:gs,lobbies:ls,started:gs.length,done:done.length,median,waitMedian:waiting.length?(waiting[Math.floor((waiting.length-1)/2)]+waiting[Math.floor(waiting.length/2)])/2:null,
      good:done.filter(g=>g.winner==='good').length,completion:gs.length?done.length/gs.length:null,
      rematches:done.filter(g=>followed.has(g.code+'_'+g.gid)).length,
      funnel:[ls.length,ls.filter(l=>l.readyAt>0).length,ls.filter(l=>l.started>0).length,ls.filter(l=>l.ended>0).length],
      own:inGames.length-gs.length,
      // Lobbies quiet for 30 minutes without a start, grouped by their peak seated count (5 = five or more).
      unfilled:ls.filter(l=>!(l.started>0)&&(l.updatedAt||l.created)<now-1800000).reduce((bag,l)=>{const k=Math.max(1,Math.min(5,Number(l.peak)||1));bag[k]=(bag[k]||0)+1;return bag;},{}),
      // Unfinished games without progress for two hours, grouped by their last recorded public phase.
      stalled:gs.filter(g=>g.status!=='end'&&(g.progressedAt||g.started)<now-7200000).reduce((bag,g)=>{const k=g.phase||'unknown';bag[k]=(bag[k]||0)+1;return bag;},{}),
      unlinked:gs.filter(g=>!lobbyGames.has(g.code+'_'+g.gid)).length,recovered:gs.filter(g=>g.version==='0').length,untimed:done.length-durations.length,
      distribution,modules,hours,versions,days};
  }
  function traffic(records,period){
    const rows=Object.values(records).filter(r=>r.day>=day(period.start)&&r.day<=day(period.end));
    const sessions=new Map(),pages={},clicks={},events={},sources={},screens={},languages={},countries={};
    const days=Array.from({length:period.days},(_,i)=>({day:day(period.start+i*DAY),views:0,clicks:0}));
    let views=0,totalClicks=0;const browserDays=new Map();
    for(const r of rows){
      if(!browserDays.has(r.uid))browserDays.set(r.uid,new Set());browserDays.get(r.uid).add(r.day);
      const id=r.uid+'_'+r.sid,s=sessions.get(id)||{firstAt:Infinity,home:0,created:0,clicks:0};
      if(r.firstAt<s.firstAt)Object.assign(s,{firstAt:r.firstAt,source:r.source,screen:r.screen,language:r.language});
      const code=normalize(r.country);if(code!=='ZZ'&&(!s.countryAt||r.firstAt<s.countryAt)){s.country=code;s.countryAt=r.firstAt;}
      s.views=(s.views||0)+Object.values(r.views||{}).reduce((sum,n)=>sum+n,0);
      const d=days.find(d=>d.day===r.day);
      for(const [name,n]of Object.entries(r.views||{})){const item=pages[name]||(pages[name]={count:0,sessions:new Set()});item.count+=n;if(n>0)item.sessions.add(id);views+=n;if(d)d.views+=n;}
      for(const [name,n]of Object.entries(r.clicks||{})){const item=clicks[name]||(clicks[name]={count:0,sessions:new Set()});item.count+=n;if(n>0)item.sessions.add(id);totalClicks+=n;s.clicks+=n;if(d)d.clicks+=n;}
      for(const [name,n]of Object.entries(r.events||{}))events[name]=(events[name]||0)+n;
      s.home+=r.views?.home||0;s.created+=r.events?.room_created||0;sessions.set(id,s);
    }
    for(const s of sessions.values())for(const [bag,key]of [[sources,s.source],[screens,s.screen],[languages,s.language]])bag[key||'unknown']=(bag[key||'unknown']||0)+1;
    // Sessions per first-touch source that went on to create a room (same session only).
    const sourceRooms={};for(const s of sessions.values())if(s.created>0)sourceRooms[s.source||'unknown']=(sourceRooms[s.source||'unknown']||0)+1;
    for(const s of sessions.values()){const code=normalize(s.country),group=countries[code]||(countries[code]={sessions:0,views:0,clicks:0});group.sessions++;group.views+=s.views||0;group.clicks+=s.clicks||0;}
    const home=[...sessions.values()].filter(s=>s.home>0);
    return {views,clicks:totalClicks,sessions:sessions.size,browsers:browserDays.size,returning:[...browserDays.values()].filter(d=>d.size>1).length,engaged:[...sessions.values()].filter(s=>s.clicks>0).length,homeSessions:home.length,createdSessions:home.filter(s=>s.created>0).length,
      pages:Object.entries(pages).filter(([,r])=>r.count>0).map(([name,r])=>({name,count:r.count,sessions:r.sessions.size})).sort((a,b)=>b.count-a.count),
      buttons:Object.entries(clicks).filter(([,r])=>r.count>0).map(([name,r])=>({name,count:r.count,sessions:r.sessions.size})).sort((a,b)=>b.count-a.count),events,sources,sourceRooms,screens,languages,countries,days};
  }
  function normalize(value){return window.AvalonCountries?window.AvalonCountries.normalize(value):'ZZ';}
  function audience(people,expected=0,ids=null){
    const rows=ids?[...ids].map(uid=>people?.[uid]||{country:'ZZ'}):Object.values(people||{}),counts={};
    for(const row of rows){const country=normalize(row.country);counts[country]=(counts[country]||0)+1;}
    if(expected>rows.length)counts.ZZ=(counts.ZZ||0)+expected-rows.length;
    const total=Math.max(expected,rows.length),known=Object.entries(counts).filter(([code])=>code!=='ZZ').reduce((sum,[,n])=>sum+n,0);
    return {counts,total,known,reported:rows.length};
  }
  function origins(games,participants){
    const counts={};let total=0,known=0,reported=0;
    const byGame=new Map();for(const p of Object.values(participants||{})){const key=p.code+'_'+p.gid,rows=byGame.get(key)||{};if(!rows[p.uid]||rows[p.uid].updatedAt<p.updatedAt)rows[p.uid]=p;byGame.set(key,rows);}
    for(const g of games){const row=audience(byGame.get(g.code+'_'+g.gid),Number(g.players)||0);total+=row.total;known+=row.known;reported+=row.reported;for(const [code,n]of Object.entries(row.counts))counts[code]=(counts[code]||0)+n;}
    return {counts,total,known,reported};
  }
  // Unhandled public-page errors, summed by version, kind and screen size.
  function errors(records,period){
    const rows=Object.values(records||{}).filter(r=>r.day>=day(period.start)&&r.day<=day(period.end)),groups={};let total=0;
    for(const r of rows){const key=r.version+'|'+r.kind+'|'+r.screen,n=Number(r.count)||0,g=groups[key]||(groups[key]={version:r.version,kind:r.kind,screen:r.screen,count:0,last:0});g.count+=n;g.last=Math.max(g.last,r.updatedAt||0);total+=n;}
    return {total,groups:Object.values(groups).sort((a,b)=>b.count-a.count)};
  }
  return {day,range,between,previous,report,traffic,errors,audience,origins};
})();
