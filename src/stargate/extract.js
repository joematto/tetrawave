// StarGate Poems: extract the layout of every page of the published Wix site (run in the built-in browser
// on joematto14.wixsite.com). Each page is loaded in a same-origin iframe 1440 wide and read like layout.json.
window.__sgxDoc = async function (win) {
  const doc = win.document, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  for (let y = 0; y < doc.documentElement.scrollHeight; y += 500) { win.scrollTo(0, y); await sleep(90); }
  win.scrollTo(0, 0); await sleep(400);
  const W = doc.documentElement.clientWidth, GL = (W - 980) / 2;
  const hdr = doc.querySelector('#SITE_HEADER');
  const hb = hdr ? hdr.getBoundingClientRect().bottom + win.scrollY : 0;
  const rd = (v) => Math.round(v * 10) / 10;
  const R = (e) => { const r = e.getBoundingClientRect(); return [rd(r.x - GL), rd(r.y + win.scrollY - hb), rd(r.width), rd(r.height)]; };
  const BLOCK = /^(P|H[1-6]|LI|UL|OL|DIV|BLOCKQUOTE)$/;
  const PROPS = ['font-family', 'font-size', 'font-weight', 'font-style', 'color', 'letter-spacing', 'line-height', 'text-decoration-line', 'text-shadow', 'background-color'];
  const styleOf = (s, isBlock, parent) => {
    const cs = win.getComputedStyle(s), pcs = parent ? win.getComputedStyle(parent) : null, out = [];
    for (const p of PROPS) {
      let v = cs.getPropertyValue(p); if (!v) continue;
      if (p === 'background-color' && /rgba\(0, 0, 0, 0\)|transparent/.test(v)) continue;
      if ((p === 'text-decoration-line' || p === 'text-shadow') && v === 'none') continue;
      if (!isBlock && pcs && pcs.getPropertyValue(p) === v) continue;
      if (p === 'letter-spacing' && v === 'normal' && !pcs) continue;
      out.push(p + ':' + v.replace(/(\d+\.\d{2})\d+px/g, '$1px'));
    }
    if (isBlock) { const ta = cs.textAlign; if (ta && ta !== 'start') out.push('text-align:' + ta); const m = [cs.marginTop, cs.marginBottom]; if (m.some((x) => parseFloat(x))) out.push('margin:' + m[0] + ' 0 ' + m[1]); }
    return out.join(';');
  };
  const rich = (el) => {
    const c = el.cloneNode(true), so = [el, ...el.querySelectorAll('*')], sc = [c, ...c.querySelectorAll('*')];
    so.forEach((s, i) => {
      const d = sc[i]; if (i === 0) return;
      const st = styleOf(s, BLOCK.test(s.tagName), BLOCK.test(s.tagName) ? null : s.parentElement);
      for (const a of [...d.attributes]) if (!['href', 'target', 'src', 'alt'].includes(a.name)) d.removeAttribute(a.name);
      if (st) d.setAttribute('style', st);
    });
    // unwrap spans that carry nothing
    let ch = true; while (ch) { ch = false; for (const sp of c.querySelectorAll('span:not([style])')) { sp.replaceWith(...sp.childNodes); ch = true; } }
    return c.innerHTML.replace(/\n+/g, '');
  };
  const items = [], seen = new Set(), inHeader = (e) => hdr && hdr.contains(e);
  for (const t of doc.querySelectorAll('[data-testid="richTextElement"]')) {
    if (inHeader(t)) continue; const comp = t.closest('[id^="comp-"]') || t; seen.add(comp);
    items.push({ t: 'T', id: comp.id, b: R(comp), html: rich(t) });
  }
  for (const im of doc.querySelectorAll('img')) {
    if (inHeader(im) || im.closest('[id^="pageBackground"]')) continue;
    const box = im.closest('wow-image') ? (im.closest('[id^="comp-"]') || im) : (im.closest('[id^="comp-"]') || im);
    if (seen.has(box)) continue; seen.add(box);
    const src = im.currentSrc || im.src, m = src.match(/media\/([^\/?]+?)(?:\/v1\/(.*))?$/), a = im.closest('a');
    items.push({ t: 'I', id: box.id, b: R(box), media: m ? m[1] : src, tf: m ? (m[2] || '') : '', fit: win.getComputedStyle(im).objectFit, link: a ? a.href : '', alt: im.alt || '' });
  }
  for (const v of doc.querySelectorAll('video')) {
    if (v.closest('[id^="pageBackground"]')) continue; const comp = v.closest('[id^="comp-"]');
    items.push({ t: 'V', id: comp ? comp.id : '', b: R(comp || v), src: v.currentSrc || v.src, poster: v.poster || '', loop: v.loop, muted: v.muted });
  }
  for (const f of doc.querySelectorAll('iframe')) { const comp = f.closest('[id^="comp-"]'); if (!comp || inHeader(comp)) continue; items.push({ t: 'F', id: comp.id, b: R(comp), src: f.src, title: f.title || '' }); }
  for (const s of doc.querySelectorAll('[id^="comp-"]')) {
    if (inHeader(s) || seen.has(s) || s.matches('section')) continue;
    const cs = win.getComputedStyle(s), bg = cs.backgroundColor, bw = parseFloat(cs.borderTopWidth) || 0;
    if (!/rgba\(0, 0, 0, 0\)/.test(bg) || bw > 0) items.push({ t: 'R', id: s.id, b: R(s), bg, border: bw ? cs.borderTopWidth + ' ' + cs.borderTopStyle + ' ' + cs.borderTopColor : '', radius: cs.borderTopLeftRadius });
    const svg = s.querySelector(':scope svg'); const a = s.closest('a') || s.querySelector('a');
    if (s.className.includes('vector-ima') && a) items.push({ t: 'L', id: s.id, b: R(s), href: a.href, svg: (svg ? svg.outerHTML : '').slice(0, 3000) });
  }
  const links = [...doc.querySelectorAll('a[href]')].filter((a) => !inHeader(a) && !a.href.includes('wix.com/lpviral') && !a.href.startsWith('blob:')).map((a) => ({ href: a.href, text: a.innerText.trim().slice(0, 80), b: R(a) }));
  const pb = doc.querySelector('[id^="pageBackground"]'), pbv = pb && pb.querySelector('video'), pbImg = pb && pb.querySelector('img');
  const under = pb && (pb.querySelector('[data-testid="colorUnderlay"]') || pb);
  const secs = [...doc.querySelectorAll('section')].filter((s) => !inHeader(s)).map((s) => {
    const v = s.querySelector('video'), im = s.querySelector('[data-testid="bgMedia"] img, [id^="bgMedia"] img'), u = s.querySelector('[data-testid="colorUnderlay"]');
    return { id: s.id, b: R(s), color: u ? win.getComputedStyle(u).backgroundColor : '', video: v ? (v.currentSrc || v.src) : '', img: im ? im.src : '' };
  });
  return { title: doc.title, url: win.location.href, W, hb, h: doc.documentElement.scrollHeight - hb, bgv: pbv ? (pbv.currentSrc || pbv.src) : '', bgImg: pbImg ? pbImg.src : '', bgColor: under ? win.getComputedStyle(under).backgroundColor : '', secs, items, links };
};
window.__sgxAll = async function (urls) {
  const out = {};
  for (const u of urls) {
    const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;left:0;top:0;width:1440px;height:900px;opacity:0;pointer-events:none;z-index:-1';
    document.body.appendChild(f);
    await new Promise((res) => { f.onload = res; f.src = u; setTimeout(res, 20000); });
    await new Promise((r) => setTimeout(r, 3500));
    try { out[u] = await window.__sgxDoc(f.contentWindow); } catch (e) { out[u] = { error: String(e) }; }
    f.remove();
  }
  return out;
};
