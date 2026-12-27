// The sign's opening page: the galaxy's core stays centred behind the Spinor (as on the splash page), and the Sound button
// The galaxy plays at half speed, then slows and comes to rest, as on the splash page (27 Dec: left running, the video
// shows a dark corner near its end and jumps back to its start)
(() => {
  const v = document.querySelector('.bg'), HALF = 0.5, EASE_AT = 2.8, STOP = 4.2;   // seconds of the video
  v.loop = false; v.defaultPlaybackRate = v.playbackRate = HALF;
  v.addEventListener('loadedmetadata', () => { v.playbackRate = HALF; });
  const tick = () => {
    const t = v.currentTime;
    if (t >= STOP) { v.pause(); return; }
    if (t > EASE_AT) v.playbackRate = Math.max(0.0625, HALF * (STOP - t) / (STOP - EASE_AT));
    requestAnimationFrame(tick);
  };
  tick();
})();
(() => {
  const mark = document.getElementById('mark'), bg = document.querySelector('.bg');
  if (!mark) return;   // the contact page
  const VW = 1920, VH = 1080, CX = 0.508 * VW, CY = 0.478 * VH;   // where the core sits in the video
  const place = () => {
    const r = mark.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, w = innerWidth, h = innerHeight;
    const s = Math.max(w / VW, h / VH, x / CX, (w - x) / (VW - CX), y / CY, (h - y) / (VH - CY));
    Object.assign(bg.style, { inset: 'auto', maxWidth: 'none', width: VW * s + 'px', height: VH * s + 'px', left: x - CX * s + 'px', top: y - CY * s + 'px' });
  };
  addEventListener('resize', place); addEventListener('load', place); place();
  if (document.fonts) document.fonts.ready.then(place);
  const btn = document.querySelector('.sound-btn'), snd = document.querySelector('.sound audio');
  const show = () => { btn.setAttribute('aria-pressed', String(!snd.paused)); btn.setAttribute('aria-label', (snd.paused ? 'Play' : 'Pause') + ' sound: White Winds'); };
  btn.addEventListener('click', () => { snd.paused ? snd.play().catch(show) : snd.pause(); });
  snd.addEventListener('play', show); snd.addEventListener('pause', show);
})();
