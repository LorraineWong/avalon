// Optional real Firebase rules tests for player feedback; run against a demo database emulator only.
//   firebase emulators:exec --only database --project demo-avalon-feedback "node tests/emulator/feedback.cjs"
const assert=require('node:assert/strict');
const fs=require('node:fs');
const deps=process.env.MONITOR_TEST_MODULES || '/tmp/avalon-monitor-tools/node_modules';
const {initializeTestEnvironment,assertSucceeds,assertFails}=require(deps+'/@firebase/rules-unit-testing');
const {ref,set,get,update,remove,query,orderByChild,limitToLast,serverTimestamp}=require(deps+'/firebase/database');
(async()=>{
 const env=await initializeTestEnvironment({projectId:'demo-avalon-feedback',database:{host:'127.0.0.1',port:9009,rules:fs.readFileSync('firebase/database.rules.json','utf8')}});
 try{
  await env.withSecurityRulesDisabled(async c=>{await set(ref(c.database(),'monitorAccess/owner'),'admin');});
  const guest=env.authenticatedContext('guest').database(),other=env.authenticatedContext('other').database(),admin=env.authenticatedContext('admin',{admin:true}).database(),anonymous=env.unauthenticatedContext().database();
  const record=(uid,over={})=>Object.assign({uid,at:serverTimestamp(),source:'game',rating:4,kind:'other',message:'Fun!',name:'',email:'',language:'en',version:'96',players:6,device:'ios/safari/small'},over);
  const send=(db,uid,id,over)=>update(ref(db),{['feedback/'+id]:record(uid,over),['feedbackGate/'+uid]:serverTimestamp()});
  const A='AAAAAAAAAAAAAAAAAAAA',B='BBBBBBBBBBBBBBBBBBBB',C='CCCCCCCCCCCCCCCCCCCC';
  await assertFails(set(ref(guest,'feedback/'+A),record('guest')),'record without the gate marker');
  await assertSucceeds(send(guest,'guest',A));
  await assertFails(send(guest,'guest',B),'second submission inside 10 minutes');
  await assertFails(send(other,'guest',C),'spoofed uid');
  await assertFails(send(anonymous,'guest',C));
  await assertFails(send(other,'other',C,{email:'nope'}));
  await assertSucceeds(send(other,'other',C,{rating:0,message:'Translation issue',email:'a@example.com',name:'Ana',source:'about',players:0,device:''}));
  await assertFails(update(ref(other),{['feedback/'+C+'/message']:'edited'}),'no edits after sending');
  for(const db of [guest,other,anonymous]){
   await assertFails(get(query(ref(db,'feedback'),orderByChild('at'),limitToLast(10))));
   await assertFails(get(ref(db,'feedback/'+A)));
   await assertFails(get(ref(db,'feedbackGate/guest')));
   await assertFails(remove(ref(db,'feedback/'+A)));
   await assertFails(set(ref(db,'feedbackDone/'+A),true));
  }
  const otherAdmin=env.authenticatedContext('another-admin',{admin:true}).database();
  await assertFails(get(query(ref(otherAdmin,'feedback'),orderByChild('at'),limitToLast(10))));
  await assertFails(get(query(ref(admin,'feedback'),orderByChild('at'),limitToLast(201))));
  const list=await assertSucceeds(get(query(ref(admin,'feedback'),orderByChild('at'),limitToLast(200))));
  assert.deepEqual(Object.keys(list.val()).sort(),[A,C]);
  assert.equal(typeof list.val()[A].at,'number');
  await assertSucceeds(set(ref(admin,'feedbackDone/'+A),true));
  await assertFails(set(ref(admin,'feedbackDone/'+A),'yes'));
  await assertSucceeds(get(ref(admin,'feedbackDone')));
  await assertSucceeds(set(ref(admin,'feedbackDone/'+A),null));
  await assertFails(set(ref(admin,'feedback/'+A),record('admin')),'the owner cannot rewrite feedback');
  await assertSucceeds(update(ref(admin),{['feedback/'+A]:null,['feedbackDone/'+A]:null}));
  console.log('Feedback emulator rules passed.');
 }finally{await env.cleanup();}
})().catch(error=>{console.error(error);process.exit(1);});
