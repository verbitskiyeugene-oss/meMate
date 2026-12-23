// Review helper, not part of the design: a Desktop / Mobile switch above the page.
// Mobile opens the same page in a 390 px frame. Add #mobile to the link to open it straight away.
(() => {
  if (window !== window.top) { document.documentElement.classList.add('framed'); return; }
  const bar = document.createElement('div');
  bar.className = 'preview-bar';
  bar.innerHTML = '<div role="group" aria-label="Preview size"><button data-view="desktop">Desktop</button><button data-view="mobile">Mobile</button></div>';
  document.body.prepend(bar);
  const stage = document.createElement('div');
  stage.className = 'preview-stage';
  stage.hidden = true;
  bar.after(stage);
  function show(view) {
    const mobile = view === 'mobile';
    if (mobile && !stage.firstChild) {
      const f = document.createElement('iframe');
      f.title = 'Mobile version';
      f.src = location.pathname + '?t=' + Date.now(); // always the latest version, not a cached one
      stage.append(f);
    }
    stage.hidden = !mobile;
    document.documentElement.classList.toggle('preview-mobile', mobile);
    if (mobile) scrollTo(0, 0);
    bar.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.view === view));
    dispatchEvent(new Event('resize')); // the task scrollbar measures itself again
    history.replaceState(null, '', mobile ? '#mobile' : location.pathname);
  }
  bar.addEventListener('click', e => { const b = e.target.closest('button'); if (b) show(b.dataset.view); });
  show(location.hash === '#mobile' && innerWidth > 760 ? 'mobile' : 'desktop');
})();
