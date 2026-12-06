/* Public project story and optional external contact/support links.
 * Only edit these URLs after the maintainer supplies the exact account URLs.
 * Email addresses must be owner-approved public contacts (studio added 6 December 2026).
 * Never put payment credentials, personal email addresses or donor data in this file. */
window.AvalonProject = (() => {
  const config = {
    support: 'https://paypal.me/lorrainewongss/5USD',
    studioEmail: 'zerovora.studio@gmail.com'
  };
  const copy = PROJECT_COPY;
  const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function externalURL(value, hosts) {
    try {
      const url = new URL(value);
      return url.protocol === 'https:' && !url.username && !url.password && (!hosts || hosts.includes(url.hostname)) ? url.href : '';
    } catch { return ''; }
  }
  const link = (href, text, cls='') => '<a'+(cls?' class="'+cls+'"':'')+' href="'+escape(href)+'" target="_blank" rel="noopener noreferrer">'+(window.AvalonShell?.socialIcon(href.includes('indieboardsandcards.com')?'external':'heart')||'')+escape(text)+'</a>';
  // The in-page feedback form needs feedback.js; without it the studio email remains.
  const feedbackCopy=lang=>window.AvalonFeedback&&window.AvalonFeedbackCopy?(window.AvalonFeedbackCopy[lang]||window.AvalonFeedbackCopy.en):null;
  function render(lang) {
    const c=copy[lang] || copy.en;
    const credits=window.AvalonLocales?.credits[lang] || window.AvalonLocales?.credits.en;
    const support=externalURL(config.support);
    const studioEmail=config.studioEmail==='zerovora.studio@gmail.com'?config.studioEmail:'';
    const f=feedbackCopy(lang);
    const icon=name=>window.AvalonShell?.socialIcon(name)||'';
    const contacts=studioEmail?'<a class="project-email project-action" href="mailto:'+escape(studioEmail)+'">'+icon('mail')+'<span class="project-email-copy"><span class="project-email-address">'+escape(studioEmail)+'</span></span></a>':'';
    const feedbackAction=f?'<button type="button" class="project-action" data-fb-open>'+icon('message')+escape(c.feedbackAction)+'</button>':studioEmail?'<a class="project-action" href="mailto:'+escape(studioEmail)+'">'+icon('mail')+escape(c.emailAction)+'</a>':'';
    const original='<p class="project-original">'+escape(c.original)+' '+link('https://indieboardsandcards.com/our-games/the-resistance-avalon/',c.originalLink,'project-original-link')+'</p><p class="project-thanks">'+escape(c.thanks)+'</p>';
    return '<header class="document-header project-intro"><div class="project-heading"><h1>'+escape(c.title)+'</h1></div><p class="document-lead">'+escape(c.story)+'</p></header>'+
      '<section class="project-overview" aria-labelledby="overview-title"><h2 id="overview-title">'+escape(c.highlightsTitle)+'</h2><ul class="project-highlights">'+c.features.map((item,i)=>'<li><div class="project-feature-heading"><h3>'+escape(item.title)+'</h3></div><p>'+escape(item.text)+'</p></li>').join('')+'</ul></section>'+
      '<section id="contact" class="project-contact-section" aria-labelledby="contact-title"><h2 id="contact-title">'+escape(c.contact)+'</h2><div class="project-section-body"><p class="project-contact-intro">'+escape(c.collab)+'</p><div class="project-contact-action">'+contacts+'</div><p class="project-contact-note">'+escape(c.security)+'</p></div></section>'+
      '<div class="project-actions"><section id="feedback" class="project-feedback-section" aria-labelledby="feedback-title"><h2 id="feedback-title">'+escape(c.feedbackTitle)+'</h2><div class="project-section-body"><p>'+escape(c.feedbackIntro)+'</p><div class="support-action">'+feedbackAction+'</div></div></section>'+
      '<section class="project-support-simple" aria-labelledby="support-title"><h2 id="support-title">'+escape(c.supportTitle)+'</h2><div class="project-section-body"><p>'+escape(c.support)+'</p><div class="support-action">'+(support?link(support,c.pay,'project-action'):'<p>'+escape(c.pending)+'</p>')+'</div>'+(support?'<p class="project-support-note">'+escape(c.supportNote)+'</p>':'')+'</div></section></div>'+
      (credits?'<section id="project-credits" class="project-credits-simple" aria-labelledby="credits-title"><h2 id="credits-title">'+escape(credits.title)+'</h2><div class="project-credit-body"><p>'+escape(c.studioWork)+' '+escape(credits.text)+'</p><div class="project-original-credit">'+original+'</div><p class="project-notice">'+escape(c.notice)+'</p></div></section>':original+'<p class="project-notice">'+escape(c.notice)+'</p>');
  }

  return {title:lang=>(copy[lang] || copy.en).title, render};
})();
