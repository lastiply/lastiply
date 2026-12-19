/* Visual effects: gentle background snowfall + fireworks/confetti for celebrations. */
const FX = (() => {
  const reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const snowC = document.getElementById('snow'), fxC = document.getElementById('fx');
  const sx = snowC.getContext('2d'), fx = fxC.getContext('2d');
  let W = 0, H = 0, dpr = 1;
  let flakes = [], parts = [], rockets = [], fireworksUntil = 0, lastLaunch = 0, running = false;

  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = innerWidth; H = innerHeight;
    for (const c of [snowC, fxC]) { c.width = W * dpr; c.height = H * dpr; }
    sx.setTransform(dpr, 0, 0, dpr, 0, 0); fx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function initSnow() {
    const n = reduced ? 25 : Math.min(90, Math.round(W * H / 9000));
    flakes = Array.from({ length: n }, () => ({
      x: Math.random() * W, y: Math.random() * H, r: 1 + Math.random() * 2.8,
      s: 0.3 + Math.random() * 0.9, w: Math.random() * Math.PI * 2,
    }));
  }

  const COLORS = ['#ffc93c', '#ff4d5e', '#3ddc84', '#3da5ff', '#b65cff', '#ffffff', '#ff8fab'];

  function burst(x, y, n = 70, power = 5) {
    const col = COLORS[Math.floor(Math.random() * COLORS.length)];
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = power * (0.4 + Math.random() * 0.8);
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, decay: 0.012 + Math.random() * 0.012,
        c: Math.random() < 0.2 ? '#fff' : col, r: 2 + Math.random() * 1.5, kind: 'spark' });
    }
  }

  function confetti(n = 120) {
    if (reduced) n = 40;
    for (let i = 0; i < n; i++) {
      parts.push({ x: Math.random() * W, y: -20 - Math.random() * H * 0.5, vx: (Math.random() - 0.5) * 2, vy: 2 + Math.random() * 3,
        life: 1, decay: 0.003, c: COLORS[i % COLORS.length], r: 4 + Math.random() * 4, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3, kind: 'conf' });
    }
    loop();
  }

  function fireworks(ms = 6000) {
    fireworksUntil = performance.now() + (reduced ? 1500 : ms);
    loop();
  }

  function loop() { if (!running) { running = true; requestAnimationFrame(frame); } }

  function frame(now) {
    // snow
    sx.clearRect(0, 0, W, H);
    sx.fillStyle = 'rgba(255,255,255,0.85)';
    for (const f of flakes) {
      f.y += f.s * (reduced ? 0.4 : 1); f.w += 0.01; f.x += Math.sin(f.w) * 0.3;
      if (f.y > H + 5) { f.y = -5; f.x = Math.random() * W; }
      sx.beginPath(); sx.arc(f.x, f.y, f.r, 0, Math.PI * 2); sx.fill();
    }
    // fireworks
    fx.clearRect(0, 0, W, H);
    if (now < fireworksUntil && now - lastLaunch > (reduced ? 700 : 380)) {
      lastLaunch = now;
      rockets.push({ x: W * (0.15 + Math.random() * 0.7), y: H, vy: -(8 + Math.random() * 4), ty: H * (0.15 + Math.random() * 0.3) });
    }
    rockets = rockets.filter(r => {
      r.y += r.vy; r.vy *= 0.985;
      fx.fillStyle = '#fff3b0'; fx.beginPath(); fx.arc(r.x, r.y, 2.5, 0, Math.PI * 2); fx.fill();
      if (r.y <= r.ty || r.vy > -1.5) { burst(r.x, r.y); return false; }
      return true;
    });
    parts = parts.filter(p => {
      p.life -= p.decay;
      if (p.kind === 'spark') { p.vx *= 0.97; p.vy = p.vy * 0.97 + 0.06; }
      else { p.rot += p.vr; p.vx += Math.sin(now / 300 + p.r) * 0.03; }
      p.x += p.vx; p.y += p.vy;
      if (p.life <= 0 || p.y > H + 30) return false;
      fx.globalAlpha = Math.max(0, Math.min(1, p.life));
      fx.fillStyle = p.c;
      if (p.kind === 'spark') { fx.beginPath(); fx.arc(p.x, p.y, p.r, 0, Math.PI * 2); fx.fill(); }
      else { fx.save(); fx.translate(p.x, p.y); fx.rotate(p.rot); fx.fillRect(-p.r / 2, -p.r, p.r, p.r * 2); fx.restore(); }
      return true;
    });
    fx.globalAlpha = 1;
    requestAnimationFrame(frame);
  }

  addEventListener('resize', () => { resize(); initSnow(); });
  resize(); initSnow(); loop();

  return { fireworks, confetti, burst: (x, y) => { burst(x, y, 50, 4); loop(); }, stop() { fireworksUntil = 0; } };
})();
