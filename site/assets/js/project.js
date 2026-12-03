/* Public project story and optional external contact/support links.
 * Only edit these URLs after the maintainer supplies the exact account URLs.
 * The only email address allowed here is the owner-approved public contact (29 November 2026).
 * Never put payment credentials, personal email addresses or donor data in this file. */
window.AvalonProject = (() => {
  const config = {
    github: 'https://github.com/LorraineWong',
    linkedin: 'https://www.linkedin.com/in/lorrainewongyiting/',
    support: 'https://paypal.me/lorrainewongss',
    email: 'hello@playavalonnow.com'
  };
  const copy = PROJECT_COPY;
  const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function externalURL(value, hosts) {
    try {
      const url = new URL(value);
      return url.protocol === 'https:' && !url.username && !url.password && (!hosts || hosts.includes(url.hostname)) ? url.href : '';
    } catch { return ''; }
  }
  const link = (href, text, cls='') => '<a'+(cls?' class="'+cls+'"':'')+' href="'+escape(href)+'" target="_blank" rel="noopener noreferrer">'+(window.AvalonShell?.socialIcon(href.includes('github.com')?'github':href.includes('linkedin.com')?'linkedin':href.includes('indieboardsandcards.com')?'external':'heart')||'')+escape(text)+'</a>';
  // The in-page feedback form needs feedback.js; without it the email and GitHub links remain.
  const feedbackCopy=lang=>window.AvalonFeedback&&window.AvalonFeedbackCopy?(window.AvalonFeedbackCopy[lang]||window.AvalonFeedbackCopy.en):null;
  function render(lang) {
    const c=copy[lang] || copy.en;
    const credits=window.AvalonLocales?.credits[lang] || window.AvalonLocales?.credits.en;
    const github=externalURL(config.github,['github.com']);
    const linkedin=externalURL(config.linkedin,['www.linkedin.com','linkedin.com']);
    const support=externalURL(config.support);
    const email=/^[a-z0-9.]+@playavalonnow\.com$/.test(config.email||'')?config.email:'';
    const f=feedbackCopy(lang);
    const contacts='<nav class="project-contact" aria-label="'+escape(c.contact)+'">'+(email?'<a class="project-email" href="mailto:'+escape(email)+'">'+(window.AvalonShell?.socialIcon('mail')||'')+'<span>'+escape(email)+'</span></a>':'')+(github?link(github,'GitHub'):'')+(linkedin?link(linkedin,'LinkedIn'):'')+'</nav>';
    const plain=(href,text)=>'<a href="'+escape(href)+'" target="_blank" rel="noopener noreferrer">'+escape(text)+'</a>';
    const issues=()=>'<nav class="project-feedback" aria-label="'+escape(c.contact)+'">'+link('https://github.com/LorraineWong/avalon/issues',c.feedback,'text-action')+link('https://github.com/LorraineWong/avalon/security/advisories/new',c.report,'text-action')+'</nav>';
    const original='<p class="project-original">'+escape(c.original)+' '+link('https://indieboardsandcards.com/our-games/the-resistance-avalon/',c.originalLink,'text-action')+'</p>';
    return '<header class="document-header project-intro"><h1>'+escape(c.title)+'</h1><p class="document-lead">'+escape(c.story)+'</p></header>'+
      '<div class="about-grid"><div class="about-main">'+
      (c.highlights?'<section class="project-overview" aria-labelledby="overview-title"><h2 id="overview-title">'+escape(c.highlightsTitle)+'</h2><ul class="project-highlights">'+c.highlights.map((item,i)=>'<li><span class="feature-number" aria-hidden="true">'+String(i+1).padStart(2,'0')+'</span><span>'+escape(item)+'</span></li>').join('')+'</ul></section>':'')+
      (credits?'<section id="project-credits" class="project-credits-simple" aria-labelledby="credits-title"><h2 id="credits-title">'+escape(credits.title)+'</h2><p>'+escape(credits.text)+'</p>'+original+'<p class="project-notice">'+escape(c.notice)+'</p></section>':original+'<p class="project-notice">'+escape(c.notice)+'</p>')+'</div>'+
      '<aside class="about-sidebar">'+(f?'<section id="feedback" class="project-feedback-section" aria-labelledby="feedback-title"><h2 id="feedback-title">'+escape(f.sectionTitle)+'</h2><p>'+escape(f.sectionText)+'</p><p class="support-action"><button type="button" class="button" data-fb-open>'+(window.AvalonShell?.socialIcon('message')||'')+escape(f.open)+'</button></p>'+'<p class="project-small project-alt">'+escape(f.githubAlt)+'<br>'+plain('https://github.com/LorraineWong/avalon/issues',c.feedback)+' · '+plain('https://github.com/LorraineWong/avalon/security/advisories/new',c.report)+'</p></section>':'')+
      '<section id="contact" class="project-contact-section" aria-labelledby="contact-title"><h2 id="contact-title">'+escape(f?f.contactTitle:c.contact)+'</h2>'+contacts+'<p class="project-small">'+escape(c.rightsContact)+(c.collab?' '+escape(c.collab):'')+'</p>'+(f?'':issues())+'</section>'+
      '<section class="project-support-simple" aria-labelledby="support-title"><h2 id="support-title">'+escape(c.supportTitle)+'</h2><p>'+escape(c.support)+'</p>'+
      (support?'<p class="support-action">'+link(support,c.pay,'button')+'</p>':'<p>'+escape(c.pending)+'</p>')+
      '<p class="project-small">'+escape(c.free)+'</p>'+
      '<details class="project-details"><summary>'+escape(c.otherTitle)+'</summary><p>'+escape(c.other)+'</p></details>'+
      (support?'<details class="project-details"><summary>'+escape(c.paymentTitle)+'</summary><p>'+escape(c.payment)+'</p></details>':'')+'</section></aside></div>';

  }
  return {title:lang=>(copy[lang] || copy.en).title, render};
})();
