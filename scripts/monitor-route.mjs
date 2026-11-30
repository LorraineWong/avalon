/* The operator path is supplied at packaging time, never checked into source. */
import {existsSync,readFileSync} from 'node:fs';
export function validateMonitorPath(value){
 // The ops- prefix lets the Worker refuse this route on every public host.
 if(!/^ops-[a-z0-9-]{20,60}$/.test(value||''))throw Error('Monitoring path must be one lowercase ops- segment of 24–64 characters.');
 return value;
}
export function monitorPath(){
 if(process.env.AVALON_MONITOR_PATH==='off')return null;
 const local=new URL('../.local/monitor-path.json',import.meta.url);
 const value=process.env.AVALON_MONITOR_PATH || (existsSync(local)?JSON.parse(readFileSync(local,'utf8')).path:null);
 return value?validateMonitorPath(value):null;
}
