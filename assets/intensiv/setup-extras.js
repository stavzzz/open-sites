// Shared add-ons for the setup checklists: term tooltips, screenshot viewer, staged progress with per-part plaques.
(() => {
  // ---- Term tooltips ----
  for (const trigger of document.querySelectorAll('.term-trigger')) {
    const tip = document.getElementById(trigger.getAttribute('aria-controls'));
    document.body.append(tip); // fixed positioning breaks inside animated (transformed) ancestors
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

  // ---- Confirm dialog in the page style (replaces window.confirm) ----
  const confirmDlg = document.createElement('dialog');
  confirmDlg.className = 'confirm-dialog';
  confirmDlg.setAttribute('aria-labelledby', 'confirm-title');
  confirmDlg.setAttribute('aria-describedby', 'confirm-text');
  confirmDlg.innerHTML = '<form method="dialog"><p class="confirm-dialog__title" id="confirm-title"></p><p class="confirm-dialog__text" id="confirm-text"></p>'
    + '<div class="confirm-dialog__actions"><button value="cancel" class="pop-btn pop-btn--ghost" autofocus>Отмена</button>'
    + '<button value="ok" class="pop-btn pop-btn--danger">Сбросить</button></div></form>';
  document.body.append(confirmDlg);
  confirmDlg.addEventListener('click', e => { if (e.target === confirmDlg) confirmDlg.close('cancel'); });
  window.askConfirm = (title, text) => new Promise(resolve => {
    confirmDlg.querySelector('.confirm-dialog__title').textContent = title;
    confirmDlg.querySelector('.confirm-dialog__text').textContent = text;
    confirmDlg.returnValue = '';
    confirmDlg.addEventListener('close', () => resolve(confirmDlg.returnValue === 'ok'), { once: true });
    confirmDlg.showModal();
  });

  // ---- Staged progress ----
  const sections = [...document.querySelectorAll('#sections > .section')].filter(s => s.querySelector('.item[data-key]'));
  const wrap = document.querySelector('.progress-wrap');
  if (!sections.length || !wrap) return;
  const steps = document.createElement('div');
  steps.className = 'progress-steps';
  steps.setAttribute('aria-label', 'Части урока');
  const stage = document.createElement('div');
  stage.className = 'progress-stage';
  stage.setAttribute('aria-live', 'polite');
  wrap.append(steps, stage);
  if (typeof window.resetProgress === 'function') {
    const reset = document.createElement('button');
    reset.type = 'button';
    reset.className = 'progress-reset';
    reset.textContent = 'Сбросить';
    reset.addEventListener('click', () => window.resetProgress());
    wrap.querySelector('.progress-top')?.append(reset);
  }

  // Fast jump (250 ms) to a part, landing just below the sticky progress bar
  // offsetTop ignores fade-in transforms; lazy screenshots above the target grow the page while we travel,
  // so the target is re-measured every frame and corrected for a moment after arrival.
  const docTop = el => { let y = 0; for (; el; el = el.offsetParent) y += el.offsetTop; return y; };
  // A new jump or the user's own scrolling cancels the running one: two settle loops would bounce the page between two parts
  // While a jump runs, the status line and outline stay on its target instead of hopping over the parts in between
  let jumpId = 0, jumpTimer = 0, pinnedJump = -1;
  for (const ev of ['wheel', 'touchstart', 'keydown']) addEventListener(ev, () => { jumpId++; }, { passive: true });
  const jumpTo = part => {
    // Started part → its first unchecked item; untouched or finished part → its title (Stas 10.12.2026)
    const open = part.items.filter(it => !it.classList.contains('checked'));
    const target = open.length && open.length < part.items.length ? open[0] : part.section;
    const id = ++jumpId;
    pinnedJump = id; viewedPart = part; showStage();
    const targetOf = () => Math.max(0, docTop(target) - wrap.offsetHeight - 16);
    // Blocks fade in as you scroll; after a jump they would all fade in at once and the screen flashes dark.
    // Show every block up to the target at once, without the fade.
    const root = document.documentElement;
    root.classList.add('is-jumping');
    const limit = docTop(target) + innerHeight;
    for (const el of document.querySelectorAll('.reveal:not(.is-in)')) if (docTop(el) < limit) el.classList.add('is-in');
    clearTimeout(jumpTimer);
    jumpTimer = setTimeout(() => root.classList.remove('is-jumping'), 600);
    let tries = 0;
    const settle = () => {
      if (id !== jumpId) return;
      const t = targetOf();
      if (Math.abs(scrollY - t) > 2) scrollTo(0, t);
      if (++tries < 15) setTimeout(settle, 100); else { pinnedJump = -1; spy(); }
    };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { settle(); return; }
    // Skip the content in between and glide only the last third of a screen:
    // flying past thousands of pixels per frame strobes the whole page
    const gap = targetOf() - scrollY;
    scrollTo(0, targetOf() - Math.sign(gap) * Math.min(Math.abs(gap), innerHeight / 3));
    const from = scrollY, t0 = performance.now(), dur = 250;
    const step = now => {
      if (id !== jumpId) return;
      const k = Math.min(1, (now - t0) / dur), ease = 1 - Math.pow(1 - k, 3);
      scrollTo(0, from + (targetOf() - from) * ease);
      if (k < 1) requestAnimationFrame(step); else settle();
    };
    requestAnimationFrame(step);
  };

  const parts = sections.map((section, i) => {
    const num = section.querySelector('.section__num')?.textContent.trim() || String(i + 1);
    const title = section.querySelector('.section__title')?.textContent.trim() || '';
    const seg = document.createElement('button');
    seg.type = 'button';
    seg.className = 'progress-step';
    seg.setAttribute('aria-label', `Перейти к части ${Number(num)}: ${title}`);
    const bar = document.createElement('span');
    bar.className = 'progress-step__bar';
    bar.append(document.createElement('i'));
    seg.append(bar);
    steps.append(seg);
    const card = section.querySelector('.section__card');
    const doneNote = [...card.querySelectorAll(':scope > .note--green')].find(n => n.querySelector('.note__icon')?.textContent.includes('✅'));
    const plaque = document.createElement('div');
    plaque.className = 'stage-done';
    plaque.hidden = true;
    plaque.innerHTML = '<div class="stage-done__title"></div><div class="stage-done__sub"></div>';
    plaque.querySelector('.stage-done__title').textContent = `🎉 Часть ${Number(num)} пройдена!`;
    plaque.querySelector('.stage-done__sub').textContent = title;
    if (doneNote) doneNote.after(plaque); else card.append(plaque);
    return { seg, section, items: [...section.querySelectorAll('.item[data-key]')], doneNote, plaque, num: Number(num), title, done: null };
  });

  // Inactive buttons stay hoverable and show why they are inactive (a disabled button gets no hover)
  const setOff = (btn, off, tip) => {
    btn.classList.add('has-tip');
    btn.setAttribute('aria-disabled', String(off));
    if (off) btn.dataset.tip = tip; else { delete btn.dataset.tip; btn.classList.remove('show-tip'); }
  };
  document.addEventListener('click', e => {
    const btn = e.target.closest('.has-tip[aria-disabled="true"]');
    if (!btn) return;
    e.preventDefault(); e.stopPropagation(); // capture phase: the button's own handlers never run
    btn.classList.add('show-tip'); // taps have no hover: show the hint for a moment
    clearTimeout(btn.tipTimer); btn.tipTimer = setTimeout(() => btn.classList.remove('show-tip'), 2000);
  }, true);

  // Part popover: hover a segment (tap on phones) → mark the whole part or reset it
  const pop = document.createElement('div');
  pop.className = 'part-pop';
  pop.hidden = true;
  pop.innerHTML = '<div class="part-pop__title"></div><div class="part-pop__meta"></div><div class="part-pop__actions">'
    + '<button type="button" class="pop-btn pop-btn--green" data-act="all">✓ Отметить все</button>'
    + '<button type="button" class="pop-btn pop-btn--reset" data-act="reset">Сбросить</button>'
    + '<button type="button" class="pop-btn pop-btn--violet" data-act="go">Перейти к части →</button></div>';
  let popPart = null, hideTimer = 0, switchTimer = 0, quiet = false, lastPointer = '';
  const fillPop = () => {
    const checked = popPart.items.filter(it => it.classList.contains('checked')).length;
    pop.querySelector('.part-pop__title').textContent = `Часть ${popPart.num} · ${popPart.title}`;
    pop.querySelector('.part-pop__meta').textContent = `Отмечено ${checked} из ${popPart.items.length}`;
    setOff(pop.querySelector('[data-act="all"]'), checked === popPart.items.length, 'Все пункты этой части уже отмечены');
    setOff(pop.querySelector('[data-act="reset"]'), checked === 0, 'В этой части пока нет отмеченных пунктов');
  };
  const showPop = (part, byTouch = false) => {
    clearTimeout(hideTimer); clearTimeout(switchTimer);
    popPart = part;
    part.seg.after(pop);
    pop.querySelector('[data-act="go"]').hidden = !byTouch;
    if (pop.hidden) pop.classList.add('is-enter'); // fade in only when the card appears, not when it moves to another part
    pop.hidden = false;
    fillPop();
    // Below the segment; above it when the bar has not stuck yet and the card would leave the screen
    const w = wrap.getBoundingClientRect(), s = part.seg.getBoundingClientRect(), h = pop.offsetHeight;
    const left = s.left + s.width / 2 - w.left - pop.offsetWidth / 2;
    const up = s.bottom + 4 + h > innerHeight && s.top - 4 - h >= 0;
    pop.classList.toggle('is-up', up);
    pop.style.left = Math.max(8, Math.min(left, w.width - pop.offsetWidth - 8)) + 'px';
    pop.style.top = (up ? s.top - w.top - 4 - h : s.bottom - w.top + 4) + 'px';
  };
  const hidePop = () => { clearTimeout(hideTimer); clearTimeout(switchTimer); pop.hidden = true; popPart = null; };
  const focusSeg = part => { quiet = true; part.seg.focus({ preventScroll: true }); quiet = false; };
  const hideSoon = () => { clearTimeout(hideTimer); hideTimer = setTimeout(hidePop, 200); };
  const setPart = (part, on) => {
    for (const it of part.items) {
      const cb = it.querySelector('input[type="checkbox"]');
      if (cb.checked === on) continue;
      cb.checked = on;
      cb.dispatchEvent(new Event('change'));
    }
  };
  for (const part of parts) {
    const { seg } = part;
    seg.addEventListener('pointerenter', e => {
      if (e.pointerType !== 'mouse') return;
      clearTimeout(switchTimer); clearTimeout(hideTimer); // back from its own card: keep the card open
      // While another card is open, wait a moment: the mouse may be crossing this segment on its way to that card
      if (pop.hidden) showPop(part); else if (popPart !== part) switchTimer = setTimeout(() => showPop(part), 150);
    });
    seg.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { clearTimeout(switchTimer); hideSoon(); } });
    seg.addEventListener('pointerdown', e => { lastPointer = e.pointerType; });
    seg.addEventListener('focus', () => { if (!quiet && seg.matches(':focus-visible')) showPop(part); });
    seg.addEventListener('click', () => {
      const byTouch = lastPointer === 'touch' || lastPointer === 'pen';
      lastPointer = '';
      if (!byTouch) {
        // A bar that has not stuck yet flies to the top from under the mouse: its card would hang off screen
        if (wrap.getBoundingClientRect().top > 1) hidePop();
        jumpTo(part);
      }
      else if (popPart === part) hidePop();
      else showPop(part, true);
    });
  }
  pop.addEventListener('pointerenter', () => { clearTimeout(hideTimer); clearTimeout(switchTimer); });
  pop.addEventListener('animationend', () => pop.classList.remove('is-enter'));
  pop.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') hideSoon(); });
  steps.addEventListener('focusout', e => { if (!steps.contains(e.relatedTarget)) hidePop(); });
  document.addEventListener('pointerdown', e => { if (!steps.contains(e.target)) hidePop(); });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || !popPart) return;
    const part = popPart, inside = pop.contains(document.activeElement);
    hidePop();
    if (inside) focusSeg(part);
  });
  pop.addEventListener('click', async e => {
    const act = e.target.closest('[data-act]')?.dataset.act, part = popPart;
    if (!act || !part) return;
    hidePop();
    if (act === 'go') { jumpTo(part); return; }
    if (act === 'all') setPart(part, true);
    else if (await window.askConfirm(`Сбросить прогресс части ${part.num}?`, `Галочки в части «${part.title}» снимутся. Остальные части не изменятся.`)) setPart(part, false);
    focusSeg(part);
  });

  // Full-screen salute: fireworks bursts plus a confetti shower. Same show for every part and for the finish.
  const celebrate = (() => {
    let canvas, ctx, parts = [], rockets = [], running = false, dpr = 1;
    const colors = ['#fbbf24', '#fcd34d', '#db2777', '#f472b6', '#34d399', '#6ee7b7', '#9d7cff', '#7c5bf5', '#ffffff'];
    const pick = a => a[Math.floor(Math.random() * a.length)];
    const size = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const ensure = () => {
      if (canvas) return;
      canvas = document.createElement('canvas');
      canvas.setAttribute('aria-hidden', 'true');
      canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9998';
      document.body.append(canvas);
      ctx = canvas.getContext('2d');
      size();
      addEventListener('resize', size);
    };
    const explode = (x, y) => {
      const hue = pick(colors), n = 110 + Math.floor(Math.random() * 50);
      for (let i = 0; i < n; i++) {
        const a = (Math.PI * 2 * i) / n + Math.random() * 0.2, v = 3 + Math.random() * 7;
        parts.push({ kind: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, decay: 0.009 + Math.random() * 0.01,
                     color: Math.random() < 0.75 ? hue : pick(colors), r: 2.2 + Math.random() * 2.4 });
      }
      parts.push({ kind: 'flash', x, y, life: 1, decay: 0.06, r: 110 });
    };
    const confetti = n => {
      for (let i = 0; i < n; i++) {
        parts.push({ kind: 'paper', x: Math.random() * innerWidth, y: -20 - Math.random() * innerHeight * 0.6,
                     vx: (Math.random() - 0.5) * 2, vy: 2 + Math.random() * 3.5, rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.3,
                     w: 6 + Math.random() * 6, h: 8 + Math.random() * 10, color: pick(colors), life: 1, sway: Math.random() * 6.28 });
      }
    };
    const frame = () => {
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      for (const r of rockets) {
        r.y += r.vy; r.vy += 0.12; r.trail.push([r.x, r.y]); if (r.trail.length > 4) r.trail.shift();
        ctx.strokeStyle = r.color; ctx.lineWidth = 2; ctx.beginPath();
        r.trail.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
        if (r.vy >= -1 || r.y <= r.targetY) { r.done = true; explode(r.x, r.y); }
      }
      rockets = rockets.filter(r => !r.done);
      ctx.globalCompositeOperation = 'lighter';
      for (const p of parts) {
        if (p.kind === 'spark') {
          p.x += p.vx; p.y += p.vy; p.vx *= 0.985; p.vy = p.vy * 0.985 + 0.06; p.life -= p.decay;
          ctx.globalAlpha = Math.max(p.life, 0); ctx.fillStyle = p.color;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.29); ctx.fill();
        } else if (p.kind === 'flash') {
          p.life -= p.decay;
          const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
          g.addColorStop(0, `rgba(255,255,255,${Math.max(p.life, 0) * 0.6})`); g.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.29); ctx.fill();
        }
      }
      ctx.globalCompositeOperation = 'source-over';
      for (const p of parts) {
        if (p.kind !== 'paper') continue;
        p.sway += 0.05; p.x += p.vx + Math.sin(p.sway) * 0.8; p.y += p.vy; p.rot += p.vr;
        if (p.y > innerHeight + 30) p.life = 0;
        ctx.globalAlpha = 1; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.fillStyle = p.color; ctx.fillRect(-p.w / 2, -p.h / 2 * Math.abs(Math.cos(p.sway)), p.w, p.h * Math.abs(Math.cos(p.sway)) + 1);
        ctx.restore();
      }
      ctx.globalAlpha = 1;
      parts = parts.filter(p => p.life > 0);
      if (parts.length || rockets.length) requestAnimationFrame(frame);
      else { running = false; ctx.clearRect(0, 0, innerWidth, innerHeight); }
    };
    return () => {
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      ensure();
      const launches = 14;
      for (let i = 0; i < launches; i++) {
        setTimeout(() => {
          rockets.push({ x: innerWidth * (0.1 + Math.random() * 0.8), y: innerHeight + 10, vy: -(17 + Math.random() * 5),
                         targetY: innerHeight * (0.12 + Math.random() * 0.35), color: pick(colors), trail: [] });
          if (!running) { running = true; requestAnimationFrame(frame); }
        }, i * 180 + Math.random() * 120);
      }
      confetti(Math.round(Math.min(260, innerWidth / 4)));
      if (!running) { running = true; requestAnimationFrame(frame); }
    };
  })();
  window.launchConfetti = celebrate;

  // Status line follows the part on screen: green «Пройдено», amber «Сейчас» / «В процессе», red «Не пройдено» (Stas 09.12.2026)
  const STAGE = { done: ['s-done', '✅ Пройдено'], current: ['s-now', '⏳ Сейчас'], progress: ['s-now', '⏳ В процессе'], todo: ['s-todo', '🔴 Не пройдено'] };
  let currentPart = null, viewedPart = null;
  const showStage = () => {
    const part = viewedPart || currentPart;
    for (const p of parts) {
      p.seg.classList.toggle('is-viewed', p === part);
      p.seg.dataset.status = p.status;
    }
    stage.className = 'progress-stage';
    if (!part) { stage.classList.add('s-done'); stage.textContent = '✅ Все части пройдены'; return; }
    const [cls, label] = STAGE[part.status];
    stage.classList.add(cls);
    stage.textContent = `${label}: часть ${part.num} · ${part.title}`;
  };
  let spyQueued = false;
  const spy = () => {
    spyQueued = false;
    if (pinnedJump === jumpId) return;
    const line = scrollY + wrap.getBoundingClientRect().bottom + 24;
    let seen = null;
    for (const p of parts) if (docTop(p.section) <= line) seen = p;
    if (seen !== viewedPart) { viewedPart = seen; showStage(); }
  };
  addEventListener('scroll', () => { if (!spyQueued) { spyQueued = true; requestAnimationFrame(spy); } }, { passive: true });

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
          celebrate();
        }
        part.done = done;
      }
    }
    for (const part of parts) {
      const checked = part.items.filter(it => it.classList.contains('checked')).length;
      part.status = part.done ? 'done' : part === current ? 'current' : checked ? 'progress' : 'todo';
      part.seg.classList.toggle('is-current', part === current);
      part.seg.classList.toggle('is-todo', part.status === 'todo');
    }
    currentPart = current;
    showStage();
    if (popPart) fillPop();
    const any = parts.some(p => p.items.some(it => it.classList.contains('checked')));
    for (const b of document.querySelectorAll('.progress-reset, .btn-reset')) setOff(b, !any, 'Пока нечего сбрасывать: ни одна галочка не отмечена');
    first = false;
  };
  render();
  spy();
  new MutationObserver(render).observe(document.getElementById('sections'), { subtree: true, attributes: true, attributeFilter: ['class'] });
})();
