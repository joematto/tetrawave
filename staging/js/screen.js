/* 11 Dec 2026: a dark screen between the page's background (picture or video) and its words.
   Every page has one; how dark it is (0 = none, 1 = black) comes from --screen (default 0, so nothing shows).
   While Edit is on, a "Screen − 40% +" row in the Edit panel changes it in 10% steps for this page.
   The setting is kept in this browser (localStorage tw-screen-<page key>) until it is built into the page; since 27 Dec
   it goes into the saved edits file with everything else (js/edit.js, "screens") and src/build_in_edits.py builds it in. */
(() => {
  const root = document.documentElement, body = document.body;
  const page = (body.dataset.key || location.pathname).toLowerCase();
  const KEY = page === 'sg-cellfire' ? 'tw-screen-cellfire' : 'tw-screen-' + page;
  let scr = document.querySelector('.sg-screen');
  if (!scr) { scr = document.createElement('div'); scr.className = 'sg-screen'; scr.setAttribute('aria-hidden', 'true'); body.appendChild(scr); }
  let ctl = document.querySelector('.scr-ctl');
  if (!ctl) {
    ctl = document.createElement('div'); ctl.className = 'scr-ctl'; ctl.title = 'Screen between the background and the words (this page)';
    ctl.innerHTML = '<span>Screen</span><button type="button" data-d="-1">&minus;</button><b class="scr-v"></b><button type="button" data-d="1">+</button>';
    body.appendChild(ctl);
  }
  const v = ctl.querySelector('.scr-v');
  const base = parseFloat(getComputedStyle(root).getPropertyValue('--screen')) || 0;
  let x = base; try { const k = localStorage.getItem(KEY); if (k !== null) x = +k; } catch (e) { /* storage unavailable */ }
  const set = (n) => { x = Math.round(Math.min(1, Math.max(0, n)) * 10) / 10; root.style.setProperty('--screen', x); v.textContent = Math.round(x * 100) + '%';
    try { if (x === base) localStorage.removeItem(KEY); else localStorage.setItem(KEY, x); } catch (e) { /* storage unavailable */ } };
  set(x);
  const chosen = (n) => { set(n); try { localStorage.setItem(KEY, x); } catch (e) { /* storage unavailable */ } window.dispatchEvent(new Event('tw-screen')); };   // 27 Dec: a change by hand is always noted (also back to the page's own value), so Save can include it
  ctl.querySelectorAll('button').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); e.preventDefault(); chosen(x + 0.1 * +b.dataset.d); }));
  // the row lives in the Edit panel while Edit is on, and is put away with it
  const place = () => { const pnl = document.getElementById('tw-edit'); if (pnl && ctl.parentElement !== pnl) pnl.appendChild(ctl); else if (!pnl && ctl.parentElement !== body) body.appendChild(ctl); };
  new MutationObserver(place).observe(body, { childList: true }); place();
})();
