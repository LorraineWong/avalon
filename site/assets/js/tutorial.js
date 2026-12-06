import {copy} from './tutorial-copy.js?v=117';
import {renderTutorialEntry} from './tutorial-entry.js?v=117';

// This controller has no backend, storage or live-room action dependency.
// It only reports completion through the optional count-only ui.completed callback.
export function createTutorial(ui){
  const order=['you','arthur','rowan','morgan','galahad'];
  const settings=ui.presetSettings('classic',5);
  const built=ui.buildRoles(5,settings);
  const pool=built.roles.filter(role=>role!=='servant');
  const roles=Object.fromEntries(order.map((id,i)=>[id,i===0?'servant':pool[i-1]]));
  const nicks={you:'Alex',arthur:'Arthur',rowan:'Rowan',morgan:'Morgan',galahad:'Galahad'};
  let active=false, stage, state, player, flipped, round, confirmTarget;
  const text=(key,...args)=>(copy[ui.language()]||copy.en)[key].replace(/\{(\d)\}/g,(_,i)=>args[+i]??'');
  const context=()=>Object.assign(ui.context(state,player,{isOnline:()=>true}),{
    selfLabel:player.pid==='you'?ui.t('meMark'):ui.rName('assassin'), labelSelf:false,
    overlayControls:false, selectionLocked:!!confirmTarget
  });
  const button=(key,action,primary=false)=>'<button class="btn '+(primary?'pri ':'ghost ')+'big" data-tutorial="'+action+'">'+ui.esc(text(key))+'</button>';
  const go=next=>{ stage=next; ui.render(); requestAnimationFrame(()=>document.querySelector('#tutorialStep')?.focus()); };
  function reset(){
    stage='identity'; flipped=false; round=null; confirmTarget=null;
    player={pid:'you'};
    const game={status:'play',gid:'tutorial',n:5,order:order.slice(),nicks,settings,host:null,
      phase:'propose',q:0,att:1,leader:0,team:[],step:'practice:1',rounds:[],revealed:[],events:[],
      quests:ui.sizes[5].map(size=>({size,two:false,r:null,fails:null,team:null}))};
    state={game,seats:{},mine:ui.privateRoleData('you',roles,settings),ladyMine:[],checksMine:[],peek:false,
      ui:{busy:true,pick:[],myActs:{},notesOpen:false,questConfirm:null}};
    active=true; go('identity');
  }
  function vote(approved){
    // The first decision is pivotal: two scripted approvals, two rejections.
    // After a rejection the replacement team receives four scripted approvals.
    const votes=Object.fromEntries(order.map((id,i)=>[id,i===0?approved:state.game.att>1||i<3]));
    const ok=Object.values(votes).filter(Boolean).length>order.length/2;
    round={q:0,att:state.game.att,leader:order[state.game.leader],team:state.game.team.slice(),votes,ok};
    state.game.rounds.push(round); go('voteResult');
  }
  function questResult(){
    const g=state.game;
    // Only aggregate counts reach the view. No per-player card map is rendered.
    const fails=g.team.some(id=>['assassin','morgana'].includes(roles[id]))?1:0;
    Object.assign(g.quests[0],{r:fails?'F':'S',fails,team:g.team.slice()});
    go('questResult');
  }
  function next(){
    const g=state.game;
    if(stage==='identity' && flipped) {state.ui.busy=false;go('propose');}
    else if(stage==='voteResult'){
      if(round.ok){g.phase='quest';g.step='practice:quest';go('quest');}
      else {g.leader=1;g.att++;g.phase='propose';g.step='practice:2';state.ui.pick=[];go('nextLeader');}
    } else if(stage==='nextLeader'){
      g.team=['arthur','rowan'];g.phase='vote';go('vote');
    }
  }
  function finale(){
    const g=state.game;
    // Explicit time jump, not an attempt to simulate the unplayed middle rounds.
    let successes=g.quests[0].r==='S'?1:0;
    for(let i=1;successes<3;i++,successes++) Object.assign(g.quests[i],{r:'S',fails:0,team:order.slice(0,g.quests[i].size)});
    g.q=g.quests.findLastIndex(q=>q.r);g.phase='assassin';g.step='practice:assassin';
    player={pid:order.find(id=>roles[id]==='assassin')};
    state.mine=ui.privateRoleData(player.pid,roles,settings);state.ui.pick=[];state.peek=true;
    go('assassin');
  }
  function finish(){
    if(stage!=='assassin' || !confirmTarget) return;
    const g=state.game;
    g.assassinPick=confirmTarget;g.roles=roles;g.status='end';g.phase='end';
    g.winner=roles[confirmTarget]==='merlin'?'evil':'good';g.reason=g.winner==='evil'?'rhit':'rmiss';
    confirmTarget=null;state.peek=false;ui.completed?.();go('end');
  }
  function content(){
    const g=state.game,ctx=context();
    if(stage==='identity') return ui.overlay({type:'night',flipped},g,ctx);
    if(stage==='voteResult') return ui.overlay({type:'vote',r:round},g,ctx);
    if(stage==='questResult') return ui.overlay({type:'quest',qi:0},g,ctx)+'<p class="tutorial-counts">'+ui.esc(text('counts',g.quests[0].size-g.quests[0].fails,g.quests[0].fails))+'</p><div class="tutorial-actions">'+button('skip','skip',true)+'</div>';
    if(stage==='end') return ui.overlay({type:'end'},g,ctx)+'<div class="tutorial-actions">'+button('home','exit',true)+button('replay','replay')+'</div>';
    if(stage==='nextLeader') return ui.actionBlock(g,ctx)+button('next','next',true);
    if(stage==='assassin' && confirmTarget) return '<section class="glass confirm-sheet tutorial-confirm"><div class="confirm-people"><span class="confirm-person"><i class="player-avatar" style="'+ui.avStyle(confirmTarget)+'"></i><b>'+ui.esc(nicks[confirmTarget])+'</b></span></div><h3>'+ui.esc(ui.t('confirmAssassin',nicks[confirmTarget]))+'</h3><div class="tutorial-actions">'+button('confirmStab','finish',true)+'<button class="btn ghost big" data-tutorial="cancel">'+ui.esc(ui.t('changeChoice'))+'</button></div></section>';
    const actions=ui.actionBlock(g,ctx);
    if(stage==='assassin' && !state.ui.pick.length) return actions.replace(ui.t('stab','…'),ui.esc(text('pickTarget')));
    return actions+(stage==='quest'&&!g.team.includes('you')?'<div class="tutorial-actions">'+button('reveal','reveal',true)+'</div>':'');
  }
  function render(){
    document.body.classList.remove('game-active','game-ended');
    const g=state.game;
    const hint=stage==='identity'?'identity':stage==='voteResult'?(round.ok?'approved':'rejected'):stage==='questResult'?'result':stage==='end'?(g.winner==='evil'?'hit':'miss'):stage;
    const explanation=stage==='quest'&&!g.team.includes('you')?text('waiting',g.team.map(id=>nicks[id]).join(', ')):text(hint);
    const step={identity:1,propose:2,nextLeader:2,vote:3,voteResult:4,quest:5,questResult:6,assassin:7,end:8}[stage];
    const title={identity:ui.t('yourRole'),propose:ui.t('ph_propose'),nextLeader:ui.t('ph_propose'),vote:ui.t('ph_vote'),voteResult:ui.t('voteReveal'),quest:ui.t('ph_quest'),questResult:ui.t('questReveal',1),assassin:ui.t('ph_assassin'),end:ui.t('ph_end')}[stage];
    const tableNeeded=['propose','nextLeader','vote','quest','assassin'].includes(stage);
    let html=ui.header()+'<main id="tutorial"><div class="tutorial-toolbar"><b>'+ui.esc(text('title'))+'</b><div class="row"><button class="btn ghost" data-tutorial="exit">'+ui.ic('exit')+ui.esc(text('exit'))+'</button><button class="btn ghost icon" data-tutorial="replay" aria-label="'+ui.esc(text('replay'))+'" title="'+ui.esc(text('replay'))+'">'+ui.ic('refresh')+'</button></div></div>';
    html+='<section class="glass card tutorial-card"><header class="tutorial-step"><div class="tutorial-step-heading"><span class="tag">'+step+' / 8</span><h2 id="tutorialStep" tabindex="-1">'+ui.esc(title)+'</h2></div><div class="progress" role="progressbar" aria-label="'+ui.esc(text('title'))+'" aria-valuemin="1" aria-valuemax="8" aria-valuenow="'+step+'"><b style="width:'+(step*100/8)+'%"></b></div>';
    if(stage==='assassin') html+='<p class="tag evil tutorial-perspective">'+ui.ic('sword')+ui.esc(text('perspective',nicks[player.pid]))+'</p>';
    html+='<p aria-live="polite">'+ui.esc(explanation)+'</p>';
    if(stage==='assassin') html+='<details class="tutorial-context"><summary>'+ui.esc(text('timeJump'))+'</summary><p>'+ui.esc(text('skipped'))+'</p><p>'+ui.esc(text('demoHint'))+'</p></details>';
    html+='</header><div class="game tutorial-layout'+(tableNeeded?'':' tutorial-single')+'">';
    if(tableNeeded) html+='<div class="game-table">'+ui.tableView(g,context())+'</div>';
    html+='<div class="tutorial-action '+(stage==='identity'?'night-sheet':'')+'">'+content()+'</div></div><div class="tutorial-utilities"><a class="btn link" href="how-to-play/'+(document.documentElement.lang==='zh-CN'?'zh-cn':ui.language()==='zh-TW'?'zh-tw':ui.language())+'/" target="_blank" rel="noopener">'+ui.ic('book')+ui.t('guide')+'</a></div></section></main>'+ui.siteFooter();
    ui.updateView(document.querySelector('#app'),html);
  }

  function cancelConfirmation(){
    confirmTarget=null;ui.render();
    requestAnimationFrame(()=>document.querySelector('#tutorial [data-pick="'+state.ui.pick[0]+'"]')?.focus({preventScroll:true}));
  }
  function handleKeydown(event){
    if(!active || event.key!=='Escape' || !confirmTarget) return false;
    cancelConfirmation();return true;
  }
  function handle(event){
    const b=event.target.closest('button');
    if(!b) return false;
    if(b.dataset.tutorial==='start'){reset();return true;}
    if(!active || !b.closest('#tutorial')) return false;
    const action=b.dataset.tutorial||b.dataset.a;
    if(action==='exit'){active=false;ui.home();return true;}
    if(action==='replay'){reset();return true;}
    if(action==='flipcard'){flipped=true;ui.render();}
    else if(action==='ovnext'||action==='next') { if(stage==='end'){active=false;ui.home();} else next(); }
    else if(action==='skip') finale();
    else if(action==='reveal') questResult();
    else if(action==='finish') finish();
    else if(action==='cancel') cancelConfirmation();
    else if(action==='peek'){state.peek=!state.peek;ui.render();}
    else if(b.dataset.pick){
      if(confirmTarget) return true;
      const id=b.dataset.pick;
      if(stage==='propose'){
        state.ui.pick=state.ui.pick.includes(id)?state.ui.pick.filter(x=>x!==id):state.ui.pick.length<2?[...state.ui.pick,id]:state.ui.pick;
      } else if(stage==='assassin') state.ui.pick=[id];
      ui.render();
    } else if(action==='propose' && state.ui.pick.length===2){state.game.team=state.ui.pick.slice();state.game.phase='vote';go('vote');}
    else if(b.dataset.vote!==undefined && stage==='vote') vote(b.dataset.vote==='1');
    else if(b.dataset.quest && stage==='quest'){
      if(ui.questChoices('servant',0,'good',settings).includes(b.dataset.quest)) {state.ui.questConfirm=b.dataset.quest;ui.render();}
    } else if(action==='questCancel'){state.ui.questConfirm=null;ui.render();}
    else if(action==='questSubmit' && state.ui.questConfirm) questResult();
    else if(action==='single' && state.ui.pick.length===1 && !confirmTarget){confirmTarget=state.ui.pick[0];ui.render();requestAnimationFrame(()=>document.querySelector('[data-tutorial="finish"]')?.focus({preventScroll:true}));}
    return true;
  }
  return {get active(){return active;},render,handle,handleKeydown,
    start:reset, entry:()=>renderTutorialEntry(ui.language())};
}
