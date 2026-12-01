import {copy} from './tutorial-copy.js?v=86';

const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const goodPortrait=new URL('../roles/thumb/servant.webp',import.meta.url).href;
// Entry thumbnails are small copies; full portraits load only for the practice itself.
const evilPortrait=new URL('../roles/thumb/assassin.webp',import.meta.url).href;
// The existing game Play icon is shared by both entry points.
const play='<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>';
let stylesheet;
export function loadTutorialEntryStyles(){
  if(stylesheet) return stylesheet;
  stylesheet=new Promise((resolve,reject)=>{
    const link=document.createElement('link');link.rel='stylesheet';
    link.href=new URL('../css/tutorial-entry.css?v=86',import.meta.url).href;
    link.onload=resolve;link.onerror=()=>reject(new Error('Tutorial entry styles unavailable'));
    document.head.append(link);
  });
  return stylesheet;
}
export function renderTutorialEntry(lang,href=null){
  const pack=copy[lang]||copy.en;
  const [duration,...detail]=pack.entryMeta.split(' · ');
  const tag=href?'a':'button';
  return '<div class="tutorial-entry"><'+tag+' class="btn ghost tutorial-entry-button" '+(href?'href="'+escape(href)+'"':'data-tutorial="start"')+'><span class="tutorial-entry-art tutorial-entry-duo" aria-hidden="true"><img class="tutorial-entry-portrait tutorial-entry-good" src="'+goodPortrait+'" alt="" width="32" height="48" loading="lazy"><img class="tutorial-entry-portrait tutorial-entry-evil" src="'+evilPortrait+'" alt="" width="32" height="48" loading="lazy"></span><span class="tutorial-entry-copy"><small class="tutorial-entry-duration">'+escape(duration)+'</small><b>'+escape(pack.entry)+'</b><small>'+escape(detail.join(' · '))+'</small></span><span class="tutorial-entry-play" aria-hidden="true">'+play+'</span></'+tag+'></div>';
}
