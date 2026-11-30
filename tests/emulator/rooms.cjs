// Optional real Firebase rules tests for rooms; run against a demo database emulator only.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const deps=process.env.MONITOR_TEST_MODULES || '/tmp/avalon-monitor-tools/node_modules';
const {initializeTestEnvironment,assertSucceeds,assertFails}=require(deps+'/@firebase/rules-unit-testing');
const {ref,set,update,get,remove}=require(deps+'/firebase/database');
(async()=>{
 const env=await initializeTestEnvironment({projectId:'demo-avalon-rooms',database:{host:'127.0.0.1',port:9009,rules:fs.readFileSync(process.argv[2]||'firebase/database.rules.json','utf8')}});
 try{
  const host=env.authenticatedContext('hostuid').database(),guest=env.authenticatedContext('guestuid').database(),other=env.authenticatedContext('otheruid').database();
  const R='rooms/ABCDE';
  await assertSucceeds(set(ref(host,R+'/game'),{host:'hostuid',j:'{"status":"lobby"}'}));
  await assertSucceeds(set(ref(host,R+'/seats/hostuid'),{j:'{}'}));
  await assertSucceeds(set(ref(guest,R+'/seats/guestuid'),{j:'{}'}));
  // Game start: one multi-path update with the game and every secret.
  await assertSucceeds(update(ref(host,R),{'game':{host:'hostuid',j:'x'.repeat(9000)},'sec/hostuid':{j:'{}'},'sec/guestuid':{j:'{}'},'sec/master':{j:'{}'}}));
  await assertSucceeds(set(ref(host,R+'/sec/lady-2'),{j:'{}'}));
  await assertSucceeds(set(ref(host,R+'/sec/check-cleric-0'),{j:'{}'}));
  // Refused: arbitrary keys, players without seats, guests, oversize payloads.
  for(const id of ['probe','lady-9','nosuchuid','master2'])await assertFails(set(ref(host,R+'/sec/'+id),{j:'{}'}));
  await assertFails(update(ref(host,R),{'sec/master':{j:'{}'},'sec/probe':{j:'{}'}}));
  await assertFails(set(ref(guest,R+'/sec/guestuid'),{j:'{}'}));
  await assertFails(set(ref(host,R+'/game'),{host:'hostuid',j:'x'.repeat(50000)}));
  await assertSucceeds(set(ref(host,R+'/game'),{host:'hostuid',j:'x'.repeat(49999)}));
  await assertFails(set(ref(guest,R+'/seats/guestuid'),{j:'x'.repeat(6000)}));
  await assertSucceeds(set(ref(guest,R+'/seats/guestuid'),{j:'x'.repeat(5999)}));
  await assertFails(set(ref(host,R+'/sec/master'),{j:'x'.repeat(6000)}));
  await assertFails(set(ref(other,R+'/game'),{host:'otheruid',j:'{}'}));
  // Cleanup paths still work: host deletes secrets and seats, then the game.
  await assertSucceeds(remove(ref(host,R+'/sec/lady-2')));
  await assertSucceeds(remove(ref(host,R+'/seats/guestuid')));
  await assertSucceeds(remove(ref(host,R+'/sec/guestuid')));
  await assertSucceeds(remove(ref(guest,R+'/seats/guestuid')));
  await assertSucceeds(remove(ref(host,R+'/game')));
  console.log('Room rules on emulator: start update, fixed and seat-bound secret keys, size caps, ownership and cleanup.');
 }finally{await env.cleanup();}
})().catch(e=>{console.error(e);process.exit(1);});
