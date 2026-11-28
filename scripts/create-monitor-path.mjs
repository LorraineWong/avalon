/* Run locally once. No output URL is embedded in source or public manifests. */
import {mkdirSync,existsSync,writeFileSync,readFileSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
const directory=new URL('../.local/',import.meta.url),file=new URL('monitor-path.json',directory);
mkdirSync(directory,{recursive:true,mode:0o700});
if(!existsSync(file))writeFileSync(file,JSON.stringify({path:'ops-'+randomBytes(16).toString('hex')})+'\n',{mode:0o600,flag:'wx'});
if(process.argv.includes('--show'))console.log(JSON.parse(readFileSync(file,'utf8')).path);
else console.log('Private monitoring path is configured. Use --show to view it locally.');
