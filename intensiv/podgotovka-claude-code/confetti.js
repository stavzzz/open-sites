(() => {
  const canvas = document.getElementById('confetti-canvas');
  const done = document.getElementById('doneBlock');
  const colors = ['#7c5bf5', '#9d7cff', '#34d399', '#6ee7b7', '#fbbf24', '#f87171',
    '#fb7185', '#38bdf8', '#facc15', '#a78bfa', '#f472b6', '#4ade80'];

  // Delay (ms), viewport position, particle count — the finale from «Связка №1».
  const bursts = [
    [0, .5, .3, 120], [150, .15, .2, 80], [300, .85, .2, 80],
    [450, .5, .1, 100], [600, .3, .5, 60], [750, .7, .5, 60],
    [900, 0, .6, 50], [1050, 1, .6, 50], [1200, .5, .6, 80],
    [1500, .2, .15, 90], [1500, .8, .15, 90], [1500, .5, .05, 100],
    [2500, .5, .25, 120], [2500, .1, .4, 60], [2500, .9, .4, 60],
  ];
  const particles = [];
  let playing = false;

  function random(min, max) {
    return min + Math.random() * (max - min);
  }

  function burst(x, y, count) {
    for (let i = 0; i < count; i++) {
      const angle = random(0, Math.PI * 2);
      const speed = random(4, 14);
      particles.push({
        x: x * canvas.width, y: y * canvas.height,
        vx: Math.cos(angle) * speed + random(-2, 2),
        vy: Math.sin(angle) * speed * -.8 - random(2, 6),
        size: random(4, 10), color: colors[Math.floor(Math.random() * colors.length)],
        rotation: random(0, Math.PI * 2), spin: random(-.2, .2),
        gravity: random(.12, .25), friction: random(.97, .995),
        opacity: 1, fade: random(.005, .015), rectangular: Math.random() > .4,
      });
    }
  }

  function celebrate() {
    if (playing || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    playing = true;
    const start = performance.now();
    let next = 0;

    function frame(now) {
      if (canvas.width !== innerWidth) canvas.width = innerWidth;
      if (canvas.height !== innerHeight) canvas.height = innerHeight;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      while (next < bursts.length && bursts[next][0] <= now - start) {
        const [, x, y, count] = bursts[next++];
        burst(x, y, count);
      }
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.vx *= p.friction;
        p.vy = p.vy * p.friction + p.gravity;
        p.x += p.vx;
        p.y += p.vy;
        p.rotation += p.spin;
        p.opacity -= p.fade;
        if (p.opacity <= 0) {
          particles.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.globalAlpha = p.opacity;
        ctx.fillStyle = p.color;
        if (p.rectangular) ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      if (next < bursts.length || particles.length) requestAnimationFrame(frame);
      else playing = false;
    }
    requestAnimationFrame(frame);
  }

  document.getElementById('sections').addEventListener('change', event => {
    if (event.target.matches('.item input[type="checkbox"]:checked') && !done.hidden) celebrate();
  });
})();
