// The sign: the galaxy's core stays centred behind the Spinor (as on the splash page) at a size that covers the window at
// every angle as it turns, and the Sound button
(() => {
  const mark = document.getElementById('mark'), bg = document.querySelector('.bg');
  const VW = 1920, VH = 1080, CX = 0.508 * VW, CY = 0.478 * VH, REACH = 880;   // the core in the video; the galaxy picture is good this far out
  const place = () => {
    const r = mark ? mark.getBoundingClientRect() : { left: innerWidth / 2, top: innerHeight / 2, width: 0, height: 0 };
    const x = r.left + r.width / 2, y = r.top + r.height / 2, w = innerWidth, h = innerHeight;
    const s = Math.max(w / VW, h / VH, x / CX, (w - x) / (VW - CX), y / CY, (h - y) / (VH - CY), Math.hypot(Math.max(x, w - x), Math.max(y, h - y)) / REACH);
    Object.assign(bg.style, { width: 1920 * s + 'px', left: x + 'px', top: y + 'px' });
  };
  addEventListener('resize', place); addEventListener('load', place); addEventListener('scroll', place, { passive: true }); place();
  if (document.fonts) document.fonts.ready.then(place);
  if (!mark) return;   // the contact page has no Sound button
  const btn = document.querySelector('.sound-btn'), snd = document.querySelector('.sound audio');
  const show = () => { btn.setAttribute('aria-pressed', String(!snd.paused)); btn.setAttribute('aria-label', (snd.paused ? 'Play' : 'Pause') + ' sound: White Winds'); };
  btn.addEventListener('click', () => { snd.paused ? snd.play().catch(show) : snd.pause(); });
  snd.addEventListener('play', show); snd.addEventListener('pause', show);
})();
