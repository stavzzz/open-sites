const storageKey = document.body.dataset.storageKey;
const items = [...document.querySelectorAll('.item[data-key]')];
const done = document.getElementById('doneBlock');
const count = document.getElementById('progressCount');
const fill = document.getElementById('progressFill');
let state = {};

try {
  const saved = localStorage.getItem(storageKey);
  if (saved) {
    state = JSON.parse(saved) || {};
  } else if (document.body.dataset.importFrom) {
    const old = JSON.parse(localStorage.getItem(document.body.dataset.importFrom)) || {};
    for (const key of ['chatgpt-register', 'chatgpt-pay', 'codex-check']) {
      if (old[key]) state[key] = true;
    }
    localStorage.setItem(storageKey, JSON.stringify(state));
  }
} catch { /* Checkboxes also work without browser storage. */ }

function updateProgress() {
  const checked = items.filter(item => item.querySelector('input').checked).length;
  count.textContent = checked + ' / ' + items.length;
  fill.style.width = (100 * checked / items.length) + '%';
  done.hidden = checked !== items.length;
}

function save() {
  try { localStorage.setItem(storageKey, JSON.stringify(state)); } catch {}
}

for (const item of items) {
  const input = item.querySelector('input');
  input.checked = Boolean(state[item.dataset.key]);
  item.classList.toggle('checked', input.checked);
  input.addEventListener('change', () => {
    state[item.dataset.key] = input.checked;
    item.classList.toggle('checked', input.checked);
    save();
    updateProgress();
  });
}
updateProgress();

document.getElementById('resetProgress').addEventListener('click', () => {
  if (!confirm('Сбросить все отметки на этой странице?')) return;
  for (const item of items) {
    delete state[item.dataset.key];
    item.querySelector('input').checked = false;
    item.classList.remove('checked');
  }
  save();
  updateProgress();
});

for (const button of document.querySelectorAll('[data-copy-target]')) {
  const label = button.textContent;
  let restoreLabel;
  button.addEventListener('click', async () => {
    const source = document.getElementById(button.dataset.copyTarget);
    let copied;
    try {
      await navigator.clipboard.writeText(source.textContent);
      copied = true;
    } catch {
      const range = document.createRange();
      range.selectNodeContents(source);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      copied = document.execCommand('copy');
    }
    clearTimeout(restoreLabel);
    button.classList.toggle('is-copied', copied);
    button.textContent = copied ? '✅ Скопировано!' : 'Текст выделен. Нажмите Ctrl/Cmd+C';
    restoreLabel = setTimeout(() => {
      button.classList.remove('is-copied');
      button.textContent = label;
    }, 2000);
  });
}

for (const trigger of document.querySelectorAll('.term-trigger')) {
  const tip = document.getElementById(trigger.getAttribute('aria-controls'));
  function hide() {
    tip.hidden = true;
    trigger.setAttribute('aria-expanded', 'false');
  }
  function show() {
    tip.hidden = false;
    trigger.setAttribute('aria-expanded', 'true');
    const anchor = trigger.getBoundingClientRect();
    const left = Math.min(anchor.left, innerWidth - tip.offsetWidth - 12);
    tip.style.left = Math.max(12, left) + 'px';
    const below = anchor.bottom + 6;
    tip.style.top = (below + tip.offsetHeight <= innerHeight ? below : anchor.top - tip.offsetHeight - 6) + 'px';
  }
  trigger.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') show(); });
  trigger.addEventListener('pointerleave', e => {
    if (e.pointerType === 'mouse' && !trigger.matches(':focus-visible') && !tip.contains(e.relatedTarget)) hide();
  });
  tip.addEventListener('pointerleave', () => { if (!trigger.matches(':focus-visible')) hide(); });
  trigger.addEventListener('focus', show);
  trigger.addEventListener('blur', hide);
  trigger.addEventListener('click', show);
  document.addEventListener('pointerdown', e => { if (!trigger.contains(e.target) && !tip.contains(e.target)) hide(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') hide(); });
  window.addEventListener('scroll', () => {
    if (tip.hidden) return;
    const anchor = trigger.getBoundingClientRect();
    if (anchor.bottom < 0 || anchor.top > innerHeight) hide();
    else show();
  }, {passive: true});
  window.addEventListener('resize', hide);
}
