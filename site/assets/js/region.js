/* Country-level connection metadata only. Never infers geography from language. */
window.AvalonRegion = (() => {
  let result='ZZ',expires=0,pending=null;
  function allowed(){return ['playavalonnow.com','lorrainewong.github.io'].includes(location.hostname)&&navigator.doNotTrack!=='1'&&!navigator.globalPrivacyControl;}
  function get(){
    if(!allowed())return Promise.resolve('ZZ');
    if(Date.now()<expires)return Promise.resolve(result);
    if(pending)return pending;
    const endpoint=window.AvalonRegionConfig?.endpoint;
    if(!endpoint)return Promise.resolve('ZZ');
    let url;try{url=new URL(endpoint,location.origin);if(url.origin!==location.origin||url.protocol!=='https:')return Promise.resolve('ZZ');}catch{return Promise.resolve('ZZ');}
    pending=(async()=>{
      let controller,timer;
      try{
        controller=new AbortController();timer=setTimeout(()=>controller.abort(),3000);
        const response=await fetch(url.href,{credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',signal:controller.signal});
        if(!response.ok)throw Error('region unavailable');
        const body=await response.json();result=body.source==='cloudflare'?window.AvalonCountries.normalize(body.country):'ZZ';
      }catch{result='ZZ';}
      // A known country is reused for five minutes; a failed or unknown lookup is retried after 30 seconds,
      // so the next report can upgrade an unknown record (records only ever move from unknown to known).
      finally{clearTimeout(timer);expires=Date.now()+(result==='ZZ'?30000:300000);}
      return result;
    })().finally(()=>{pending=null;});
    return pending;
  }
  return {get,allowed};
})();
