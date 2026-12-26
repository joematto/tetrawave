// The StarGate Poems (companion site inside TetraWave): page layout, picture numbers and the Sound button.
// The ToolBox and the Edit tool come from ../js/ (toolbox.js, edit.js ...), exactly as on TetraWave.

// Wix-exact page layout: scale the 980px page to the window and push items down when text runs taller
// than its Wix box (as Wix does). On phones the items stack instead (../css/site.css).
const canvases = [...document.querySelectorAll('.canvas')];
const layoutCanvas = () => {
  for (const c of canvases) {
    const wrap = c.parentElement, phone = innerWidth < 700;
    const els = [...c.children].filter((e) => e.hasAttribute('data-y') && e.style.display !== 'none');   // skip the Edit tool's overlays and removed items
    if (phone) { c.style.transform = ''; wrap.style.height = ''; continue; }
    const order = els.map((e) => ({ e, y: +e.dataset.y || 0, h: +e.dataset.h || 0 })).sort((a, b) => a.y - b.y);   // (a text box added in the Edit tool has no data-h yet)
    const grow = [];   // [wix bottom, extra height]
    let bottom = 0;
    for (const o of order) {
      let shift = 0;
      for (const [b, g] of grow) if (b <= o.y + 4) shift += g;
      o.e.style.top = (o.y + shift) + 'px';
      const real = o.e.offsetHeight;
      if (o.e.hasAttribute('data-text') && !o.e.classList.contains('coil-intro') && real > o.h + 2) grow.push([o.y + o.h, real - o.h]);
      bottom = Math.max(bottom, o.y + shift + Math.max(real, o.h));
    }
    const pad = 40 + (+c.dataset.pad || 0);   // space under the lowest item (data-pad: extra on some pages)
    c.style.height = bottom + pad + 'px';
    const avail = wrap.getBoundingClientRect().width / (parseFloat(getComputedStyle(document.body).zoom) || 1), s = Math.min(1, avail / 980);   // (11 Dec) in the page's own units, also when the page is shown smaller (sp.css: zoom)
    c.style.transform = s < 1 ? `scale(${s})` : '';
    wrap.style.height = (bottom + pad) * s + 'px';
  }
};
if (canvases.length) {
  layoutCanvas(); addEventListener('resize', layoutCanvas); addEventListener('load', layoutCanvas);
  if (document.fonts) document.fonts.ready.then(layoutCanvas);
}

// Image index numbers (pages marked data-image-numbers): a small boxed number in the top-left corner of each
// picture, counted from the top of the page down, and left to right for pictures side by side (tops within 40px).
if (document.body.hasAttribute('data-image-numbers')) {
  const units = [...document.querySelectorAll('.canvas > figure.el, .canvas > .el[data-gallery], .canvas > .el[data-slides]')]
    .map((f) => ({ f, y: +f.dataset.y, x: parseFloat(f.style.left) }));
  units.sort((a, b) => a.y - b.y);
  const rows = [];
  for (const o of units) {
    const row = rows[rows.length - 1];
    if (row && o.y - row[0].y <= 40) row.push(o); else rows.push([o]);
  }
  let n = 0;
  const tag = (host, file) => {
    const t = document.createElement('span');
    t.className = 'img-no'; t.textContent = ++n; t.title = 'Picture ' + n + ' · ' + (file || '');
    host.appendChild(t);
  };
  for (const row of rows) for (const o of row.sort((a, b) => a.x - b.x)) {
    if (o.f.hasAttribute('data-slides')) {
      for (const s of o.f.querySelectorAll('.slide')) tag(s, s.dataset.file);   // each slide carries its own number
    } else if (o.f.hasAttribute('data-gallery')) {
      // a sideways-scrolling strip: number each picture in it, left to right
      for (const img of o.f.querySelectorAll('.strip img')) {
        const w = document.createElement('span'); w.className = 'img-no-wrap';
        img.replaceWith(w); w.appendChild(img); tag(w, img.dataset.file);
      }
    } else tag(o.f, o.f.dataset.file);
  }
}


// Sound: White Winds, as on Wix (and on TetraWave)
{
  const snd = document.getElementById('sound'), btn = document.querySelector('.sound-btn');
  if (snd && btn) {
    btn.addEventListener('click', () => {
      if (snd.paused) { snd.play().then(() => btn.setAttribute('aria-pressed', 'true')).catch(() => {}); }
      else { snd.pause(); btn.setAttribute('aria-pressed', 'false'); }
    });
    snd.addEventListener('pause', () => btn.setAttribute('aria-pressed', 'false'));
  }
}
// background video: start it again if the browser paused it (e.g. returning to the tab)
{
  const v = document.querySelector('video.sg-bg');
  if (v) { const go = () => { if (v.paused) v.play().catch(() => {}); }; addEventListener('focus', go); document.addEventListener('visibilitychange', go); }
}

// (7 Dec) the Previous / Next boxes under the header get their dark backing once the page has scrolled (as on TetraWave)
{
  const root = document.documentElement, onScroll = () => root.classList.toggle('scrolled', scrollY > 4);
  onScroll(); addEventListener('scroll', onScroll, { passive: true });
}
