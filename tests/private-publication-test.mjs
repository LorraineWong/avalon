import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync,readFileSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
const output=mkdtempSync(path.join(tmpdir(),'avalon-site-private-'));
const cwd=new URL('../',import.meta.url),privatePath='ops-'+ 'a'.repeat(32);
try{
 const script=`import {prepareSite} from './scripts/prepare-site.mjs';prepareSite(process.env.TEST_MONITOR_OUTPUT);`;
 function pack(value){const result=spawnSync(process.execPath,['--input-type=module','-e',script],{cwd,env:{...process.env,AVALON_MONITOR_PATH:value,TEST_MONITOR_OUTPUT:output},encoding:'utf8'});assert.equal(result.status,0,result.stderr);}
 pack(privatePath);
 assert.ok(existsSync(path.join(output,privatePath,'index.html')));
 assert.ok(existsSync(path.join(output,privatePath,'_/console.js')));
 assert.ok(!existsSync(path.join(output,'admin/index.html')));
 for(const file of ['assets/js/admin.js','assets/js/admin-model.js','assets/js/admin-copy.js','assets/css/admin.css','config/admin.js','.local/monitor-path.json'])assert.ok(!existsSync(path.join(output,file)),file+' must not be a public input');
 for(const file of ['index.html','sitemap.xml','robots.txt','service-worker.js'])assert.ok(!readFileSync(path.join(output,file),'utf8').includes(privatePath));
 pack('off');assert.ok(!existsSync(path.join(output,privatePath)));assert.ok(!existsSync(path.join(output,'assets/js/admin.js')));
 console.log('Private publication: injected route and bundled assets only, no legacy route or public manifest leak, explicit omission supported.');
}finally{rmSync(output,{recursive:true,force:true});}
