/* Pure reporting calculations, shared by the dashboard and offline tests. */
window.AvalonAdminModel = (() => {
  const HOME='Asia/Kuala_Lumpur',DAY=86400000;
  const moduleNames=new Set(['merlin','percival','morgana','mordred','oberon','lancelot','lancelotSwitch','lunatic','brute','revealer','cleric','trickster','troublemaker','untrustworthy','lady','excalibur']);
  // Reporting days follow one IANA time zone: Malaysia by default, or the viewer's own.
  let ZONE=HOME,dayFormat,hourFormat,partFormat;
  function setZone(zone){
    try{new Intl.DateTimeFormat('en-US',{timeZone:zone}).format(0);}catch{zone=HOME;}
    ZONE=zone||HOME;
    dayFormat=new Intl.DateTimeFormat('en-CA',{timeZone:ZONE,year:'numeric',month:'2-digit',day:'2-digit'});
    hourFormat=new Intl.DateTimeFormat('en-GB',{timeZone:ZONE,hour:'2-digit',hourCycle:'h23'});
    partFormat=new Intl.DateTimeFormat('en-US',{timeZone:ZONE,hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit'});
    return ZONE;
  }
  setZone(HOME);
  const day=at=>dayFormat.format(at);
  // Milliseconds the zone is ahead of UTC at a moment (daylight saving included).
  function offset(at){const p=Object.fromEntries(partFormat.formatToParts(at).map(x=>[x.type,x.value]));return Date.UTC(+p.year,+p.month-1,+p.day,+p.hour%24,+p.minute,+p.second)-Math.floor(at/1000)*1000;}
  const shift=(key,n)=>{const [y,m,d]=key.split('-').map(Number);return new Date(Date.UTC(y,m-1,d+n)).toISOString().slice(0,10);};
  function startOf(key){const [y,m,d]=key.split('-').map(Number),guess=Date.UTC(y,m-1,d);return guess-offset(guess-offset(guess));}
  const keys=period=>Array.from({length:period.days},(_,i)=>shift(day(period.start),i));
  function range(days,now=Date.now()){return {start:startOf(shift(day(now),-(days-1))),end:now,days};}
  function between(start,end,now=Date.now()){
    if(!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(start)||!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(end))throw Error('dateInvalid');
    const a=startOf(start),b=startOf(end);
    if(!Number.isFinite(a)||!Number.isFinite(b)||day(a)!==start||day(b)!==end||a>b||b>now)throw Error('dateInvalid');
    const days=Math.round((Date.parse(end)-Date.parse(start))/DAY)+1;if(days>3660)throw Error('dateTooLong');
    return {start:a,end:Math.min(now,startOf(shift(end,1))-1),days};
  }
  // The comparison window: the same number of days immediately before the period.
  function previous(period){return {start:startOf(shift(day(period.start),-period.days)),end:period.start-1,days:period.days};}
  // "UTC+8", "UTC-4:30": the zone's current offset, for labels.
  function utcLabel(at=Date.now()){const m=Math.round(offset(at)/60000),h=Math.trunc(Math.abs(m)/60),r=Math.abs(m)%60;return 'UTC'+(m<0?'-':'+')+h+(r?':'+String(r).padStart(2,'0'):'');}
  const middle=list=>{if(!list.length)return null;const s=[...list].sort((a,b)=>a-b);return (s[Math.floor((s.length-1)/2)]+s[Math.floor(s.length/2)])/2;};
  // Linear-interpolated quantile (q from 0 to 1) of a list of numbers.
  const quantile=(list,q)=>{if(!list.length)return null;const s=[...list].sort((a,b)=>a-b),i=(s.length-1)*q,lo=Math.floor(i),hi=Math.ceil(i);return s[lo]+(s[hi]-s[lo])*(i-lo);};
  const quantiles=list=>({p50:quantile(list,.5),p75:quantile(list,.75),p90:quantile(list,.9),n:list.length});
  const timed=g=>g.started>0&&g.ended>0&&g.ended>=g.started;
  const order=[...moduleNames];
  // One rule set per game, in a stable order, so identical set-ups group together.
  const combo=g=>[...new Set((g.modules||'').split(',').filter(name=>moduleNames.has(name)))].sort((a,b)=>order.indexOf(a)-order.indexOf(b)).join(',');
  // The full line-up a game was dealt, mirroring buildRoles in app.js: chosen roles first,
  // then plain Loyal Servants and Minions fill the remaining seats.
  const EVIL_N={5:2,6:2,7:3,8:3,9:3,10:4};
  function lineup(g){
    const n=Number(g.players)||0,on=new Set((g.modules||'').split(',').filter(name=>moduleNames.has(name)));
    if(!EVIL_N[n]||typeof g.modules!=='string')return null;
    const good=[],evil=[];
    if(on.has('merlin')){good.push('merlin');evil.push('assassin');}
    if(on.has('percival'))good.push('percival');
    for(const r of ['morgana','mordred','oberon'])if(on.has(r))evil.push(r);
    if(on.has('lancelot')){good.push('lancelotGood');evil.push('lancelotEvil');}
    for(const r of ['lunatic','brute','revealer'])if(on.has(r))evil.push(r);
    if(on.has('cleric'))good.push('cleric');
    if(on.has('trickster'))evil.push('trickster');
    for(const r of ['troublemaker','untrustworthy'])if(on.has(r))good.push(r);
    const ev=EVIL_N[n],gd=n-ev;
    return {players:n,good,evil,servants:Math.max(0,gd-good.length),minions:Math.max(0,ev-evil.length),goodCount:gd,evilCount:ev,
      extras:['lancelotSwitch','lady','excalibur'].filter(name=>on.has(name))};
  }
  // Latest participant record per game and anonymous player.
  function seatsByGame(participants){
    const map=new Map();
    for(const p of Object.values(participants||{})){if(!p?.uid)continue;const key=p.code+'_'+p.gid,rows=map.get(key)||new Map(),old=rows.get(p.uid);if(!old||(old.updatedAt||0)<(p.updatedAt||0))rows.set(p.uid,p);map.set(key,rows);}
    return map;
  }
  // A table is one room's run of games: the same room code and room creation time.
  // Rematches stay in the same room, so they belong to the same table.
  function tables(games,participants={}){
    const seats=seatsByGame(participants),groups=new Map();
    for(const g of games){const key=g.code+'_'+(g.created||0),row=groups.get(key)||{key,code:g.code,created:g.created||0,games:[]};row.games.push(g);groups.set(key,row);}
    return [...groups.values()].map(row=>{
      const list=row.games.sort((a,b)=>a.started-b.started),done=list.filter(g=>g.status==='end'),durations=list.filter(timed).map(g=>(g.ended-g.started)/60000);
      const people=new Map();for(const g of list)for(const [uid,p]of seats.get(g.code+'_'+g.gid)||[])if(!people.has(uid)||normalize(people.get(uid))==='ZZ')people.set(uid,p.country);
      const players=Math.max(0,...list.map(g=>Number(g.players)||0)),countries={};
      for(const c of people.values()){const k=normalize(c);countries[k]=(countries[k]||0)+1;}
      if(players>people.size)countries.ZZ=(countries.ZZ||0)+players-people.size;
      const gaps=[];for(let i=1;i<list.length;i++){const a=list[i-1],b=list[i];if(timed(a)&&b.started>=a.ended)gaps.push((b.started-a.ended)/60000);}
      const play=durations.reduce((a,b)=>a+b,0);
      return {...row,games:list,first:list[0].started,last:Math.max(...list.map(g=>timed(g)?g.ended:(g.progressedAt||g.started))),players,people:Math.max(players,people.size),known:people.size,uids:[...people.keys()],countries,
        done:done.length,good:done.filter(g=>g.winner==='good').length,evil:done.filter(g=>g.winner==='evil').length,play,avg:durations.length?play/durations.length:null,timed:durations.length,
        gaps,gapMedian:middle(gaps),recovered:list.some(g=>g.version==='0'),seats:list.reduce((n,g)=>n+(Number(g.players)||0),0),combos:[...new Set(list.map(combo))]};
    }).sort((a,b)=>b.first-a.first);
  }
  // Each room counts once, however many lobbies its rematches opened.
  function roomFunnel(lobbies){
    const rooms=new Map();
    for(const l of lobbies){const r=rooms.get(l.code)||{peak:0,ready:false,starts:0,ended:false};r.peak=Math.max(r.peak,Number(l.peak)||(l.readyAt>0?5:1));r.ready=r.ready||l.readyAt>0;if(l.started>0)r.starts++;r.ended=r.ended||l.ended>0;rooms.set(l.code,r);}
    const all=[...rooms.values()];
    return [all.length,all.filter(r=>r.peak>=2||r.ready||r.starts).length,all.filter(r=>r.peak>=5||r.ready||r.starts).length,all.filter(r=>r.starts>0).length,all.filter(r=>r.ended).length,all.filter(r=>r.starts>=2).length];
  }
  function report(games,lobbies,period,now=Date.now(),participants={}){
    // Games and lobbies hosted from the owner's marked browser are excluded from every figure.
    const inGames=Object.values(games).filter(g=>g.started>=period.start&&g.started<=period.end),gs=inGames.filter(g=>g.internal!==true);
    const ls=Object.values(lobbies).filter(l=>l.created>=period.start&&l.created<=period.end&&l.internal!==true);
    const done=gs.filter(g=>g.status==='end'),durations=done.filter(g=>g.ended>=g.started&&g.started>0&&g.ended>0).map(g=>(g.ended-g.started)/60000).sort((a,b)=>a-b);
    const median=durations.length?(durations[Math.floor((durations.length-1)/2)]+durations[Math.floor(durations.length/2)])/2:null;
    const waiting=ls.filter(l=>l.started>=l.created&&l.started>0).map(l=>(l.started-l.created)/60000).sort((a,b)=>a-b);
    const distribution={},modules={},hours=Array(24).fill(0),versions=Object.create(null);
    for(const g of gs){
      distribution[g.players]=(distribution[g.players]||0)+1;
      const hour=Number(hourFormat.format(g.started))%24;hours[hour]++;
      versions[g.version||'unknown']=(versions[g.version||'unknown']||0)+1;
      for(const name of new Set((g.modules||'').split(',').filter(name=>moduleNames.has(name)))){
        const item=modules[name]||{games:0,done:0,good:0};item.games++;if(g.status==='end'){item.done++;if(g.winner==='good')item.good++;}modules[name]=item;
      }
    }
    const days=keys(period).map(key=>({day:key,starts:0,ends:0,tables:0,seats:0}));
    for(const g of gs){const row=days.find(d=>d.day===day(g.started));if(row){row.starts++;row.seats+=Number(g.players)||0;if(g.status==='end')row.ends++;}}
    const runs=tables(gs,participants),played=runs.filter(r=>r.done>0);
    for(const r of played){const row=days.find(d=>d.day===day(r.first));if(row)row.tables++;}
    // Distinct reported players, plus seats nobody reported (each table's shortfall counts once).
    const ids=new Set(runs.flatMap(r=>r.uids)),unreported=runs.reduce((n,r)=>n+r.people-r.known,0);
    const combos={};for(const g of gs){const key=combo(g)||'none',item=combos[key]||(combos[key]={games:0,done:0,good:0});item.games++;if(g.status==='end'){item.done++;if(g.winner==='good')item.good++;}}
    // Rematch denominator: ended games in this cohort, linked by an observed successor lobby.
    const followed=new Set(Object.values(lobbies).filter(l=>l.previousGid).map(l=>l.code+'_'+l.previousGid));
    // Games whose lobby was never observed (recovered snapshots, legacy clients) sit outside the funnel.
    const lobbyGames=new Set(Object.values(lobbies).filter(l=>l.gid).map(l=>l.code+'_'+l.gid));
    // First lobbies only: a rematch lobby is already full, so it would hide how long a new room waits.
    const fresh=ls.filter(l=>!l.previousGid),readyWaits=fresh.filter(l=>l.readyAt>=l.created&&l.readyAt>0).map(l=>(l.readyAt-l.created)/60000),startWaits=fresh.filter(l=>l.started>=l.created&&l.started>0).map(l=>(l.started-l.created)/60000);
    // Quest outcomes from games that reported them: per quest, how many were played, failed and the fail cards.
    const resulted=gs.filter(g=>typeof g.results==='string'&&/^[SF]{1,5}$/.test(g.results));
    const questStats=[0,1,2,3,4].map(i=>{const rows=resulted.filter(g=>g.results.length>i),failed=rows.filter(g=>g.results[i]==='F');return {played:rows.length,failed:failed.length,cards:failed.reduce((n,g)=>n+(Number(String(g.fails||'')[i])||0),0)};});
    return {questStats,waits:{ready:quantiles(readyWaits),start:quantiles(startWaits)},games:gs,lobbies:ls,started:gs.length,done:done.length,median,waitMedian:waiting.length?(waiting[Math.floor((waiting.length-1)/2)]+waiting[Math.floor(waiting.length/2)])/2:null,
      good:done.filter(g=>g.winner==='good').length,completion:gs.length?done.length/gs.length:null,
      rematches:done.filter(g=>followed.has(g.code+'_'+g.gid)).length,
      funnel:[ls.length,ls.filter(l=>l.readyAt>0).length,ls.filter(l=>l.started>0).length,ls.filter(l=>l.ended>0).length],
      tables:runs,played:played.length,perTable:played.length?played.reduce((n,r)=>n+r.done,0)/played.length:null,mostGames:Math.max(0,...played.map(r=>r.done)),
      people:ids.size+unreported,knownPeople:ids.size,seats:gs.reduce((n,g)=>n+(Number(g.players)||0),0),rooms:roomFunnel(ls),combos,
      own:inGames.length-gs.length,
      // Lobbies quiet for 30 minutes without a start, grouped by their peak seated count (5 = five or more).
      unfilled:ls.filter(l=>!(l.started>0)&&(l.updatedAt||l.created)<now-1800000).reduce((bag,l)=>{const k=Math.max(1,Math.min(5,Number(l.peak)||1));bag[k]=(bag[k]||0)+1;return bag;},{}),
      // Unfinished games without progress for two hours, grouped by their last recorded public phase.
      stalled:gs.filter(g=>g.status!=='end'&&(g.progressedAt||g.started)<now-7200000).reduce((bag,g)=>{const k=g.phase||'unknown';bag[k]=(bag[k]||0)+1;return bag;},{}),
      unlinked:gs.filter(g=>!lobbyGames.has(g.code+'_'+g.gid)).length,recovered:gs.filter(g=>g.version==='0').length,untimed:done.length-durations.length,
      distribution,modules,hours,versions,days};
  }
  // Visit records are stored per Malaysia day; in another zone each one moves to the day of its first activity.
  const visitDay=r=>ZONE===HOME||!(r.firstAt>0)?r.day:day(r.firstAt);
  function traffic(records,period){
    const rows=Object.values(records).map(r=>visitDay(r)===r.day?r:{...r,day:visitDay(r)}).filter(r=>r.day>=day(period.start)&&r.day<=day(period.end));
    const sessions=new Map(),pages={},clicks={},events={},sources={},screens={},languages={},countries={};
    const days=keys(period).map(key=>({day:key,views:0,clicks:0,sessions:new Set(),seated:new Set()}));
    // Anonymous sign-in can rotate inside one tab; browsers sharing a tab session are one browser.
    const parent=new Map(),find=x=>{if(!parent.has(x))parent.set(x,x);while(parent.get(x)!==x){parent.set(x,parent.get(parent.get(x)));x=parent.get(x);}return x;};
    const owner=new Map();for(const r of rows){find(r.uid);if(r.sid){if(owner.has(r.sid)){const a=find(r.uid),b=find(owner.get(r.sid));if(a!==b)parent.set(a,b);}else owner.set(r.sid,r.uid);}}
    let views=0,totalClicks=0;const browserDays=new Map();
    for(const r of rows){
      const browser=find(r.uid);if(!browserDays.has(browser))browserDays.set(browser,new Set());browserDays.get(browser).add(r.day);
      const id=r.sid?'s:'+r.sid:'u:'+r.uid,s=sessions.get(id)||{firstAt:Infinity,home:0,created:0,joined:0,clicks:0,steps:{}};
      if(r.firstAt<s.firstAt)Object.assign(s,{firstAt:r.firstAt,source:r.source,screen:r.screen,language:r.language});
      const code=normalize(r.country);if(code!=='ZZ'&&(!s.countryAt||r.firstAt<s.countryAt)){s.country=code;s.countryAt=r.firstAt;}
      s.views=(s.views||0)+Object.values(r.views||{}).reduce((sum,n)=>sum+n,0);
      const d=days.find(d=>d.day===r.day);if(d)d.sessions.add(id);
      for(const [name,n]of Object.entries(r.views||{})){const item=pages[name]||(pages[name]={count:0,sessions:new Set()});item.count+=n;if(n>0)item.sessions.add(id);views+=n;if(d)d.views+=n;}
      for(const [name,n]of Object.entries(r.clicks||{})){const item=clicks[name]||(clicks[name]={count:0,sessions:new Set()});item.count+=n;if(n>0)item.sessions.add(id);totalClicks+=n;s.clicks+=n;if(d)d.clicks+=n;if(n>0)s.steps[name]=(s.steps[name]||0)+n;}
      for(const [name,n]of Object.entries(r.events||{})){events[name]=(events[name]||0)+n;if(n>0)s.steps[name]=(s.steps[name]||0)+n;}
      s.home+=r.views?.home||0;s.created+=r.events?.room_created||0;s.joined+=r.events?.room_joined||0;sessions.set(id,s);
      if(d&&((r.events?.room_created||0)+(r.events?.room_joined||0))>0)d.seated.add(id);
    }
    const all=[...sessions.values()];
    for(const s of all)for(const [bag,key]of [[sources,s.source],[screens,s.screen],[languages,s.language]])bag[key||'unknown']=(bag[key||'unknown']||0)+1;
    // Sessions per first-touch source that went on to create or join a room (same session only).
    const sourceRooms={},sourceJoined={};for(const s of all){const key=s.source||'unknown';if(s.created>0)sourceRooms[key]=(sourceRooms[key]||0)+1;if(s.joined>0)sourceJoined[key]=(sourceJoined[key]||0)+1;}
    for(const s of all){const code=normalize(s.country),group=countries[code]||(countries[code]={sessions:0,views:0,clicks:0});group.sessions++;group.views+=s.views||0;group.clicks+=s.clicks||0;}
    const has=(s,name)=>s.steps[name]>0,sourceSeated={},sourceStarted={},sourceCompleted={};
    for(const s of all){const key=s.source||'unknown';if(s.created>0||s.joined>0)sourceSeated[key]=(sourceSeated[key]||0)+1;if(has(s,'game_started'))sourceStarted[key]=(sourceStarted[key]||0)+1;if(has(s,'game_completed'))sourceCompleted[key]=(sourceCompleted[key]||0)+1;}
    // One visit's path from arrival to a second game, each step counted once per session.
    const journey=[all.length,all.filter(s=>has(s,'create_tab')||has(s,'join_tab')||s.created>0||s.joined>0).length,all.filter(s=>s.created>0||s.joined>0).length,all.filter(s=>has(s,'game_started')).length,all.filter(s=>has(s,'game_completed')).length,all.filter(s=>has(s,'rematch')).length];
    const home=all.filter(s=>s.home>0),reach=steps=>steps.map(name=>all.filter(s=>s.steps[name]>0).length);
    return {views,clicks:totalClicks,sessions:sessions.size,browsers:browserDays.size,returning:[...browserDays.values()].filter(d=>d.size>1).length,engaged:all.filter(s=>s.clicks>0).length,homeSessions:home.length,createdSessions:home.filter(s=>s.created>0).length,
      seated:all.filter(s=>s.created>0||s.joined>0).length,
      // Sessions reaching each step; invite arrivals can join without the first two steps.
      createFlow:reach(['create_tab','create_submit','room_created']),joinFlow:reach(['join_tab','join_submit','room_joined']),tutorialFlow:reach(['tutorial_open','tutorial_completed','tutorial_to_room']),
      joinTries:clicks.join_submit?.count||0,joinTried:all.filter(s=>s.steps.join_submit>0).length,joinTriedOk:all.filter(s=>s.steps.join_submit>0&&s.joined>0).length,
      pages:Object.entries(pages).filter(([,r])=>r.count>0).map(([name,r])=>({name,count:r.count,sessions:r.sessions.size})).sort((a,b)=>b.count-a.count),
      buttons:Object.entries(clicks).filter(([,r])=>r.count>0).map(([name,r])=>({name,count:r.count,sessions:r.sessions.size})).sort((a,b)=>b.count-a.count),events,sources,sourceRooms,sourceJoined,sourceSeated,sourceStarted,sourceCompleted,journey,screens,languages,countries,
      days:days.map(d=>({day:d.day,views:d.views,clicks:d.clicks,sessions:d.sessions.size,seated:d.seated.size}))};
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
  // Reported players by anonymous ID across the period and the equally long window before it:
  // new faces, earlier players who came back, and how many new faces played again 1, 3 and 7 days later.
  function players(games,participants,period,now=Date.now()){
    const before=previous(period),allowed=new Set(Object.values(games||{}).filter(g=>g.internal!==true).map(g=>g.code+'_'+g.gid)),seen=new Map();
    for(const p of Object.values(participants||{})){if(!p?.uid||!allowed.has(p.code+'_'+p.gid)||!(p.started>=before.start)||p.started>period.end)continue;const set=seen.get(p.uid)||new Set();set.add(day(p.started));seen.set(p.uid,set);}
    const startKey=day(period.start),today=day(now),endKey=day(period.end),horizon=endKey>=today?shift(today,-1):endKey;
    let current=0,earlier=0,returned=0;const first=new Map();
    for(const [uid,set] of seen){const list=[...set].sort(),old=list[0]<startKey,recent=list.some(d=>d>=startKey);if(old)earlier++;if(recent)current++;if(old&&recent)returned++;if(!old)first.set(uid,list);}
    const cohorts=keys(period).map(key=>{
      const group=[...first.values()].filter(list=>list[0]===key);
      const within=n=>shift(key,n)>horizon?null:group.filter(list=>list.some(d=>d>key&&d<=shift(key,n))).length;
      return {day:key,size:group.length,d1:within(1),d3:within(3),d7:within(7)};
    });
    return {current,newcomers:first.size,earlier,returned,cohorts};
  }
  // Player-seats by connection country and the hour a game started; unreported seats count as unknown.
  function hourCountry(games,participants){
    const seats=seatsByGame(participants),rows={};
    for(const g of games){const hour=Number(hourFormat.format(g.started))%24,list=[...(seats.get(g.code+'_'+g.gid)||new Map()).values()];
      for(const p of list){const k=normalize(p.country);(rows[k]||(rows[k]=Array(24).fill(0)))[hour]++;}
      const missing=(Number(g.players)||0)-list.length;if(missing>0)(rows.ZZ||(rows.ZZ=Array(24).fill(0)))[hour]+=missing;}
    return rows;
  }
  // Keep source locations separate; older counters have no diagnostic information.
  function errors(records,period){
    const rows=Object.values(records||{}).filter(r=>r.day>=day(period.start)&&r.day<=day(period.end)),groups={};let total=0;
    for(const r of rows){const key=r.version+'|'+r.kind+'|'+r.screen+'|'+(r.diagnostic||''),n=Number(r.count)||0,g=groups[key]||(groups[key]={version:r.version,kind:r.kind,screen:r.screen,diagnostic:r.diagnostic||'',count:0,last:0});g.count+=n;g.last=Math.max(g.last,r.updatedAt||0);total+=n;}
    return {total,groups:Object.values(groups).sort((a,b)=>b.count-a.count)};
  }
  // Tables that share reported anonymous players: for each table, the other tables with at
  // least one same browser identity, most shared first, and how many of its players appear
  // elsewhere. Unreported seats never match, so this can only under-count the same people.
  function sharedPlayers(tables){
    const owners=new Map(),result=new Map();
    for(const r of tables||[])for(const uid of new Set(r.uids||[])){const list=owners.get(uid)||[];list.push(r);owners.set(uid,list);}
    for(const r of tables||[]){
      const others=new Map(),seen=new Set();
      for(const uid of new Set(r.uids||[]))for(const o of owners.get(uid)||[])if(o.key!==r.key){seen.add(uid);others.set(o.key,(others.get(o.key)||0)+1);}
      const list=[...others].map(([key,count])=>{const o=tables.find(t=>t.key===key);return {key,code:o.code,first:o.first,count};}).sort((a,b)=>b.count-a.count||a.first-b.first);
      result.set(r.key,{players:seen.size,tables:list});
    }
    return result;
  }
  // Rejected proposals per quest from a game's public phases. A proposal counts as rejected
  // when another one follows on the same quest, or when its vote is the last phase of an
  // ended game before that quest was played: the fifth rejection ends the game.
  function rejections(events,ended=false){
    const rows=Object.values(events||{}).filter(e=>e&&e.at>0).sort((a,b)=>a.at-b.at),quests=new Map();
    for(const e of rows){
      if(e.phase==='end'||e.phase==='assassin')continue;
      const key=Number(e.quest)||0,q=quests.get(key)||{attempts:0,rejected:0,played:false,fifth:false};
      if(e.phase==='propose'||e.phase==='vote')q.attempts=Math.max(q.attempts,Number(e.attempt)||1);
      if(e.phase==='quest'||e.phase==='excalibur')q.played=true;
      quests.set(key,q);
    }
    const done=ended||rows.at(-1)?.phase==='end',last=rows.filter(e=>e.phase!=='end').at(-1);
    for(const [key,q] of quests){
      q.fifth=done&&!q.played&&q.attempts>=5&&last?.phase==='vote'&&(Number(last.quest)||0)===key;
      q.rejected=Math.max(0,q.attempts-1)+(q.fifth?1:0);
    }
    return quests;
  }
  // Spectating always opens the public game site.
  function watchUrl(code,origin){
    const host=new URL(origin).hostname;
    const site=/(^|\.)playavalonnow\.com$/.test(host)?'https://playavalonnow.com':new URL(origin).origin;
    return site+'/?watch=1#'+encodeURIComponent(code);
  }
  return {players,rejections,watchUrl,sharedPlayers,hourCountry,quantile,day,range,between,previous,setZone,zone:()=>ZONE,home:HOME,utcLabel,visitDay,report,traffic,errors,audience,origins,tables,roomFunnel,combo,lineup};
})();
