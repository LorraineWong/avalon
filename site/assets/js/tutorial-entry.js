import {copy} from './tutorial-copy.js?v=102';

const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// The existing game Play icon marks the practice wherever it is offered.
const play='<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>';
let stylesheet;
export function loadTutorialEntryStyles(){
  if(stylesheet) return stylesheet;
  stylesheet=new Promise((resolve,reject)=>{
    const link=document.createElement('link');link.rel='stylesheet';
    link.href=new URL('../css/tutorial-entry.css?v=102',import.meta.url).href;
    link.onload=resolve;link.onerror=()=>reject(new Error('Tutorial entry styles unavailable'));
    document.head.append(link);
  });
  return stylesheet;
}
// One compact pill for both placements: under the homepage hero facts ("hero") and
// beside "Play" in the guide's sticky section bar ("rail"). The class names stay the
// hooks used by artwork warming and click counting.
export function renderTutorialEntry(lang,{href=null,placement='hero'}={}){
  const pack=copy[lang]||copy.en;
  const duration=pack.entryMeta.split(' · ')[0];
  const tag=href?'a':'button';
  const target=href?'href="'+escape(href)+'"':'type="button" data-tutorial="start"';
  return '<div class="tutorial-entry tutorial-entry-'+placement+'"><'+tag+' class="tutorial-entry-button" '+target+'><span class="tutorial-entry-play" aria-hidden="true">'+play+'</span><span class="tutorial-entry-copy"><b class="tutorial-entry-title">'+escape(pack.entry)+'</b><b class="tutorial-entry-short">'+escape(pack.entryShort)+'</b><small class="tutorial-entry-duration">'+escape(duration)+'</small></span></'+tag+'></div>';
}
