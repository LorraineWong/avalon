/* Pure recovery of a surviving public game snapshot. No invented history. */
const phases=new Set(['lobby','loyalty','propose','vote','quest','excalibur','lady','recruit','assassin','end']);
const modules=['merlin','percival','morgana','mordred','oberon','lancelot','lancelotSwitch','lunatic','brute','revealer','cleric','trickster','troublemaker','untrustworthy','lady','excalibur'];
const positive=n=>Number.isFinite(n)&&n>0;
export function recoverGameSummary(code,envelope,{start,end,now=Date.now()}){
 let g;try{g=JSON.parse(envelope?.j);}catch{return null;}
 if(!/^[A-Z0-9]{4,8}$/.test(code)||!g||!['play','end'].includes(g.status)||!/^[A-Z0-9]{8}$/.test(g.gid||''))return null;
 if(!positive(g.started)||g.started<start||g.started>end||!positive(g.created)||!positive(g.expires)||g.started>now||g.created>g.started||!Number.isInteger(g.n)||g.n<5||g.n>10)return null;
 return {code,gid:g.gid,status:g.status,phase:phases.has(g.phase)?g.phase:g.status==='end'?'end':'propose',players:g.n,
  created:g.created,lobbyStarted:positive(g.lobbyStarted)?g.lobbyStarted:g.created,previousGid:/^[A-Z0-9]{8}$/.test(g.previousGid||'')?g.previousGid:'',started:g.started,
  ended:positive(g.ended)&&g.ended>=g.started&&g.ended<=now?g.ended:0,expires:g.expires,
  updatedAt:now,progressedAt:now,step:String(g.step||g.phase||g.status).replace(/[^A-Za-z0-9:_-]/g,'').slice(0,128),
  winner:['good','evil'].includes(g.winner)?g.winner:'',modules:modules.filter(k=>g.settings?.[k]===true).join(','),version:'0',
  quest:Math.max(0,Math.min(4,Number(g.q)||0)),attempt:Math.max(0,Math.min(5,Number(g.att)||0))};
}
