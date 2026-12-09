// Shared add-ons for the setup checklists: term tooltips, screenshot viewer, staged progress with per-part plaques.
(() => {
  // ---- Term tooltips ----
  for (const trigger of document.querySelectorAll('.term-trigger')) {
    const tip = document.getElementById(trigger.getAttribute('aria-controls'));
    const hide = () => { tip.hidden = true; trigger.setAttribute('aria-expanded', 'false'); };
    const show = () => {
      tip.hidden = false;
      trigger.setAttribute('aria-expanded', 'true');
      const a = trigger.getBoundingClientRect();
      tip.style.left = Math.max(12, Math.min(a.left, innerWidth - tip.offsetWidth - 12)) + 'px';
      const below = a.bottom + 6;
      tip.style.top = (below + tip.offsetHeight <= innerHeight ? below : a.top - tip.offsetHeight - 6) + 'px';
    };
    trigger.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') show(); });
    trigger.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !trigger.matches(':focus-visible') && !tip.contains(e.relatedTarget)) hide(); });
    tip.addEventListener('pointerleave', () => { if (!trigger.matches(':focus-visible')) hide(); });
    trigger.addEventListener('click', e => { e.stopPropagation(); show(); });
    trigger.addEventListener('focus', show);
    trigger.addEventListener('blur', hide);
    document.addEventListener('pointerdown', e => { if (!trigger.contains(e.target) && !tip.contains(e.target)) hide(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') hide(); });
    addEventListener('scroll', hide, { passive: true });
    addEventListener('resize', hide);
  }

  // ---- Screenshot viewer ----
  const viewer = document.getElementById('shot-viewer');
  if (viewer) {
    const full = viewer.querySelector('.viewer-image');
    const caption = viewer.querySelector('#shot-caption');
    let opener = null;
    full.addEventListener('load', () => viewer.style.setProperty('--shot-ratio', full.naturalWidth / full.naturalHeight));
    for (const preview of document.querySelectorAll('.shot-preview')) {
      preview.addEventListener('click', e => {
        e.stopPropagation();
        const img = preview.querySelector('img');
        full.src = img.currentSrc || img.src;
        full.alt = img.alt;
        caption.textContent = preview.closest('figure').querySelector('figcaption').textContent;
        opener = preview;
        viewer.showModal();
      });
    }
    full.addEventListener('click', () => viewer.close());
    viewer.addEventListener('close', () => { if (opener) opener.focus({ preventScroll: true }); });
  }

  // ---- Staged progress ----
  const sections = [...document.querySelectorAll('#sections > .section')].filter(s => s.querySelector('.item[data-key]'));
  const wrap = document.querySelector('.progress-wrap');
  if (!sections.length || !wrap) return;
  const steps = document.createElement('div');
  steps.className = 'progress-steps';
  steps.setAttribute('aria-hidden', 'true');
  const stage = document.createElement('div');
  stage.className = 'progress-stage';
  stage.setAttribute('aria-live', 'polite');
  wrap.append(steps, stage);

  const parts = sections.map((section, i) => {
    const seg = document.createElement('span');
    seg.className = 'progress-step';
    seg.append(document.createElement('i'));
    steps.append(seg);
    const num = section.querySelector('.section__num')?.textContent.trim() || String(i + 1);
    const title = section.querySelector('.section__title')?.textContent.trim() || '';
    const card = section.querySelector('.section__card');
    const doneNote = [...card.querySelectorAll(':scope > .note--green')].find(n => n.querySelector('.note__icon')?.textContent.includes('✅'));
    const plaque = document.createElement('div');
    plaque.className = 'stage-done';
    plaque.hidden = true;
    plaque.innerHTML = '<div class="stage-done__title"></div><div class="stage-done__sub"></div>';
    plaque.querySelector('.stage-done__title').textContent = `🎉 Часть ${Number(num)} пройдена!`;
    plaque.querySelector('.stage-done__sub').textContent = title;
    if (doneNote) doneNote.after(plaque); else card.append(plaque);
    return { seg, items: [...section.querySelectorAll('.item[data-key]')], doneNote, plaque, num: Number(num), title, done: null };
  });

  const burst = el => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const r = el.getBoundingClientRect();
    const colors = ['#fbbf24', '#db2777', '#34d399', '#9d7cff'];
    for (let k = 0; k < 28; k++) {
      const p = document.createElement('span');
      p.className = 'mini-burst';
      const angle = Math.random() * Math.PI * 2, dist = 60 + Math.random() * 90;
      p.style.left = r.left + r.width / 2 + 'px';
      p.style.top = r.top + r.height / 2 + 'px';
      p.style.background = colors[k % colors.length];
      p.style.setProperty('--dx', Math.cos(angle) * dist + 'px');
      p.style.setProperty('--dy', Math.sin(angle) * dist + 'px');
      p.style.setProperty('--rot', Math.random() * 540 + 'deg');
      document.body.append(p);
      setTimeout(() => p.remove(), 1000);
    }
  };

  let first = true;
  const render = () => {
    let current = null;
    for (const part of parts) {
      const checked = part.items.filter(it => it.classList.contains('checked')).length;
      const done = checked === part.items.length;
      part.seg.classList.toggle('is-done', done);
      part.seg.querySelector('i').style.width = (checked / part.items.length) * 100 + '%';
      if (!done && !current) current = part;
      if (done !== part.done) {
        part.plaque.hidden = !done;
        if (part.doneNote) part.doneNote.hidden = done;
        if (done && !first) {
          part.plaque.classList.remove('is-new'); void part.plaque.offsetWidth; part.plaque.classList.add('is-new');
          burst(part.plaque);
        }
        part.done = done;
      }
    }
    for (const part of parts) part.seg.classList.toggle('is-current', part === current);
    stage.classList.toggle('is-all-done', !current);
    stage.innerHTML = current ? 'Сейчас: <b></b>' : '<b>Все части пройдены</b>';
    if (current) stage.querySelector('b').textContent = `часть ${current.num} · ${current.title}`;
    first = false;
  };
  render();
  new MutationObserver(render).observe(document.getElementById('sections'), { subtree: true, attributes: true, attributeFilter: ['class'] });
})();
