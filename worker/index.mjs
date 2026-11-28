/* Country-only metadata endpoint. Does not read/log IPs or persist requests. */
import '../site/assets/js/country-codes.js';
export default {
  async fetch(request,env){
    const url=new URL(request.url);
    if(url.pathname!=='/api/region')return env.ASSETS.fetch(request);
    const headers={'content-type':'application/json; charset=utf-8','cache-control':'private, no-store','x-content-type-options':'nosniff','referrer-policy':'no-referrer'};
    if(!['GET','HEAD'].includes(request.method))return new Response(JSON.stringify({error:'method_not_allowed'}),{status:405,headers:{...headers,allow:'GET, HEAD'}});
    const origin=request.headers.get('origin');
    if(origin&&origin!==url.origin&&origin!=='https://playavalonnow.com')return new Response(JSON.stringify({error:'origin_not_allowed'}),{status:403,headers});
    if(origin)Object.assign(headers,{'access-control-allow-origin':origin,vary:'Origin'});
    const country=globalThis.AvalonCountries.normalize(request.cf?.country);
    return new Response(request.method==='HEAD'?null:JSON.stringify({country,source:country==='ZZ'?'unknown':'cloudflare'}),{headers});
  }
};
