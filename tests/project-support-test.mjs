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
  assert.equal(elements(html,'h1').length,1,id+' single page heading');
  assert.equal(elements(html,'h2').length,4,id+' highlights, credits, contact and support have clear section headings');
  assert.ok(/licens|授权|授權|лиценз|licencia|licenciamento|cấp phép|ライセンス|라이선스/i.test(html),id+' licensing and collaboration contact is visible');
  assert.doesNotMatch(html,/project-status/,id+' no separate status banner; the fan-project notice sits with the credits');
  assert.match(html,/class="project-notice"/,id+' fan-project notice is kept');
  assert.ok(html.indexOf('class="project-overview"')<html.indexOf('class="project-original"'),id+' original-game credit sits in the credits section');
  assert.ok(html.indexOf('class="project-contact-section"')<html.indexOf('class="project-support-simple"'),id+' contact precedes optional support');
  const links=elements(html,'a');
  assert.ok(links.some(l=>l.href==='https://github.com/LorraineWong'),id+' approved GitHub profile');
  assert.ok(links.some(l=>l.href==='https://www.linkedin.com/in/lorrainewongyiting/'),id+' approved LinkedIn profile');
  assert.ok(links.some(l=>l.href.endsWith('/security/advisories/new')),id+' private reporting');
  const mail=links.filter(l=>l.href.startsWith('mailto:'));
  assert.deepEqual(mail.map(l=>l.href),['mailto:hello@playavalonnow.com'],id+' only the approved public contact address');
  assert.ok(links.filter(l=>!l.href.startsWith('mailto:')).every(l=>l.target==='_blank'&&l.rel==='noopener noreferrer'),id+' external links');
  assert.equal(links.length,7,id+' verified payment link and contact address are active');
  assert.doesNotMatch(html,/<iframe|<script|<form/i,id+' no payment embed or form');
  assert.match(html,/Claude Code/);assert.match(html,/OpenAI Codex/);assert.match(html,/GPT/);
}
assert.equal(window.AvalonProject.title('unknown'),window.AvalonProject.title('en'));
for(const url of ['javascript:alert(1)','http://example.com','https://user:pass@example.com','not a URL']){
  const invalid=project(projectSource.replace("support: 'https://paypal.me/lorrainewongss'","support: "+JSON.stringify(url))).AvalonProject.render('en');
  assert.equal(elements(invalid,'a').length,6,'unsafe payment URL must stay hidden');
}
const enabled=project(projectSource.replace("support: 'https://paypal.me/lorrainewongss'",`support: 'https://example.com/support?note=%22%3E%3Cscript%3E'`)).AvalonProject.render('en');
assert.equal(elements(enabled,'a').length,7,'approved HTTPS payment page can be enabled');
for(const email of ['someone@gmail.com','x@playavalonnow.com.evil.example','"><script>@playavalonnow.com']){
  const html=project(projectSource.replace("email: 'hello@playavalonnow.com'","email: "+JSON.stringify(email))).AvalonProject.render('en');
  assert.doesNotMatch(html,/mailto:/,'only a playavalonnow.com contact address is shown');
}
assert.ok(elements(enabled,'a').some(l=>l.href.startsWith('https://example.com/')));
assert.match(enabled,/external payment provider/);
const page=readPublic('support/index.html');
assert.match(page,/https:\/\/paypal\.me\/lorrainewongss/,'static fallback links the approved support page');
assert.match(readPublic('assets/js/site-shell.js'),/support:'about'/,'named About route');
assert.match(readPublic('assets/js/app.js'),/support\//,'legacy support fallback');
console.log('Project page: nine languages, approved social links, pending payment state, safe external URLs and static fallback.');
