// TetraWave — entrance effects, contents menu, and the "#files" image-label mode.
document.documentElement.classList.add('js');

// Home: the opening (Spinor, titles, galaxy, music) waits for introGo(). If the browser lets the page play sound by
// itself (e.g. arriving from another page of the site), it starts at once; if not (a fresh open or a refresh), a dark
// opening screen asks for one click, which starts the Spinor and the music together. Other pages start at once.
// Page titles: one size for every page, the largest at which the Part II, Section 1 title
// ("Geometric Unity Across Dimensions") fits on one line in the title column (css: --fs-title).
{
  const FIT_TEXT = 'Geometric Unity Across Dimensions', MAX = 40, MIN = 26;
  const fitTitle = () => {
    const t = document.querySelector('main .page-title'); if (!t) return;
    const probe = document.createElement('span');
    probe.className = 'page-title'; probe.textContent = FIT_TEXT;
    probe.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;width:auto;max-width:none;margin:0;font-size:' + MAX + 'px';
    document.body.appendChild(probe);
    const w = probe.getBoundingClientRect().width; probe.remove();
    const room = Math.min(800, t.parentElement.clientWidth - 32) - 4;   // the 800px title column, less a hair
    const size = Math.max(MIN, Math.min(MAX, Math.floor(MAX * room / w * 10) / 10, 0.044 * innerWidth));
    document.documentElement.style.setProperty('--fs-title', size + 'px');
  };
  fitTitle(); addEventListener('resize', fitTitle); addEventListener('load', fitTitle);
  if (document.fonts) document.fonts.ready.then(fitTitle);
}
const IS_HOME = document.body.classList.contains('home');
let introGo;
const intro = new Promise((res) => { introGo = res; });
if (!IS_HOME) introGo();
// Unbroken music: once the soundtrack is playing, the page you are on stays open (hidden) as the music player and the
// pages you move to open in a full-window frame over it, so the music never stops between pages (see the end of this file).
// TW_FRAMED: this page is showing inside that frame.
let TW_FRAMED = false; try { TW_FRAMED = window.name === 'tw-frame' && window.top !== window; } catch (e) { /* no access */ }
// a refresh while a framed page showed (opened from the folder, the address reads ...#tw=page.html): reopen that page
if (!TW_FRAMED && location.hash.startsWith('#tw=')) {
  try { const to = decodeURIComponent(location.hash.slice(4)); if (/^[\w.-]+\.html?$/.test(to)) location.replace(to); } catch (e) { /* ignore */ }
}
// the black cover put on the home page by the HTML itself (so the galaxy never flashes up first): lift it as the opening starts
{
  const cover = document.getElementById('tw-cover');
  if (cover) {
    const lift = () => { if (!cover.isConnected) return; cover.classList.add('out'); setTimeout(() => cover.remove(), 450); };
    intro.then(() => { document.documentElement.classList.add('tw-intro'); lift(); });   // the galaxy fades up from black
    setTimeout(() => { if (cover.isConnected && !document.getElementById('tw-gate')) lift(); }, 4000);   // safety net
  }
}

// StarCoil: an opening line fades in quickly, stays 16 s, fades out quickly, and only then does the rest of the
// page start (the explosion of words, the poem, "Words from No-where", the PDF button and the page title).
// INTRO_MS is how long everything else waits (0 on every other page, and with reduced motion).
const COIL_INTRO = document.querySelector('.coil-intro');
const INTRO_IN = 600, INTRO_STAY = 14000, INTRO_OUT = 600, INTRO_GAP = 1000;   // stays 14 s before the poem rolls down (was 16 s, originally 4 s); then 1 s of just the galaxy before the explosion of words
const INTRO_MS = COIL_INTRO && COIL_INTRO.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches ? INTRO_IN + INTRO_STAY + INTRO_OUT + INTRO_GAP : 0;
if (INTRO_MS) {
  const INTRO_LINGER = 12000, LINE_OUT = 5000;   // stays 12 s longer (was 11 s), then fades out slowly over 5 s (20 Nov)   // the statement itself stays 9 s longer (was 6 s), over the incoming words; nothing else moves
  // the statement fades in, holds, then fades out slowly over LINE_OUT; its last line lingers LAST_EXTRA longer before
  // it fades (its own fade, the same length, starting LAST_EXTRA later). The fades are set on the lines themselves, a
  // moment after the page opens, so that a copy of the text put back by the Edit tool gets them too.
  // 26 Nov: the last line ("…deeper message…") now waits until 2 s after the poem has opened into verses
  // (verses finish moving at 48.8 s from the page opening: 29.8 s roll-down end + 16 s + 3 s), so it shows at 50.8 s;
  // its stay is kept the same length as before (LAST_EXTRA moved 6.8 s later with it)
  const LAST_SHOW = 50800, LAST_EXTRA = 32800, FADE_AT = INTRO_IN + INTRO_STAY + INTRO_LINGER, END = FADE_AT + LINE_OUT + LAST_EXTRA;
  COIL_INTRO.animate([{ opacity: 0 }, { opacity: 1, offset: INTRO_IN / END }, { opacity: 1, offset: (END - 50) / END }, { opacity: 0 }],
    { duration: END, easing: 'linear', fill: 'forwards' });
  const t0 = performance.now();
  // 10 Dec: split a line into its words "a second message hidden within…" (.tw-linger) and the rest (.tw-rest), so the
  // two can fade separately; done once per line, and again if the Edit tool puts back a copy of the text
  // 27 Dec: "was" fades with the words before it, so only "a second message hidden within…" lingers (both StarCoil pages)
  const LINGER = /a second message hidden within\.*/i;
  const lingerSplit = (p) => {
    if (p.querySelector('.tw-linger')) return true;
    const walk = document.createTreeWalker(p, NodeFilter.SHOW_TEXT), texts = []; while (walk.nextNode()) texts.push(walk.currentNode);
    const hit = texts.find((t) => LINGER.test(t.nodeValue)); if (!hit) return false;
    const m = hit.nodeValue.match(LINGER), ph = hit.splitText(m.index); ph.splitText(m[0].length);
    const wrap = (t, cls) => { if (!t.nodeValue) return; const sp = document.createElement('span'); sp.className = cls; t.replaceWith(sp); sp.appendChild(t); };
    const all = []; const w2 = document.createTreeWalker(p, NodeFilter.SHOW_TEXT); while (w2.nextNode()) all.push(w2.currentNode);
    all.forEach((t) => wrap(t, t === ph ? 'tw-linger' : 'tw-rest'));
    return true;
  };
  const fadeLines = () => {
    if (document.body.classList.contains('tw-editing')) return;
    const box = COIL_INTRO.querySelector('.txt') || COIL_INTRO, lines = [...box.children];
    const last = lines.find((p) => /deeper message/i.test(p.textContent));   // (4 Dec: that line was removed, so nothing is held back now)
    const now = performance.now() - t0;
    lines.forEach((p) => {
      p.getAnimations().forEach((x) => x.cancel());
      if (p === last) {   // the last line: hidden until LAST_SHOW, fades in over 1 s, holds, then fades like the rest
        const out = FADE_AT + LAST_EXTRA, end = out + LINE_OUT;
        p.animate([{ opacity: 0 }, { opacity: 0, offset: LAST_SHOW / end }, { opacity: 1, offset: (LAST_SHOW + 1000) / end }, { opacity: 1, offset: out / end }, { opacity: 0 }],
          { duration: end, delay: -now, easing: 'linear', fill: 'forwards' });
        return;
      }
      const slow = /second message hidden/i.test(p.textContent) ? 3000 : 0;   // 10 Dec: "…I wondered if there was a second message hidden within…" fades out 3 s more slowly (8 s)
      if (slow && lingerSplit(p)) {   // 10 Dec (later): and its words "a second message hidden within…" stay 3 s longer than the rest of it
        p.querySelectorAll('.tw-rest, .tw-linger').forEach((w) => { w.getAnimations().forEach((x) => x.cancel());
          w.animate([{ opacity: 1 }, { opacity: 0 }], { duration: LINE_OUT + slow, delay: FADE_AT - now + (w.classList.contains('tw-linger') ? 3000 : 0), easing: 'linear', fill: 'both' }); });
        return;
      }
      p.animate([{ opacity: 1 }, { opacity: 0 }], { duration: LINE_OUT + slow, delay: FADE_AT - now, easing: 'linear', fill: 'both' });
    });
  };
  fadeLines(); setTimeout(fadeLines, 0); setTimeout(fadeLines, 600);
  let fq = 0; new MutationObserver(() => { clearTimeout(fq); fq = setTimeout(fadeLines, 50); }).observe(COIL_INTRO, { childList: true, subtree: true });
  const pt = document.querySelector('.page-title'); if (pt) pt.animate([{ opacity: 0 }, { opacity: 0 }], { duration: INTRO_MS });   // the page title stays hidden meanwhile (phones too)
  document.querySelectorAll('.canvas [data-anim]').forEach((el) => {   // fades on the page wait for the opening line
    const d = parseFloat(getComputedStyle(el).getPropertyValue('--d')) || 0; el.style.setProperty('--d', (d + INTRO_MS) + 'ms');
  });
}

// Fade In / Spin In when an element scrolls into view (like Wix's animations)
const io = 'IntersectionObserver' in window ? new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
}, { rootMargin: '0px 0px -8% 0px' }) : null;
intro.then(() => document.querySelectorAll('[data-anim]:not([data-seq])').forEach((el) => io ? io.observe(el) : el.classList.add('in')));

// Chained fades (data-seq="1", "2", …): each fades in 2 s after the one before has finished fading in,
// and not before it has come into view (then it waits 2 s from there).
{
  const seq = [...document.querySelectorAll('[data-seq]')].sort((a, b) => a.dataset.seq - b.dataset.seq);
  const GAP = 2000, dur = (el) => parseFloat(getComputedStyle(el).getPropertyValue('--dur')) || 1550;
  let prevEnd = performance.now();
  const seen = new Map();
  const run = (i) => {
    if (i >= seq.length) return;
    const el = seq[i];
    const go = (visibleAt) => {
      const start = Math.max(prevEnd, visibleAt) + GAP;
      prevEnd = start + dur(el);
      setTimeout(() => { el.style.setProperty('--d', '0ms'); el.classList.add('in'); }, Math.max(0, start - performance.now()));
      setTimeout(() => run(i + 1), Math.max(0, prevEnd - performance.now()));
    };
    if (seen.has(el)) go(seen.get(el));
    else {
      const o = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { o.disconnect(); go(performance.now()); } }, { rootMargin: '0px 0px -8% 0px' });
      o.observe(el);
    }
  };
  run(0);
}

// Contents menu
const toc = document.getElementById('toc');
// Contents header row: "Previous" on the left, "Contents" centred, "Next" on the right. Back and Next go where this
// page's own Back / Next go; on the splash page (nothing before it) Back simply closes the Contents, and Next is
// Part I, Section 1. Back carries .toc-close, so it also closes the Contents and takes the focus when it opens.
{
  const oldClose = toc.querySelector('.toc-close'), title = toc.querySelector('.toc-title');
  const pt = document.querySelector('.pager-top');
  const prevA = pt && pt.querySelector('.prev'), nextA = pt && pt.querySelector('.next');
  const nextHref = nextA ? nextA.getAttribute('href') : (IS_HOME ? 'prelude.html' : null);
  const row = document.createElement('div'); row.className = 'toc-head';
  const mk = (cls, href, label, tip) => { const a = document.createElement('a'); a.className = 'toc-nav ' + cls; a.textContent = label;
    if (href) { a.href = href; if (tip) a.title = tip; } else a.classList.add('none'); return a; };
  const back = mk('toc-back toc-close', prevA ? prevA.getAttribute('href') : '#', 'Previous', prevA ? prevA.title : 'Back to this page');
  if (!prevA) back.addEventListener('click', (e) => e.preventDefault());
  const next = mk('toc-next', nextHref, 'Next', nextA ? nextA.title : (nextHref ? 'Next: Prelude' : ''));
  if (oldClose) oldClose.remove();
  if (title) { title.parentNode.insertBefore(row, title); row.append(back, title, next); }
}
document.querySelectorAll('.toc-open').forEach((b) => b.addEventListener('click', () => { toc.hidden = false; toc.querySelector('.toc-close').focus(); }));
toc.querySelector('.toc-close').addEventListener('click', () => { toc.hidden = true; });
// Splash page: the Φ at the very centre of the Spinor is the galaxy's centre, so (4 Dec) a click there goes on to the
// next page like the rest of the Spinor (it used to open the Contents, which keeps its own button). Command-click
// (Ctrl-click) means "back", and the splash page has no page before it, so that click does nothing.
{
  const sp = document.getElementById('mark');
  if (sp && document.body.classList.contains('home')) {
    sp.setAttribute('aria-label', 'Enter');
    sp.addEventListener('click', (e) => {
      if (!(e.metaKey || e.ctrlKey)) return;   // Command-click (with or without Shift) means back: nothing before the splash
      const r = sp.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      if (Math.hypot(e.clientX - cx, e.clientY - cy) > 0.045 * Math.min(r.width, r.height)) return;
      e.preventDefault();
    });
  }
}
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') toc.hidden = true; });
// 4 Dec: the centre of the galaxy is a doorway on every page. A click on the bright core of the spiral in the background
// goes on to the next page; with Command held (Ctrl on Windows; Shift too is fine) it goes back to the previous one. It works
// over the page's pictures and text too; only links, buttons, fields, players and frames there keep their own clicks.
// (The splash page's Φ sits on the core and does the same: see above.)
{
  const bgv = document.querySelector('video.bg');
  if (bgv && !IS_HOME) {
    const core = () => {   // the core: 50.8% across and 47.8% down the 1920x1080 background, wherever it sits
      const w = innerWidth, h = innerHeight, rad = Math.max(22, 0.035 * Math.min(w, h));
      if (bgv.style.width) { const r = bgv.getBoundingClientRect(); return [r.left + 0.508 * r.width, r.top + 0.478 * r.height, rad]; }   // placed by script (About Me)
      const k = Math.max(w / 1920, h / 1080);   // otherwise it fills the window (cover)
      return [(w - 1920 * k) / 2 + 0.508 * 1920 * k, (h - 1080 * k) / 2 + 0.478 * 1080 * k, rad];
    };
    const KEEP = 'a, button, input, textarea, select, label, iframe, video:not(.bg), audio, header, .toc, .quiz, .quiz-win, .auto-btn, [contenteditable], .el-B, .el-F, .el-D, [data-slides], #tw-edit';
    const back = (e) => e.metaKey || e.ctrlKey;   // Command-click (Ctrl on Windows), Shift optional
    const onCore = (e) => {
      if (innerWidth < 700) return false;
      if (document.body.classList.contains('tw-editing') || document.documentElement.classList.contains('tw-placing')) return false;
      if (!toc.hidden) return false;
      const t = e.target && e.target.closest && e.target.closest(KEEP);
      if (t && !t.closest('.pager')) return false;   // a short page's bottom Previous / Next can sit on the core: the doorway wins there
      const [x, y, r] = core(); return Math.hypot(e.clientX - x, e.clientY - y) <= r;
    };
    const link = (b) => {   // the page's own Previous / Next; pages without them (About Me, Contact) go on to the Prelude, or back where you came from
      const a = document.querySelector('.pager-top ' + (b ? '.prev' : '.next')) || document.querySelector('.pager ' + (b ? '.prev' : '.next'));
      if (a) return a;
      if (!b) return { click: () => { location.href = 'prelude.html'; } };
      return history.length > 1 ? { click: () => history.back() } : null;
    };
    document.addEventListener('click', (e) => {
      if (e.button !== 0 || !onCore(e)) return;
      const sel = getSelection && getSelection(); if (sel && String(sel).trim()) return;   // selecting text, not a click
      const a = link(back(e)); if (!a) return;
      e.preventDefault(); e.stopPropagation(); a.click();   // through the page's own Previous / Next, so a leaving fade still plays
    }, true);
    let hot = false;
    const hover = (e) => {
      const on = onCore(e) && !!link(back(e));
      if (on === hot) return; hot = on;
      document.documentElement.classList.toggle('tw-core-hot', on);
      document.documentElement.title = on ? 'Click: next page.  ⌘-click: previous page.' : '';
    };
    document.addEventListener('mousemove', hover, { passive: true });
  }
}

// Add #files to the address to label each image with its file path
const files = () => document.body.classList.toggle('show-files', location.hash === '#files');
window.addEventListener('hashchange', files); files();

// The Previous / Next links float just under the header as the page scrolls (site.css): keep the header's height in
// --bar-h, and mark the page as scrolled so the links get a dark backing over the content.
{
  const bar = document.querySelector('.bar, .sg-head'), root = document.documentElement;
  // the top line (About Me · Sound · Contact) is centred as a group; since "About Me" is a little wider than "Contact",
  // that puts the Sound button a few pixels right of the page centre (and of the Spinor). Shift the line to centre Sound.
  const centreSound = () => {
    const sb = document.querySelector('.topline > .sound'); if (!sb) return;
    root.style.setProperty('--tl-shift', '0px');
    const r = sb.getBoundingClientRect(), d = root.clientWidth / 2 - (r.left + r.right) / 2;
    root.style.setProperty('--tl-shift', (Math.round(d * 10) / 10) + 'px');
  };
  const setH = () => { if (bar) root.style.setProperty('--bar-h', bar.offsetHeight + 'px'); centreSound(); };
  const onScroll = () => root.classList.toggle('scrolled', scrollY > 4);
  setH(); onScroll();
  addEventListener('resize', setH); addEventListener('load', setH); addEventListener('scroll', onScroll, { passive: true });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(setH);
}

// Sound button in the top line (plays the "White Winds" track)
const snd = document.getElementById('sound'), sbtn = document.querySelector('.sound-btn');
if (snd && sbtn) {
  // played with the button, the track plays once to its natural end, fading out over its last END_FADE seconds, and stops
  snd.loop = false; snd.removeAttribute('loop');
  let sndManual = !IS_HOME;   // on the splash page the track plays automatically until the Sound button is used
  sbtn.addEventListener('click', () => { sndManual = true; if (snd.paused) snd.play().catch(() => {}); else snd.pause(); });
  const manualFade = () => { if (snd.paused || !sndManual) return; try { snd.volume = endLeft(snd) * leaveGain(); } catch (e) {} requestAnimationFrame(manualFade); };
  snd.addEventListener('play', () => { sbtn.setAttribute('aria-pressed', 'true'); if (sndManual) requestAnimationFrame(manualFade); });
  snd.addEventListener('pause', () => sbtn.setAttribute('aria-pressed', 'false'));
  snd.addEventListener('ended', () => sbtn.setAttribute('aria-pressed', 'false'));
}

// Home: the top line moves down by 2/5 of the free space above the title text; the text block is
// then sits 18px plus 3% of the window height below the top line. The Spinor itself does not move.
const heroText = document.getElementById('heroText'), topline = document.querySelector('.home .topline');
const spinor = document.getElementById('mark');
const spread = () => {
  if (!heroText || !topline || !spinor) return;
  const root = document.documentElement.style;
  root.setProperty('--up', '0px'); root.setProperty('--down', '0px');
  // the top line's drop is measured with the Spinor at its original size, so shrinking it doesn't move the line
  document.body.classList.add('measure-original');
  const extra = Math.max(0, heroText.getBoundingClientRect().top - topline.getBoundingClientRect().bottom - 18);
  document.body.classList.remove('measure-original');
  root.setProperty('--down', (extra * 0.4).toFixed(1) + 'px');
  const t0 = heroText.getBoundingClientRect();
  const lineBottom = topline.getBoundingClientRect().bottom, spinTop = spinor.offsetTop - scrollY;
  const want = lineBottom + 18 + 0.03 * innerHeight;   // title text sits just under the top line, dropped 3% of the window height
  root.setProperty('--up', Math.max(0, t0.top - want).toFixed(1) + 'px');
  // Raise the Spinor and Enter by 8% of the window height, keeping at least 14px below your name.
  root.setProperty('--lift', '0px');
  const room = spinor.getBoundingClientRect().top - heroText.getBoundingClientRect().bottom - 14;
  root.setProperty('--lift', Math.max(0, Math.min(0.08 * innerHeight, room)).toFixed(1) + 'px');
};
spread(); addEventListener('resize', spread);
if (document.fonts) document.fonts.ready.then(spread);

// Home: keep the galaxy's core centred behind the spinning symbol, on any screen size.
// The core sits at 50.8% across and 47.8% down the 1920x1080 video (measured from the frames).
// (On About Me the email address carries data-galaxy-center, so the galaxy sits behind it instead.)
const mark = document.querySelector('[data-galaxy-center]') || document.getElementById('mark'), bg = document.querySelector('.bg');
if (mark && bg) {
  const VW = 1920, VH = 1080, CX = 0.508 * VW, CY = 0.478 * VH;
  const place = () => {
    // centre of the symbol in the window (offset* ignores the spin's rotation)
    let x = mark.offsetWidth / 2, y = mark.offsetHeight / 2, el = mark;
    while (el) { x += el.offsetLeft; y += el.offsetTop; el = el.offsetParent; }
    y -= window.scrollY; x -= window.scrollX;
    const w = innerWidth, h = innerHeight;
    // smallest zoom that puts the core under the symbol and still covers the whole window
    const s = Math.max(w / VW, h / VH, x / CX, (w - x) / (VW - CX), y / CY, (h - y) / (VH - CY));
    Object.assign(bg.style, { width: VW * s + 'px', height: VH * s + 'px', left: x - CX * s + 'px', top: y - CY * s + 'px' });
  };
  addEventListener('resize', place); addEventListener('scroll', place, { passive: true });
  addEventListener('load', place); place();
}

// Home: the galaxy plays at half speed, then slows smoothly and stops at the same moment the Spinor comes to rest.
// (The Spinor's turn lasts 9 s; the galaxy eases down over its last 3 s and holds that frame — no restart.)
const homeVid = document.body.classList.contains('home') ? document.querySelector('.bg') : null;
if (homeVid) {
  homeVid.loop = false;
  const HALF = 0.5, EASE = 3000, AFTER = 0, SPIN = 9000;
  const setRate = (r) => { try { homeVid.playbackRate = r; } catch (e) {} };
  homeVid.defaultPlaybackRate = HALF; setRate(HALF);
  homeVid.addEventListener('loadedmetadata', () => setRate(HALF));
  let stopAt = null;
  const tick = (now) => {
    if (stopAt === null) return;
    const left = stopAt - now;
    if (left <= 0) { homeVid.pause(); galaxyStopped(); return; }
    if (left < EASE) setRate(Math.max(0.0625, HALF * (left / EASE)));
    requestAnimationFrame(tick);
  };
  const start = () => { if (stopAt === null) { stopAt = performance.now() + SPIN + AFTER; requestAnimationFrame(tick); } };
  const sp = document.getElementById('mark');
  if (sp) {
    sp.addEventListener('animationstart', start);
    // stop exactly when the Spinor's turn ends
    sp.addEventListener('animationend', (e) => { if (e.animationName === 'spinor-turn') { stopAt = 0; homeVid.pause(); galaxyStopped(); } });
  }
  intro.then(() => setTimeout(start, 1500));   // fallback if the Spinor's start isn't reported
  homeVid.autoplay = false; homeVid.pause();          // the galaxy waits for the opening too
  intro.then(() => { const p = homeVid.play(); if (p && p.catch) p.catch(() => {}); });
}

// The splash page's soundtrack carries on as the visitor moves to other pages, to the end of the track, and fades
// out over its last END_FADE seconds. Each page hands the playing position to the next (sessionStorage, this tab
// only); the next page picks up from the same moment, allowing for the time the page took to load. If a browser
// will not play sound on the new page until it is clicked, it picks up (at the right moment) on the first click or key.
// Using the Sound button stops the carried soundtrack and plays the track as before.
const TW_CARRY = 'tw-carry', END_FADE = 10, CARRY_PEAK = 0.5, CARRY_WATER_AT = 28.0, CARRY_WATER_IN = 10.0;
const endLeft = (a) => { const d = a.duration; return d && isFinite(d) ? Math.max(0, Math.min(1, (d - a.currentTime) / END_FADE)) : 1; };
const carrySave = (t, src) => { try { if (src) sessionStorage.setItem(TW_CARRY, JSON.stringify({ t, src, at: Date.now() })); } catch (e) { /* storage unavailable */ } };
// Seamless page changes: on a link to another page of the site, the soundtrack dips out over LEAVE_MS before the
// page changes, and on the next page it comes back in over RESUME_MS, at the same volume it was playing at.
const LEAVE_MS = 250, RESUME_MS = 400;
let leavingAt = 0;
const leaveGain = () => leavingAt ? Math.max(0, 1 - (performance.now() - leavingAt) / LEAVE_MS) : 1;
const soundPlaying = () => [window.twWater, window.twCarry, document.getElementById('sound')].some((a) => a && !a.paused && !a.ended && a.volume > 0.001);
document.addEventListener('click', (e) => {
  const l = e.target.closest && e.target.closest('a[href]');
  if (!l || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || l.target === '_blank' || l.hasAttribute('download')) return;
  const u = new URL(l.href, location.href);
  const sitePage = u.origin === location.origin && /\.html?$|\/$/.test(u.pathname);
  const toHome = sitePage && /\/(index\.html?)?$/.test(u.pathname);
  if (TW_FRAMED) {   // inside the music frame: other pages open here; the splash page and other sites take the whole window
    if (sitePage && !toHome) return;
    e.preventDefault(); parent.postMessage({ tw: 'go', href: u.href }, '*'); return;
  }
  if (!sitePage || u.pathname === location.pathname || !soundPlaying()) return;
  e.preventDefault();
  if (toHome) twGo(u.href);   // the splash page plays its own opening and soundtrack
  else twFrameOpen(u.href);   // the music carries on, unbroken
});
addEventListener('pageshow', () => { leavingAt = 0; });   // back to this page (e.g. the Back button): full volume again
const carryClear = () => { try { sessionStorage.removeItem(TW_CARRY); } catch (e) { /* storage unavailable */ } };
if (!document.body.classList.contains('home') && !TW_FRAMED) {
  let carry = null; try { carry = JSON.parse(sessionStorage.getItem(TW_CARRY) || 'null'); } catch (e) { /* none */ }
  carryClear();
  if (carry && carry.src) {
    const a = new Audio(); a.preload = 'auto'; a.src = carry.src; window.twCarry = a;
    const now = () => carry.t + (Date.now() - carry.at) / 1000;   // where the track has got to by now
    const vol = () => {   // still fading up (the water's 10 s rise), then steady, then the end fade
      const r = Math.max(0, Math.min(1, (a.currentTime - CARRY_WATER_AT) / CARRY_WATER_IN)), fs = r * r * (3 - 2 * r);
      const rise = r >= 1 ? CARRY_PEAK : CARRY_PEAK * Math.pow(0.0158 / CARRY_PEAK, 1 - fs);   // exactly the splash page's curve
      const back = playedAt ? Math.min(1, (performance.now() - playedAt) / RESUME_MS) : 0;
      return Math.min(rise, CARRY_PEAK * endLeft(a)) * back * leaveGain();
    };
    let stopped = false, playedAt = 0;
    const tick = () => { if (stopped || a.paused) return; try { a.volume = vol(); } catch (e) {} requestAnimationFrame(tick); };
    const start = () => {
      if (stopped) return Promise.resolve();
      try { a.currentTime = now(); } catch (e) { /* not seekable yet */ }
      if (a.duration && a.currentTime >= a.duration - 0.3) { stopped = true; return Promise.resolve(); }   // it has already ended
      try { a.volume = vol(); } catch (e) {}
      return a.play();
    };
    const onTouch = (e) => {
      if (e.target && e.target.closest && e.target.closest('.sound-btn')) return;
      ['pointerdown', 'keydown', 'touchstart'].forEach((t) => removeEventListener(t, onTouch, true));
      start().catch(() => {});
    };
    a.addEventListener('playing', () => { playedAt = performance.now(); requestAnimationFrame(tick); });
    a.addEventListener('ended', () => { stopped = true; });
    a.addEventListener('loadedmetadata', () => {
      start().catch(() => ['pointerdown', 'keydown', 'touchstart'].forEach((t) => addEventListener(t, onTouch, true)));
    }, { once: true });
    addEventListener('pagehide', () => {   // pass it on to the next page (or keep the place if it is still waiting for a click)
      if (stopped) return;
      if (!a.paused) carrySave(a.currentTime, a.currentSrc || a.src); else carrySave(now(), carry.src);
    });
    const sb = document.querySelector('.sound-btn');
    if (sb) sb.addEventListener('click', () => { stopped = true; a.pause(); carryClear(); }, true);   // the Sound button takes over
  }
}

// Home: the soundtrack ("White Winds") starts 0.85 s after the Spinor starts turning, 1 s into the track, fades up from very soft to 50% over 2 s,
// holds, and from halfway through the wind fades down over its second half (5.0-9.1 s), ending as the Spinor stops; the drums are left out and the quieter
// sounds after them (the water lapping against a boat, from 28 s of the track) start 6 s before the wind ends, fade up over 10 s and play on to the end of the track. Browsers only allow sound once the visitor has
// interacted with the page, so if starting at once is refused the opening screen asks for a click. Using the Sound button cancels
// the automatic volume changes (full volume, repeating, as before).
let galaxyHasStopped = false;
function galaxyStopped() {
  if (galaxyHasStopped) return;
  galaxyHasStopped = true;
  document.dispatchEvent(new Event('tw:galaxy-stopped'));
}
if (homeVid) carryClear();   // the splash page plays its own soundtrack
if (homeVid && snd) {
  const SKIP = 1, FADE_IN = 2.0, PEAK = 0.5, IN_FROM = 0.0158;   // fade-in: from about 1.6% up to 50% over 2 s
  // The wind (1-9.1 s of the track) fades up over 2 s and, from halfway through, down over its second half (about 4 s); at its end the
  // drums (9.1-27 s) are left out: the quieter sounds that follow them (the water lapping against a boat, from 28 s) start
  // 6 s before the wind has finished fading, fading up over 10 s, and play on to the end of the track.
  const WIND_END = 9.08, FADE_OUT = (WIND_END - SKIP) / 2, WATER_AT = 28.0, WATER_LEAD = 6.0, WATER_IN = 10.0;   // the water starts 6 s before the wind ends (was 5.5 s, originally 3 s) (overlapping its fade-out) and fades up over 10 s
  let water = null, crossed = false;   // a second copy of the track, started at the water
  const loadWater = () => {
    if (water) return;
    water = new Audio(); window.twWater = water; water.preload = 'auto'; water.src = snd.currentSrc || (snd.querySelector('source') || {}).src || '';
    water.addEventListener('loadedmetadata', () => { try { water.currentTime = WATER_AT; } catch (e) {} }, { once: true });
  };
  const rise = (s, dur = FADE_IN) => { const f = Math.max(0, Math.min(1, s / dur)), fs = f * f * (3 - 2 * f); return f >= 1 ? PEAK : PEAK * Math.pow(IN_FROM / PEAK, 1 - fs); };   // the 2 s fade-up curve
  let auto = true;   // false once the visitor uses the Sound button themselves
  if (sbtn) sbtn.addEventListener('click', () => { auto = false; snd.volume = 1; snd.loop = false; if (water) water.pause(); }, true);
  const skip = () => { if (snd.currentTime < SKIP) try { snd.currentTime = SKIP; } catch (e) { /* not seekable yet */ } };
  if (snd.readyState >= 1) skip(); else snd.addEventListener('loadedmetadata', skip, { once: true });
  let done = false;   // the automatic play has faded out
  let testing = false;   // the silent check below: leave the volume alone
  const fade = () => {
    if (testing) return;
    if (!auto) { snd.volume = 1; return; }
    if (snd.paused) return;
    const t = snd.currentTime;
    if (t >= WIND_END - WATER_LEAD && !crossed) {   // the water comes in 6 s before the wind has faded away (skipping the drums)
      loadWater(); crossed = true;
      try { water.volume = IN_FROM; } catch (e) {} const p = water.play(); if (p && p.catch) p.catch(() => {}); requestAnimationFrame(waterFade);
    }
    if (t >= WIND_END) { snd.pause(); done = true; return; }   // the wind is done: it stops before the drums
    if (t > WIND_END - WATER_LEAD - 2) loadWater();   // get the water copy ready a few seconds ahead
    // fade-up over the first 2 s; fade-down (the same curve, mirrored) over the last 2.5 s of the wind
    try { snd.volume = Math.min(rise(t - SKIP), rise(WIND_END - t, FADE_OUT)) * leaveGain(); } catch (e) { /* volume fixed on this device */ }
    requestAnimationFrame(fade);
  };
  // the water fades up over 10 s (the same curve, stretched) and then plays on at PEAK to the end of the track
  const waterFade = () => {
    if (!auto || !water) return;
    const t = water.currentTime - WATER_AT;
    try { water.volume = Math.min(rise(t, WATER_IN), PEAK * endLeft(water)) * leaveGain(); } catch (e) {}
    if (!water.paused && !water.ended) requestAnimationFrame(waterFade);   // keeps going: the last seconds fade out (endLeft)
  };
  // leaving the splash page while the soundtrack is playing: hand it to the next page, which carries on from
  // the same moment (TW_CARRY, below). If the wind is still playing, the next page starts at the water.
  addEventListener('pagehide', () => {
    if (!auto) return;
    if (water && !water.paused && !water.ended) carrySave(water.currentTime, water.currentSrc || water.src);
    else if (!done && !snd.paused) carrySave(WATER_AT, snd.currentSrc || (snd.querySelector('source') || {}).src || '');
  });
  snd.addEventListener('play', () => { if (auto) requestAnimationFrame(fade); });
  const begin = () => { if (!auto || done || galaxyHasStopped) return; skip(); snd.loop = false; try { snd.volume = 0; } catch (e) {} return snd.play(); };   // starts silent, fades in, plays once
  snd.addEventListener('ended', () => { if (auto) done = true; });
  const firstTouch = (e) => {
    if (e.target && e.target.closest && e.target.closest('.sound-btn')) return;   // the Sound button does its own thing
    ['pointerdown', 'keydown', 'touchstart'].forEach((t) => removeEventListener(t, firstTouch, true));
    if (snd.paused) begin();
  };
  // the music starts 0.85 s after the Spinor starts to turn (the wind, 8.08 s long, ends as the Spinor stops at 9 s)
  const AFTER_SPINOR = 850;
  let started = false;
  const startMusic = () => {
    if (started) return; started = true;
    setTimeout(() => {
      const p = begin();
      if (p && p.catch) p.catch(() => ['pointerdown', 'keydown', 'touchstart'].forEach((t) => addEventListener(t, firstTouch, true)));
    }, AFTER_SPINOR);
  };
  const spinor = document.getElementById('mark');
  if (spinor) spinor.addEventListener('animationstart', (e) => { if (e.animationName === 'spinor-turn') startMusic(); });
  intro.then(() => setTimeout(startMusic, 1500));   // fallback if the Spinor's start isn't reported

  // may the page play sound by itself? Try silently; if not, show the opening screen and wait for a click
  let decided = false;
  const go = () => { if (decided) return; decided = true; introGo(); };
  const gate = () => {
    if (decided) return; decided = true; testing = false;
    try { snd.pause(); snd.volume = 1; } catch (e) { /* ignore */ }
    const g = document.createElement('div');
    g.id = 'tw-gate'; g.setAttribute('role', 'button'); g.tabIndex = 0; g.setAttribute('aria-label', 'Enter the site (starts the soundtrack)');
    g.innerHTML = '<div class="g-in"><p class="g-title">TetraWave</p><p class="g-sub">&amp; The StarGate Poems</p><p class="g-enter">' + (matchMedia('(hover: none)').matches ? 'Tap' : 'Click') + ' to enter</p></div>';
    const cover = document.getElementById('tw-cover');
    if (cover) { g.classList.add('now'); document.body.appendChild(g); cover.remove(); }   // black straight into the opening screen
    else { document.body.appendChild(g); requestAnimationFrame(() => g.classList.add('on')); }
    const enter = (e) => {
      if (e && e.type === 'keydown' && !['Enter', ' ', 'Spacebar'].includes(e.key)) return;
      if (e) e.preventDefault();
      g.removeEventListener('click', enter); removeEventListener('keydown', enter);
      g.classList.add('out'); setTimeout(() => g.remove(), 900);
      introGo();
    };
    g.addEventListener('click', enter); addEventListener('keydown', enter);
    g.focus({ preventScroll: true });
  };
  try {
    snd.volume = 0; testing = true;
    const t = snd.play();
    if (t && t.then) {
      t.then(() => { snd.pause(); try { snd.currentTime = 0; } catch (e) {} snd.volume = 1; testing = false; go(); }, () => { testing = false; gate(); });
      setTimeout(gate, 1500);   // no answer in time: ask
    } else gate();
  } catch (e) { gate(); }
}
if (IS_HOME && !(homeVid && snd)) introGo();


// Wix-exact page layout: scale the 980px page to the window, and push elements down when text runs
// taller than its Wix box (as Wix does). On phones the elements stack instead (handled in CSS).
const canvases = [...document.querySelectorAll('.canvas')];
const layoutCanvas = () => {
  requestAnimationFrame(() => { if (typeof alignAxis === 'function') alignAxis(); if (typeof alignStar === 'function') alignStar(); });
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
// Keep page items marked --axis centred under a word of the page title (e.g. the StarCoil poem under "StarCoil"),
// at every window size. --axis is the item's centre line on the 980px page.
const axisWord = document.querySelector('.axis-word');
const alignAxis = () => {
  if (!axisWord) return;
  const els = [...document.querySelectorAll('.canvas > [style*="--axis"]')];
  if (!els.length) return;
  const c = els[0].parentElement, phone = innerWidth < 700;
  els.forEach((e) => { e.style.translate = ''; });
  if (phone) return;
  const s = c.getBoundingClientRect().width / 980 || 1;
  const w = axisWord.getBoundingClientRect(), want = ((w.left + w.right) / 2 - c.getBoundingClientRect().left) / s;
  for (const e of els) e.style.translate = (want - parseFloat(getComputedStyle(e).getPropertyValue('--axis'))).toFixed(2) + 'px 0';
};
// StarCoil: move the Egyptian adept up or down so the star sits exactly on the line from the adept's eyes to
// the galaxy's core, as the page first opens (the galaxy stays put while the page scrolls).
// Star and eyes are measured on the picture: star at 18.5% across / 11.6% down, eyes at 71.7% / 24.8%.
const adept = document.querySelector('.canvas > [style*="--align-star"]');
const alignStar = () => {
  if (!adept) return;
  // 10 Dec: the "Egyptian Adept" caption moves with the picture, so the two keep their places to each other at any window size
  const cap = [...adept.parentElement.children].find((e) => e !== adept && e.classList.contains('el-T') && /Egyptian Adept/i.test(e.textContent));
  adept.style.translate = ''; if (cap) cap.style.translate = '';
  if (innerWidth < 700) return;
  const img = adept.querySelector('img').getBoundingClientRect(), y0 = scrollY;
  const S = [img.left + 0.185 * img.width, img.top + y0 + 0.116 * img.height];
  const E = [img.left + 0.717 * img.width, img.top + y0 + 0.248 * img.height];
  const w = innerWidth, h = innerHeight, k = Math.max(w / 1920, h / 1080);          // the background video fills the window
  const C = [(w - 1920 * k) / 2 + 0.508 * 1920 * k, (h - 1080 * k) / 2 + 0.478 * 1080 * k];
  // move by t so that S + t lies on the line from E + t to C
  const t = C[1] - E[1] - (S[1] - E[1]) * (C[0] - E[0]) / (S[0] - E[0]);
  const scale = adept.parentElement.getBoundingClientRect().width / 980 || 1;
  adept.style.translate = '0 ' + (t / scale).toFixed(1) + 'px';
  if (cap) cap.style.translate = adept.style.translate;
  // the PDF button (icon and caption) is centred on that same line of sight, where it already sits across the page
  const pdf = adept.parentElement.querySelector('.el-D');
  if (pdf) {
    pdf.style.translate = '';
    const r = pdf.getBoundingClientRect(), x = (r.left + r.right) / 2, y = (r.top + r.bottom) / 2 + y0;
    const slope = (S[1] - E[1]) / (S[0] - E[0]);
    const want = C[1] + (x - C[0]) * slope;
    pdf.style.translate = '0 ' + ((want - y) / scale).toFixed(1) + 'px';
  }
};
if (canvases.length) {
  addEventListener('resize', alignStar); addEventListener('load', alignStar);
  addEventListener('resize', alignAxis); addEventListener('load', alignAxis);
  if (document.fonts) { document.fonts.ready.then(alignAxis); document.fonts.addEventListener('loadingdone', alignAxis); }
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

// Slideshow galleries: arrows (and left/right keys when the pointer is over it) step through the pictures
for (const g of document.querySelectorAll('[data-slides]')) {
  const slides = [...g.querySelectorAll('.slide')], count = g.querySelector('.sl-count');
  let i = 0;
  const show = (k) => { slides[i].classList.remove('on'); i = (k + slides.length) % slides.length; slides[i].classList.add('on'); count.textContent = (i + 1) + ' / ' + slides.length; };
  g.querySelector('.sl-prev').addEventListener('click', () => show(i - 1));
  g.querySelector('.sl-next').addEventListener('click', () => show(i + 1));
  let over = false; g.addEventListener('mouseenter', () => { over = true; }); g.addEventListener('mouseleave', () => { over = false; });
  addEventListener('keydown', (e) => { if (!over) return; if (e.key === 'ArrowLeft') show(i - 1); if (e.key === 'ArrowRight') show(i + 1); });
}

// Items marked data-fadeout="fade" or "stay,fade" (milliseconds) are there as the page opens, stay that long and
// then fade away (e.g. "Words from No-where !!??" on StarCoil). They stay visible while editing.
for (const el of document.querySelectorAll('[data-fadeout]')) {
  const [a, b] = el.dataset.fadeout.split(',').map(Number), stay = b === undefined ? 0 : a, fade = b === undefined ? a : b;
  if (el.animate && !document.body.classList.contains('tw-editing') && INTRO_MS) el.animate([{ opacity: 0 }, { opacity: 0 }], { duration: INTRO_MS });   // hidden during the opening line
  if (el.animate && !document.body.classList.contains('tw-editing'))
    el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: fade || 1200, delay: stay + INTRO_MS, easing: stay ? 'cubic-bezier(.25,.1,.5,1)' : 'ease-in', fill: 'forwards' });
}

// StarCoil: the explosion of words. Every word of the poem (its title, both columns and "Motion") bursts out of the
// galaxy's core (in the background video) and lands somewhere on the screen below the header. The landing places are
// spread evenly over the whole screen (a grid of cells, one word to a random cell, placed at random within it), so the
// words cover the window without bunching up, yet every visit the layout, sizes and tilts are new and chaotic.
function wordBurst(IN, HOLD, OUT) {
  const w = innerWidth, h = innerHeight, k = Math.max(w / 1920, h / 1080);
  const core = [(w - 1920 * k) / 2 + 0.508 * 1920 * k, (h - 1080 * k) / 2 + 0.478 * 1080 * k];   // the galaxy's core
  const words = [];
  // in the order the poem reads: row by row across the two columns, from "Structure" down to "Motion", then the
  // title's "Star Coil" last
  const poem = (p) => document.querySelector(`[data-poem="${p}"]`), lines = (p) => [...(poem(p)?.querySelectorAll('p') || [])];
  const Lp = lines('L'), Rp = lines('R'), add = (el) => { if (el) words.push(...el.textContent.split(/\s+/)); };
  for (let r = 0; r < Math.max(Lp.length, Rp.length); r++) { add(Lp[r]); add(Rp[r]); }
  add(poem('motion')); add(poem('title'));
  const list = words.map((x) => x.replace(/^\.+|\.+$/g, '')).filter((x) => /\w/.test(x));
  if (!list.length) return;
  const bar = document.querySelector('.bar, .sg-head'), M = 16;
  const top = (bar ? bar.getBoundingClientRect().bottom : 70) + M, left = M, W = w - 2 * M, H = h - M - top;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const base = Math.max(14, Math.min(30, Math.sqrt(W * H / list.length) * 0.17));   // the average word size, from the room per word
  const layer = document.createElement('div');
  layer.className = 'word-burst'; layer.setAttribute('aria-hidden', 'true');
  document.documentElement.appendChild(layer);   // (11 Dec) on the page root, outside the StarGate copy's 75% scaling, so the burst is centred on the window
  // at their brightest the words are 60% transparent
  const PEAK = 0.4;
  // Landing places: around the galaxy's core, thick near it and thinning outwards. The furthest words reach REACH
  // (80%) of the way from the core to the edge of the screen in their direction. No two words overlap, so every word shows.
  const REACH = 0.8, cx0 = Math.max(left, Math.min(left + W, core[0])), cy0 = Math.max(top, Math.min(top + H, core[1]));
  const toEdge = (ux, uy) => Math.min(ux > 0 ? (left + W - cx0) / ux : ux < 0 ? (cx0 - left) / -ux : 1e9, uy > 0 ? (top + H - cy0) / uy : uy < 0 ? (cy0 - top) / -uy : 1e9);
  const spans = list.map((t) => {
    const e = document.createElement('span');
    e.textContent = t;
    e.style.fontSize = (base * (0.4 + 0.72 * Math.pow(Math.random(), 1.3))) + 'px';   // small to big; the biggest 1.12 x base
    layer.appendChild(e);
    return e;
  });
  const placed = [], GAP = 5;
  const overlap = (r) => placed.reduce((sum, q) => sum + Math.max(0, Math.min(r.r, q.r) - Math.max(r.l, q.l)) * Math.max(0, Math.min(r.b, q.b) - Math.max(r.t, q.t)), 0);
  const order = spans.map((e, i) => i).sort((i, j) => spans[j].offsetWidth * spans[j].offsetHeight - spans[i].offsetWidth * spans[i].offsetHeight);   // big words first
  const spot = [], N = order.length;
  // two fixed places at the galaxy's core (where the Spinor sits on the splash page): "Structure", the first word,
  // just right of the centre, and "Motion", the last word of the poem, just below it; the rest find room around them
  const fixed = { Structure: (e) => [core[0] + e.offsetWidth / 2 + 8, core[1]], Motion: (e) => [core[0], core[1] + e.offsetHeight / 2 + 8] };
  list.forEach((t, i) => {
    const f = fixed[t]; if (!f || spot.some((s2, j) => s2 && list[j] === t)) return;
    const e = spans[i], [x, y] = f(e), hw = e.offsetWidth / 2 + GAP, hh = e.offsetHeight / 2 + GAP;
    const r = { l: x - hw, r: x + hw, t: y - hh, b: y + hh }; placed.push(r); spot[i] = { x, y, r, o: 0 };
  });
  const ring = order.map((i, k) => k).sort(() => Math.random() - 0.5);   // each word's turn outwards, at random (big ones not all inside)
  order.forEach((i, k) => {
    if (spot[i]) return;   // already placed (Structure, Motion)
    const want = REACH * Math.pow((ring[k] + 0.5) / N, 0.75);           // its distance: many near the core, the last at REACH (80%)
    const e = spans[i], hw = e.offsetWidth / 2 + GAP, hh = e.offsetHeight / 2 + GAP;
    let best = null;
    for (let n = 0; n < 160; n++) {
      const ang = Math.random() * 2 * Math.PI, ux = Math.cos(ang), uy = Math.sin(ang);
      const f = Math.max(0.03, Math.min(REACH, want + rnd(-1, 1) * Math.min(0.12, 0.02 + n / 900)));   // if crowded, a little in or out
      let x = cx0 + ux * f * toEdge(ux, uy), y = cy0 + uy * f * toEdge(ux, uy);
      x = Math.max(left + hw, Math.min(left + W - hw, x)); y = Math.max(top + hh, Math.min(top + H - hh, y));
      const r = { l: x - hw, r: x + hw, t: y - hh, b: y + hh }, o = overlap(r);
      if (!best || o < best.o) best = { x, y, r, o };
      if (o === 0) break;
    }
    placed.push(best.r); spot[i] = best;
  });
  // one at a time, in the poem's own order (list above): each word bursts out of the core at its own moment, spread
  // evenly across the same IN time, in a short flight of FLY; the last one lands as IN ends
  const FLY = IN <= 2500 ? Math.min(700, IN * 0.45) : IN * 0.35, seq = list.map((_, i) => i);   // a longer explosion: each word fades in more slowly
  const when = []; seq.forEach((i, n) => { when[i] = n * (IN - FLY) / Math.max(1, seq.length - 1); });
  list.forEach((t, i) => {
    const e = spans[i], px = spot[i].x, py = spot[i].y;
    Object.assign(e.style, { left: px + 'px', top: py + 'px' });
    const dx = core[0] - px, dy = core[1] - py, lag = when[i], tilt = rnd(-18, 18);
    const start = `translate(-50%, -50%) translate(${dx}px, ${dy}px) rotate(${rnd(-90, 90)}deg) scale(.2)`;
    const home = `translate(-50%, -50%) rotate(${tilt}deg)`;
    const away = `translate(-50%, -50%) translate(${-dx * rnd(0.05, 0.14)}px, ${-dy * rnd(0.05, 0.14)}px) rotate(${tilt + rnd(-6, 6)}deg) scale(${rnd(1, 1.08)})`;
    e.animate([{ opacity: 0, transform: start }, { opacity: PEAK, transform: home }], { duration: FLY, delay: lag, easing: 'cubic-bezier(.25,.55,.45,1)', fill: 'both' });   // its own short flight, at its own moment
    e.animate([{ opacity: PEAK, transform: home }, { opacity: 0, transform: away }], { duration: OUT, delay: IN + HOLD, easing: 'cubic-bezier(.35,.15,.6,1)', fill: 'forwards' });   // a slow, gentle start
  });
  setTimeout(() => layer.remove(), IN + HOLD + OUT + 200);
}

// StarCoil poem: revealed line by line, top to bottom, over about 2 seconds — the title, then each row of the two
// columns together, then "Motion", then the initials (timing below).
{
  const part = (p) => document.querySelector(`[data-poem="${p}"]`);
  const title = part('title');
  if (title) {
    const L = [...(part('L')?.querySelectorAll('p') || [])], R = [...(part('R')?.querySelectorAll('p') || [])];
    const steps = [[title]];
    for (let i = 0; i < Math.max(L.length, R.length); i++) steps.push([L[i], R[i]].filter(Boolean));
    if (part('motion')) steps.push([part('motion')]);
    if (part('sig')) steps.push([part('sig')]);
    // First the explosion of words (wordBurst, below): they burst out of the galaxy's core and fade in (2 s), and the
    // moment they land begin slowly fading out (6.5 s, so they are still fading while the poem rolls down). "Star Coil" fades in (1 s later than it used to: TITLE_LATER) from 2.2 s to
    // 4.0 s, stays 0.5 s on its own, and the lines roll down from 4.5 s to 7.5 s. Without the burst (phones, reduced motion): title after 0.5 s as before.
    const burst = innerWidth >= 700 && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    const B_IN = 2000, B_HOLD = 0, B_OUT = 6500, ROLL_AT = 3000;   // the fade-out begins the moment they land and lasts 6.5 s; "Star Coil" is in by 3.0 s
    const TITLE = 1800, TITLE_LATER = 1000, WAIT = (burst ? ROLL_AT - TITLE : 500) + TITLE_LATER, PAUSE = burst ? 500 : 0, ROLL = 3000, EACH = 675, gap = (ROLL - EACH) / Math.max(1, steps.length - 2);
    steps.flat().forEach((el) => el.classList.add('poem-line'));          // hidden until the reveal starts
    // the page title ("First "Download" Transmission") waits until 8.5 s after the words have all exploded (10.5 s),
    // then fades in
    const pageTitle = document.querySelector('.page-title'), TITLE_IN = 3000;
    if (!INTRO_MS && burst && pageTitle && pageTitle.animate) pageTitle.animate([{ opacity: 0 }, { opacity: 1 }], { duration: TITLE_IN, delay: B_IN + 8500, easing: 'ease-in-out', fill: 'backwards' });   // 8.5 s after the words have landed
    // 7.5 s after the roll-down is complete, the right-hand column of the poem fades to half strength (over 2 s)
    const ROLL_END = WAIT + TITLE + PAUSE + Math.max(0, steps.length - 2) * gap + EACH, RIGHT_DIM = 0.5, DIM_AFTER = 10000, DIM_FOR = 2000, GREY_LATER = 9000, VERSE_LATER = 3000;   /* 10 Dec: greying starts 4 s later in all (GREY_LATER was 5000, then 7000); the dimming, subtitle and verses follow it */   /* 21 Nov: greying/dim (+ subtitle) 5 s later, verses 3 s later */   /* 20 Nov: +3, +1.5, +2 s (was 3500) */   // fades 3 s sooner than before (DIM_AFTER was 10500, originally 12500)
    const dimRight = () => [part('R'), part('motion')].forEach((r) => { if (r && r.animate) r.animate([{ opacity: 1 }, { opacity: RIGHT_DIM }], { duration: DIM_FOR, delay: ROLL_END + DIM_AFTER + GREY_LATER, easing: 'ease-in-out', fill: 'forwards' }); });   // "Motion" dims with the right column
    // as soon as the right-hand column has faded (SUB_LATER, 0 since 20 Nov; was 4 s), the subtitle ("A Message within a Message?") fades in quickly (0.8 s)
    const SUB_IN = 800, SUB_LATER = 0, sub = document.querySelector('.page-title .subtitle');
    const showSub = () => { if (sub && sub.animate) sub.animate([{ opacity: 0 }, { opacity: 1 }], { duration: SUB_IN, delay: ROLL_END + DIM_AFTER + GREY_LATER + DIM_FOR + SUB_LATER, easing: 'ease-out', fill: 'backwards' }); };
    // the right-hand column rolls down in the same white as the left, then slowly turns to its own grey (over 4 s, from
    // 9.5 s after the roll-down, i.e. 16 s), arriving just as it starts to fade to half strength
    const GREY_AFTER = DIM_AFTER + GREY_LATER - 4000, GREY_FOR = 4000;   /* always 4 s of greying, ending as the fade starts */   // moved 3 s sooner with the fade (was 6500, originally 8500); still a 4 s greying that ends as the fade starts
    const whiteToGrey = () => { const r = part('R'); if (!r) return; const rp0 = r.querySelector('p'), rGrey = rp0 ? getComputedStyle(rp0).color : '#d2d2d2'; r.querySelectorAll('p').forEach((p) => {
      if (!p.animate) return;
      const grey = getComputedStyle(p).color;
      p.animate([{ color: '#ffffff' }, { color: grey }], { duration: GREY_FOR, delay: ROLL_END + GREY_AFTER, easing: 'ease-in-out', fill: 'backwards' });
    });
    // "Motion" turns to the same grey at the same time
    const m = part('motion');
    if (m) m.querySelectorAll('p').forEach((p) => { if (p.animate) p.animate([{ color: '#ffffff' }, { color: rGrey }], { duration: GREY_FOR, delay: ROLL_END + GREY_AFTER, easing: 'ease-in-out', fill: 'both' }); });
  };
    // at the very end (1 s after the subtitle), half a blank line opens slowly (3 s) after lines 4, 8 and 12 of both columns,
    // so the poem reads as four verses; "Motion" and the initials move down with it
    const VERSE_AT = ROLL_END + DIM_AFTER + GREY_LATER + DIM_FOR + 4000, VERSE_FOR = 3000;   // 10 Dec: 4 s (9 Dec: 2 s, first 1 s) after the right column has finished turning grey and dimming (was ROLL_END + 16 s, which began 1 s before the dimming ended; now ROLL_END + 18 s)
    const verses = () => setTimeout(() => {
      const box = part('L') || part('R'), col = L.length > 1 ? L : R;
      if (!box || col.length < 2) return;
      const scale = box.getBoundingClientRect().width / box.offsetWidth || 1;
      const gap = 0.5 * (col[1].getBoundingClientRect().top - col[0].getBoundingClientRect().top) / scale;   // half a line, in page pixels
      const t = { duration: VERSE_FOR, easing: 'ease-in-out', fill: 'forwards' };
      [4, 8, 12].forEach((i) => [L[i]].forEach((p) => { if (p && p.animate) p.animate([{ paddingTop: '0px' }, { paddingTop: gap + 'px' }], t); }));   // 10 Dec: only the left column opens into verses; the faded right column stays where it is
      ['motion', 'sig'].forEach((k) => { const e = part(k); if (e && e.animate) e.animate([{ transform: 'translateY(0)' }, { transform: `translateY(${3 * gap}px)` }], t); });
    }, VERSE_AT);
    const go = () => { reveal(); whiteToGrey(); dimRight(); showSub(); verses(); };
    // the explosion starts about halfway through the opening statement (BURST_AT) and the words fade in slowly, all
    // landing at the same moment as before (INTRO_MS + B_IN); everything else keeps its timing
    // set times, from when the page opens (20 Nov): the word explosion starts at EXPLODE_AT and lasts EXPLODE_FOR; the
    // poem starts rolling down ("Star Coil" first) POEM_AFTER after the explosion starts. Without the opening
    // statement (reduced motion) everything starts as before.
    const EXPLODE_AT = INTRO_MS ? 23000 : 0, EXPLODE_FOR = 6000, POEM_AFTER = 1500;   // 23 s to 29 s explosion; the poem rolls down from 24.5 s (20 Nov: 4.5 s sooner)
    const GO_AT = INTRO_MS ? EXPLODE_AT + POEM_AFTER - WAIT : 0;   // go() runs WAIT before "Star Coil" begins to fade in
    const burstGo = () => { if (burst) wordBurst(EXPLODE_FOR, B_HOLD, B_OUT); };
    // the "Download" Narrative PDF button 2 s after the verse spacing has opened (VERSE_AT + VERSE_FOR after the poem
    // starts), then the two last links (MOTION and Newton's Principia) 2 s after that; times from when the page opens
    if (INTRO_MS) {
      const LINKS_AT = GO_AT + VERSE_AT + VERSE_FOR + 2000,   /* 27 Dec (later): both 2 s sooner (was 4000) */
        PDF_AT = LINKS_AT + 1500 + 1000;   // 27 Dec: the PDF (Fourier transform) is the very last thing to appear, 1 s after the MOTION link is fully in
      // 10 Dec: the page title ("First "Download" Transmission!?") waits until the verses have opened, then fades in (was 8.5 s after the words landed)
      if (burst && pageTitle && pageTitle.animate) pageTitle.animate([{ opacity: 0 }, { opacity: 1 }], { duration: TITLE_IN, delay: GO_AT + VERSE_AT + VERSE_FOR + 1000, easing: 'ease-in-out', fill: 'backwards' });
      // 12 Dec: P1 S4 only: HOLD_END after the title has fully faded in, the page dissolves to black and the next page fades in (js/fade.js)
      const HOLD_END = 5000, END_FADE = 2000;   // (12 Dec, later) starts 3 s later (was 2 s) and the dissolve takes 2 s (1 s longer)
      if (document.body.dataset.key === 'COIL') setTimeout(() => {
        if (document.body.classList.contains('tw-editing') || document.documentElement.classList.contains('tools-on') && location.hash === '#stay') return;
        const next = document.querySelector('.pager-top .next'); if (next) { next.dataset.twOut = END_FADE; next.click(); }
      }, Math.max(GO_AT + VERSE_AT + VERSE_FOR + 1000 + TITLE_IN, PDF_AT + 1500) + HOLD_END + 2000);   // 27 Dec: counted from the PDF, now the last to come in
      const setD = (el, ms) => { if (el) el.style.setProperty('--d', ms + 'ms'); };
      setD(document.querySelector('.canvas .el-D[data-anim]'), PDF_AT);
      const motion = document.querySelector('[data-eid="T:MOTIONinTheMetaphysicsofMich"]');
      setD(motion, LINKS_AT);
      // 27 Dec: its wait is counted from the opening of the page, not from when it is scrolled to (it sits below the window's edge,
      // so on most screens it never came before the page moved on)
      if (motion) intro.then(() => requestAnimationFrame(() => motion.classList.add('in')));
      const mDur = motion ? parseFloat(getComputedStyle(motion).getPropertyValue('--dur')) || 1500 : 1500;
      setD(document.querySelector('[data-eid="T:NewtonsPrincipiaandLaterMeta"]'), LINKS_AT + mDur + 1000);   // 1 s after MOTION has fully faded in
    }
    const start = () => { setTimeout(burstGo, EXPLODE_AT); setTimeout(go, GO_AT); };
    const reveal = () => steps.forEach((s, i) => s.forEach((el) => {
      el.classList.remove('poem-line');
      if (!el.animate) return;
      if (i === 0) el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: TITLE, delay: WAIT, easing: 'ease-in-out', fill: 'backwards' });
      else el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: EACH, delay: WAIT + TITLE + PAUSE + (i - 1) * gap, easing: 'ease', fill: 'backwards' });
    }));
    if ('IntersectionObserver' in window) {
      const o = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { o.disconnect(); start(); } }, { rootMargin: '0px 0px -8% 0px' });
      o.observe(title);
    } else start();
  }
}

// Inner pages: the galaxy plays through once and then holds its last frame (no restart).
// (The Giza page's own background video is not affected; the home page has its own timing above.)
{
  const v = document.body.classList.contains('home') ? null : document.querySelector('video.bg');
  if (v && /background\.mp4/.test(v.querySelector('source')?.getAttribute('src') || '')) {
    v.loop = false; v.removeAttribute('loop');
    const hold = () => { v.pause(); if (v.duration) v.currentTime = Math.max(0, v.duration - 0.05); };
    v.addEventListener('ended', hold);
    v.addEventListener('timeupdate', () => { if (v.duration && v.currentTime >= v.duration - 0.08) hold(); });
  }
}


// Automatic tour: on pages taller than the window, if the visitor isn't scrolling, the page drifts slowly down to
// the bottom on its own. Any scrolling, click, tap or key pauses it; after TOUR_IDLE ms with nothing from the
// visitor it carries on from wherever they are. It stops at the bottom. Pages: TOUR_PAGES ('all', or a list of page keys).
{
  const TOUR_PAGES = 'all';                  // every page except the splash page and TOUR_SKIP (pages that fit the window never move)
  const TOUR_SKIP = ['COIL', 'SG-STARCOIL', 'WAVE', 'PRELUDE'];   // (10 Dec) + the StarGate Poems copy of StarCoil   // P1-S4 StarCoil (its own timed sequence), the Interlude and the Prelude quiz
  const TOUR_SPEED_AT = { PRE: 90, MED: 90, P1: 45 };   // pages that scroll faster (px a second; P1-S1 90, P1-S2 45, 22 Nov)
  const TOUR_TEXT_SLOW = { PRE: 30, MED: 30 };   // P1-S1: back to 30 px a second while a text box is in the middle of the window
  const TOUR_START = 3000, TOUR_IDLE = 8000, TOUR_SPEED = 30;   // wait 3 s after the page opens (21 Nov; was 4 s); resume after 8 s idle; 30 px a second
  const key = document.body.dataset.key;
  if ((TOUR_PAGES === 'all' ? !document.body.classList.contains('home') && !TOUR_SKIP.includes(key) : TOUR_PAGES.includes(key)) && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    let running = false, last = 0, y = 0, timer = 0, ours = false;
    // the visitor's own switch: an "Auto-scroll" button in the header, top right beside the ToolBox (or in its place
    // when the ToolBox is hidden). The site always opens with it Off; On is remembered only page to page during this visit.
    let enabled = true; try { localStorage.removeItem('tw-autoscroll'); enabled = sessionStorage.getItem('tw-autoscroll') !== 'off'; } catch (e) { /* storage unavailable */ }   // on unless the visitor turns it off (21 Nov)
    const tl = document.querySelector('.topline'), ab = document.createElement('button');
    ab.type = 'button'; ab.className = 'auto-btn';
    // 26 Nov: when the visitor interrupts the scrolling (wheel, touch, click, key) the button says "Paused"; clicking it
    // then starts the scrolling again straight away and it says "On" (it still also carries on by itself after 8 s idle)
    let paused = false;
    const show = () => { ab.textContent = 'Auto-scroll: ' + (enabled ? (paused ? 'Paused' : 'On') : 'Off'); ab.setAttribute('aria-pressed', String(enabled && !paused)); ab.classList.toggle('off', !enabled || paused);
      ab.title = !enabled ? 'Click to let the page scroll slowly by itself.' : paused ? 'Paused while you scroll or click. Click to carry on scrolling now (it also carries on by itself after a few seconds).' : 'The page scrolls slowly by itself when you are not scrolling. Click to turn this off.'; };
    ab.addEventListener('click', (e) => {
      e.stopPropagation();
      if (enabled && paused) { paused = false; show(); clearTimeout(timer); start(); return; }   // paused by the visitor: carry on now
      enabled = !enabled; paused = false; try { sessionStorage.setItem('tw-autoscroll', enabled ? 'on' : 'off'); } catch (err) { /* storage unavailable */ }
      show(); if (enabled) later(150); else { running = false; clearTimeout(timer); }   // turned back on: carry on scrolling straight away
    });
    ab.addEventListener('pointerdown', (e) => e.stopPropagation(), true);
    show();
    if (tl) tl.appendChild(ab);
    const place = () => {   // just left of the ToolBox when it shows, otherwise where the ToolBox would be
      const tb = document.querySelector('.topline > .tl-dev'), vis = tb && getComputedStyle(tb).display !== 'none';
      ab.style.setProperty('--auto-shift', vis ? (tb.offsetWidth + 10) + 'px' : '0px');
    };
    place(); addEventListener('resize', place);
    new MutationObserver(place).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);
    const room = () => document.documentElement.scrollHeight - innerHeight;
    const textEls = () => [...document.querySelectorAll('.canvas > .el[data-text]')].filter((e) => (e.textContent || '').trim().length > 20);   // (looked up each time: the Edit tool may add text boxes)
    const firstCluster = () => {   // the bottom (page y) of the first group of text boxes: boxes that follow each other with gaps under 60% of the window
      const bx = textEls().map((e) => { const r = e.getBoundingClientRect(); return [r.top + scrollY, r.bottom + scrollY]; }).filter((q) => q[1] > q[0]).sort((p, q) => p[0] - q[0]);
      if (!bx.length) return 0;
      let end = bx[0][1];
      for (const [t0, t1] of bx.slice(1)) { if (t0 - end > innerHeight * 0.6) break; end = Math.max(end, t1); }
      return end;
    };
    const RAMP = 4000;   // every change of speed (and every start) ramps over 4 s
    let speed = 0, rampFrom = 0, rampTo = 0, rampAt = 0;
    const step = (t) => {
      if (!running) return;
      const dt = last ? Math.min(100, t - last) : 16; last = t;
      if (document.body.classList.contains('tw-editing')) { running = false; return; }
      let want = TOUR_SPEED_AT[key] || TOUR_SPEED;
      if (TOUR_TEXT_SLOW[key]) {   // slow down where there is text to read: any text box on screen keeps it slow until it is completely off the top
        const top = 0, bot = innerHeight;
        // 26 Nov: the scroll stays slow while any text box is on the screen, and only speeds up again once the last of
        // its text has gone off the top and is no longer visible (the 2 s-a-line allowance of 23 Nov is gone)
        textEls().forEach((e) => {
          const r = e.getBoundingClientRect(), on = r.height > 0 && r.bottom > top && r.top < bot;
          if (on) want = Math.min(want, TOUR_TEXT_SLOW[key]);
        });
        want = Math.max(6, Math.round(want * 2) / 2);   // (half-pixel steps, so small wobbles do not restart the ramp)
      }
      if (want !== rampTo) { rampFrom = speed; rampTo = want; rampAt = t; }   // a new speed: ramp to it over RAMP ms
      const f = Math.min(1, (t - rampAt) / RAMP), e = f * f * (3 - 2 * f);
      speed = rampFrom + (rampTo - rampFrom) * e;
      y = Math.min(room(), y + speed * dt / 1000);
      ours = true; scrollTo(0, y);
      if (y >= room() - 0.5) { running = false; return; }   // reached the bottom
      requestAnimationFrame(step);
    };
    const start = () => { if (!enabled || running || room() < 40 || scrollY >= room() - 1) return; running = true; if (paused) { paused = false; show(); } last = 0; y = scrollY; speed = 0; rampFrom = 0; rampTo = -1; requestAnimationFrame(step); };
    const later = (ms) => { clearTimeout(timer); timer = setTimeout(start, ms); };
    const pause = (e) => {
      if (e && e.target && e.target.closest && e.target.closest('.auto-btn')) return;   // the Auto-scroll button itself is not an interruption
      if (running && enabled) { paused = true; show(); }
      running = false; if (enabled) later(TOUR_IDLE);
    };
    // 28 Nov: when the visitor scrolls the page themselves (a finger drag, the scrollbar, or the arrow / Page / space
    // keys; the mouse wheel: see 4 Dec below), auto-scroll turns Off and stays off, page to page, until they turn it back on with
    // the button. A click or another key only pauses it, as before.
    const turnOff = () => {
      if (!enabled) return;
      enabled = false; paused = false; running = false; clearTimeout(timer);
      try { sessionStorage.setItem('tw-autoscroll', 'off'); } catch (err) { /* storage unavailable */ }
      show();
    };
    const SCROLL_KEYS = ['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', ' ', 'Spacebar', 'Home', 'End'];
    // 4 Dec: the mouse wheel / trackpad works by direction. Scrolling back UP turns auto-scroll Off (as before);
    // scrolling DOWN turns it (back) On: it lets the visitor scroll, then carries on by itself 1.2 s after the wheel stops.
    let wheelAt = 0;
    addEventListener('wheel', (e) => {
      wheelAt = performance.now();
      if (e.deltaY < 0) { turnOff(); return; }
      if (e.deltaY > 0) {
        if (!enabled) { enabled = true; try { sessionStorage.setItem('tw-autoscroll', 'on'); } catch (err) { /* storage unavailable */ } }
        running = false; paused = false; show(); later(1200);
      }
    }, { passive: true, capture: true });
    addEventListener('touchmove', turnOff, { passive: true, capture: true });
    addEventListener('keydown', (e) => { if (SCROLL_KEYS.includes(e.key) && !/input|textarea|select/i.test((e.target && e.target.tagName) || '')) turnOff(); else pause(e); }, { capture: true });
    ['touchstart', 'pointerdown'].forEach((t) => addEventListener(t, pause, { passive: true, capture: true }));
    addEventListener('scroll', () => { if (ours) { ours = false; return; } if (performance.now() - wheelAt < 400) return; if ((running || paused) && Math.abs(scrollY - y) > 2) turnOff(); }, { passive: true });   // (dragging the scrollbar)
    const TOUR_START_AT = { SKETCH: 12000, PRE: 500, MED: 500, P1: 9500, POST: 4000 };   // P1-S3 (10 Dec): 3 s after the page has faded in from black (1 s)   // P1-S2 (10 Dec): once the side columns are in (6.5 s + 3 s fade)   // P1-S1 (7 Dec): 0.5 s after the page appears (was 1.5 s)   // P1-S2 (6 Dec): 5 s after its text has faded in (2.5-4.5 s)   // pages with their own start (2D Sketches: 12 s, while its drawings fade in; P1-S1: 1.5 s, 4 Dec)
    later((TOUR_START_AT[key] || TOUR_START) + (typeof INTRO_MS === 'number' ? INTRO_MS : 0));
  }
}


// 12 Dec: P1 S3 (POST): once the last picture has been scrolled past (its bottom is in the window), and it has
// stayed past for END_WAIT with no scrolling, click or key from the visitor for END_WAIT either, the page dissolves
// to black and the next page fades in (js/fade.js). Works for the auto-scroll (4 s after it passes the last picture)
// and for a visitor who scrolls down by hand and then rests for 4 s. Not while Edit is on (nor ToolBox + #stay).
if (['POST'].includes(document.body.dataset.key)) {
  const END_WAIT = 4000;
  let pastAt = 0, inputAt = performance.now(), done = false;
  ['wheel', 'touchmove', 'touchstart', 'pointerdown', 'keydown'].forEach((ev) => addEventListener(ev, () => { inputAt = performance.now(); }, { passive: true, capture: true }));
  const lastPic = () => [...document.querySelectorAll('.canvas > .el-I, .canvas > .el-V')].filter((e) => e.offsetParent !== null && e.style.display !== 'none')
    .reduce((a, e) => (!a || e.getBoundingClientRect().bottom > a.getBoundingClientRect().bottom ? e : a), null);
  const tick = setInterval(() => {
    if (done) return;
    if (document.body.classList.contains('tw-editing') || document.documentElement.classList.contains('tools-on') && location.hash === '#stay') { pastAt = 0; return; }
    const pic = lastPic(); if (!pic) return;
    const now = performance.now();
    if (pic.getBoundingClientRect().bottom > innerHeight) { pastAt = 0; return; }
    if (!pastAt) pastAt = now;
    if (now - pastAt >= END_WAIT && now - inputAt >= END_WAIT) {
      const next = document.querySelector('.pager-top .next');
      if (next) { done = true; clearInterval(tick); next.click(); }
    }
  }, 200);
}

// ---- Unbroken music between pages ----
// Host (the page that is playing the music): on a link to another page while the music plays, that page opens in a
// full-window frame over this one, which stays open (hidden) so its music keeps playing. Pages inside the frame report
// where they are, so the address bar and tab title follow along, and the browser's Back button still works.
// The Sound button on a framed page works the host's player. The splash page and other sites take the whole window.
let twFrame = null;
const twHostURL = location.href, twHostTitle = document.title;
function twGo(href) {
  if (soundPlaying()) { leavingAt = performance.now(); setTimeout(() => { location.href = href; }, LEAVE_MS); }
  else location.href = href;
}
function twSoundState() {
  if (twFrame && twFrame.contentWindow && snd) twFrame.contentWindow.postMessage({ tw: 'sound-state', on: !snd.paused }, '*');
}
function twFrameOpen(href, push = true) {
  if (twFrame) { twFrame.src = href; return; }
  const f = document.createElement('iframe');
  f.id = 'tw-frame'; f.name = 'tw-frame'; f.title = 'TetraWave'; f.setAttribute('allow', 'autoplay; fullscreen'); f.allowFullscreen = true;
  f.src = href; document.body.appendChild(f); twFrame = f;
  if (push) try { history.pushState({ twFrame: href }, ''); } catch (e) { /* history unavailable */ }
  f.addEventListener('load', () => {
    document.documentElement.classList.add('tw-hosting'); f.classList.add('on');
    if (homeVid) homeVid.pause();
    try { f.contentWindow.focus(); } catch (e) { /* ignore */ }
  }, { once: true });
}
if (!TW_FRAMED) {
  if (snd) { snd.addEventListener('play', twSoundState); snd.addEventListener('pause', twSoundState); snd.addEventListener('ended', twSoundState); }
  addEventListener('message', (e) => {
    if (!twFrame || e.source !== twFrame.contentWindow) return;
    const d = e.data || {};
    if (d.tw === 'here') {
      if (d.title) document.title = d.title;
      try { history.replaceState(history.state, '', d.href); }
      catch (err) {   // opened from the folder (file://), where only the part after # may change: note the page there, so a refresh reopens it
        try { history.replaceState(history.state, '', '#tw=' + encodeURIComponent(d.href.split('/').pop())); } catch (err2) { /* ignore */ }
      }
      twSoundState();
    } else if (d.tw === 'go' && typeof d.href === 'string') twGo(d.href);
    else if (d.tw === 'sound' && sbtn) sbtn.click();
    else if (d.tw === 'restart-sound') [snd, window.twWater, window.twCarry].forEach((a) => { try { if (a && !a.paused) a.currentTime = 0; } catch (err) { /* ignore */ } });   // (11 Dec) the Star Coil poem: the soundtrack from the start
  });
  addEventListener('popstate', (e) => {
    const st = e.state;
    if (st && st.twFrame) { if (!twFrame) twFrameOpen(st.twFrame, false); return; }
    if (twFrame) {   // Back past the first framed page: show this page again (the music plays on)
      twFrame.remove(); twFrame = null; document.documentElement.classList.remove('tw-hosting'); document.title = twHostTitle;
      try { history.replaceState(null, '', twHostURL); } catch (err) { /* ignore */ }
    }
  });
} else {
  // Guest (a page inside the frame)
  if (IS_HOME) parent.postMessage({ tw: 'go', href: location.href }, '*');   // the splash page belongs in the whole window
  const here = () => parent.postMessage({ tw: 'here', href: location.href, title: document.title }, '*');
  here(); addEventListener('pageshow', here); addEventListener('hashchange', here);
  document.addEventListener('click', (e) => {
    if (!(e.target && e.target.closest && e.target.closest('.sound-btn'))) return;
    e.preventDefault(); e.stopImmediatePropagation(); parent.postMessage({ tw: 'sound' }, '*');
  }, true);
  addEventListener('message', (e) => {
    if (e.source !== parent) return;
    const d = e.data || {};
    if (d.tw === 'sound-state' && sbtn) sbtn.setAttribute('aria-pressed', d.on ? 'true' : 'false');
  });
}

// Prelude quiz: two answer lines (inputs .quiz-in, right answers in data-accept, compared without case, spaces or
// punctuation). A right answer underlines in gold; when both are right, "You may enter" flashes in Greek over the
// picture of Pythagoras (.quiz-pic), with an arrow on to the next page. An answer in data-bonus (question 2: F, a
// non-oriented "TOT") flashes "BONUS ANSWER - Get your PHd today!" over the picture and also counts as right.
// Question 1 answered A (Randall Carlson) or B (Plato) flashes a link over the picture (data-flash; not right answers);
// the right answer (C, Pythagoras) flashes a page to read about him, which also stays under the Greek once both are right.
{
  // the answer lines are looked up each time (not kept): the Edit tool can put back a saved copy of the quiz box,
  // which brings new answer lines with it
  const qIns = () => [...document.querySelectorAll('.quiz-in')], pic = document.querySelector('.quiz-pic');
  if (qIns().length && pic) {
    const norm = (t) => t.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g, '');
    // an answer is matched as written ("C. Pythagoras") and by its words alone ("Pythagoras"), so the choices can be
    // re-lettered or re-ordered without breaking the answers
    const forms = (i) => [norm(i.value), norm(i.value.replace(/^\s*[A-Z]\s*\.+\s*/, ''))].filter(Boolean);
    const has = (list, i) => { const l = (list || '').split('|').filter(Boolean); return forms(i).some((f) => l.includes(f)); };
    // the answers live in the page's #quiz-data (by question, in order), apart from the quiz's wording, so a text box
    // edited in the browser can never bring back old answers; an answer line's own data-* is only a fallback
    let QD = null; try { QD = JSON.parse(document.getElementById('quiz-data').textContent); } catch (e) { /* none: use data-* */ }
    const qOf = (i) => QD && QD.questions[qIns().indexOf(i)];
    const acceptOf = (i) => qOf(i) ? qOf(i).accept.join('|') : i.dataset.accept;
    const linksOf = (i) => { if (qOf(i)) return qOf(i).links || []; try { return JSON.parse(i.dataset.flash || '[]'); } catch (e) { return []; } };
    const readOf = (i) => qOf(i) ? qOf(i).read : i.dataset.read;
    const bonus = () => false;   // (the bonus answer and its PhD message were retired on 19 Nov; data-bonus is ignored)
    const right = (i) => has(acceptOf(i), i) || bonus(i);
    let won = false, bonusShown = false, bonusUntil = 0;
    const win = () => {
      if (won) return; won = true;
      const next = document.querySelector('.pager-top .next'), href = next ? next.getAttribute('href') : 'pre-kundalini-artwork.html';
      const w = document.createElement('div'); w.className = 'quiz-win';
      const read = qIns().map(readOf).find(Boolean);   // a page to read about Pythagoras, under the Greek
      pic.querySelectorAll('.quiz-url').forEach((x) => x.remove());
      w.innerHTML = `<div class="qw-row"><span class="qw-greek qw-en-only" lang="en"><small class="qw-trans">You May Pass</small></span><a class="qw-go" href="${href}" aria-label="You may pass: go on to the next page"><svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path d="M3 12h16M13 5.5l6.5 6.5-6.5 6.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></a></div>` +
''   /* 21 Nov: no Pythagoras link on the win; it shows while only the first answer is right */;
      const SHOW_AFTER = 0;   // 11 Dec (later): "You May Pass" comes at once and fades in over 2 s (site.css); before: waited 0.75 s
      setTimeout(() => { if (won) pic.appendChild(w); }, SHOW_AFTER);
      // leaving: fade the whole window to black over 1 s, then go on (the Interlude fades in from black)
      const goLink = w.querySelector('.qw-go');
      if (goLink) goLink.addEventListener('click', (e) => {
        if (goLink.dataset.faded) return;
        e.preventDefault(); e.stopPropagation();
        if (goLink.dataset.fading) return; goLink.dataset.fading = '1';
        const k = document.createElement('div');
        k.style.cssText = 'position:fixed;inset:0;background:#000;opacity:0;z-index:2147483000;transition:opacity 1s ease-in;pointer-events:none';
        document.body.appendChild(k); void k.offsetWidth; k.style.opacity = '1';
        try { sessionStorage.setItem('tw-fadein', '1'); } catch (err) { /* storage unavailable */ }
        setTimeout(() => { goLink.dataset.faded = '1'; goLink.click(); }, 1000);
      });
      // if the visitor does not click the arrow, go on by itself 2.2 s after the win (7 Dec: the words are fully in at 1.05 s, then half the former wait) (not while editing, nor after a reset)
      setTimeout(() => { const go = w.querySelector('.qw-go'); if (go && w.isConnected && won && !document.body.classList.contains('tw-editing')) go.click(); }, SHOW_AFTER + 3200);   /* 1.2 s after its 2 s fade-in is complete */   /* 7 Dec: was 3.3 s; then fades to black and goes on */
    };
    // answers in data-flash (question 1: A, Randall Carlson; B, Plato) flash a link over the picture:
    // data-flash = [[answers separated by |, link, caption (optional)], ...]. Not right answers.
    const flashed = new WeakMap();
    const flashUrl = (i) => {
      const rules = linksOf(i);
      const r = rules.find(([on]) => has(on, i));
      if (!r) { flashed.delete(i); return; }
      if (flashed.get(i) === r[1]) return; flashed.set(i, r[1]);
      pic.querySelectorAll('.quiz-url').forEach((x) => x.remove());
      const [, u, cap] = r, shown = u.replace(/^https?:\/\//, '').replace(/\/$/, '').replace(/\//g, '/<wbr>');
      const f = document.createElement('div'); f.className = 'quiz-win quiz-url';
      f.innerHTML = `<a class="qw-url qw-read" href="${u}" target="_blank" rel="noopener">${cap ? `<span class="qw-cap">${cap}</span>` : ''}${shown}</a>`;
      pic.appendChild(f);   // stays until another answer is picked
    };
    const check = () => {
      const ins = qIns();
      ins.forEach(flashUrl);
      ins.forEach((i) => { i.classList.toggle('ok', right(i)); i.classList.toggle('bonus', bonus(i)); });
      if (!bonusShown && ins.some(bonus)) {   // the bonus answer: its own flash first
        bonusShown = true; bonusUntil = performance.now() + 4200;
        const b = document.createElement('div'); b.className = 'quiz-win quiz-bonus';
        b.innerHTML = '<span class="qw-greek qw-bonus">BONUS ANSWER<br><small>Get your PHd today!</small></span>';
        pic.appendChild(b); setTimeout(() => b.remove(), 4200);
      }
      if (!won && ins.every(right)) setTimeout(win, Math.max(0, bonusUntil - performance.now()));
    };
    // both answer lines the same length: as long as the longer question leaves room for, after three spaces
    const sizeLines = () => {
      const box = document.querySelector('.quiz'); if (!box) return;
      const rows = [...box.querySelectorAll('p.quiz-q')], gap = 3 * 5.5;   // three spaces at about 5.5px each
      const room = Math.min(...rows.map((r) => r.clientWidth - r.querySelector('span').offsetWidth - gap));
      box.style.setProperty('--quiz-line', Math.max(60, Math.floor(room)) + 'px');
    };
    sizeLines(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(sizeLines); addEventListener('resize', sizeLines);
    setTimeout(sizeLines, 300);   // again once a saved copy of the quiz box may have been put back
    // answering by clicking: each choice line ("A. Randall Carlson", "G..... All of the Above") lights up under the
    // pointer, and a click writes it onto its question's answer line (the lines themselves take no typing)
    const CHOICE = /^\s*([A-Z])\s*\.+\s*(.+?)\s*$/;
    const markChoices = () => {
      document.querySelectorAll('.quiz-in').forEach((i) => { i.readOnly = true; i.tabIndex = -1; });
      const box = document.querySelector('.quiz .txt'); if (!box) return;
      let q = null;
      [...box.children].forEach((p) => {
        if (p.classList.contains('quiz-q')) { q = p; return; }
        const m = (p.textContent || '').replace(/\u00a0/g, ' ').match(CHOICE);
        p.classList.toggle('quiz-choice', !!(q && m));
        if (q && m) { p.setAttribute('role', 'button'); p.tabIndex = 0; } else { p.removeAttribute('role'); p.removeAttribute('tabindex'); }
      });
    };
    markChoices(); setTimeout(markChoices, 300);
    const pick = (p) => {
      if (document.body.classList.contains('tw-editing')) return;
      let q = p.previousElementSibling; while (q && !q.classList.contains('quiz-q')) q = q.previousElementSibling;
      const i = q && q.querySelector('.quiz-in'), m = (p.textContent || '').replace(/\u00a0/g, ' ').match(CHOICE); if (!i || !m) return;
      i.value = m[1] + '. ' + m[2]; i.scrollLeft = 0;
      check();
      let x = q.nextElementSibling; while (x && !x.classList.contains('quiz-q')) { x.classList.toggle('picked', x === p); x.classList.toggle('right', x === p && right(i)); x = x.nextElementSibling; }
    };
    document.addEventListener('click', (e) => { const p = e.target.closest && e.target.closest('.quiz-choice'); if (p) pick(p); });
    // a fresh start every time the page is shown, also when coming back to it with the Back button
    const reset = () => {
      qIns().forEach((i) => { i.value = ''; i.classList.remove('ok', 'bonus'); });
      document.querySelectorAll('.quiz-choice').forEach((p) => p.classList.remove('picked', 'right'));
      pic.querySelectorAll('.quiz-win').forEach((w) => w.remove());
      won = false; bonusShown = false; bonusUntil = 0;
    };
    reset(); addEventListener('pageshow', reset);
    document.addEventListener('keydown', (e) => { const p = e.target.closest && e.target.closest('.quiz-choice'); if (p && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pick(p); } });
    document.addEventListener('input', (e) => { if (e.target.closest && e.target.closest('.quiz-in')) check(); });
    document.addEventListener('keydown', (e) => {
      const i = e.target.closest && e.target.closest('.quiz-in'); if (!i || e.key !== 'Enter') return;
      e.preventDefault(); check(); const ins = qIns(), n = ins[ins.indexOf(i) + 1]; if (n && !right(n)) n.focus();
    });
  }
}

// StarCoil: a secret button. The word "WORDS" in the opening statement ("WORDS FROM NO-WHERE!", or "words" if the
// statement has no capitals) sets off the explosion of words at once, whenever it is clicked; the page's own timing
// carries on as usual. The word is found again whenever the statement's text is put back (the Edit tool).
{
  const intro = document.querySelector('.coil-intro');
  if (intro && typeof wordBurst === 'function') {
    const wrap = () => {
      if (intro.querySelector('.burst-key')) return;
      const w = document.createTreeWalker(intro, NodeFilter.SHOW_TEXT); let hit = null, lower = null;
      for (let n = w.nextNode(); n; n = w.nextNode()) { if (!hit && /\bWORDS\b/.test(n.data)) hit = n; if (!lower && /\bwords\b/.test(n.data)) lower = n; }
      const n = hit || lower; if (!n) return;
      const i = n.data.search(hit ? /\bWORDS\b/ : /\bwords\b/), word = n.splitText(i); word.splitText(5);
      const k = document.createElement('span'); k.className = 'burst-key'; word.replaceWith(k); k.appendChild(word);
    };
    wrap(); setTimeout(wrap, 0); setTimeout(wrap, 400);
    new MutationObserver(() => { if (!intro.querySelector('.burst-key')) wrap(); }).observe(intro, { childList: true, subtree: true });
    intro.addEventListener('click', (e) => {
      if (!e.target.closest('.burst-key') || document.body.classList.contains('tw-editing')) return;
      if (+getComputedStyle(intro).opacity < 0.05) return;   // only while the statement is showing
      document.querySelectorAll('.word-burst').forEach((x) => x.remove());   // start clean if one is already playing
      wordBurst(2000, 0, 6500);
    });
  }
}

// Two-stage picture (P1-S5's napkin sketch): its timing, and that of the drawings that follow it (data-late), only
// starts once its own images have loaded, so the drawings never begin before the napkin sketch is fully shown
// (napkin words 0-4 s, sketch 6-8 s, the drawings from 9 s). If the images are slow, it starts after 6 s anyway.
{
  const fig = document.querySelector('.canvas figure[data-stage]');
  // the pictures' index numbers (ToolBox on) wait until every late or two-stage picture has fully faded in
  const timed = [...document.querySelectorAll('.canvas [data-late], .canvas figure[data-stage] > img')];
  if (timed.length) {
    document.documentElement.classList.add('nums-wait');
    const endMs = Math.max(...timed.map((el) => { const cs = getComputedStyle(el); return (parseFloat(cs.getPropertyValue('--at')) || 0) + (parseFloat(cs.getPropertyValue('--dur')) || 0); })) * 1000;
    const ready = () => setTimeout(() => document.documentElement.classList.remove('nums-wait'), endMs + 100);
    if (document.documentElement.classList.contains('stages-go') || !fig) ready();
    else new MutationObserver((m, o) => { if (document.documentElement.classList.contains('stages-go')) { o.disconnect(); ready(); } }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  }
  if (!fig) document.documentElement.classList.add('stages-go');
  else {
    let done = false; const go = () => { if (done) return; done = true; document.documentElement.classList.add('stages-go'); };
    Promise.all([...fig.querySelectorAll('img')].map((i) => (i.complete && i.naturalWidth) ? Promise.resolve() : (i.decode ? i.decode().catch(() => {}) : new Promise((r) => { i.onload = i.onerror = r; })))).then(go);
    setTimeout(go, 6000);
  }
}

// Prelude: a secret way on. The tetrahedron in Pythagoras's right hand is an invisible link to the next page
// (a hot spot over that part of the picture, which moves and scales with it).
{
  const pic = document.querySelector('.quiz-pic');
  if (pic) {
    const next = document.querySelector('.pager-top .next'), a = document.createElement('a');
    a.className = 'tetra-key'; a.href = next ? next.getAttribute('href') : 'pre-kundalini-artwork.html'; a.setAttribute('aria-label', 'Continue');
    a.addEventListener('click', (e) => { if (document.body.classList.contains('tw-editing')) e.preventDefault(); });
    pic.appendChild(a);
  }
}
