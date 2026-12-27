// The sign's opening page: the galaxy's core stays centred behind the Spinor (as on the splash page), and the Sound button
(() => {
  const mark = document.getElementById('mark'), bg = document.querySelector('.bg');
  const VW = 1920, VH = 1080, CX = 0.508 * VW, CY = 0.478 * VH;   // where the core sits in the video
  const place = () => {
    const r = mark.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, w = innerWidth, h = innerHeight;
    const s = Math.max(w / VW, h / VH, x / CX, (w - x) / (VW - CX), y / CY, (h - y) / (VH - CY));
    Object.assign(bg.style, { inset: 'auto', maxWidth: 'none', width: VW * s + 'px', height: VH * s + 'px', left: x - CX * s + 'px', top: y - CY * s + 'px' });
  };
  addEventListener('resize', place); addEventListener('load', place); place();
  if (document.fonts) document.fonts.ready.then(place);
  bg.playbackRate = bg.defaultPlaybackRate = 0.5;   // half speed, as on the splash page
  const btn = document.querySelector('.sound-btn'), snd = document.querySelector('.sound audio');
  const show = () => { btn.setAttribute('aria-pressed', String(!snd.paused)); btn.setAttribute('aria-label', (snd.paused ? 'Play' : 'Pause') + ' sound: White Winds'); };
  btn.addEventListener('click', () => { snd.paused ? snd.play().catch(show) : snd.pause(); });
  snd.addEventListener('play', show); snd.addEventListener('pause', show);
})();
