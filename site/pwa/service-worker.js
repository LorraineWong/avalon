const CACHE = 'avalon-shell-v121';
const SHELL = [
  './assets/table/dark.webp?v=121', './assets/table/light.webp?v=121',
  './assets/css/account.css?v=121', './assets/js/account-copy.js?v=121', './assets/js/account-model.js?v=121', './assets/js/account.js?v=121',
  './assets/brand-mark-light.svg?v=121', './assets/brand-mark-dark.svg?v=121',
  './assets/favicon-96.png', './favicon.ico', './assets/favicon-48.png', './assets/apple-touch-icon.png',
  './assets/pwa-192.png', './assets/pwa-512.png', './assets/pwa-maskable-512.png',
  './about/ja/', './about/ko/',
  './assets/js/country-codes.js?v=121', './config/region.js?v=121', './assets/js/region.js?v=121', './assets/js/traffic.js?v=121', './assets/js/feedback-copy.js?v=121', './assets/js/feedback.js?v=121', './config/firebase.js?v=121', './assets/js/monitor.js?v=121', './assets/js/guide.js?v=121',
  './config/app-check.js?v=121', './assets/js/app-check.js?v=121', './vendor/firebase-app-check-compat.js',
  './assets/js/policy-copy.js?v=121', './assets/js/policy-pages.js?v=121', './assets/js/locales.js?v=121', './assets/js/game-base.js?v=121', './assets/js/project-copy.js?v=121', './assets/js/project.js?v=121',
  './about/en/', './about/zh-cn/', './about/zh-tw/', './about/ru/', './about/es/', './about/pt/', './about/vi/',
  './support/', './support/index.html', './assets/js/public-ui.js?v=121', './assets/css/landing.css?v=121', './assets/css/public-pages.css?v=121',
  './assets/brand-mark.svg', './assets/css/theme.css?v=121', './assets/js/site-shell.js?v=121', './assets/css/site-shell.css?v=121', './assets/css/style.css?v=121', './assets/js/app.js?v=121',
  './', './index.html', './assets/css/style.css', './assets/js/app.js', './manifest.webmanifest', './assets/app-icon.svg', './assets/player-avatars.webp',
  './vendor/firebase-app-compat.js', './vendor/firebase-auth-compat.js', './vendor/firebase-database-compat.js', './vendor/qrcode.min.js',
  './assets/roles/merlin.webp', './assets/roles/morgana.webp'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('avalon-shell-') && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});

function remember(request, response, event){
  if(response.ok){
    const copy=response.clone();
    event.waitUntil(caches.open(CACHE).then(cache=>cache.put(request,copy)));
  }
  return response;
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if(request.method !== 'GET') return;
  const url = new URL(request.url);
  if(url.origin !== self.location.origin) return;
  const base=new URL('./',self.location.href);
  if(/\/(?:admin|admin-copy|admin-model)\.(?:js|css)$/.test(url.pathname)) return;
  const relative=url.pathname.slice(base.pathname.length);
  const publicPage=/^(?:|index\.html|(?:en|zh-cn|zh-tw|ru|es|pt|vi|ja|ko|privacy|unofficial-notice|support)(?:\/|\/index\.html)?|(?:about|terms|privacy-policy|how-to-play)\/(?:en|zh-cn|zh-tw|ru|es|pt|vi|ja|ko)\/(?:index\.html)?)$/.test(relative);
  if(request.mode === 'navigate' && !publicPage) return;
  if(request.mode !== 'navigate' && !/^(?:assets\/|vendor\/|config\/|docs\/|favicon\.ico$|manifest\.webmanifest$|service-worker\.js$)/.test(relative)) return;

  if(request.mode === 'navigate'){
    event.respondWith(fetch(request).then(response => remember(request,response,event)).catch(async()=>{
      const hit=await caches.match(request);
      if(hit) return hit;
      const home=new URL('./',self.location.href);
      if(url.pathname===home.pathname || url.pathname===new URL('index.html',home).pathname) return caches.match(new URL('index.html',home).href);
      // Do not render root-relative game assets under an uncached nested URL.
      return Response.redirect(home.href,302);
    }));
    return;
  }

  if(request.destination === 'image'){
    event.respondWith(caches.match(request).then(hit => hit || fetch(request).then(response => remember(request,response,event))));
    return;
  }

  event.respondWith(fetch(request).then(response => remember(request,response,event)).catch(()=>caches.match(request)));
});
