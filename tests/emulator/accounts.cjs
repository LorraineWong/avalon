// Optional demo-emulator tests. An unreleased permission proposal can be supplied via AVALON_ACCOUNT_RULES.
const fs=require('node:fs'),assert=require('node:assert/strict');
const deps=process.env.MONITOR_TEST_MODULES;
if(!deps)throw Error('Set MONITOR_TEST_MODULES to the installed test-tool directory.');
const {initializeTestEnvironment,assertSucceeds,assertFails}=require(deps+'/@firebase/rules-unit-testing');
const {ref,get,set,remove}=require(deps+'/firebase/database');
(async()=>{
  const env=await initializeTestEnvironment({projectId:'demo-avalon-accounts',database:{host:'127.0.0.1',port:9017,rules:fs.readFileSync(process.env.AVALON_ACCOUNT_RULES||'firebase/database.rules.json','utf8')}});
  try{
    const google=uid=>env.authenticatedContext(uid,{firebase:{sign_in_provider:'google.com'}}).database();
    const owner=google('owner'),other=google('other');
    const guest=env.authenticatedContext('owner',{firebase:{sign_in_provider:'anonymous'}}).database();
    const none=env.unauthenticatedContext().database();
    const path='playerAccounts/owner',record={j:JSON.stringify({history:{},profile:{nickname:'Alex',language:'en',country:'MY'}})};
    await assertSucceeds(set(ref(owner,path),record));
    assert.equal((await assertSucceeds(get(ref(owner,path)))).val().j,record.j);
    for(const db of [other,guest,none]){
      await assertFails(get(ref(db,path)));
      await assertFails(set(ref(db,path),record));
      await assertFails(remove(ref(db,path)));
    }
    await assertFails(get(ref(owner,'playerAccounts')),'no account directory listing');
    await assertFails(set(ref(owner,path),{...record,extra:'not allowed'}));
    await assertFails(set(ref(owner,path),{j:'x'.repeat(250001)}));
    await assertFails(set(ref(owner,path),{j:{not:'a string'}}));
    await assertSucceeds(remove(ref(owner,path)));
    console.log('Account rules: owner Google-only access, cross-account and guest denial, no listing, shape/size validation and deletion.');
  }finally{await env.cleanup();}
})().catch(e=>{console.error(e);process.exitCode=1;});
