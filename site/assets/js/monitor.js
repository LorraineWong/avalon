/* Bounded, best-effort host telemetry. No names, player IDs, private actions or keys. */
window.AvalonMonitor = (() => {
  const VERSION='53', phases=['lobby','loyalty','propose','vote','quest','excalibur','lady','recruit','assassin','end'];
  const modules=['merlin','percival','morgana','mordred','oberon','lancelot','lancelotSwitch','lunatic','brute','revealer','cleric','trickster','troublemaker','untrustworthy','lady','excalibur'];
  let pending=null,timer=null,busy=false,retryAt=0;
  const milestones=[],sent=new Map(),healthPending=new Map(),playersSent=new Map(),ownership=new Map();
  const valid=code=>/^[A-Z0-9]{4,8}$/.test(code||'');
  function summary(code,room){
    let g;try{g=JSON.parse(room.game.j);}catch{return null;}
    if(!valid(code)||!['lobby','play','end'].includes(g.status))return null;
    const lobbyStarted=Number(g.lobbyStarted||g.created)||Date.now();
    return {code,status:g.status,phase:phases.includes(g.phase)?g.phase:'lobby',gid:/^[A-Z0-9]{8}$/.test(g.gid||'')?g.gid:'',
      players:Math.max(0,Math.min(10,g.status==='lobby'?Object.keys(room.seats||{}).length:Number(g.n)||0)),
      created:Number(g.created)||Date.now(),lobbyStarted,previousGid:/^[A-Z0-9]{8}$/.test(g.previousGid||'')?g.previousGid:'',
      started:Number(g.started)||0,ended:Number(g.ended)||0,expires:Number(g.expires)||Date.now(),
      step:String(g.step||'lobby').replace(/[^A-Za-z0-9:_-]/g,'').slice(0,128),winner:['good','evil'].includes(g.winner)?g.winner:'',
      modules:modules.filter(k=>g.settings?.[k]).join(','),version:VERSION,quest:Math.max(0,Math.min(4,Number(g.q)||0)),attempt:Math.max(0,Math.min(5,Number(g.att)||0))};
  }
  function schedule(){if((pending||milestones.length||healthPending.size)&&!timer&&!busy)timer=setTimeout(flush,Math.max(1000,retryAt-Date.now()));}
  async function writeHealth(){
    for(const [code,item] of [...healthPending]){
      healthPending.delete(code);
      try{await item.db.ref('monitor/health/'+code).transaction(old=>({code,version:VERSION,updatedAt:firebase.database.ServerValue.TIMESTAMP,
        read:Math.min(1000000,(old?.read||0)+item.read),write:Math.min(1000000,(old?.write||0)+item.write),reconnect:Math.min(1000000,(old?.reconnect||0)+item.reconnect)}));}catch{}
    }
  }
  async function flush(){
    timer=null;if(busy)return;busy=true;
    const work=milestones.shift()||pending;if(work===pending)pending=null;
    try{
      if(work){
        const {db,code,room,pid}=work,v=summary(code,room);
        if(v&&room.game.host===pid&&sent.get(code)!==JSON.stringify(v)){
          const stamp=firebase.database.ServerValue.TIMESTAMP;
          await db.ref('monitor/rooms/'+code).transaction(old=>({...v,updatedAt:stamp,progressedAt:old?.step===v.step?old.progressedAt:stamp}));
          await db.ref('monitor/lobbies/'+code+'_'+v.lobbyStarted).transaction(old=>({code,created:v.lobbyStarted,updatedAt:stamp,
            readyAt:old?.readyAt||(v.players>=5?(v.started||stamp):0),started:old?.started||v.started,ended:old?.ended||v.ended,
            gid:v.gid||old?.gid||'',previousGid:v.previousGid||old?.previousGid||'',peak:Math.max(old?.peak||0,v.players)}));
          if(v.gid&&v.started){
            await db.ref('monitor/games/'+code+'_'+v.gid).transaction(old=>{
              if(old?.status==='end'||old?.status===v.status)return;
              return {...v,updatedAt:stamp,progressedAt:stamp};
            });
            const step=v.step.replace(/[^A-Za-z0-9_-]/g,'-')||v.phase;
            await db.ref('monitor/timeline/'+code+'/'+v.gid+'/'+step).transaction(old=>old?undefined:{phase:v.phase,at:stamp,quest:v.quest,attempt:v.attempt});
          }
          sent.set(code,JSON.stringify(v));if(sent.size>20)sent.delete(sent.keys().next().value);
        }
      }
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
      for(let i=milestones.length-1;i>=0;i--)if(milestones[i].code===code)milestones.splice(i,1);
      if(pending?.code===code)pending=null;
    }
    player(db,code,room,pid).catch(()=>{});
    if(!pid||room.game?.host!==pid)return;
    const v=summary(code,room);if(!v)return;
    const work={db,code,room,pid};
    // Preserve creation, readiness, game start/end even during rapid phase changes.
    const key=code+':'+v.lobbyStarted+':'+(v.status==='lobby'?(v.players>=5?'ready':'created'):v.status+':'+v.gid+':'+v.step);
    if(!sent.has(key)&&!milestones.some(x=>x.key===key)){
      milestones.push({...work,key});sent.set(key,true);
      if(sent.size>100)sent.delete(sent.keys().next().value);
    }
    pending=work;schedule();
  }
  function health(db,code,g,pid,kind){
    if(!db||!valid(code)||!g||g.host!==pid||!['read','write','reconnect'].includes(kind))return;
    const batch=healthPending.get(code)||{db,read:0,write:0,reconnect:0};batch[kind]++;healthPending.set(code,batch);schedule();
  }
  return {observe,summary,health,player};
})();
