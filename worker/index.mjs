/* Country-only metadata endpoint. Does not read/log IPs or persist requests. */
import '../site/assets/js/country-codes.js';
const homeRoutes={zh:'zh-cn','zh-TW':'zh-tw',ru:'ru',es:'es',pt:'pt',vi:'vi',ja:'ja',ko:'ko'};
export default {
  async fetch(request,env){
    const url=new URL(request.url);
    if(url.hostname==='maskman.playavalonnow.com'){
      const headers={'cache-control':'private, no-store','x-robots-tag':'noindex, nofollow, noarchive','referrer-policy':'strict-origin','x-content-type-options':'nosniff','x-frame-options':'DENY'};
      if(url.protocol!=='https:'){url.protocol='https:';return new Response(null,{status:308,headers:{...headers,location:url.href}});}
      if(url.pathname==='/robots.txt')return new Response('User-agent: *\nDisallow: /\n',{headers:{...headers,'content-type':'text/plain; charset=utf-8'}});
      const path=env.AVALON_MONITOR_PATH;
      if(!/^ops-[a-z0-9-]{20,60}$/.test(path||''))return new Response('Operator entry unavailable',{status:503,headers});
      if(url.pathname==='/'||url.pathname==='/index.html')url.pathname='/'+path+'/';
      else if(/^\/_\/(style\.css|console\.js|copy\.js|model\.js|config\.js)$/.test(url.pathname))url.pathname='/'+path+url.pathname;
      else return new Response('Not found',{status:404,headers});
      const asset=await env.ASSETS.fetch(new Request(url,request));
      const result=new Response(asset.body,asset);
      for(const [name,value]of Object.entries(headers))result.headers.set(name,value);
      return result;
    }
    // The operator UI is reachable only through its own host.
    if(/^\/ops-/.test(url.pathname))return new Response('Not found',{status:404,headers:{'content-type':'text/plain; charset=utf-8','cache-control':'no-store','x-robots-tag':'noindex'}});
    // Per-language homepages are build outputs addressed only as /?lang=<id>, never by their own path.
    if(url.pathname==='/_home'||url.pathname.startsWith('/_home/'))return new Response('Not found',{status:404,headers:{'content-type':'text/plain; charset=utf-8','cache-control':'no-store','x-robots-tag':'noindex'}});
    const maintenance=url.hostname==='playavalonnow.com'&&env.AVALON_MAINTENANCE==='1';
    if(maintenance&&url.pathname==='/'&&request.method==='POST'){
      const headers={'cache-control':'no-store','referrer-policy':'no-referrer'};
      const key=env.AVALON_MAINTENANCE_KEY;
      const length=Number(request.headers.get('content-length'));
      if(!/^[a-f0-9]{64}$/.test(key||'')||!(length>0&&length<=128)
        ||!request.headers.get('content-type')?.startsWith('application/x-www-form-urlencoded')){
        return new Response(null,{status:403,headers});
      }
      const body=new URLSearchParams(await request.text());
      if(body.get('maintenance')!==key)return new Response(null,{status:403,headers});
      return new Response(null,{status:303,headers:{...headers,location:'/',
        'set-cookie':'avalon_maintenance='+key+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=1800'}});
    }
    if((url.pathname==='/'||url.pathname==='/index.html')&&['GET','HEAD'].includes(request.method)){
      if(maintenance){
        const key=env.AVALON_MAINTENANCE_KEY;
        const cookies=(request.headers.get('cookie')||'').split(';').map(cookie=>cookie.trim());
        if(!/^[a-f0-9]{64}$/.test(key||'')||!cookies.includes('avalon_maintenance='+key)){
          const asset=await env.ASSETS.fetch(new Request(new URL('/maintenance/',url),{method:request.method}));
          return new Response(asset.ok?asset.body:request.method==='HEAD'?null:'We’re updating the table. Please try again shortly.',{
            status:503,headers:{'content-type':asset.ok?'text/html; charset=utf-8':'text/plain; charset=utf-8','cache-control':'no-store','retry-after':'60'}
          });
        }
      }
      const route=homeRoutes[url.searchParams.get('lang')];
      let asset=route?await env.ASSETS.fetch(new Request(new URL('/_home/'+route+'/',url),request)):null;
      if(!asset||(!asset.ok&&asset.status!==304))asset=await env.ASSETS.fetch(request);
      if(!maintenance)return asset;
      const response=new Response(asset.body,asset);
      response.headers.set('cache-control','no-store');
      return response;
    }
    if(url.pathname!=='/api/region')return env.ASSETS.fetch(request);
    const headers={'content-type':'application/json; charset=utf-8','cache-control':'private, no-store','x-content-type-options':'nosniff','referrer-policy':'no-referrer'};
    if(!['GET','HEAD'].includes(request.method))return new Response(JSON.stringify({error:'method_not_allowed'}),{status:405,headers:{...headers,allow:'GET, HEAD'}});
    const origin=request.headers.get('origin');
    if(origin&&origin!==url.origin)return new Response(JSON.stringify({error:'origin_not_allowed'}),{status:403,headers});
    const country=globalThis.AvalonCountries.normalize(request.cf?.country);
    return new Response(request.method==='HEAD'?null:JSON.stringify({country,source:country==='ZZ'?'unknown':'cloudflare'}),{headers});
  }
};
