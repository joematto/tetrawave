// Fade through black between pages (10 Dec 2026; the way the Prelude goes on to the Interlude).
// A click on a link to another page of the site: the window fades to black over 1 s, then the page changes, and the
// next page starts black and fades in over 1 s (the little script at the top of every page's <body>, which reads
// "tw-fadein"). Left alone: links to other sites, new tabs, Command/Ctrl-clicks, links within the same page, Edit mode,
// and pages that already run their own fade (the Prelude's arrow, the Interlude's automatic move on).
(() => {
  const OUT_MS = 1000, IN_S = 1;
  const clear = () => document.querySelectorAll('.tw-leave').forEach((k) => k.remove());
  // (11 Dec) going to the Star Coil poem: the soundtrack starts again from its beginning while the window fades to black
  // (the page that plays the music may be this one, or the page behind it when pages open in the music frame);
  // the new page's background video starts from its beginning anyway, as every page does
  const restartSound = () => {
    [document.getElementById('sound'), window.twWater, window.twCarry].forEach((a) => { try { if (a && !a.paused) a.currentTime = 0; } catch (e) { /* ignore */ } });
    try { if (window.parent !== window) window.parent.postMessage({ tw: 'restart-sound' }, '*'); } catch (e) { /* ignore */ }
  };
  document.addEventListener('click', (e) => {
    const l = e.target.closest && e.target.closest('a[href]');
    if (!l || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (l.dataset.twFaded) { delete l.dataset.twFaded; return; }   // the second, real click after the fade
    if ((l.target && l.target !== '_self') || l.hasAttribute('download') || l.classList.contains('qw-go')) return;
    if (document.body.classList.contains('tw-editing')) return;
    try { if (sessionStorage.getItem('tw-fadein')) return; } catch (err) { return; }   // a page's own fade is already under way
    let u; try { u = new URL(l.href, location.href); } catch (err) { return; }
    if (u.protocol !== location.protocol || (u.protocol !== 'file:' && u.origin !== location.origin)) return;   // another site
    if (!/\.html?$|\/$/.test(u.pathname) || u.pathname === location.pathname) return;   // not a page, or this same page
    e.preventDefault(); e.stopImmediatePropagation();
    if (document.querySelector('.tw-leave')) return;
    const out = +l.dataset.twOut || OUT_MS;   // (12 Dec) a link may ask for a longer fade-out (data-tw-out, ms): P1 S4's automatic move on
    delete l.dataset.twOut;
    const k = document.createElement('div'); k.className = 'tw-leave';
    k.style.cssText = 'position:fixed;inset:0;background:#000;opacity:0;z-index:2147483000;transition:opacity ' + out + 'ms ease-in;pointer-events:none';
    document.body.appendChild(k); void k.offsetWidth; k.style.opacity = '1';
    try { sessionStorage.setItem('tw-fadein', String(IN_S)); } catch (err) { /* storage unavailable */ }
    if (/\/stargate-poems\/star-coil\.html$/.test(u.pathname)) restartSound();   // (11 Dec) the Star Coil poem starts the soundtrack again
    setTimeout(() => { l.dataset.twFaded = '1'; l.click(); }, out);
  }, true);
  // coming back with the browser's Back button (the old page restored as it was): take the black away
  addEventListener('pageshow', (e) => { if (e.persisted) { clear(); try { sessionStorage.removeItem('tw-fadein'); } catch (err) { /* ignore */ } } });
  // while music plays, a new page opens in a frame over this one, which stays: take the black away once it is covered
  new MutationObserver(() => { if (document.documentElement.classList.contains('tw-hosting')) setTimeout(clear, 50); })
    .observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
})();
