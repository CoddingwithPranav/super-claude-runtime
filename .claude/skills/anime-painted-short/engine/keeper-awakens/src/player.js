// ───────────────────────── player ─────────────────────────
(async () => {
  const canvas = document.getElementById('c'), g = canvas.getContext('2d');
  const q = new URLSearchParams(location.search), render = q.has('render');
  const film = window.film = { ready: false };
  const bar = document.querySelector('#bar i'), msg = document.getElementById('msg'), veil = document.getElementById('veil'), playBtn = document.getElementById('play');
  const tick = () => new Promise(r => setTimeout(r, 0));
  film.test = name => {
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#d9d2bf'; g.fillRect(0, 0, DW, DH);
    const pal = lightPal(0.5);
    const names = name === 'all' ? ['kneel', 'sink', 'push', 'rise', 'stand', 'look', 'crouch'] : [name];
    names.forEach((n, i) => {
      const s = name === 'all' ? 0.55 : 1, x = name === 'all' ? 150 + i * 270 : 960, y = name === 'all' ? 1000 : 1040;
      const L = makeCanvas(DW, DH), lg = L.getContext('2d');
      Robot.draw(lg, new DOMMatrix().translate(x, y).scale(s), POSES[n] || POSES.crouch, { pal, t: 0, view: n === 'back' ? 'back' : 'front', jet: n === 'back' ? 1 : 0 }); g.drawImage(L, 0, 0);
    });
  };
  // paint every background once, yielding so the bar can move
  const B = {}, names = Object.keys(BACKGROUNDS);
  Grade.init();
  for (let i = 0; i < names.length; i++) {
    msg.textContent = ['painting the valley…', 'painting the clearing…', 'softening the forest…', 'painting the morning sky…', 'looking up through the trees…'][i] || 'painting…';
    await tick(); const t0 = performance.now(); B[names[i]] = BACKGROUNDS[names[i]](); console.log(`[paint] ${names[i]} ${(performance.now() - t0) | 0} ms`); bar.style.width = `${((i + 1) / names.length) * 100}%`;
  }
  // quality: full 1920×1080 unless the machine can't hold 24 fps, then 1280×720 (same drawing, fewer pixels)
  const setQuality = k => { K = k; canvas.width = Math.round(DW * K); canvas.height = Math.round(DH * K); F = buildFilm(B); lastFrame = -1; };
  let F, t = 0, playing = false, last = 0, lastFrame = -1, cost = [];
  setQuality(q.get('q') === 'low' ? 2 / 3 : 1);
  const frame = tt => { const f = Math.floor(tt * FPS); if (f !== lastFrame) { lastFrame = f; const t0 = performance.now(); F.draw(g, f / FPS);
    if (playing && K === 1 && !q.has('q')) { cost.push(performance.now() - t0); if (cost.length > 36) { cost.sort((a, b) => a - b); if (cost[18] > 36) setQuality(2 / 3); cost = []; } } } };
  film.seek = tt => { lastFrame = -1; F.draw(g, tt); };
  film.quality = setQuality;
  film.duration = F.duration;
  film.ready = true;
  if (render) return;
  const seek = document.getElementById('seek'), pp = document.getElementById('pp'), mute = document.getElementById('mute');
  F.draw(g, 0.0);
  msg.textContent = ''; bar.parentElement.style.display = 'none'; playBtn.style.display = 'block';
  const loop = now => {
    if (playing) { t += Math.min(0.1, (now - last) / 1000); if (t >= F.duration) { t = F.duration - 0.001; playing = false; pp.textContent = '↺'; } }
    last = now; frame(t); seek.value = String(Math.round((t / F.duration) * 1000));
    if (window.Sound) Sound.update(t, playing);
    requestAnimationFrame(loop);
  };
  playBtn.onclick = () => { veil.style.opacity = 0; setTimeout(() => (veil.style.display = 'none'), 800); playing = true; last = performance.now(); if (window.Sound) Sound.start(); requestAnimationFrame(loop); };
  pp.onclick = () => { if (!playing && t >= F.duration - 0.01) t = 0; playing = !playing; pp.textContent = playing ? '❚❚' : '▶'; last = performance.now(); };
  seek.oninput = () => { t = (seek.value / 1000) * F.duration; if (window.Sound) Sound.seek(t); };
  mute.onclick = () => { if (window.Sound) mute.textContent = Sound.toggle() ? 'sound' : 'muted'; };
  addEventListener('keydown', e => { if (e.code === 'Space') { e.preventDefault(); pp.onclick(); } });
})();
