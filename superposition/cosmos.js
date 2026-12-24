function drawCosmos(ctx, time, phase, tiltX, tiltY) {
  const { sin, cos, sqrt, hypot, PI } = Math, tau = 2 * PI;
  function smooth(x) {
    x = Math.min(1, Math.max(0, x));
    return x * x * (3 - 2 * x);
  }
  const pull = smooth(phase / 2.6), span = 1 - pull, age = Math.max(0, phase - 3.1);
  const opacity = ctx.globalAlpha, alpha = a => { ctx.globalAlpha = a * opacity; };
  let seed = 93817;
  function rand() {
    seed = Math.imul(seed, 1664525) + 1013904223 >>> 0;
    return seed / 4294967296;
  }
  const warm = '#ff8943', cold = '#55baff', white = '#fff5da';
  function glow(x, y, r, color, power) {
    const light = ctx.createRadialGradient(x, y, 0, x, y, r);
    light.addColorStop(0, color);
    light.addColorStop(0.3, color + '62');
    light.addColorStop(1, color + '00');
    ctx.fillStyle = light;
    alpha(power);
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  function star(x, y, hue, power) {
    glow(x, y, 104, hue, power * 0.58);
    glow(x, y, 34, hue, power);
    glow(x, y, 16, white, power);
    ctx.fillStyle = white;
    for (const [dx, dy] of [[72, 1.6], [1.4, 33], [5, 5]]) {
      alpha(power * (dx === 5 ? 1 : 0.68));
      ctx.beginPath();
      ctx.moveTo(x - dx, y); ctx.lineTo(x, y - dy);
      ctx.lineTo(x + dx, y); ctx.lineTo(x, y + dy);
      ctx.fill();
    }
  }
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.rotate(-0.23 + tiltX * 0.075 + pull * pull * 1.5);
  if (span > 0) {
    const slope = 0.255 + 0.048 * tiltY + 0.013 * sin(time * 0.28);
    // Far-side light bends over the shadow, with a fainter inverted image below.
    function height(x, depth) {
      if (depth >= 0) return slope * depth;
      const d = 25900 - x * x;
      return -sqrt((slope * depth) ** 2 + (d + hypot(d, 9600)) * 0.5 * smooth(-depth / 110));
    }
    ctx.save();
    ctx.scale(span, span);
    glow(-225, 0, 405, warm, 0.21);
    glow(225, 0, 405, cold, 0.2);
    glow(-209, 7, 150, warm, 0.32);
    glow(209, 7, 150, cold, 0.29);
    const plasma = ctx.createLinearGradient(-440, 0, 440, 0);
    ['#ad4224', '#ff8336', '#ffd798', '#fff3cf', '#b1eaff', '#53afff', '#385dee']
      .forEach((color, i) => plasma.addColorStop(i / 6, color));
    ctx.strokeStyle = plasma;
    function arc(radius, start, length, width, power, mirror = false, pitch = 0) {
      ctx.beginPath();
      const steps = Math.ceil(length * 29);
      for (let j = 0; j <= steps; j++) {
        const offset = length * j / steps, a = start + offset;
        const r = radius + (length - offset) * pitch, x = r * cos(a);
        const y = height(x, r * sin(a));
        ctx.lineTo(x, mirror ? -y : y);
      }
      ctx.lineWidth = width;
      alpha(power);
      ctx.stroke();
    }
    for (const r of [398, 466, 532, 600]) arc(r, 0, tau, 0.65, 0.23);
    for (let i = 0; i < 48; i++) arc(213 + rand() ** 2 * 250, PI, PI, 0.7, rand() * 0.27, true);
    ctx.globalCompositeOperation = 'source-over';
    alpha(1);
    ctx.fillStyle = '#010207';
    ctx.beginPath(); ctx.arc(0, 0, 157, 0, tau); ctx.fill();
    ctx.globalCompositeOperation = 'lighter';
    for (const [r, w, a] of [[161, 35, .05], [158, 10, .15], [157, 2, .86], [153, .7, .37], [147, .55, .24]]) {
      ctx.lineWidth = w;
      alpha(a);
      ctx.beginPath(); ctx.arc(0, 0, r, 0, tau); ctx.stroke();
    }
    for (let i = 0; i < 18; i++) arc(222 + i * 9, 0, tau, 66 - 3 * i, 0.026);
    const orbit = r => rand() * tau + (time * 0.22 + pull ** 2 * 6) * (258 / r) ** 1.5;
    for (let i = 0; i < 148; i++) {
      const u = rand(), radius = 210 + 335 * u ** 2;
      arc(radius, orbit(radius), 0.16 + 2.85 * rand(), 0.45 + rand() * 0.9, (1 - u * 0.86) * rand() * 0.56, false, 2 + 20 * u);
    }
    for (let i = 0; i < 3100; i++) {
      const u = rand(), r = 205 + 370 * u * u;
      const a = orbit(r);
      const x = r * cos(a), y = height(x, r * sin(a)) + (rand() - .5) * (14 + 94 * rand() ** 3);
      const size = 0.65 + rand() ** 6 * 1.9;
      ctx.fillStyle = i % 3 ? (x < 0 ? '#ffbd71' : '#9addff') : white;
      alpha((0.57 + 0.35 * sin(i + time * 1.3)) * (1 - u * 0.6));
      ctx.fillRect(x, y, size, size);
    }
    ctx.restore();
    for (let i = 0; i < 2; i++) {
      const a = time * 0.145 + 0.22 + i * PI + pull ** 2 * 4;
      const x = 355 * cos(a), y = height(x, 355 * sin(a));
      star(x * span, y * span, i ? warm : cold, smooth(span * 5));
      if (pull < .35) {
        ctx.save();
        ctx.translate(x * span, y * span);
        ctx.rotate(.23 - tiltX * .075 - pull * pull * 1.5);
        ctx.font = '600 32px Manrope, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = white;
        ctx.shadowColor = '#010207';
        ctx.shadowBlur = 8;
        alpha(1 - smooth(pull / .35));
        ctx.fillText(i ? 'ТЫ' : 'ПРОМПТ', 0, y < 0 ? -64 : 86);
        ctx.restore();
      }
    }
  }
  if (pull > 0) star(0, 0, '#ffd69f', smooth(pull * 5 - 3.9) * (1 - smooth(age / 0.88)));
  if (age > 0) {
    const wave = 1 - Math.exp(-1.62 * age), fade = 1 - smooth(age / 2.7);
    const tail = wave * (1 - wave) * 0.48;
    glow(0, 0, 520 * wave, '#ffbd79', 0.24 * fade);
    for (let i = 0; i < 1280; i++) {
      const a = rand() * tau + 0.011 * age, size = rand();
      const r = 285 + 490 * rand() + 14 * sin(i + time * .35);
      const x = r * cos(a), y = r * sin(a);
      const hue = x < 0 ? '#ffcf8e' : '#92daff';
      alpha((0.2 + 0.68 * fade) * size * smooth(age * 5));
      ctx.strokeStyle = hue;
      ctx.lineWidth = 0.56 + size;
      ctx.beginPath(); ctx.moveTo(x * (wave - tail), y * (wave - tail));
      ctx.lineTo(x * (wave + .003), y * (wave + .003)); ctx.stroke();
      if (i % 53 === 0) glow(x * wave, y * wave, 145, hue, wave * 0.046);
    }
  }
  ctx.restore();
}
