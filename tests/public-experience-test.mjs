import {readGameSource,readPublic} from './helpers/site.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { elements } from './helpers/html.mjs';

const app = readGameSource();
const html = readPublic('index.html');
const sw = readPublic('service-worker.js');
const manifest = JSON.parse(readPublic('manifest.webmanifest'));
const sitemap = readPublic('sitemap.xml');

for(const id of ['agree','think','sus','shock','laugh','sword']){
  assert.match(app, new RegExp(`id:'${id}'`), `missing reaction ${id}`);
}
assert.match(app, /transaction\(raw=>/, 'reactions must merge with the latest seat state');
assert.match(app, /now-S\.ui\.lastReactionAt<700/, 'reaction client rate limit is missing');
assert.match(app, /REACTION_MS = 5000/, 'reactions should expire from the board');
assert.ok(elements(html,'link').some(link=>link.rel==='manifest'&&link.href==='manifest.webmanifest'), 'manifest link is missing');
assert.match(html, /application\/ld\+json/, 'structured game data is missing');
assert.ok(elements(html,'link').some(link=>link.rel==='alternate'&&link.hreflang==='zh-CN'&&link.href==='https://playavalonnow.com/?lang=zh'), 'Chinese homepage alternate is the game page, not the guide');
assert.ok(!elements(html,'link').some(link=>link.rel==='alternate'&&/how-to-play/.test(link.href)), 'game homepage must not claim a guide is its translation');
assert.match(html, /href="how-to-play\/zh-cn\/"/, 'Chinese guide discovery link is missing');
assert.match(html, /hreflang="en"/, 'English localized URL is missing');
for(const page of ['zh-cn/index.html','en/index.html','privacy/index.html','unofficial-notice/index.html']){
  const source=readPublic(page);
  assert.match(source, /<title>[^<]+<\/title>/, `${page} needs a title`);
  assert.ok(elements(source,'meta').some(meta=>meta.name==='description'&&meta.content?.trim()), `${page} needs a description`);
  const canonicalPage={'privacy/index.html':'privacy-policy/en/','unofficial-notice/index.html':'terms/en/'}[page] || 'how-to-play/'+page.replace('index.html','');
  assert.ok(sitemap.includes('/'+canonicalPage+'</loc>'), `${page} canonical is missing from sitemap`);
}
assert.equal(manifest.display, 'standalone');
assert.equal(manifest.start_url, './');
assert.ok(manifest.icons.some(icon=>icon.purpose.includes('maskable')), 'maskable app icon is missing');
assert.match(sw, /request\.mode === 'navigate'/, 'navigation fallback is missing');
assert.match(sw, /url\.origin !== self\.location\.origin/, 'service worker must ignore Firebase and other origins');

console.log('Public experience test: reactions, PWA and SEO checks passed.');
