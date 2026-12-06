/* Bounded host telemetry. Published summaries omit names, player IDs, private actions and keys. */
window.AvalonMonitor = (() => {
  const VERSION='117', phases=['lobby','loyalty','propose','vote','quest','excalibur','lady','recruit','assassin','end'];
  const modules=['merlin','percival','morgana','mordred','oberon','lancelot','lancelotSwitch','lunatic','brute','revealer','cleric','trickster','troublemaker','untrustworthy','lady','excalibur'];
  let pending=null,timer=null,busy=false,retryAt=0;
  const milestones=[],sent=new Map(),healthPending=new Map(),playersSent=new Map(),ownership=new Map(),outbox=new Map();
  const valid=code=>/^[A-Z0-9]{4,8}$/.test(code||'');
  const storageKey='lwav.monitor.outbox';
  let restored=[];try{const saved=JSON.parse(sessionStorage.getItem(storageKey)||'[]');if(Array.isArray(saved))restored=saved.slice(-40);}catch{}
  function persist(){try{sessionStorage.setItem(storageKey,JSON.stringify([...restored,...[...outbox.values()].map(({pid,value,at,id})=>({pid,value,at,id}))].slice(-40)));}catch{}}
  function remember(work){outbox.set(work.id,work);while(outbox.size>40)outbox.delete(outbox.keys().next().value);persist();}
  function restore(db,code,pid){
    const remaining=[];
    for(const item of restored){
      if(!item||!item.value||!Number.isFinite(item.at)||Date.now()-item.at>86400000||item.at>Date.now())continue;
      if(item.value.code!==code){remaining.push(item);continue;}
      if(item.pid!==pid||ownership.get(code)!==pid||item.value.expires<=Date.now())continue;
      const v=item.value;
      if(!valid(code)||!['lobby','play','end'].includes(v.status)||!Number.isInteger(v.players)||v.players<0||v.players>10)continue;
      // Rebuild through the public-field allowlist; never restore a raw room snapshot.
      const settings=Object.fromEntries(String(v.modules||'').split(',').map(k=>[k,true]));
      const seats=Object.fromEntries(Array.from({length:v.players},(_,i)=>[i,{}]));
      const quests=/^[SF]{1,5}$/.test(v.results||'')?[...v.results].map((r,i)=>({r,fails:Number(String(v.fails||'')[i])||0})):[];
      const value=summary(code,{game:{j:JSON.stringify({...v,n:v.players,q:v.quest,att:v.attempt,settings,quests})},seats});
      if(!value)continue;
      const work={db,code,pid,value,at:item.at,id:code+':'+JSON.stringify(value)};
      if(!outbox.has(work.id)){outbox.set(work.id,work);milestones.push(work);}
    }
    restored=remaining;
  }
  // Rooms hosted from the owner's marked browser (?internal=on) are flagged so the dashboard can leave them out.
  function internalHost(){try{return localStorage.getItem('lwav.internal')==='1';}catch{return false;}}
  // Resolved quests in order: 'S'/'F' per quest and the public fail-card count (0–9) per quest.
  // Stops at the first unresolved quest; team members and every other quest detail stay out.
  function questResults(g){
    let results='',fails='';
    for(const x of (Array.isArray(g.quests)?g.quests:[]).slice(0,5)){if(x?.r!=='S'&&x?.r!=='F')break;results+=x.r;fails+=String(Math.max(0,Math.min(9,Math.trunc(Number(x.fails))||0)));}
    return results?{results,fails}:{};
  }
  function summary(code,room){
    let g;try{g=JSON.parse(room.game.j);}catch{return null;}
    if(!valid(code)||!['lobby','play','end'].includes(g.status))return null;
    const lobbyStarted=Number(g.lobbyStarted||g.created)||Date.now();
    return {code,status:g.status,phase:phases.includes(g.phase)?g.phase:'lobby',gid:/^[A-Z0-9]{8}$/.test(g.gid||'')?g.gid:'',
      players:Math.max(0,Math.min(10,g.status==='lobby'?Object.keys(room.seats||{}).length:Number(g.n)||0)),
      created:Number(g.created)||Date.now(),lobbyStarted,previousGid:/^[A-Z0-9]{8}$/.test(g.previousGid||'')?g.previousGid:'',
      started:Number(g.started)||0,ended:Number(g.ended)||0,expires:Number(g.expires)||Date.now(),
      step:String(g.step||'lobby').replace(/[^A-Za-z0-9:_-]/g,'').slice(0,128),winner:['good','evil'].includes(g.winner)?g.winner:'',
      modules:modules.filter(k=>g.settings?.[k]).join(','),version:VERSION,quest:Math.max(0,Math.min(4,Number(g.q)||0)),attempt:Math.max(0,Math.min(5,Number(g.att)||0)),...questResults(g),...(internalHost()?{internal:true}:{})};
  }
  function schedule(){if((pending||milestones.length||healthPending.size)&&!timer&&!busy)timer=setTimeout(flush,Math.max(1000,retryAt-Date.now()));}
  const diagnosticKeys=['foreground','background','unknown','returnedVisible','foregroundLong','totalSeconds','maxSeconds'];
  const bounded=(n,max=1000000)=>Math.max(0,Math.min(max,Math.trunc(Number(n))||0));
  function mergeDiagnostics(old,item){
    return Object.fromEntries(diagnosticKeys.map(k=>[k,k==='maxSeconds'?Math.max(bounded(old?.[k],1000000000),item[k]||0):
      bounded(bounded(old?.[k],k==='totalSeconds'?1000000000:1000000)+(item[k]||0),k==='totalSeconds'?1000000000:1000000)]));
  }
  async function writeHealth(){
    for(const [code,item] of [...healthPending]){
      healthPending.delete(code);
      try{await item.db.ref('monitor/health/'+code).transaction(old=>({code,version:VERSION,updatedAt:firebase.database.ServerValue.TIMESTAMP,
        read:Math.min(1000000,(old?.read||0)+item.read),write:Math.min(1000000,(old?.write||0)+item.write),reconnect:Math.min(1000000,(old?.reconnect||0)+item.reconnect),
        ...((old?.diagnostics||item.diagnostics)?{diagnostics:mergeDiagnostics(old?.diagnostics,item.diagnostics||{})}:{})}));}catch{}
    }
  }
  async function flush(){
    timer=null;if(busy)return;busy=true;
    const work=milestones.shift()||pending;if(work===pending)pending=null;
    try{
      if(work){
        const {db,code,pid,value:v}=work;
        if(v&&ownership.get(code)===pid&&sent.get(code)!==JSON.stringify(v)){
          const stamp=firebase.database.ServerValue.TIMESTAMP;
          await db.ref('monitor/rooms/'+code).transaction(old=>({...v,updatedAt:stamp,progressedAt:old?.step===v.step?old.progressedAt:stamp}));
          await db.ref('monitor/lobbies/'+code+'_'+v.lobbyStarted).transaction(old=>({code,created:v.lobbyStarted,updatedAt:stamp,
            readyAt:old?.readyAt||(v.players>=5?(v.started||stamp):0),started:old?.started||v.started,ended:old?.ended||v.ended,
            gid:v.gid||old?.gid||'',previousGid:v.previousGid||old?.previousGid||'',peak:Math.max(old?.peak||0,v.players),...(v.internal?{internal:true}:{})}));
          if(v.gid&&v.started){
            await db.ref('monitor/games/'+code+'_'+v.gid).transaction(old=>{
              // Keep the latest public phase so unfinished games show where they stopped.
              if(old?.status==='end'||(old?.status===v.status&&old?.phase===v.phase))return;
              // A finished game always gets an end time so durations can be measured.
              const ended=v.status==='end'&&!(v.ended>0&&v.ended>=v.started)?stamp:v.ended;
              return {...v,ended,updatedAt:stamp,progressedAt:stamp};
            });
            const step=v.step.replace(/[^A-Za-z0-9_-]/g,'-')||v.phase;
            await db.ref('monitor/timeline/'+code+'/'+v.gid+'/'+step).transaction(old=>old?undefined:{phase:v.phase,at:stamp,quest:v.quest,attempt:v.attempt});
          }
          sent.set(code,JSON.stringify(v));if(sent.size>20)sent.delete(sent.keys().next().value);
        }
      }
      if(work){outbox.delete(work.id);persist();}
      await writeHealth();retryAt=0;
    }catch{
      retryAt=Date.now()+60000;
      if(work&&ownership.get(work.code)===work.pid&&(work.failures||0)<3)milestones.unshift({...work,failures:(work.failures||0)+1});
    }
    finally{busy=false;schedule();}
  }
  async function player(db,code,room,pid){
    const region=window.AvalonRegion;
    if(!region?.allowed()||!pid||!valid(code)||!room.seats?.[pid])return;
    let g;try{g=JSON.parse(room.game.j);}catch{return;}
    if(g.status!=='lobby'&&!(g.order||[]).includes(pid))return;
    const gid=/^[A-Z0-9]{8}$/.test(g.gid||'')?g.gid:'',scope=gid||'lobby-'+(g.lobbyStarted||g.created);
    const country=await region.get(),key=code+'_'+scope+'_'+pid;
    if(playersSent.get(key)===country)return;
    playersSent.set(key,country);if(playersSent.size>30)playersSent.delete(playersSent.keys().next().value);
    try{
      const stamp=firebase.database.ServerValue.TIMESTAMP;
      await db.ref('monitor/audience/'+code+'/'+scope+'/'+pid).set({country,updatedAt:stamp});
      if(gid&&g.started)await db.ref('monitor/participants/'+code+'_'+gid+'_'+pid).transaction(old=>({code,gid,uid:pid,started:g.started,country:old?.country&&old.country!=='ZZ'?old.country:country,updatedAt:stamp}));
    }catch{playersSent.delete(key);}
  }
  function observe(db,code,room,pid){
    ownership.set(code,room.game?.host);if(ownership.size>20)ownership.delete(ownership.keys().next().value);
    if(room.game?.host!==pid){
      restored=restored.filter(item=>item?.value?.code!==code);
      for(let i=milestones.length-1;i>=0;i--)if(milestones[i].code===code)milestones.splice(i,1);
      if(pending?.code===code)pending=null;
      for(const [id,item]of outbox)if(item.code===code)outbox.delete(id);persist();
    }
    player(db,code,room,pid).catch(()=>{});
    if(!pid||room.game?.host!==pid)return;
    const v=summary(code,room);if(!v)return;
    restore(db,code,pid);
    const work={db,code,pid,value:v,at:Date.now(),id:code+':'+JSON.stringify(v)};
    remember(work);
    // Preserve creation, readiness, game start/end even during rapid phase changes.
    const key=code+':'+v.lobbyStarted+':'+(v.status==='lobby'?(v.players>=5?'ready':'created'):v.status+':'+v.gid+':'+v.step);
    if(!sent.has(key)&&!milestones.some(x=>x.key===key)){
      milestones.push({...work,key});sent.set(key,true);
      if(sent.size>100)sent.delete(sent.keys().next().value);
    }
    pending=work;schedule();
  }
  function health(db,code,g,pid,kind,detail){
    if(!db||!valid(code)||!g||g.host!==pid||!['read','write','reconnect'].includes(kind))return;
    const batch=healthPending.get(code)||{db,read:0,write:0,reconnect:0};batch[kind]++;
    if(kind==='reconnect' && detail && ['foreground','background','unknown'].includes(detail.state) && Number.isFinite(detail.seconds)){
      const d=batch.diagnostics||(batch.diagnostics=Object.fromEntries(diagnosticKeys.map(k=>[k,0]))),seconds=bounded(detail.seconds,1000000000);
      d[detail.state]++;if(detail.returnedVisible===true)d.returnedVisible++;
      if(detail.state==='foreground' && seconds>=10)d.foregroundLong++;
      d.totalSeconds=Math.min(1000000000,d.totalSeconds+seconds);d.maxSeconds=Math.max(d.maxSeconds,seconds);
    }
    healthPending.set(code,batch);schedule();
  }
  if(window.addEventListener){
    window.addEventListener('online',()=>{
      retryAt=0;
      for(const work of outbox.values())if(ownership.get(work.code)===work.pid&&!milestones.some(x=>x.id===work.id))milestones.push({...work,failures:0});
      schedule();
    });
    window.addEventListener('pagehide',persist);
  }
  return {observe,summary,health,player};
})();
