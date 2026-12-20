/** One-off confetti burst from both bottom corners. Skipped for reduced motion. */
export function launchConfetti(): void {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const canvas = document.createElement('canvas');
  canvas.className = 'confetti';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.append(canvas);
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    canvas.remove();
    return;
  }
  const w = window.innerWidth;
  const h = window.innerHeight;
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = w * ratio;
  canvas.height = h * ratio;
  ctx.scale(ratio, ratio);
  const colors = ['#a9c3c6', '#e9eef2', '#78949b', '#b4c5b9', '#8da3b5'];
  const scale = Math.min(1, w / 700);
  const pieces = Array.from({ length: 130 }, (_, i) => {
    const right = i % 2 === 1;
    return {
      x: right ? w : 0,
      y: h + 10,
      vx: (right ? -1 : 1) * (2 + Math.random() * 9) * Math.max(scale, 0.6),
      vy: -(9 + Math.random() * 12) * Math.max(scale, 0.75),
      size: 3 + Math.random() * 5,
      angle: Math.random() * 6.28,
      spin: (Math.random() - 0.5) * 0.2,
      color: colors[i % colors.length] as string,
      delay: Math.random() * 250,
    };
  });
  const DURATION = 4600;
  const start = performance.now();
  let last = start;
  const draw = (now: number) => {
    const elapsed = now - start;
    const dt = Math.min((now - last) / 16.67, 2);
    last = now;
    ctx.clearRect(0, 0, w, h);
    for (const p of pieces) {
      if (elapsed < p.delay) continue;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 0.22 * dt;
      p.vx *= Math.pow(0.995, dt);
      p.angle += p.spin * dt;
      ctx.save();
      ctx.globalAlpha = Math.min(1, Math.max(0, (DURATION - elapsed) / 900));
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.55);
      ctx.restore();
    }
    if (elapsed < DURATION) requestAnimationFrame(draw);
    else canvas.remove();
  };
  requestAnimationFrame(draw);
}
