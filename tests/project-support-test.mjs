import {readPublic} from './helpers/site.mjs';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { elements } from './helpers/html.mjs';

const root=new URL('../',import.meta.url);
const projectSource=readPublic('assets/js/project.js');
const localeSource=readPublic('assets/js/locales.js');
function project(source=projectSource){
  const context={window:{},URL};
  vm.runInNewContext(localeSource,context);
  vm.runInNewContext(readPublic('assets/js/project-copy.js'),context);
  vm.runInNewContext(source,context);
  return context.window;
}
const window=project();
for(const {id} of window.AvalonLocales.languages){
  const html=window.AvalonProject.render(id);
  assert.ok(window.AvalonProject.title(id).trim(),id+' title');
  const attribution=window.AvalonLocales.studioAttribution[id];
  assert.ok(attribution?.includes('{studio}'),id+' localized studio attribution');
  if(id!=='en') assert.notEqual(attribution,window.AvalonLocales.studioAttribution.en,id+' attribution is translated');
  assert.equal(elements(html,'h1').length,1,id+' single page heading');
  assert.equal(elements(html,'h2').length,5,id+' features, contact, feedback, support and credits have clear headings');
  assert.match(html,/Zerovora Studio/,id+' studio attribution and business contact are visible');
  assert.doesNotMatch(html,/project-status/,id+' no separate status banner; the fan-project notice sits with the credits');
  assert.match(html,/class="project-notice"/,id+' fan-project notice is kept');
  assert.ok(html.indexOf('class="project-overview"')<html.indexOf('class="project-original"'),id+' original-game credit sits in the credits section');
  assert.ok(html.indexOf('class="project-contact-section"')<html.indexOf('class="project-support-simple"'),id+' contact precedes optional support');
  const links=elements(html,'a');
  assert.doesNotMatch(html,/github\.com|linkedin\.com|Lorraine|hello@playavalonnow\.com/,id+' studio contact does not expose personal profiles');
  const mail=links.filter(l=>l.href.startsWith('mailto:'));
  assert.deepEqual(mail.map(l=>l.href),['mailto:zerovora.studio@gmail.com','mailto:zerovora.studio@gmail.com'],id+' contact and no-script feedback use the studio address');
  assert.ok(links.filter(l=>!l.href.startsWith('mailto:')).every(l=>l.target==='_blank'&&l.rel==='noopener noreferrer'),id+' external links');
  assert.equal(links.length,4,id+' verified payment link and contact address are active');
  assert.doesNotMatch(html,/<iframe|<script|<form/i,id+' no payment embed or form');
  assert.doesNotMatch(html,/Claude Code|OpenAI Codex|GPT/,id+' public credits describe the work without tool names');
  assert.ok(html.includes(window.AvalonLocales.credits[id].text),id+' artwork statement is visible');
}
assert.equal(window.AvalonProject.title('unknown'),window.AvalonProject.title('en'));
for(const url of ['javascript:alert(1)','http://example.com','https://user:pass@example.com','not a URL']){
  const invalid=project(projectSource.replace("support: 'https://paypal.me/lorrainewongss/5USD'","support: "+JSON.stringify(url))).AvalonProject.render('en');
  assert.equal(elements(invalid,'a').length,3,'unsafe payment URL must stay hidden');
}
const enabled=project(projectSource.replace("support: 'https://paypal.me/lorrainewongss/5USD'",`support: 'https://example.com/support?note=%22%3E%3Cscript%3E'`)).AvalonProject.render('en');
assert.equal(elements(enabled,'a').length,4,'approved HTTPS payment page can be enabled');
for(const email of ['someone@gmail.com','x@playavalonnow.com.evil.example','"><script>@playavalonnow.com']){
  const html=project(projectSource.replace("studioEmail: 'zerovora.studio@gmail.com'","studioEmail: "+JSON.stringify(email))).AvalonProject.render('en');
  assert.equal(elements(html,'a').filter(l=>l.href.startsWith('mailto:')).length,0,'unapproved studio contacts stay hidden');
}
assert.ok(elements(enabled,'a').some(l=>l.href.startsWith('https://example.com/')));
assert.match(enabled,/Payments are handled by PayPal/);
assert.doesNotMatch(enabled,/<details|<summary/,'payment note is visible without expanding a disclosure');
const page=readPublic('support/index.html');
assert.match(page,/https:\/\/paypal\.me\/lorrainewongss/,'static fallback links the approved support page');
assert.match(readPublic('assets/js/site-shell.js'),/support:'about'/,'named About route');
assert.match(readPublic('assets/js/app.js'),/support\//,'legacy support fallback');
console.log('Project page: nine languages, studio contact, safe external URLs and static fallback.');
