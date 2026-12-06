/* Personal records contain only completed public results and the player's own role. */
window.AvalonAccountModel = (() => {
  'use strict';
  const SETTINGS=['merlin','percival','morgana','mordred','oberon','lancelot','lancelotSwitch','lunatic','brute','revealer','cleric','trickster','troublemaker','untrustworthy','lady','excalibur'];
  const ROLES=['merlin','percival','servant','assassin','morgana','mordred','oberon','lancelotGood','lancelotEvil','lunatic','brute','revealer','cleric','trickster','troublemaker','untrustworthy','minion'];
  const LANGS=['en','zh','zh-TW','ru','es','pt','vi','ja','ko'];
  const MAX_HISTORY=50;
  const plain=x=>x&&typeof x==='object'&&!Array.isArray(x);
  const cleanText=(s,n)=>(typeof s==='string'?s:'').replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,n);
  const settings=value=>Object.fromEntries(SETTINGS.map(k=>[k,value?.[k]===true]));
  const empty=()=>({history:{},profile:null,avatar:null});
  function today(){const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');}
  function birthday(value){
    if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value)||value<'1900-01-01'||value>today())return '';
    const d=new Date(value+'T00:00:00Z');return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===value?value:'';
  }
  const profile=value=>plain(value)&&LANGS.includes(value.language)?{
    nickname:cleanText(value.nickname,12),language:value.language,
    country:window.AvalonCountries?.codes.includes(value.country)?value.country:'',
    gender:['female','male','nonbinary'].includes(value.gender)?value.gender:'',birthday:birthday(value.birthday)
  }:null;
  function historyRecord(value){
    if(!plain(value)||!/^([A-Z0-9]{4,8})_[A-Za-z0-9]{1,8}$/.test(value.id||'')||!ROLES.includes(value.role)||!['good','evil'].includes(value.side)||!['good','evil'].includes(value.winner)||!Number.isInteger(value.n)||value.n<5||value.n>10||!Number.isFinite(value.ended)||value.ended<=0||value.ended>8640000000000000)return null;
    const seat=v=>Number.isInteger(v)&&v>=1&&v<=value.n;
    const rounds=(Array.isArray(value.rounds)?value.rounds:[]).slice(0,25).filter(r=>plain(r)&&Number.isInteger(r.q)&&r.q>=0&&r.q<5&&Number.isInteger(r.att)&&r.att>=1&&r.att<=5&&seat(r.leader)&&Array.isArray(r.team)&&r.team.every(seat)&&Array.isArray(r.votes)&&r.votes.length===value.n&&r.votes.every(v=>typeof v==='boolean')).map(r=>({q:r.q,att:r.att,leader:r.leader,team:[...new Set(r.team)].slice(0,5),votes:r.votes.slice(),ok:r.ok===true}));
    const quests=(Array.isArray(value.quests)?value.quests:[]).slice(0,5).filter(q=>plain(q)&&['S','F',''].includes(q.result)&&Number.isInteger(q.fails)&&q.fails>=0&&q.fails<=5).map(q=>({result:q.result,fails:q.fails}));
    const players=(Array.isArray(value.players)?value.players:[]).slice(0,value.n).filter(p=>plain(p)&&seat(p.seat)).map(p=>({seat:p.seat,nickname:cleanText(p.nickname,12),self:p.self===true})).filter((p,i,a)=>a.findIndex(x=>x.seat===p.seat)===i);
    const started=Number.isFinite(value.started)&&value.started>0&&value.started<=value.ended?Math.floor(value.started):null;
    return {id:value.id,room:value.id.split('_')[0],started,ended:Math.floor(value.ended),players,n:value.n,role:value.role,side:value.side,winner:value.winner,settings:settings(value.settings),rounds,quests};
  }
  function fromGame(game,pid){
    if(game?.status!=='end'||!Array.isArray(game.order)||!game.order.includes(pid)||!game.roles?.[pid])return null;
    const role=game.roles[pid],side=game.allegiances?.[pid]||(['assassin','morgana','mordred','oberon','lancelotEvil','lunatic','brute','revealer','trickster','minion'].includes(role)?'evil':'good');
    return historyRecord({id:game.code+'_'+game.gid,started:game.started,ended:game.ended||game.started,players:game.order.map((id,i)=>({seat:i+1,nickname:game.nicks?.[id]||'',self:id===pid})),n:game.order.length,role,side,winner:game.winner,settings:game.settings,
      rounds:(game.rounds||[]).map(r=>({q:r.q,att:r.att,leader:game.order.indexOf(r.leader)+1,team:(r.team||[]).map(p=>game.order.indexOf(p)+1),votes:game.order.map(p=>r.votes?.[p]===true),ok:r.ok})),
      quests:(game.quests||[]).map(q=>({result:q.r||'',fails:Number(q.fails)||0}))});
  }
  function normalize(value){
    const out=empty();if(!plain(value))return out;
    const records=Object.values(plain(value.history)?value.history:{}).map(historyRecord).filter(Boolean).sort((a,b)=>b.ended-a.ended||a.id.localeCompare(b.id)).slice(0,MAX_HISTORY);
    for(const record of records)out.history[record.id]=record;
    if(ROLES.includes(value.avatar))out.avatar=value.avatar;
    out.profile=profile(value.profile)||profile(value.preferences);
    return out;
  }
  function parse(raw){try{return normalize(typeof raw==='string'?JSON.parse(raw):raw);}catch{return empty();}}
  function mergeHistory(target,source){const next=normalize(target);for(const [id,r]of Object.entries(normalize(source).history))if(!next.history[id])next.history[id]=r;return normalize(next);}
  // Updates are applied to the latest cloud value in a transaction, not a stale whole-account copy.
  function apply(value,change){
    let out=normalize(value);
    if(change.type==='history')return mergeHistory(out,{history:change.records});
    if(change.type==='clear-history')out.history={};
    if(change.type==='avatar'&&(change.value===null||ROLES.includes(change.value)))out.avatar=change.value;
    if(change.type==='profile')out.profile=profile(change.value);
    return normalize(out);
  }
  return {settings,profile,today,fromGame,historyRecord,normalize,parse,mergeHistory,apply,empty,MAX_HISTORY,LANGS,AVATARS:ROLES};
})();
