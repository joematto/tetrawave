// TetraWave Edit tool: move pictures and text boxes with the mouse, and resize pictures by their handles,
// the way the Wix editor does. Opened by the header's "Edit" link (or #edit in the address).
//
//  · Drag anything on the page to move it. It snaps to the page centre and to the edges and centres of
//    other items (a magenta line shows the match); hold Alt (Option) while dragging to turn snapping off.
//  · Corner handles resize a picture keeping its shape; hold Shift to re-proportion it freely.
//    Side handles re-proportion it (the picture is cropped to fill its new frame). Text boxes have side
//    handles only, to change their width.
//  · Arrow keys nudge the selected item 1px (Shift = 10px). Cmd/Ctrl+Z undoes; Option+Cmd+Z (or Shift+Cmd+Z) redoes. Esc deselects.
//  · Double-click a text box to type in it. A bar at the top sets the font, size, colour, bold / italic /
//    underline, alignment and line spacing of the selected words (or of the paragraph the cursor is in).
//    Click outside the box (or press Esc) to finish.
//  · Drag a picture (JPG, PNG, GIF, WebP) or a PDF from the desktop onto the page to add it there (a PDF
//    shows its first page). It can then be moved and resized like any other picture. Delete (or Backspace)
//    removes the selected item from the page.
//  · Add text (Edit panel button, or Text in the ToolBox): click anywhere on the page and a new text box
//    appears there, ready to type in. Click outside it (or Esc) to finish; a box left empty disappears.
//  · Move to page (Edit panel): select pictures or text boxes, pick a page from "Move to page…", and they leave
//    this page and appear on that one at the same place, ready to drag into position. Cmd+Z here takes them back.
//  · Copy and paste: click a text box, then Cmd+C copies it and Cmd+V pastes a copy (on this page or any
//    other), which can be moved and edited like the rest; Cmd+X cuts. Text copied from anywhere else pastes as
//    a new text box. While typing in a box, pasted text takes the style of the paragraph it goes into.
//  · Upload (in the ToolBox): a see-through tray to drop pictures and PDFs onto. Drag a picture from the tray
//    onto the page to place it there. Pictures left in the tray are saved too, and are built into
//    images/PENDING, so they appear in the Sorting Grid's Unassigned column.
//  · Several items: Shift-click (or Cmd-click) adds or removes items, or drag a box over them from an empty part
//    of the page. Group (Cmd+G) ties them together so a click selects them all and they move as a block;
//    Ungroup (Cmd+Shift+G) separates them again. Groups are saved and built in like the other edits.
//  · Changes are kept in this browser and shown on every visit until they are built into the site.
//    "Save" downloads tetrawave-edits.json (to Downloads); hand that file to Claude to make them permanent.
//    Turning Edit off saves by itself when anything has changed, and the ToolBox button shows how many edits are unsaved (26 Dec).
(() => {
  const KEY = document.body.dataset.key || '';
  const STORE = 'tw-edits-v1';
  const canvas = document.querySelector('.canvas');
  const load = () => { try { return JSON.parse(localStorage.getItem(STORE) || '{}'); } catch (e) { return {}; } };
  const save = (all) => { try { localStorage.setItem(STORE, JSON.stringify(all)); } catch (e) { /* storage unavailable */ } badge(); };
  // 26 Dec: which edits are already in a file in Downloads (page -> id -> a short mark of the edit as it was saved), so the
  // ToolBox button can say how many are not, and turning Edit off can save them by itself
  const SAVED = 'tw-edits-saved-v1';
  const mark = (v) => { const t = JSON.stringify(v); let h = 5381; for (let i = 0; i < t.length; i++) h = (h * 33 ^ t.charCodeAt(i)) >>> 0; return h.toString(36) + '.' + t.length; };
  const loadSaved = () => { try { return JSON.parse(localStorage.getItem(SAVED) || '{}'); } catch (e) { return {}; } };
  const keepSaved = (m) => { try { localStorage.setItem(SAVED, JSON.stringify(m)); } catch (e) { /* storage unavailable */ } };
  // 27 Dec: the Screen settings (js/screen.js) are saved with the edits: page key in small letters -> 0..1
  const SCR = '~screens';
  const screens = () => { const o = {}; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('tw-screen-')) { const v = +localStorage.getItem(k); if (v >= 0 && v <= 1) o[k.slice(10) === 'cellfire' ? 'sg-cellfire' : k.slice(10)] = v; } } } catch (e) { /* storage unavailable */ } return o; };
  const marksOf = (a) => Object.fromEntries(Object.entries(a).map(([k, p]) => [k, Object.fromEntries(Object.entries(p).map(([id, v]) => [id, mark(v)]))]));
  function unsaved() {   // edits made or changed since the last save, and saved ones since undone
    const now = { ...marksOf(load()), [SCR]: screens() }, was = loadSaved(); let n = 0;
    for (const [k, p] of Object.entries(now)) for (const id of Object.keys(p)) if ((was[k] || {})[id] !== p[id]) n++;
    for (const [k, p] of Object.entries(was)) if (k !== SCR) for (const id of Object.keys(p)) if (!(now[k] || {})[id]) n++;
    return n;
  }
  function badge() {
    const n = unsaved();
    document.querySelectorAll('.tb-btn').forEach((b) => {
      let s = b.querySelector('.tb-unsaved');
      if (!n) { if (s) s.remove(); return; }
      if (!s) { s = document.createElement('span'); s.className = 'tb-unsaved'; b.prepend(s); }
      s.textContent = n + (n === 1 ? ' unsaved edit' : ' unsaved edits') + ' \u00b7 ';
    });
  }
  addEventListener('storage', (e) => { if (e.key === STORE || e.key === SAVED || e.key === null) badge(); });   // another tab
  addEventListener('tw-screen', () => { badge(); label(); });
  function toast(t) {
    const d = document.createElement('div'); d.className = 'tw-toast'; d.setAttribute('role', 'status'); d.textContent = t;
    document.body.appendChild(d); setTimeout(() => d.remove(), 6000);
  }
  let editOn = false;   // (set by open / hide; read by bake, which relayout can call while the page is still loading)
  const relayout = () => { try { if (typeof layoutCanvas === 'function') layoutCanvas(); } catch (e) { /* not on this page */ } if (editOn) bake(); };

  // ---- elements and their original (built) positions ----
  const els = canvas ? [...canvas.querySelectorAll(':scope > .el[data-eid]')].filter((e) => !/calc/.test(e.style.left)) : [];
  const byId = new Map(els.map((e) => [e.dataset.eid, e]));
  const isText = (e) => e.hasAttribute('data-text');
  // 27 Nov: the page title (the heading at the top of every page) can be edited too: double-click it in Edit mode.
  // It is kept with the page's other edits under the id "H1:title" (its words only; it never moves).
  const TITLE = document.querySelector('main .page-title');
  if (TITLE) TITLE.dataset.eid = 'H1:title';
  // 6 Dec: lines marked data-hd (the StarGate Poems header: title, dates, conference, Link To TetraWave) are edited
  // the same way, double-click in Edit mode; kept as "HD:<name>" and built into every StarGate Poems page.
  document.querySelectorAll('[data-hd]').forEach((h) => { h.dataset.eid = 'HD:' + h.dataset.hd; });
  const TITLES = [TITLE, ...document.querySelectorAll('[data-hd]')].filter(Boolean);
  const isTitle = (e) => TITLES.includes(e);
  const titleHTML = (t = TITLE) => { const c = t.cloneNode(true); c.querySelectorAll('.in').forEach((n) => n.classList.remove('in')); c.querySelectorAll('[contenteditable],[spellcheck]').forEach((n) => { n.removeAttribute('contenteditable'); n.removeAttribute('spellcheck'); }); c.removeAttribute('contenteditable'); return c.innerHTML.replace(/ class=""/g, ''); };
  const isBtn = (e) => e.classList.contains('el-B');   // a button (27 Nov: its words and its link can be edited)
  const htmlOf = (e) => isText(e) ? e.querySelector('.txt') : isBtn(e) || isTitle(e) ? e : null;   // what holds an item's editable words (a button: its whole inside, so the link is kept too)
  const isPic = (e) => e.matches('figure.el-I');
  const zOf = (e) => parseInt(e.style.zIndex, 10) || 0;   // layer order: higher is in front
  const cur = (e) => isTitle(e) ? { x: 0, y: 0, w: 0, h: 0 } : ({ x: parseFloat(e.style.left) || 0, y: +e.dataset.y || 0, w: parseFloat(e.style.width) || e.offsetWidth, h: +e.dataset.h || e.offsetHeight });
  const orig = new Map(els.map((e) => {
    const img = isPic(e) ? e.querySelector('img') : null, txt = htmlOf(e);
    return [e.dataset.eid, { ...cur(e), imgStyle: img ? img.getAttribute('style') : null, html: txt ? txt.innerHTML : undefined, g: e.dataset.group || '', z: zOf(e) }];
  }));
  for (const t of TITLES) { orig.set(t.dataset.eid, { x: 0, y: 0, w: 0, h: 0, html: titleHTML(t), g: '', z: 0 }); byId.set(t.dataset.eid, t); }
  const same = (a, b) => !b.isNew && ['x', 'y', 'w', 'h'].every((k) => Math.abs(a[k] - b[k]) < 0.6) && (a.fit || '') === (b.fit || '')
    && (a.html === undefined || a.html === b.html) && !a.hide === !b.hide && (a.g === undefined || (a.g || '') === (b.g || '')) && (a.z === undefined || b.z === undefined || +a.z === +b.z);
  const entry = (e, v) => {   // what is stored for an item: its position, plus crop / edited text when changed
    const o = orig.get(e.dataset.eid), r = { x: v.x, y: v.y, w: v.w, h: v.h };
    if (v.fit) r.fit = v.fit;
    if (v.html !== undefined && v.html !== o.html) r.html = v.html;
    if (v.hide) r.hide = true;
    const g = v.g !== undefined ? v.g : o.g;   // its group (kept on every entry so a later save never drops it)
    if (g) r.g = g; else if (o.g) r.g = '';
    if (v.z !== undefined && (o.isNew || +v.z !== +o.z)) r.z = +v.z;   // moved to the front / back
    if (o.isNew && o.isText) Object.assign(r, { new: 'text', html: v.html !== undefined ? v.html : o.html });
    else if (o.isNew && o.isBtn) Object.assign(r, { new: 'button', html: v.html !== undefined ? v.html : o.html });
    else if (o.isNew && o.moved) Object.assign(r, { new: 'moved', src: o.src, imgStyle: o.imgStyle, from: o.from });
    else if (o.isNew) Object.assign(r, { new: true, name: o.name, pw: o.pw, ph: o.ph });
    r.t = Date.now();   // when it was made: once a saved file containing it has been built in, the browser forgets it
    return r;
  };

  function apply(e, v) {
    if (isTitle(e)) { const o = orig.get(e.dataset.eid), h = v.html !== undefined ? v.html : o.html; if (titleHTML(e) !== h) e.innerHTML = h; return; }
    e.style.display = v.hide ? 'none' : '';
    if (v.g !== undefined) { if (v.g) e.dataset.group = v.g; else delete e.dataset.group; }
    if (v.z !== undefined) e.style.zIndex = v.z;
    e.style.left = v.x + 'px';
    e.dataset.y = v.y;
    e.style.width = v.w + 'px';
    if (!isText(e)) { e.style.height = v.h + 'px'; e.dataset.h = v.h; e.style.setProperty('--ar', v.w + '/' + Math.max(1, v.h)); }
    else if (v.h) e.dataset.h = v.h;
    const txt = htmlOf(e), o = orig.get(e.dataset.eid);
    if (txt && txt.innerHTML !== (v.html !== undefined ? v.html : o.html)) txt.innerHTML = v.html !== undefined ? v.html : o.html;
    const img = isPic(e) ? e.querySelector('img') : null;
    if (img) {
      if (v.fit === 'cover') img.setAttribute('style', 'left:0;top:0;width:100%;height:100%;object-fit:cover');
      else img.setAttribute('style', orig.get(e.dataset.eid).imgStyle || '');
    }
  }

  // ---- pictures dropped onto the page: kept in the browser (IndexedDB) until they are built in ----
  const mem = new Map();
  let dbp = null;
  const db = () => dbp || (dbp = new Promise((res, rej) => {
    try { const r = indexedDB.open('tw-edit-media', 1); r.onupgradeneeded = () => r.result.createObjectStore('files'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }
    catch (err) { rej(err); }
  }));
  const tx = (mode, fn) => db().then((d) => new Promise((res, rej) => { const t = d.transaction('files', mode), q = fn(t.objectStore('files')); t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error); }));
  const mediaPut = (id, m) => { mem.set(id, m); return tx('readwrite', (st) => st.put(m, id)).catch(() => { panelTip('Note: this browser cannot keep dropped pictures after a reload. Save before leaving the page.'); }); };
  const mediaGet = (id) => mem.has(id) ? Promise.resolve(mem.get(id)) : tx('readonly', (st) => st.get(id)).catch(() => null);
  const mediaDel = (id) => { mem.delete(id); tx('readwrite', (st) => st.delete(id)).catch(() => {}); };
  const COVER = 'left:0;top:0;width:100%;height:100%;object-fit:cover';
  // on a page whose pictures fade in late (P1-S5: after the napkin sketch), a picture added here fades in with them
  const lateLike = (f) => {
    const ref = canvas && canvas.querySelector('figure[data-late]'); if (!ref) return;
    f.dataset.late = ref.dataset.late;
    ['--at', '--dur'].forEach((k) => { const v = ref.style.getPropertyValue(k); if (v) f.style.setProperty(k, v); });
  };
  function makeNew(id, v, m) {
    const f = document.createElement('figure');
    f.className = 'el el-I'; f.dataset.eid = id; f.dataset.file = '(new) ' + m.name;
    const img = document.createElement('img'); img.alt = ''; img.setAttribute('style', COVER); img.src = m.data;
    f.appendChild(img); f.style.zIndex = 900; lateLike(f); canvas.appendChild(f);
    orig.set(id, { x: NaN, y: NaN, w: NaN, h: NaN, isNew: true, name: m.name, pw: m.w, ph: m.h, imgStyle: COVER });
    els.push(f); byId.set(id, f); apply(f, v);
    return f;
  }
  function makeNewText(id, v) {   // a text box added by pasting
    const d = document.createElement('div');
    d.className = 'el el-T'; d.dataset.eid = id; d.setAttribute('data-text', '');
    const t = document.createElement('div'); t.className = 'txt'; t.innerHTML = v.html || '<p></p>';
    d.appendChild(t); d.style.zIndex = 950; canvas.appendChild(d);
    orig.set(id, { x: NaN, y: NaN, w: NaN, h: NaN, isNew: true, isText: true, html: '' });
    els.push(d); byId.set(id, d); apply(d, v);
    return d;
  }
  function makeNewButton(id, v) {   // a button added by pasting a copied one (27 Nov)
    const d = document.createElement('div');
    d.className = 'el el-B'; d.dataset.eid = id;
    d.innerHTML = v.html || '<span class="wbtn">Button</span>';
    d.style.zIndex = 950; canvas.appendChild(d);
    orig.set(id, { x: NaN, y: NaN, w: NaN, h: NaN, isNew: true, isBtn: true, html: '' });
    els.push(d); byId.set(id, d); apply(d, v);
    return d;
  }
  function makeMoved(id, v) {   // a picture moved here from another page of the site (its own file)
    const f = document.createElement('figure');
    f.className = 'el el-I'; f.dataset.eid = id; f.dataset.file = v.src;
    const img = document.createElement('img'); img.alt = ''; img.setAttribute('style', v.imgStyle || COVER); img.src = v.src;
    f.appendChild(img); f.style.zIndex = 900; lateLike(f); canvas.appendChild(f);
    orig.set(id, { x: NaN, y: NaN, w: NaN, h: NaN, isNew: true, moved: true, src: v.src, from: v.from, imgStyle: v.imgStyle || COVER });
    els.push(f); byId.set(id, f); apply(f, v);
    return f;
  }
  function restoreNew(id, v) {
    if (v.new === 'text') { makeNewText(id, v); relayout(); return; }
    if (v.new === 'button') { makeNewButton(id, v); relayout(); return; }
    if (v.new === 'moved') { makeMoved(id, v); relayout(); return; }
    mediaGet(id).then((m) => {
      if (m) { makeNew(id, v, m); relayout(); return; }
      delete all[KEY][id]; if (!Object.keys(all[KEY]).length) delete all[KEY]; save(all);
    });
  }
  const panelTip = (t) => { const p = document.querySelector('#tw-edit .e-tip'); if (p) p.textContent = t; };
  const readURL = (file) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsDataURL(file); });
  const imgSize = (url) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res([i.naturalWidth, i.naturalHeight, i]); i.onerror = rej; i.src = url; });
  let pdfjs = null;
  const loadPdfjs = () => pdfjs || (pdfjs = new Promise((res, rej) => {
    const sc = document.createElement('script');
    sc.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
    sc.onload = () => { window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js'; res(window.pdfjsLib); };
    sc.onerror = () => rej(new Error('pdf.js unavailable')); document.head.appendChild(sc);
  }));
  async function pdfPreview(url) {   // the first page as a picture (the build makes a sharper one from the PDF itself)
    try {
      const lib = await loadPdfjs();
      const doc = await lib.getDocument({ data: atob(url.split(',')[1]) }).promise, pg = await doc.getPage(1);
      const vp0 = pg.getViewport({ scale: 1 }), vp = pg.getViewport({ scale: Math.min(3, 1600 / vp0.width) });
      const c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height;
      await pg.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
      return c.toDataURL('image/jpeg', 0.9);
    } catch (err) {   // offline: a plain stand-in, still built from the real PDF later
      const c = document.createElement('canvas'); c.width = 850; c.height = 1100; const g = c.getContext('2d');
      g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, 850, 1100); g.fillStyle = '#a3322a'; g.font = 'bold 120px sans-serif'; g.textAlign = 'center'; g.fillText('PDF', 425, 560);
      return c.toDataURL('image/jpeg', 0.9);
    }
  }
  const okFiles = (files) => [...files].filter((f) => /^image\/(jpeg|png|gif|webp)$/.test(f.type) || f.type === 'application/pdf' || /\.pdf$/i.test(f.name));
  async function prepare(file) {   // a dropped file as { name, w, h, data (picture), pdf (the PDF itself, if it was one) }
    const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
    let url = await readURL(file), pdf = null;
    if (isPdf) { pdf = url; url = await pdfPreview(pdf); }
    let [w, h, im] = await imgSize(url);
    if (!isPdf && Math.max(w, h) > 3000) {   // very large photos are scaled to 3000px on their long side
      const r = 3000 / Math.max(w, h), cv = document.createElement('canvas'); cv.width = Math.round(w * r); cv.height = Math.round(h * r);
      cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); url = cv.toDataURL(file.type === 'image/png' ? 'image/png' : 'image/jpeg', 0.92); w = cv.width; h = cv.height;
    }
    return { name: file.name, w, h, data: url, pdf };
  }
  const newId = () => 'N:' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  function placeOnPage(id, m, clientX, clientY, k) {   // put a picture on the page, centred where it was dropped
    const c = canvas.getBoundingClientRect(), s = scale();
    const W = Math.min(300, m.w), H = Math.round(W * m.h / m.w);
    const cx = (clientX - c.left) / s + k * 24, cy = (clientY - c.top) / s + k * 24;
    const v = { x: Math.round(cx - W / 2), y: Math.round(cy - H / 2), w: W, h: H };
    const f = makeNew(id, v, m);
    commit(f, v, null);
    relayout(); select(f);
  }
  async function addFiles(files, clientX, clientY) {
    const ok = okFiles(files);
    if (!ok.length) { panelTip('Only pictures (JPG, PNG, GIF, WebP) and PDFs can be added.'); return; }
    let k = 0;
    for (const file of ok) {
      panelTip('Adding ' + file.name + ' …');
      const m = await prepare(file), id = newId();
      await mediaPut(id, m);
      placeOnPage(id, m, clientX, clientY, k++);
    }
    panelTip(TIP);
  }

  // ---- Upload tray: pictures waiting to be placed (kept under the '_TRAY' key with the other edits) ----
  const TRAY = '_TRAY';
  let tray = null;
  const trayCss = `
#tw-tray { position: fixed; left: 24px; top: 96px; width: 33vw; height: 33vh; min-width: 260px; min-height: 180px; z-index: 2147483250;
  display: flex; flex-direction: column; resize: both; overflow: hidden; border-radius: 8px; border: 2px dashed rgba(143,208,255,.7);
  background: rgba(16,26,44,.55); backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px); box-shadow: 0 8px 30px rgba(0,0,0,.45);
  color: #e6eef8; font: 400 12px/1.4 system-ui, -apple-system, sans-serif; }
#tw-tray.over { background: rgba(40,110,190,.45); border-color: #bfe6ff; }
#tw-tray .tr-head { display: flex; align-items: center; gap: 8px; padding: 7px 10px; cursor: move; background: rgba(10,16,28,.55); user-select: none; }
#tw-tray .tr-head b { font-weight: 600; letter-spacing: .05em; flex: 1; }
#tw-tray .tr-head button { font: 500 11px/1 system-ui, sans-serif; padding: 5px 8px; border-radius: 4px; border: 1px solid rgba(255,255,255,.3); background: rgba(255,255,255,.08); color: #fff; cursor: pointer; }
#tw-tray .tr-head button[data-a=save] { background: #2a86e0; border-color: #2a86e0; }
#tw-tray .tr-body { flex: 1; overflow: auto; padding: 10px; display: grid; grid-template-columns: repeat(auto-fill, minmax(96px, 1fr)); gap: 10px; align-content: start; }
#tw-tray .tr-empty { grid-column: 1 / -1; align-self: center; text-align: center; padding: 30px 10px; color: #bfd6ee; font-size: 14px; }
#tw-tray .tr-item { position: relative; background: rgba(0,0,0,.35); border-radius: 4px; padding: 4px; cursor: grab; }
#tw-tray .tr-item img { display: block; width: 100%; height: 80px; object-fit: contain; pointer-events: none; }
#tw-tray .tr-item span { display: block; margin-top: 3px; font-size: 10px; color: #c9d6e6; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
#tw-tray .tr-item button { position: absolute; top: 2px; right: 2px; width: 18px; height: 18px; padding: 0; border-radius: 50%; border: 0; background: rgba(0,0,0,.7); color: #fff; cursor: pointer; font: 600 11px/18px system-ui; }
#tw-tray .tr-foot { padding: 5px 10px 7px; font-size: 11px; color: #a9bdd4; background: rgba(10,16,28,.35); }`;
  const trayItems = () => Object.entries(all[TRAY] || {});
  async function trayRender() {
    if (!tray) return;
    const body = tray.querySelector('.tr-body'), items = trayItems();
    tray.querySelector('.tr-n').textContent = items.length ? '(' + items.length + ')' : '';
    if (!items.length) { body.innerHTML = '<div class="tr-empty">Drop pictures or PDFs here</div>'; return; }
    body.innerHTML = '';
    for (const [id, v] of items) {
      const m = await mediaGet(id);
      const d = document.createElement('div'); d.className = 'tr-item'; d.draggable = true; d.dataset.id = id; d.title = v.name + ' — drag onto the page to place it';
      d.innerHTML = '<img alt=""><span></span><button type="button" title="Remove from the tray">×</button>';
      if (m) d.querySelector('img').src = m.data;
      d.querySelector('span').textContent = v.name;
      d.addEventListener('dragstart', (e) => { e.dataTransfer.setData(TRAY_TYPE, id); e.dataTransfer.effectAllowed = 'copy'; });
      d.querySelector('button').addEventListener('click', () => { delete all[TRAY][id]; if (!Object.keys(all[TRAY]).length) delete all[TRAY]; save(all); mediaDel(id); trayRender(); label(); });
      body.appendChild(d);
    }
  }
  async function trayAdd(files) {
    const ok = okFiles(files);
    if (!ok.length) return;
    tray.querySelector('.tr-foot').textContent = 'Adding ' + ok.length + ' file' + (ok.length > 1 ? 's' : '') + ' …';
    for (const file of ok) {
      const m = await prepare(file), id = newId();
      await mediaPut(id, m);
      (all[TRAY] = all[TRAY] || {})[id] = { new: true, tray: true, name: m.name, pw: m.w, ph: m.h, t: Date.now() };
      save(all);
    }
    tray.querySelector('.tr-foot').textContent = TRAY_TIP;
    trayRender(); label();
  }
  async function placeFromTray(id, clientX, clientY) {
    if (!canvas) return;
    const m = await mediaGet(id); if (!m) return;
    if (!on) open();
    delete all[TRAY][id]; if (!Object.keys(all[TRAY]).length) delete all[TRAY]; save(all);
    placeOnPage(id, m, clientX, clientY, 0);
    trayRender();
  }
  const TRAY_TYPE = 'application/x-tetrawave-tray';
  const TRAY_TIP = 'Drag a picture onto the page to place it. Pictures left here go to the Unassigned column when saved and built in.';
  function trayOpen() {
    if (tray) return;
    if (!document.getElementById('tw-tray-css')) { const st = document.createElement('style'); st.id = 'tw-tray-css'; st.textContent = trayCss; document.head.appendChild(st); }
    tray = document.createElement('div'); tray.id = 'tw-tray';
    tray.innerHTML = '<div class="tr-head"><b>UPLOAD <span class="tr-n"></span></b><button type="button" data-a="save">Save</button><button type="button" data-a="close">Close</button></div>' +
      '<div class="tr-body"></div><div class="tr-foot"></div>';
    tray.querySelector('.tr-foot').textContent = TRAY_TIP;
    document.body.appendChild(tray);
    tray.addEventListener('click', (e) => { const a = e.target.closest('[data-a]'); if (!a) return; if (a.dataset.a === 'close') trayClose(); else download(); });
    tray.addEventListener('dragover', (e) => { if (!hasFiles(e)) return; e.preventDefault(); e.stopPropagation(); e.dataTransfer.dropEffect = 'copy'; tray.classList.add('over'); });
    tray.addEventListener('dragleave', (e) => { if (!tray.contains(e.relatedTarget)) tray.classList.remove('over'); });
    tray.addEventListener('drop', (e) => { if (!hasFiles(e)) return; e.preventDefault(); e.stopPropagation(); tray.classList.remove('over'); trayAdd(e.dataTransfer.files); });
    tray.querySelector('.tr-head').addEventListener('pointerdown', (e) => {   // move the tray by its title bar
      if (e.target.closest('button')) return;
      const r = tray.getBoundingClientRect(), ox = e.clientX - r.left, oy = e.clientY - r.top;
      const mv = (m) => { tray.style.left = Math.max(0, m.clientX - ox) + 'px'; tray.style.top = Math.max(0, m.clientY - oy) + 'px'; };
      const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); };
      addEventListener('pointermove', mv); addEventListener('pointerup', up);
    });
    trayRender();
  }
  function trayClose() { if (tray) { tray.remove(); tray = null; } if (location.hash === '#upload') history.replaceState(null, '', location.pathname + location.search); }

  // pending edits for this page: drop those already built in, apply the rest
  let all = load();
  const atStart = marksOf(all);
  const page = () => (all[KEY] = all[KEY] || {});
  // edits made before the last saved file that has been built into the site are already part of the page
  const builtUpTo = Date.parse(document.body.dataset.editsSaved || '') || 0;
  if (builtUpTo) for (const [k, p] of Object.entries(all)) {
    // only edits stamped with a time no later than that save (so certainly in the file) are dropped; never anything else
    for (const [id, v] of Object.entries(p)) if (v.t && v.t <= builtUpTo) { delete p[id]; if (v.new) mediaDel(id); }
    if (!Object.keys(p).length) delete all[k];
  }
  if (builtUpTo) save(all);
  // items listed in data-edits-built are already part of this page's file (built in by hand): forget them here only
  const builtIds = (document.body.dataset.editsBuilt || '').split(/\s+/).filter(Boolean);
  if (builtIds.length && all[KEY]) { builtIds.forEach((x) => { const [id, upTo] = x.split('@'), v = all[KEY][id]; if (v && (!upTo || (v.t || 0) <= +upTo)) { if (v.new) mediaDel(id); delete all[KEY][id]; } }); if (!Object.keys(all[KEY]).length) delete all[KEY]; save(all); }   // id@time: only the edit made by then
  if (canvas && all[KEY]) {
    // (27 Nov: removed the step that pulled pictures brought here by Move to page back up to the top whenever they sat
    // far below the page's own items. Move to page already puts them at the top when they arrive, and that step also
    // undid a moved picture deliberately placed at the bottom, every time the page was opened.)
    for (const [id, v] of Object.entries(all[KEY])) {
      const e = byId.get(id), o = orig.get(id);
      if (!e && v.new) { restoreNew(id, v); continue; }       // a dropped picture not yet built in
      if (!e || same(v, o)) { delete all[KEY][id]; if (v.new) mediaDel(id); } else apply(e, v);
    }
    if (!Object.keys(all[KEY]).length) delete all[KEY];
    save(all); relayout();
  }
  {   // edits dropped just now because they are built into the page: no longer waiting for anything
    const was = loadSaved(); let ch = false;
    for (const [k, p] of Object.entries(atStart)) for (const id of Object.keys(p)) if (!(all[k] || {})[id] && was[k] && was[k][id]) { delete was[k][id]; if (!Object.keys(was[k]).length) delete was[k]; ch = true; }
    if (ch) keepSaved(was);
    badge();
  }
  const count = () => Object.values(all).reduce((n, p) => n + Object.keys(p).length, 0) + Object.keys(screens()).length;

  // ---- edit mode ----
  const css = `
.tw-editing .canvas [data-anim] { opacity: 1 !important; transition: none !important; animation: none !important; }
.tw-editing .canvas > .el[data-eid] { cursor: move; }
.tw-placing, .tw-placing * { cursor: crosshair !important; }   /* Add text: crosshair everywhere on the page until the click */
.tw-placing #tw-edit, .tw-placing #tw-edit *, .tw-placing header, .tw-placing header * { cursor: auto !important; }
.tw-placing .canvas { outline: 1px dashed rgba(240,160,32,.6); outline-offset: 4px; }
.tw-editing .canvas > .el[data-eid]:hover { outline: 1px dashed rgba(90,170,255,.75); outline-offset: 0; }
.tw-editing .canvas > .el.tw-selected:hover, .tw-editing .canvas > .el.tw-selected { outline: none; }
.tw-editing .canvas > .el[data-eid] * { user-select: none; -webkit-user-select: none; }
.tw-editing .canvas img { -webkit-user-drag: none; }
#tw-sel { position: absolute; z-index: 2147480000; pointer-events: none; outline: var(--px, 1px) solid #3aa0ff; }   /* a hairline at any page scale */
#tw-sel i { position: absolute; width: var(--hs); height: var(--hs); margin: calc(var(--hs) / -2) 0 0 calc(var(--hs) / -2); background: #fff; border: 1px solid #2a86e0; pointer-events: auto; box-sizing: border-box; }
#tw-sel i[data-h=nw] { left: 0; top: 0; cursor: nwse-resize; } #tw-sel i[data-h=n] { left: 50%; top: 0; cursor: ns-resize; }
#tw-sel i[data-h=ne] { left: 100%; top: 0; cursor: nesw-resize; } #tw-sel i[data-h=e] { left: 100%; top: 50%; cursor: ew-resize; }
#tw-sel i[data-h=se] { left: 100%; top: 100%; cursor: nwse-resize; } #tw-sel i[data-h=s] { left: 50%; top: 100%; cursor: ns-resize; }
#tw-sel i[data-h=sw] { left: 0; top: 100%; cursor: nesw-resize; } #tw-sel i[data-h=w] { left: 0; top: 50%; cursor: ew-resize; }
/* the side handles run the whole length of each edge, so a tall box can be stretched from anywhere along its side */
/* the side handles are invisible grab strips along the whole edge (the edge itself stays a hairline) */
#tw-sel i[data-h=e], #tw-sel i[data-h=w] { top: 0; height: 100%; margin-top: 0; width: var(--hs); background: transparent; border: 0; }
#tw-sel i[data-h=n], #tw-sel i[data-h=s] { left: 0; width: 100%; margin-left: 0; height: var(--hs); background: transparent; border: 0; }
#tw-sel i[data-h=nw], #tw-sel i[data-h=ne], #tw-sel i[data-h=se], #tw-sel i[data-h=sw] { z-index: 1; }
.tw-band { position: absolute; z-index: 2147480002; pointer-events: none; border: 1px dashed #3aa0ff; background: rgba(58,160,255,.12); }
#tw-sel.multi { outline-style: dashed; }
.tw-editing .canvas > .el[data-group].tw-selected { box-shadow: 0 0 0 var(--px, 1px) rgba(58,160,255,.55); }
.tw-snap { position: absolute; z-index: 2147480001; pointer-events: none; background: #ff2fd0; }
#tw-tbar { position: fixed; left: 50%; top: 86px; transform: translateX(-50%); z-index: 2147483300; display: flex; flex-wrap: wrap; gap: 6px; align-items: center;
  max-width: calc(100vw - 24px); padding: 7px 9px; border-radius: 6px; background: rgba(14,18,30,.96); box-shadow: 0 6px 24px rgba(0,0,0,.55); font: 500 12px/1 system-ui, sans-serif; color: #fff; }
#tw-tbar .tb-g { display: inline-flex; gap: 3px; align-items: center; padding: 0 4px; border-left: 1px solid rgba(255,255,255,.15); }
#tw-tbar button, #tw-tbar select, #tw-tbar input { font: 500 12px/1 system-ui, sans-serif; height: 26px; border-radius: 4px; border: 1px solid rgba(255,255,255,.25); background: rgba(255,255,255,.07); color: #fff; cursor: pointer; }
#tw-tbar button { min-width: 26px; padding: 0 6px; } #tw-tbar button:hover { background: rgba(255,255,255,.18); }
#tw-tbar select { padding: 0 4px; } #tw-tbar select option { color: #000; }
#tw-tbar input[type=number] { width: 52px; padding: 0 4px; cursor: text; }
#tw-tbar input[type=color] { width: 30px; padding: 1px 2px; }
#tw-tbar .sw { min-width: 18px !important; width: 18px; height: 18px !important; padding: 0 !important; border-radius: 50%; border: 1px solid rgba(255,255,255,.5); }
#tw-tbar .tb-done { background: #2a86e0; border-color: #2a86e0; }
.tw-editing .canvas > .el.tw-typing { cursor: text; outline: 1px solid #ffb43a !important; }
#tw-sel.typing { outline: none; }   /* only the orange line while typing */
.tw-editing .canvas > .el.tw-typing * { user-select: text; -webkit-user-select: text; cursor: text; }
.tw-editing .canvas > .el.tw-typing .txt:focus { outline: none; }
.tw-editing main .page-title { cursor: text; } .tw-editing main .page-title:hover { outline: 1px dashed rgba(255,180,58,.6); outline-offset: 6px; }
.tw-editing main .page-title.tw-typing { outline: 1px solid #ffb43a; outline-offset: 6px; } .tw-editing main .page-title.tw-typing * { user-select: text; -webkit-user-select: text; }
#tw-drop { position: fixed; inset: 10px; z-index: 2147483400; pointer-events: none; border: 3px dashed #3aa0ff; border-radius: 10px;
  background: rgba(40,120,220,.12); display: flex; align-items: center; justify-content: center; font: 600 22px/1 system-ui, sans-serif; color: #cfe6ff; text-shadow: 0 1px 3px #000; }
#tw-edit { position: fixed; right: 14px; bottom: 14px; z-index: 2147483200; width: 300px; padding: 10px 12px 11px; border-radius: 6px;
  background: rgba(14,18,30,.94); color: #e9eef7; box-shadow: 0 6px 24px rgba(0,0,0,.5); font: 400 12px/1.45 system-ui, -apple-system, sans-serif; }
#tw-edit b { font-weight: 600; letter-spacing: .04em; }
#tw-edit .e-sel { margin: 6px 0 8px; font: 500 11px/1.4 ui-monospace, Menlo, monospace; color: #9fd0ff; min-height: 2.8em; word-break: break-all; }
#tw-edit .e-tip { color: #a9b3c4; font-size: 11px; margin: 0 0 8px; }
#tw-edit .e-move { margin-top: 6px; align-items: center; }
#tw-edit .e-move select { max-width: 100%; font: 500 11px/1.2 system-ui, sans-serif; padding: 5px 6px; border-radius: 4px; border: 1px solid rgba(255,255,255,.28); background: #1b1f2a; color: #fff; }
#tw-edit .e-go { display: block; margin-top: 6px; color: #7fc0ff; font: 500 11px/1.3 system-ui, sans-serif; text-decoration: none; }
#tw-edit .e-go[hidden] { display: none; }
#tw-edit .e-row { display: flex; gap: 6px; flex-wrap: wrap; }
#tw-edit button { font: 500 11px/1 system-ui, sans-serif; padding: 6px 9px; border-radius: 4px; border: 1px solid rgba(255,255,255,.28); background: rgba(255,255,255,.06); color: #fff; cursor: pointer; }
#tw-edit button:hover { background: rgba(255,255,255,.16); }
#tw-edit button[data-a=save] { background: #2a86e0; border-color: #2a86e0; }
#tw-edit button.on { background: #f0a020; border-color: #f0a020; color: #111; }
#tw-edit button.off { background: rgba(255,255,255,.02); color: #9aa6b8; border-style: dashed; }
#tw-edit button:disabled { opacity: .4; cursor: default; }`;
  let on = false, panel = null, sel = null, box = null, sels = [], several = false, placing = false;
  // snapping to the page centre and other items' edges: on unless switched off (remembered in this browser)
  let snapOn = true; try { snapOn = localStorage.getItem('tw-snap') !== 'off'; } catch (e) { /* storage unavailable */ }
  const snapLabel = () => 'Snap: ' + (snapOn ? 'On' : 'Off');   // several: 'Select several' button is on   // sel: the item clicked; sels: everything selected
  const undo = [], redo = [];   // redo: steps taken back with Undo, until something new is changed
  const groupOf = (e) => e.dataset.group ? els.filter((x) => x.dataset.group === e.dataset.group && x.style.display !== 'none') : [e];

  const scale = () => canvas.getBoundingClientRect().width / 980 || 1;
  const rectOf = (e) => {   // an element's rendered box on the 980px page
    const r = e.getBoundingClientRect(), c = canvas.getBoundingClientRect(), s = scale();
    return { x: (r.left - c.left) / s, y: (r.top - c.top) / s, w: r.width / s, h: r.height / s };
  };
  function label() {
    if (!panel) return;
    const n = count();
    panel.querySelector('[data-a=save]').textContent = 'Save' + (n ? ' (' + n + ')' : '');
    panel.querySelector('[data-a=save]').disabled = !n;
    panel.querySelector('[data-a=undo]').disabled = !undo.length;
    panel.querySelector('[data-a=redo]').disabled = !redo.length;
    panel.querySelector('[data-a=reset]').disabled = !(all[KEY] && Object.keys(all[KEY]).length);
    const t = panel.querySelector('.e-sel');
    panel.querySelector('[data-a=group]').disabled = !(sels.length > 1 && !(sels[0].dataset.group && sels.every((x) => x.dataset.group === sels[0].dataset.group)));
    panel.querySelector('[data-a=ungroup]').disabled = !sels.some((x) => x.dataset.group);
    ['front', 'back', 'forward', 'backward'].forEach((k) => { panel.querySelector(`[data-a=${k}]`).disabled = !sel; });
    if (!sel) { t.textContent = 'Click an item to select it.'; return; }
    if (sels.length > 1) {
      const grouped = sels.every((x) => x.dataset.group && x.dataset.group === sels[0].dataset.group);
      const u = union(sels);
      t.textContent = `${sels.length} items ${grouped ? '· grouped' : 'selected'}\nx ${Math.round(u.x)}  y ${Math.round(u.y)}  w ${Math.round(u.w)}  h ${Math.round(u.h)}`;
      t.style.whiteSpace = 'pre-line'; return;
    }
    const v = cur(sel); let kind = isPic(sel) ? 'picture' : isText(sel) ? 'text box' : 'item';
    const name = isPic(sel) ? (sel.dataset.file || '').split('/').pop() : '';
    if (orig.get(sel.dataset.eid) && orig.get(sel.dataset.eid).isNew) kind = isText(sel) ? 'new text box' : 'new picture';
    t.textContent = `${kind}${name ? ' · ' + name : ''}\nx ${Math.round(v.x)}  y ${Math.round(v.y)}  w ${Math.round(v.w)}  h ${Math.round(isText(sel) ? sel.offsetHeight : v.h)}` +
      (all[KEY] && all[KEY][sel.dataset.eid] ? '  · changed' : '');
    t.style.whiteSpace = 'pre-line';
  }
  const union = (list) => {
    const rs = list.map(rectOf), x = Math.min(...rs.map((r) => r.x)), y = Math.min(...rs.map((r) => r.y));
    return { x, y, w: Math.max(...rs.map((r) => r.x + r.w)) - x, h: Math.max(...rs.map((r) => r.y + r.h)) - y };
  };
  function place() {
    if (!box) return;
    if (!sel) { box.style.display = 'none'; return; }
    const multi = sels.length > 1, r = multi ? union(sels) : rectOf(sel), s = scale();
    box.classList.toggle('multi', multi);
    Object.assign(box.style, { display: '', left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px' });
    box.style.setProperty('--hs', (9 / s) + 'px'); box.style.setProperty('--px', (1 / s) + 'px');
    box.querySelectorAll('i').forEach((h) => { h.style.display = multi || (isText(sel) && !/^[ew]$/.test(h.dataset.h)) ? 'none' : ''; });
  }
  function select(e, add) {   // add: Shift / Cmd-click — add the item (with its group) or take it away
    let next;
    if (!e) next = [];
    else {
      const g = groupOf(e);
      if (add) next = sels.includes(e) ? sels.filter((x) => !g.includes(x)) : [...sels, ...g.filter((x) => !sels.includes(x))];
      else next = g;
    }
    sels.forEach((x) => { if (!next.includes(x)) x.classList.remove('tw-selected'); });
    next.forEach((x) => x.classList.add('tw-selected'));
    sels = next;
    sel = sels.includes(e) ? e : sels[0] || null;
    place(); label();
  }
  function setSelection(list) {
    sels.forEach((x) => { if (!list.includes(x)) x.classList.remove('tw-selected'); });
    list.forEach((x) => x.classList.add('tw-selected'));
    sels = list.slice(); sel = sels[0] || null;
    place(); label();
  }
  function commitMany(list) {   // several items changed together: one step to undo
    const steps = [];
    for (const [e, v, prev] of list) {
      const id = e.dataset.eid, o = orig.get(id);
      steps.push({ id, prev: prev ? { ...prev } : null });
      const r = entry(e, v);
      if (same({ ...r, html: r.html !== undefined ? r.html : o.html }, o)) { if (all[KEY]) delete all[KEY][id]; } else page()[id] = r;
    }
    undo.push({ many: steps }); redo.length = 0;
    if (all[KEY] && !Object.keys(all[KEY]).length) delete all[KEY];
    save(all); label();
  }
  function groupSel() {
    if (sels.length < 2) return;
    const gid = 'g' + Date.now().toString(36);
    commitMany(sels.map((e) => { const st = stateOf(e), v = { ...st, g: gid }; apply(e, v); return [e, v, st]; }));
    select(sel); panelTip('Grouped ' + sels.length + ' items: a click selects them all. Cmd+Shift+G ungroups.');
  }
  function ungroupSel() {
    const list = sels.filter((e) => e.dataset.group);
    if (!list.length) return;
    commitMany(list.map((e) => { const st = stateOf(e), v = { ...st, g: '' }; apply(e, v); return [e, v, st]; }));
    const keep = sel; select(null); select(keep); panelTip('Ungrouped: each item can be selected on its own again.');
  }
  // ---- what you see is what is stored ----
  // The page pushes items down when a text box runs taller than its stored height (as Wix did). While editing that made
  // items jump when dragged past such a text box's bottom. So in edit mode the pushed layout is written into the items
  // themselves: text boxes take their real height, and pushed items take the place where they are seen. Nothing moves
  // on screen; there is simply no hidden push left. (Saved with the other edits; not an Undo step.)
  let baking = false;
  function bake() {
    if (!editOn || baking || !canvas || innerWidth < 700) return;   // (phones stack the page instead)
    baking = true;
    try {
      let changed = false;
      for (const e of els) {
        if (e.style.display === 'none' || (editing && e === editing)) continue;
        const st = stateOf(e), top = parseFloat(e.style.top);
        let v = null;
        if (isText(e) && e.offsetHeight > st.h + 1) v = { ...st, h: e.offsetHeight };
        if (Number.isFinite(top) && Math.abs(top - st.y) > 0.5) v = { ...(v || st), y: Math.round(top * 2) / 2 };
        if (!v) continue;
        apply(e, v);
        const id = e.dataset.eid, o = orig.get(id), r = entry(e, v);
        if (same({ ...r, html: r.html !== undefined ? r.html : o.html }, o)) { if (all[KEY]) delete all[KEY][id]; } else page()[id] = r;
        changed = true;
      }
      if (changed) {
        if (all[KEY] && !Object.keys(all[KEY]).length) delete all[KEY];
        save(all);
        try { layoutCanvas(); } catch (err) { /* ignore */ }
        place(); label();
      }
    } finally { baking = false; }
  }

  // ---- layer order: Front / Back (Cmd+Shift+] / [), one step Forward / Backward among overlapping items (Cmd+] / [) ----
  const overlaps = (a, b) => { const A = cur(a), B = cur(b); const ah = a.offsetHeight || A.h, bh = b.offsetHeight || B.h;
    return A.x < B.x + B.w && B.x < A.x + A.w && A.y < B.y + bh && B.y < A.y + ah; };
  function layer(how) {
    if (!sels.length) return;
    const list = sels.slice().sort((a, b) => zOf(a) - zOf(b)), mine = new Set(list);
    const others = els.filter((x) => !mine.has(x) && x.style.display !== 'none');
    let base;
    if (how === 'front') base = Math.max(0, ...others.map(zOf)) + 1;
    else if (how === 'back') base = Math.min(1, ...others.map(zOf)) - list.length;
    else {   // one step past the nearest overlapping item above / below
      const lo = zOf(list[0]), hi = zOf(list[list.length - 1]);
      const near = others.filter((x) => list.some((s) => overlaps(s, x)));
      if (how === 'forward') { const up = near.filter((x) => zOf(x) >= lo).map(zOf).filter((z) => z >= hi); if (!up.length) return panelTip('Already in front of everything it overlaps.'); base = Math.min(...up) + 1; }
      else { const dn = near.filter((x) => zOf(x) <= hi).map(zOf).filter((z) => z <= lo); if (!dn.length) return panelTip('Already behind everything it overlaps.'); base = Math.max(...dn) - list.length; }
    }
    commitMany(list.map((e, i) => { const st = stateOf(e), v = { ...st, z: base + i }; apply(e, v); return [e, v, st]; }));
    panelTip({ front: 'Brought to the front.', back: 'Sent to the back.', forward: 'Brought forward one step.', backward: 'Sent back one step.' }[how] + ' Cmd+Shift+] / [ for front / back, Cmd+] / [ one step.');
    label();
  }
  function commit(e, v, prev) {
    const id = e.dataset.eid, o = orig.get(id);
    undo.push({ id, prev: prev ? { ...prev } : null }); redo.length = 0;
    const r = entry(e, v);
    if (same({ ...r, html: r.html !== undefined ? r.html : o.html }, o)) { if (all[KEY]) delete all[KEY][id]; } else page()[id] = r;
    if (all[KEY] && !Object.keys(all[KEY]).length) delete all[KEY];
    save(all); label();
  }
  const stateOf = (e) => {
    if (isTitle(e)) return { x: 0, y: 0, w: 0, h: 0, html: titleHTML(e), g: '', z: 0 };
    const st = all[KEY] && all[KEY][e.dataset.eid], txt = htmlOf(e);
    return { ...cur(e), ...(st && st.fit ? { fit: st.fit } : {}), ...(st && st.hide ? { hide: true } : {}), ...(txt ? { html: txt.innerHTML } : {}), g: e.dataset.group || '', z: zOf(e) };
  };

  // ---- snapping ----
  let guides = [];
  const clearGuides = () => { guides.forEach((g) => g.remove()); guides = []; };
  function guide(axis, at) {
    const g = document.createElement('div'); g.className = 'tw-snap';
    const s = scale(), t = 1 / s;
    if (axis === 'x') Object.assign(g.style, { left: (at - t / 2) + 'px', top: '0', width: t + 'px', height: canvas.offsetHeight + 'px' });
    else Object.assign(g.style, { top: (at - t / 2) + 'px', left: 'calc(490px - 50vw)', width: '100vw', height: t + 'px' });
    canvas.appendChild(g); guides.push(g);
  }
  function snapTargets(except) {
    const xs = [490, 0, 980], ys = [];
    for (const e of els) {
      if (e === except || (Array.isArray(except) && except.includes(e)) || e.offsetParent === null) continue;
      const r = rectOf(e);
      xs.push(r.x, r.x + r.w / 2, r.x + r.w); ys.push(r.y, r.y + r.h / 2, r.y + r.h);
    }
    return { xs, ys };
  }
  const best = (vals, targets, tol) => {   // vals: candidate positions of the moving item; returns [delta, target]
    let d = null, at = null;
    for (const v of vals) for (const t of targets) { const k = t - v; if (Math.abs(k) <= tol && (d === null || Math.abs(k) < Math.abs(d))) { d = k; at = t; } }
    return [d, at];
  };

  // ---- dragging and resizing ----
  function onDown(ev) {
    if (!on || ev.button !== 0 || innerWidth < 700) return;
    if (ev.target.closest('#tw-edit,#tw-tbar')) return;
    if (placing) {   // Add text: a new box where the click lands, ready to type in
      if (ev.target.closest('header,.pager,.pager-top,.toc,#tw-upload')) return;   // anywhere on the page itself, beside the column too
      ev.preventDefault(); ev.stopPropagation();
      if (editing) endText();
      placeText(ev.clientX, ev.clientY); return;
    }
    if (editing && inEdit(ev.target)) return;
    if (editing) endText();
    const handle = ev.target.closest('#tw-sel i');
    const e = handle ? sel : ev.target.closest('.canvas > .el[data-eid]');
    if (!e || !byId.has(e.dataset.eid)) { if (ev.target.closest('.canvas')) marquee(ev); return; }
    ev.preventDefault(); ev.stopPropagation();
    const add = ev.shiftKey || ev.metaKey || ev.ctrlKey || several;
    if (add) { select(e, true); if (!sels.includes(e)) return; }
    else if (!sels.includes(e)) select(e);
    if (!handle && sels.length > 1) { dragMany(ev); return; }
    const s = scale(), p0 = { x: ev.clientX, y: ev.clientY }, start = stateOf(e), r0 = rectOf(e);
    const shiftY = r0.y - start.y;                 // how far text above has pushed it down
    const tg = snapTargets(e), tol = 6 / s;
    const h = handle ? handle.dataset.h : null, ar = start.w / Math.max(1, start.h);
    let moved = false, v = { ...start };
    const mv = (m) => {
      const dx = (m.clientX - p0.x) / s, dy = (m.clientY - p0.y) / s;
      if (!moved && Math.hypot(dx, dy) * s < 2) return;
      moved = true; clearGuides();
      const snap = snapOn && !m.altKey;
      v = { ...start };
      if (!h) {   // move
        v.x = start.x + dx; v.y = start.y + dy;
        if (snap) {
          const [kx, ax] = best([v.x, v.x + r0.w / 2, v.x + r0.w], tg.xs, tol); if (kx !== null) { v.x += kx; guide('x', ax); }
          const top = v.y + shiftY, [ky, ay] = best([top, top + r0.h / 2, top + r0.h], tg.ys, tol); if (ky !== null) { v.y += ky; guide('y', ay); }
        }
      } else {    // resize from a handle, the opposite side staying put
        let L = start.x, T = start.y, R = start.x + start.w, B = start.y + start.h;
        if (h.includes('w')) L += dx; if (h.includes('e')) R += dx;
        if (h.includes('n')) T += dy; if (h.includes('s')) B += dy;
        if (snap) {
          if (/[we]/.test(h)) { const xx = h.includes('w') ? L : R, [k, a] = best([xx], tg.xs, tol); if (k !== null) { if (h.includes('w')) L += k; else R += k; guide('x', a); } }
          if (/[ns]/.test(h) && !isText(e)) { const yy = (h.includes('n') ? T : B) + shiftY, [k, a] = best([yy], tg.ys, tol); if (k !== null) { if (h.includes('n')) T += k; else B += k; guide('y', a); } }
        }
        let w = Math.max(12, R - L), hh = Math.max(12, B - T);
        const corner = h.length === 2;
        if (corner && !m.shiftKey) {   // keep the shape: follow whichever side moved further
          if (Math.abs(w / start.w - 1) >= Math.abs(hh / start.h - 1)) hh = w / ar; else w = hh * ar;
        }
        v.w = w; v.h = isText(e) ? start.h : hh;
        v.x = h.includes('w') ? start.x + start.w - w : start.x;
        v.y = h.includes('n') && !isText(e) ? start.y + start.h - v.h : start.y;
        if (isPic(e) && Math.abs(v.w / v.h - (orig.get(e.dataset.eid).w / orig.get(e.dataset.eid).h)) > 0.01 && (!corner || m.shiftKey || start.fit)) v.fit = 'cover';
      }
      v.x = Math.round(v.x * 2) / 2; v.y = Math.round(v.y * 2) / 2; v.w = Math.round(v.w * 2) / 2; v.h = Math.round(v.h * 2) / 2;
      apply(e, v); relayout(); place(); label();
    };
    const up = () => {
      removeEventListener('pointermove', mv); removeEventListener('pointerup', up); clearGuides();
      if (moved) { commit(e, v, start); place(); }
    };
    addEventListener('pointermove', mv); addEventListener('pointerup', up);
  }
  function dragMany(ev) {   // move every selected item together, snapping the block's edges and centre
    const s = scale(), p0 = { x: ev.clientX, y: ev.clientY }, list = sels.slice();
    const starts = list.map((e) => stateOf(e)), u0 = union(list);
    const tg = snapTargets(list), tol = 6 / s;
    let moved = false, dxs = 0, dys = 0;
    const mv = (m) => {
      let dx = (m.clientX - p0.x) / s, dy = (m.clientY - p0.y) / s;
      if (!moved && Math.hypot(dx, dy) * s < 2) return;
      moved = true; clearGuides();
      if (snapOn && !m.altKey) {
        const x = u0.x + dx, y = u0.y + dy;
        const [kx, ax] = best([x, x + u0.w / 2, x + u0.w], tg.xs, tol); if (kx !== null) { dx += kx; guide('x', ax); }
        const [ky, ay] = best([y, y + u0.h / 2, y + u0.h], tg.ys, tol); if (ky !== null) { dy += ky; guide('y', ay); }
      }
      dxs = Math.round(dx * 2) / 2; dys = Math.round(dy * 2) / 2;
      list.forEach((e, i) => apply(e, { ...starts[i], x: starts[i].x + dxs, y: starts[i].y + dys }));
      relayout(); place(); label();
    };
    const up = () => {
      removeEventListener('pointermove', mv); removeEventListener('pointerup', up); clearGuides();
      if (moved) { commitMany(list.map((e, i) => [e, { ...starts[i], x: starts[i].x + dxs, y: starts[i].y + dys }, starts[i]])); place(); }
    };
    addEventListener('pointermove', mv); addEventListener('pointerup', up);
  }
  function marquee(ev) {   // drag a box from an empty part of the page to select everything it touches
    const add = ev.shiftKey || ev.metaKey || ev.ctrlKey || several, s = scale(), c0 = canvas.getBoundingClientRect();
    const a = { x: (ev.clientX - c0.left) / s, y: (ev.clientY - c0.top) / s };
    let band = null;
    const mv = (m) => {
      const c = canvas.getBoundingClientRect(), b = { x: (m.clientX - c.left) / s, y: (m.clientY - c.top) / s };
      if (!band && Math.hypot(b.x - a.x, b.y - a.y) * s < 4) return;
      if (!band) { band = document.createElement('div'); band.className = 'tw-band'; canvas.appendChild(band); ev.preventDefault(); }
      Object.assign(band.style, { left: Math.min(a.x, b.x) + 'px', top: Math.min(a.y, b.y) + 'px', width: Math.abs(b.x - a.x) + 'px', height: Math.abs(b.y - a.y) + 'px', borderWidth: (1 / s) + 'px' });
    };
    const up = () => {
      removeEventListener('pointermove', mv); removeEventListener('pointerup', up);
      if (!band) { if (!add) select(null); return; }
      const r = { x: parseFloat(band.style.left), y: parseFloat(band.style.top), w: parseFloat(band.style.width), h: parseFloat(band.style.height) };
      band.remove();
      const hit = els.filter((e) => e.style.display !== 'none' && e.offsetParent !== null).filter((e) => {
        const q = rectOf(e); return q.x < r.x + r.w && q.x + q.w > r.x && q.y < r.y + r.h && q.y + q.h > r.y;
      });
      const next = add ? sels.slice() : [];
      for (const e of hit) for (const x of groupOf(e)) if (!next.includes(x)) next.push(x);
      setSelection(next);
    };
    addEventListener('pointermove', mv); addEventListener('pointerup', up);
  }
  // ---- copy, cut and paste ----
  const CLIP = 'tw-clip-v1', MARK = 'application/x-tetrawave';
  const plainOf = (html) => { const d = document.createElement('div'); d.innerHTML = html; d.querySelectorAll('p,div,h1,h2,h3,h4,h5,h6,li,br,.yr').forEach((n) => n.after('\n')); return d.textContent.replace(/\n{3,}/g, '\n\n').trim(); };
  const paras = (text) => text.replace(/\r/g, '').split(/\n\s*\n|\n/).map((l) => l.trim()).filter(Boolean)
    .map((l) => '<p>' + l.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</p>').join('');
  // what a copy holds: a text box's words, or a button's words and link (27 Nov), with its size and place
  const clipOf = (e) => { const v = cur(e); return isBtn(e) ? { kind: 'button', html: e.innerHTML, w: v.w, h: v.h, x: v.x, y: v.y, page: KEY, t: Date.now() } : { kind: 'text', html: txtOf(e).innerHTML, w: v.w, x: v.x, y: v.y, page: KEY, t: Date.now() }; };
  function onCopy(ev, cut) {
    if (!on || editing || !sel || !(isText(sel) || isBtn(sel)) || /input|textarea|select/i.test((document.activeElement || {}).tagName)) return;
    const clip = clipOf(sel), html = clip.html;
    if (ev) {
      ev.preventDefault();
      ev.clipboardData.setData('text/plain', plainOf(html));
      ev.clipboardData.setData('text/html', html);
      try { ev.clipboardData.setData(MARK, JSON.stringify(clip)); } catch (err) { /* custom types not allowed here */ }
    }
    try { localStorage.setItem(CLIP, JSON.stringify(clip)); } catch (err) { /* storage unavailable */ }
    panelTip(cut ? 'Cut. Cmd+V pastes it back, here or on another page.' : 'Copied. Cmd+V pastes a copy, here or on another page.');
    if (cut) { const start = stateOf(sel), nv = { ...start, hide: true }, e = sel; select(null); apply(e, nv); relayout(); commit(e, nv, start); }
  }
  function onPaste(ev) {
    if (!on || !canvas || innerWidth < 700) return;
    const dt = ev.clipboardData;
    if (editing) {   // typing: plain text in the style of the paragraph, or a copied TetraWave box as it was
      ev.preventDefault();
      let mark = null; try { mark = JSON.parse(dt.getData(MARK) || 'null'); } catch (err) { /* none */ }
      if (mark && mark.html && mark.kind !== 'button') document.execCommand('insertHTML', false, mark.html);
      else document.execCommand('insertText', false, dt.getData('text/plain'));
      changed(); return;
    }
    if (/input|textarea|select/i.test((document.activeElement || {}).tagName)) return;
    ev.preventDefault();
    let clip = null; try { clip = JSON.parse(dt.getData(MARK) || 'null'); } catch (err) { /* none */ }
    const text = dt.getData('text/plain');
    if (!clip) {   // the browser may drop our own type: use the remembered copy if it matches what is being pasted
      try { const c = JSON.parse(localStorage.getItem(CLIP) || 'null'); if (c && plainOf(c.html) === text.trim()) clip = c; } catch (err) { /* none */ }
    }
    if (dt.files && dt.files.length) { const r = canvas.getBoundingClientRect(); addFiles(dt.files, r.left + r.width / 2, innerHeight / 2); return; }
    if (!clip && !text.trim()) return;
    pasteClip(clip, text);
  }
  function pasteClip(clip, text = '') {
    if (clip && clip.kind === 'button') return pasteButton(clip);
    const html = clip ? clip.html : paras(text), w = clip ? clip.w : 445;
    const c = canvas.getBoundingClientRect(), s = scale();
    let x, y;
    if (clip && clip.page === KEY && byId.size) { x = clip.x + 20; y = clip.y + 20; }   // a copy just below and right of the original
    else { x = Math.round(((innerWidth / 2) - c.left) / s - w / 2); y = Math.round((innerHeight / 2 - c.top) / s - 40); }   // middle of the view
    const id = 'NT:' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const v = { x, y, w, h: 60, html };
    const d = makeNewText(id, v);
    commit(d, { ...v, html: txtOf(d).innerHTML }, null);
    if (clip) { clip.x = x; clip.y = y; clip.page = KEY; try { localStorage.setItem(CLIP, JSON.stringify(clip)); } catch (err) { /* none */ } }
    relayout(); select(d);
    panelTip('Pasted as a new text box. Drag it into place; double-click to edit it.');
  }
  function pasteButton(clip) {   // a copy of a button, its words and its link (27 Nov)
    const c = canvas.getBoundingClientRect(), s = scale();
    let x, y;
    if (clip.page === KEY && byId.size) { x = clip.x + 20; y = clip.y + (clip.h || 40) + 10; }   // just below the one copied
    else { x = Math.round(((innerWidth / 2) - c.left) / s - clip.w / 2); y = Math.round((innerHeight / 2 - c.top) / s - 20); }
    const id = 'NB:' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const v = { x, y, w: clip.w || 142, h: clip.h || 40, html: clip.html };
    const d = makeNewButton(id, v);
    commit(d, { ...v, html: d.innerHTML }, null);
    clip.x = x; clip.y = y; clip.page = KEY; try { localStorage.setItem(CLIP, JSON.stringify(clip)); } catch (err) { /* none */ }
    relayout(); select(d);
    panelTip('Pasted a new button. Drag it into place; double-click to change its words; "Button link…" to change where it goes.');
  }
  // the panel's Copy and Paste buttons (27 Nov): the same as Cmd+C and Cmd+V, using the remembered copy
  function copyBtn() {
    if (!sel || !(isText(sel) || isBtn(sel))) { panelTip('Click a button or a text box first, then Copy.'); return; }
    if (editing) endText();
    const clip = clipOf(sel); try { localStorage.setItem(CLIP, JSON.stringify(clip)); } catch (err) { /* none */ }
    panelTip(clip.kind === 'button' ? 'Button copied. Click Paste (or Cmd+V) for a copy, here or on another page.' : 'Text box copied. Click Paste (or Cmd+V) for a copy, here or on another page.');
  }
  function pasteBtn() {
    if (editing) endText();
    let clip = null; try { clip = JSON.parse(localStorage.getItem(CLIP) || 'null'); } catch (err) { /* none */ }
    if (!clip || !clip.html) { panelTip('Nothing copied yet: click a button or text box, then Copy.'); return; }
    pasteClip(clip);
  }
  function startPlacing(onOff = !placing) {   // Add text: the next click on the page places a new text box
    placing = onOff && innerWidth >= 700;
    document.body.classList.toggle('tw-placing', placing);
    const b = panel && panel.querySelector('[data-a=addtext]'); if (b) b.classList.toggle('on', placing);
    panelTip(placing ? 'Click anywhere on the page to put a new text box there (Esc cancels).' : TIP);
  }
  function placeText(cx, cy) {
    startPlacing(false);
    const c = canvas.getBoundingClientRect(), s = scale(), w = 300;
    const x = Math.round((cx - c.left) / s), y = Math.round((cy - c.top) / s);
    const id = 'NT:' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const v = { x, y, w, h: 30, html: '<p><br></p>' };
    const d = makeNewText(id, v);
    commit(d, { ...v, html: txtOf(d).innerHTML }, null);
    relayout(); select(d); startText(d);
  }
  // ---- Move to page ----
  const sitePages = () => [...document.querySelectorAll('#toc li a[href$=".html"]')].map((a) => {
    const k = a.querySelector('.k'), idx = a.querySelector('.idx');
    const name = [...a.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').trim();
    return { key: k ? k.textContent.trim() : '', file: a.getAttribute('href'), name, where: idx ? idx.title : '' };
  }).filter((p) => p.key && p.key !== KEY && !['HOME', 'ABOUT', 'CONTACT'].includes(p.key));
  // 27 Nov: set where the selected button(s) go: a page of the site, a web address, or nowhere ("No link")
  function setLink(v) {
    const list = (sels.length ? sels.slice() : sel ? [sel] : []).filter(isBtn);
    if (!list.length) { panelTip('Click a button first (one of the boxed words), then choose where it should link to.'); return; }
    if (editing) endText();
    let href = v === '-' ? '' : v;
    if (v === 'url') {
      const old = list[0].querySelector('a.wbtn'); href = prompt('Web address for this button (for example https://…):', old && /^https?:/.test(old.getAttribute('href') || '') ? old.getAttribute('href') : 'https://');
      if (href === null) return; href = href.trim(); if (href === 'https://') return;
    }
    for (const e of list) {
      const prev = stateOf(e), w = e.querySelector('.wbtn'); if (!w) continue;
      const n = document.createElement(href ? 'a' : 'span'); n.className = 'wbtn'; n.innerHTML = w.innerHTML;
      if (href) { n.setAttribute('href', href); if (/^https?:/.test(href)) { n.target = '_blank'; n.rel = 'noopener'; } }
      w.replaceWith(n);
      commit(e, stateOf(e), prev);
    }
    panelTip(href ? `Linked ${list.length > 1 ? list.length + ' buttons' : 'the button'} to ${href}. Save to keep it.` : 'Link removed. Save to keep it.');
  }
  async function moveTo(dest) {
    const list = sels.length ? sels.slice() : sel ? [sel] : [];
    if (!list.length) { panelTip('Select the picture(s) or text box(es) to move first, then pick the page.'); return; }
    if (editing) endText();
    all = load();
    const there = (all[dest.key] = all[dest.key] || {}), placed = [], steps = [], t = Date.now();
    const gmap = {};
    const top = Math.min(...list.map((e) => stateOf(e).y)), dy = 40 - top;   // they arrive at the top of the other page, arranged as they were
    for (const e of list) {
      const st = stateOf(e), o = orig.get(e.dataset.eid), id = 'MV:' + t.toString(36) + Math.random().toString(36).slice(2, 6);
      const base = { x: st.x, y: st.y + dy, w: st.w, h: st.h, z: st.z, t };
      if (st.g) base.g = gmap[st.g] || (gmap[st.g] = 'g' + t.toString(36) + Math.random().toString(36).slice(2, 4));   // groups stay together
      if (isText(e)) there[id] = { ...base, new: 'text', html: st.html };
      else if (isBtn(e)) there[id] = { ...base, new: 'button', html: st.html };
      else if (o.isNew && !o.moved) {   // a picture dropped in earlier and not yet built in: take its file along
        const m = await mediaGet(e.dataset.eid); if (!m) continue;
        await mediaPut(id, m); there[id] = { ...base, new: true, name: o.name, pw: o.pw, ph: o.ph, ...(st.fit ? { fit: st.fit } : {}) };
      } else {
        const img = e.querySelector('img');
        there[id] = { ...base, new: 'moved', src: o.moved ? o.src : img.getAttribute('src'), imgStyle: st.fit === 'cover' ? COVER : (o.imgStyle || img.getAttribute('style') || COVER), from: KEY + ':' + e.dataset.eid };
      }
      placed.push([dest.key, id]);
      steps.push([e, { ...st, hide: true }, st]);
    }
    if (!placed.length) return;
    save(all);
    select(null);
    steps.forEach(([e, v]) => apply(e, v));
    commitMany(steps);
    undo[undo.length - 1].moved = placed;   // Cmd+Z here also takes them off the other page
    relayout(); place();
    panelTip(`Moved ${placed.length === 1 ? 'it' : placed.length + ' items'} to the top of ${dest.name}. Open that page and turn on Edit to drag ${placed.length === 1 ? 'it' : 'them'} into place, then Save. Cmd+Z here takes ${placed.length === 1 ? 'it' : 'them'} back.`);
    const go = panel && panel.querySelector('.e-go'); if (go) { go.href = dest.file + '#edit'; go.textContent = 'Go to ' + dest.name + ' →'; go.hidden = false; }
  }
  const onCopyEv = (e) => onCopy(e, false), onCutEv = (e) => onCopy(e, true);

  function onKey(ev) {
    if (!on) return;
    if (editing) { if (ev.key === 'Escape') { ev.preventDefault(); endText(); } return; }
    if (placing && ev.key === 'Escape') { ev.preventDefault(); startPlacing(false); return; }
    if ((ev.metaKey || ev.ctrlKey) && ev.code === 'KeyZ') { ev.preventDefault(); (ev.altKey || ev.shiftKey) ? doRedo() : doUndo(); return; }   // Cmd+Z undo; Option+Cmd+Z (or Shift+Cmd+Z) redo
    if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === 'g') { ev.preventDefault(); ev.shiftKey ? ungroupSel() : groupSel(); return; }
    if ((ev.metaKey || ev.ctrlKey) && sel && (ev.code === 'BracketRight' || ev.code === 'BracketLeft')) {
      ev.preventDefault(); const up = ev.code === 'BracketRight';
      layer(ev.shiftKey ? (up ? 'front' : 'back') : (up ? 'forward' : 'backward')); return;
    }
    if (ev.key === 'Escape') { select(null); return; }
    if (sel && (ev.key === 'Delete' || ev.key === 'Backspace') && !/input|textarea|select/i.test(ev.target.tagName)) {
      ev.preventDefault();
      const list = sels.slice();
      select(null);
      commitMany(list.map((e) => { const st = stateOf(e), v = { ...st, hide: true }; apply(e, v); return [e, v, st]; }));
      relayout(); return;
    }
    if (!sel || !/^Arrow/.test(ev.key) || /input|textarea|select/i.test(ev.target.tagName)) return;
    ev.preventDefault();
    const d = ev.shiftKey ? 10 : 1, ddx = ev.key === 'ArrowLeft' ? -d : ev.key === 'ArrowRight' ? d : 0, ddy = ev.key === 'ArrowUp' ? -d : ev.key === 'ArrowDown' ? d : 0;
    commitMany(sels.map((e) => { const st = stateOf(e), v = { ...st, x: st.x + ddx, y: st.y + ddy }; apply(e, v); return [e, v, st]; }));
    relayout(); place();
  }
  // put an item into a given state, and store (or forget) that state as an edit
  function restoreTo(id, v) {
    const e = byId.get(id), o = orig.get(id); if (!e || !o) return;
    apply(e, v);
    const r = entry(e, v);
    if (same({ ...r, html: r.html !== undefined ? r.html : o.html }, o)) { if (all[KEY]) delete all[KEY][id]; } else page()[id] = r;
  }
  function afterStep() {
    if (sel) { const k = sel; select(null); select(k); }
    if (all[KEY] && !Object.keys(all[KEY]).length) delete all[KEY];
    save(all); relayout(); place(); label();
  }
  function doUndo() {   // Cmd+Z: step back one change (remembering it, so Option+Cmd+Z can bring it back)
    const u = undo.pop(); if (!u) return panelTip('Nothing to undo.');
    if (u.moved) { all = load(); u.moved.forEach(([pg, id]) => { if (all[pg]) { delete all[pg][id]; if (!Object.keys(all[pg]).length) delete all[pg]; } }); save(all); }   // a Move to page: take back the copies there
    const back = [];
    for (const step of (u.many || [u])) {
      const e = byId.get(step.id), o = orig.get(step.id); if (!e || !o) continue;
      back.push({ id: step.id, prev: stateOf(e) });
      restoreTo(step.id, step.prev || (o.isNew ? { ...cur(e), hide: true } : { ...o, g: o.g }));
    }
    redo.push({ many: back });
    afterStep(); panelTip('Undone. Option+Cmd+Z redoes it.');
  }
  function doRedo() {   // Option+Cmd+Z: bring back the change last undone
    const r = redo.pop(); if (!r) return panelTip('Nothing to redo.');
    const back = [];
    for (const step of r.many) {
      const e = byId.get(step.id); if (!e) continue;
      back.push({ id: step.id, prev: stateOf(e) });
      restoreTo(step.id, step.prev);
    }
    undo.push({ many: back });
    afterStep(); panelTip('Redone. Cmd+Z undoes it again.');
  }
  function resetPage() {
    if (!all[KEY]) return;
    for (const [id, v] of Object.entries(all[KEY])) {
      const e = byId.get(id), o = orig.get(id);
      if (e && o && o.isNew) { e.remove(); byId.delete(id); els.splice(els.indexOf(e), 1); orig.delete(id); mediaDel(id); }
      else if (e) apply(e, o);
    }
    if (sel && !sel.isConnected) sel = null;
    delete all[KEY]; save(all); undo.length = 0; redo.length = 0; relayout(); place(); label();
  }
  async function download() {
    all = load();
    const pages = JSON.parse(JSON.stringify(all)), marks = { ...marksOf(all), [SCR]: screens() };
    for (const p of Object.values(pages)) for (const [id, v] of Object.entries(p)) {
      if (!v.new || v.hide) continue;
      const m = await mediaGet(id);
      if (m) { if (m.pdf) v.pdf = m.pdf; else v.data = m.data; }
    }
    const data = { saved: new Date().toISOString(), note: 'TetraWave page edits: page key -> element id -> x, y, w, h on the 980px page', pages, screens: screens() };
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' }));
    a.download = 'tetrawave-edits.json'; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    keepSaved(marks); badge();
    const done = 'Saved tetrawave-edits.json to your Downloads. Tell Claude to build it in.';
    if (panel) panel.querySelector('.e-tip').textContent = done;
    if (tray) tray.querySelector('.tr-foot').textContent = done;
  }
  const blockClick = (ev) => { if (on && ev.target.closest('.canvas') && !ev.target.closest('.sl-prev,.sl-next')) { ev.preventDefault(); if (!(editing && inEdit(ev.target))) ev.stopPropagation(); } };
  const onDbl = (ev) => {
    if (!on || innerWidth < 700) return;
    const e = ev.target.closest('.canvas > .el[data-text][data-eid], .canvas > .el.el-B[data-eid]');
    if (e && byId.has(e.dataset.eid)) { ev.preventDefault(); startText(e); return; }
    const t = TITLES.find((x) => x.contains(ev.target));
    if (t) { ev.preventDefault(); startText(t); }
  };
  // (6 Dec) in Edit mode a click on a header line's link does not leave the page, so it can be double-clicked to edit
  document.addEventListener('click', (ev) => { if (on && ev.target.closest && ev.target.closest('[data-hd] a')) ev.preventDefault(); }, true);
  const TIP = 'Drag to move · corners resize (Shift = free shape) · sides re-proportion · arrows nudge · Alt = no snap · double-click text, a button or the page title to edit it · Shift-click or drag a box to select several, Cmd+G groups · drop pictures or PDFs to add them · Delete removes';


  // ---- text editing ----
  const FONTS = [['', 'Font…'], ['var(--display)', 'Cinzel (titles)'], ['var(--body)', 'Source Sans 3 (body)'],
    ['Georgia, serif', 'Georgia'], ['"Times New Roman", Times, serif', 'Times New Roman'], ['Palatino, "Palatino Linotype", serif', 'Palatino'],
    ['"Helvetica Neue", Helvetica, Arial, sans-serif', 'Helvetica / Arial'], ['"Courier New", Courier, monospace', 'Courier']];
  const SWATCH = [['#f5ca97', 'gold'], ['#f9e2ba', 'pale gold'], ['#dcdcdc', 'body text'], ['#ffffff', 'white'], ['#8f8b98', 'grey'], ['#d2d2d2', 'light grey']];
  const BLOCK = 'p,h1,h2,h3,h4,h5,h6,li,div.txt > div';
  let editing = null, bar = null, saved = null, before = null;
  const txtOf = (e) => isTitle(e) ? e : e.querySelector('.txt') || e.querySelector('.wbtn');   // a button's words are typed in its .wbtn
  const inEdit = (n) => editing && n && txtOf(editing).contains(n.nodeType === 1 ? n : n.parentNode);
  document.addEventListener('selectionchange', () => {
    const sl = getSelection();
    if (editing && sl.rangeCount && inEdit(sl.getRangeAt(0).commonAncestorContainer)) { saved = sl.getRangeAt(0).cloneRange(); syncBar(); }
  });
  const restore = () => { if (!saved) return null; const sl = getSelection(); sl.removeAllRanges(); sl.addRange(saved); return saved; };
  function blocksIn(r) {   // the paragraphs the range touches (or the one holding the cursor)
    const root = txtOf(editing), all = [...root.querySelectorAll(BLOCK)].filter((b) => !b.querySelector(BLOCK));
    const hit = all.filter((b) => r.intersectsNode(b));
    if (hit.length) return hit;
    const n = r.startContainer.nodeType === 1 ? r.startContainer : r.startContainer.parentNode;
    return [n.closest(BLOCK) || root];
  }
  function styleText(prop, val) {
    const r = restore(); if (!r) return;
    const blocks = blocksIn(r), whole = r.collapsed || blocks.length > 1;
    if (whole) {   // no words selected, or several paragraphs: style the paragraph(s) themselves
      for (const b of blocks) { b.style[prop] = val; b.querySelectorAll('[style]').forEach((d) => { d.style[prop] = ''; if (!d.getAttribute('style')) d.removeAttribute('style'); }); }
    } else {
      // the selection is exactly an existing styled run: restyle it instead of nesting another one
      let n = r.commonAncestorContainer; if (n.nodeType !== 1) n = n.parentNode;
      const txt = r.toString(), root = txtOf(editing);
      let run = null;
      while (n && n !== root && /^(SPAN|B|I|U|STRONG|EM|FONT)$/.test(n.tagName) && n.textContent === txt) { if (n.tagName === 'SPAN') run = n; n = n.parentNode; }
      if (run) {
        run.style[prop] = val;
        run.querySelectorAll('[style]').forEach((d) => { d.style[prop] = ''; if (!d.getAttribute('style')) d.removeAttribute('style'); });
        changed(); return;
      }
      const span = document.createElement('span'); span.style[prop] = val;
      span.appendChild(r.extractContents());
      span.querySelectorAll('[style]').forEach((d) => { d.style[prop] = ''; if (!d.getAttribute('style')) d.removeAttribute('style'); });
      r.insertNode(span);
      const nr = document.createRange(); nr.selectNodeContents(span); saved = nr; restore();
    }
    changed();
  }
  function cmd(c) { restore(); document.execCommand(c, false, null); changed(); }
  function alignText(v) {   // left / justified text wraps normally out to the box edge (headings otherwise balance their lines)
    const r = restore(); if (!r) return;
    for (const b of blocksIn(r)) { b.style.textAlign = v; if (v === 'left' || v === 'justify') b.style.textWrap = 'wrap'; else b.style.removeProperty('text-wrap'); }
    changed();
  }
  // Typing: browsers put "non-breaking" spaces into editable text, which glue words together so they jump to the
  // next line in pairs. Turn them back into ordinary spaces (except the one just typed, which the browser needs
  // while the cursor sits after it), and let long paragraphs wrap normally rather than balancing their lines.
  function tidyTyping() {
    if (!editing) return;
    const root = txtOf(editing), sl = getSelection(), at = sl.rangeCount ? sl.getRangeAt(0) : null;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      const d = n.data;
      for (let i = d.indexOf('\u00a0'); i !== -1; i = d.indexOf('\u00a0', i + 1)) {
        if (at && at.startContainer === n && at.startOffset === i + 1) continue;          // the space just typed
        if (i > 0 && i < d.length - 1 && /\S/.test(d[i - 1]) && /\S/.test(d[i + 1])) n.replaceData(i, 1, ' ');
      }
    }
    for (const b of root.querySelectorAll(BLOCK)) if (b.textContent.length > 120 && !b.style.textWrap) b.style.textWrap = 'wrap';
  }
  // "Even" (26 Nov): make a whole text box evenly spaced. Blank spacer lines are removed; every paragraph gets the same
  // line spacing (EVEN_LH, measured from its own largest words, so a paragraph that was a heading underneath doesn't
  // get taller lines) and the same gap after it (EVEN_GAP); line spacing or margins set on words inside are cleared.
  const EVEN_LH = '1.4', EVEN_GAP = '14px';
  function evenText() {
    if (!editing) return;
    const root = txtOf(editing);
    const leaves = () => [...root.querySelectorAll(BLOCK)].filter((b) => !b.querySelector(BLOCK));
    for (const b of leaves()) if (!b.textContent.replace(/[\s\u00a0\u200b]/g, '') && !b.querySelector('img,svg,video,iframe')) b.remove();
    const list = leaves();
    list.forEach((b, i) => {
      b.querySelectorAll('br').forEach((br) => {   // a line break with nothing after it only adds an empty line
        const r = document.createRange(); r.setStartAfter(br); r.setEnd(b, b.childNodes.length);
        if (!r.toString().replace(/[\s\u00a0\u200b]/g, '')) br.remove();
      });
      let big = 0; const w = document.createTreeWalker(b, NodeFilter.SHOW_TEXT);
      for (let n = w.nextNode(); n; n = w.nextNode()) if (n.data.replace(/[\s\u00a0\u200b]/g, '')) big = Math.max(big, parseFloat(getComputedStyle(n.parentNode).fontSize) || 0);
      b.querySelectorAll('[style]').forEach((d) => { ['lineHeight', 'margin', 'marginTop', 'marginBottom', 'paddingTop', 'paddingBottom'].forEach((k) => { d.style[k] = ''; }); if (!d.getAttribute('style')) d.removeAttribute('style'); });
      if (big) b.style.fontSize = big + 'px';
      b.style.lineHeight = EVEN_LH; b.style.margin = '0'; b.style.marginBottom = i < list.length - 1 ? EVEN_GAP : '0';
    });
    changed();
  }
  function clearText() {
    const r = restore(); if (!r) return;
    for (const b of blocksIn(r)) {
      b.querySelectorAll('span,font,b,i,u,strong,em').forEach((d) => { if (d.closest('a') === d) return; d.replaceWith(...d.childNodes); });
      const keep = b.style.textAlign; b.removeAttribute('style'); if (keep) b.style.textAlign = keep;
    }
    changed();
  }
  const changed = () => { relayout(); place(); syncBar(); };
  const rgbHex = (c) => { const m = c.match(/\d+(\.\d+)?/g); return m ? '#' + m.slice(0, 3).map((n) => (+n).toString(16).padStart(2, '0')).join('') : '#dcdcdc'; };
  const LH_LIST = [0.7, 0.8, 0.85, 0.9, 0.95, 1, 1.15, 1.3, 1.4, 1.45, 1.6, 1.8, 2];
  function syncBar() {   // show the size / colour / font at the cursor
    if (!bar || !saved) return;
    let n = saved.startContainer; if (n.nodeType !== 1) n = n.parentNode;
    const cs = getComputedStyle(n);
    const sz = bar.querySelector('[data-k=size]'); if (document.activeElement !== sz) sz.value = Math.round(parseFloat(cs.fontSize) * 10) / 10;
    const col = bar.querySelector('[data-k=color]'); if (document.activeElement !== col) col.value = rgbHex(cs.color);
    // 27 Nov: the Lines menu shows the line spacing of the selected paragraph(s): a tick beside the value when they all
    // share one; "Lines: mixed" when they differ
    const lh = bar.querySelector('[data-k=lh]');
    if (document.activeElement !== lh) {
      const vals = [...new Set((editing && saved ? blocksIn(saved) : []).map((b) => { const cs = getComputedStyle(b), l = parseFloat(cs.lineHeight), f = parseFloat(cs.fontSize); return isNaN(l) || !f ? 'normal' : Math.round(l / f * 100) / 100; }))];
      const one = vals.length === 1 && vals[0] !== 'normal' ? vals[0] : null;
      const list = LH_LIST.slice(); if (one !== null && !list.some((x) => Math.abs(x - one) < 0.011)) list.push(one);
      list.sort((a, b) => a - b);
      const pick = one === null ? null : list.find((x) => Math.abs(x - one) < 0.011);
      lh.innerHTML = `<option value="">${vals.length > 1 ? 'Lines: mixed' : 'Lines…'}</option>` + list.map((x) => `<option value="${x}">${x === pick ? '✓ ' : ''}${x}</option>`).join('');
      lh.value = pick === null ? '' : String(pick);
    }
    const pgs = bar.querySelector('[data-k=pg]'); if (document.activeElement !== pgs) pgs.value = '';
    const fam = cs.fontFamily.toLowerCase(), f = bar.querySelector('[data-k=font]');
    if (document.activeElement !== f) f.value = fam.includes('cinzel') ? 'var(--display)' : fam.includes('source sans') ? 'var(--body)' : '';
  }
  function makeBar() {
    bar = document.createElement('div'); bar.id = 'tw-tbar';
    bar.innerHTML = `<select data-k="font" title="Font">${FONTS.map(([v, t]) => `<option value='${v}'>${t}</option>`).join('')}</select>
      <span class="tb-g"><button data-c="smaller" title="Smaller">A−</button><input data-k="size" type="number" step="0.5" min="6" max="200" title="Size (px)"><button data-c="bigger" title="Larger">A+</button></span>
      <span class="tb-g"><input data-k="color" type="color" title="Colour">${SWATCH.map(([c, t]) => `<button class="sw" data-sw="${c}" title="${t}" style="background:${c}"></button>`).join('')}</span>
      <span class="tb-g"><button data-c="bold" title="Bold"><b>B</b></button><button data-c="italic" title="Italic"><i>I</i></button><button data-c="underline" title="Underline"><u>U</u></button></span>
      <span class="tb-g"><button data-al="left" title="Align left">⟸</button><button data-al="center" title="Centre">≡</button><button data-al="right" title="Align right">⟹</button><button data-al="justify" title="Justify">☰</button></span>
      <select data-k="lh" title="Line spacing: space between the lines of a paragraph (a tick shows the spacing of the selected lines)"><option value="">Lines…</option>${LH_LIST.map((v) => `<option>${v}</option>`).join('')}</select>
      <select data-k="pg" title="Paragraph gap: space after each paragraph"><option value="">Para gap…</option>${[['0', 'none'], ['.15em', 'tiny'], ['.35em', 'small'], ['.7em', 'normal'], ['1.1em', 'large']].map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select>
      <button data-c="even" title="Even spacing: the same line spacing and the same gap after every paragraph in this whole text box, with blank spacer lines removed">Even</button><button data-c="clear" title="Remove formatting from the selection">Clear</button><button data-c="done" class="tb-done">Done</button>`;
    document.body.appendChild(bar);
    bar.addEventListener('mousedown', (e) => { if (!e.target.closest('select,input')) e.preventDefault(); });   // keep the text selection
    bar.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.sw) return styleText('color', b.dataset.sw);
      if (b.dataset.al) return alignText(b.dataset.al);
      const c = b.dataset.c, sz = bar.querySelector('[data-k=size]');
      if (c === 'bigger' || c === 'smaller') { const v = Math.max(6, (+sz.value || 16) + (c === 'bigger' ? 1 : -1)); sz.value = v; return styleText('fontSize', v + 'px'); }
      if (c === 'even') return evenText();
      if (c === 'clear') return clearText();
      if (c === 'done') return endText();
      cmd(c);
    });
    bar.querySelector('[data-k=font]').addEventListener('change', (e) => { if (e.target.value) styleText('fontFamily', e.target.value); });
    bar.querySelector('[data-k=size]').addEventListener('change', (e) => { if (+e.target.value) styleText('fontSize', +e.target.value + 'px'); });
    bar.querySelector('[data-k=color]').addEventListener('input', (e) => styleText('color', e.target.value));
    bar.querySelector('[data-k=lh]').addEventListener('change', (e) => {   // set on the paragraph; nothing inside it overrides it
      if (!e.target.value) return; const r = restore(); if (!r) return;
      for (const b of blocksIn(r)) { b.style.lineHeight = e.target.value; b.querySelectorAll('[style]').forEach((d) => { d.style.lineHeight = ''; if (!d.getAttribute('style')) d.removeAttribute('style'); }); }
      changed();
      e.target.blur(); syncBar();
    });
    bar.querySelector('[data-k=pg]').addEventListener('change', (e) => {
      if (e.target.value === '') return; const r = restore(); if (!r) return;
      for (const b of blocksIn(r)) b.style.marginBottom = e.target.value;
      changed();
    });
  }
  function startText(e) {
    if (editing === e) return;
    endText();
    editing = e; select(isTitle(e) ? null : e);
    before = stateOf(e);
    const t = txtOf(e);
    t.contentEditable = 'true'; t.spellcheck = true; e.classList.add('tw-typing'); if (box) box.classList.add('typing');
    t.addEventListener('input', tidyTyping);
    t.focus();
    if (!bar) makeBar();
    bar.style.display = '';
    const sl = getSelection(); if (sl.rangeCount && inEdit(sl.getRangeAt(0).commonAncestorContainer)) saved = sl.getRangeAt(0).cloneRange();
    syncBar();
    panel.querySelector('.e-tip').textContent = 'Typing in a text box. Select words to style them, or put the cursor in a paragraph. Click outside or press Esc to finish.';
  }
  function endText() {
    if (!editing) return;
    const e = editing, t = txtOf(e);
    getSelection().removeAllRanges(); tidyTyping();   // last tidy, with no cursor to protect
    t.removeEventListener('input', tidyTyping);
    t.removeAttribute('contenteditable'); t.removeAttribute('spellcheck'); e.classList.remove('tw-typing'); if (box) box.classList.remove('typing');
    t.querySelectorAll('span[style=""]').forEach((d) => d.replaceWith(...d.childNodes));   // tidy wrappers left empty by restyling
    editing = null; saved = null;
    if (bar) bar.style.display = 'none';
    const v = stateOf(e);
    if (orig.get(e.dataset.eid).isNew && !t.textContent.trim() && !t.querySelector('img')) { v.hide = true; apply(e, v); select(null); }   // a new box left empty goes away
    if (v.html !== before.html || v.hide) commit(e, v, before);
    relayout(); place(); label();
    if (panel) panel.querySelector('.e-tip').textContent = TIP;
  }

  function open() {
    if (on || !canvas) { if (!canvas) alert('This page has no movable layout.'); return; }
    on = true; editOn = true;
    if (!document.getElementById('tw-edit-css')) { const st = document.createElement('style'); st.id = 'tw-edit-css'; st.textContent = css; document.head.appendChild(st); }
    document.body.classList.add('tw-editing');
    box = document.createElement('div'); box.id = 'tw-sel';
    box.innerHTML = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'].map((h) => `<i data-h="${h}"></i>`).join('');
    canvas.appendChild(box);
    panel = document.createElement('div'); panel.id = 'tw-edit';
    panel.innerHTML = `<b>EDIT</b> · ${KEY}<div class="e-sel"></div>
      <p class="e-tip">${TIP}</p>
      <div class="e-row"><button type="button" data-a="snap" title="Snapping to the page centre and to other items' edges (hold Option while dragging to skip it once)">${snapLabel()}</button><button type="button" data-a="addtext" title="Add text: click anywhere on the page to put a new text box there">Add text</button><button type="button" data-a="several" title="While on, each click adds or removes an item (same as Shift-click)">Select several</button><button type="button" data-a="group" title="Group the selected items (Cmd+G)">Group</button><button type="button" data-a="ungroup" title="Ungroup (Cmd+Shift+G)">Ungroup</button>
      <button type="button" data-a="front" title="Bring to front, in front of everything (Cmd+Shift+])">To front</button><button type="button" data-a="back" title="Send to back, behind everything (Cmd+Shift+[)">To back</button><button type="button" data-a="forward" title="Forward one step, past the next overlapping item (Cmd+])">Forward</button><button type="button" data-a="backward" title="Back one step, behind the next overlapping item (Cmd+[)">Backward</button>
      <button type="button" data-a="copy" title="Copy the selected button or text box (Cmd+C)">Copy</button><button type="button" data-a="paste" title="Paste a copy of it (Cmd+V), here or on another page">Paste</button><button type="button" data-a="undo" title="Undo the last change (Cmd+Z)">Undo</button><button type="button" data-a="redo" title="Redo the change last undone (Option+Cmd+Z)">Redo</button><button type="button" data-a="reset">Reset page</button>
      <button type="button" data-a="save">Save</button><button type="button" data-a="close">Done</button></div>
      <div class="e-row e-move"><select data-link title="Link the selected button(s) to a page or a web address"><option value="">Button link…</option><option value="-">No link</option><option value="url">Web address…</option>${sitePages().concat([{ file: 'index.html', name: 'Home', where: '' }]).map((p) => `<option value="${p.file}">${p.where ? p.where.replace(/Part (IV|I{1,3}), Section /, (_, r) => 'P' + ({ I: 1, II: 2, III: 3, IV: 4 })[r] + ' S') + ' · ' : ''}${p.name.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</option>`).join('')}</select><select data-move title="Move the selected picture(s) or text box(es) to another page"><option value="">Move to page…</option>${sitePages().map((p, i) => `<option value="${i}">${p.where ? p.where.replace(/Part (IV|I{1,3}), Section /, (_, r) => 'P' + ({ I: 1, II: 2, III: 3, IV: 4 })[r] + ' S') + ' · ' : ''}${p.name.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</option>`).join('')}</select><a class="e-go" hidden></a></div>`;
    document.body.appendChild(panel);
    panel.querySelector('[data-a=snap]').classList.toggle('off', !snapOn);
    const ls = panel.querySelector('[data-link]');
    ls.addEventListener('change', () => { const v = ls.value; ls.value = ''; if (v) setLink(v); });
    const ms = panel.querySelector('[data-move]');
    ms.addEventListener('change', () => { const pg = sitePages()[+ms.value]; ms.value = ''; if (pg) moveTo(pg); });
    panel.addEventListener('click', (e) => {
      const a = e.target.closest('button'); if (!a) return;
      ({ snap: () => { snapOn = !snapOn; try { localStorage.setItem('tw-snap', snapOn ? 'on' : 'off'); } catch (err) { /* storage unavailable */ } a.textContent = snapLabel(); a.classList.toggle('off', !snapOn); panelTip(snapOn ? 'Snapping is on: items line up with the page centre and other items. Hold Option while dragging to skip it once.' : 'Snapping is off: items move freely, to the half pixel. Arrow keys nudge 1px (Shift 10px).'); }, addtext: () => startPlacing(), several: () => { several = !several; a.classList.toggle('on', several); a.textContent = several ? 'Select several: ON' : 'Select several'; panelTip(several ? 'Click items to add or remove them from the selection. Click the button again to finish.' : TIP); }, group: groupSel, ungroup: ungroupSel, front: () => layer('front'), back: () => layer('back'), forward: () => layer('forward'), backward: () => layer('backward'), copy: copyBtn, paste: pasteBtn, undo: doUndo, redo: doRedo, reset: resetPage, save: download, close: hide })[a.dataset.a]();
    });
    if (innerWidth < 700) panel.querySelector('.e-tip').textContent = 'Widen the window to edit (the page stacks on phones).';
    addEventListener('pointerdown', onDown, true); addEventListener('keydown', onKey); addEventListener('click', blockClick, true); addEventListener('dblclick', onDbl, true);
    addEventListener('resize', place); addEventListener('scroll', place, { passive: true });
    document.addEventListener('copy', onCopyEv); document.addEventListener('cut', onCutEv); document.addEventListener('paste', onPaste);
    select(null);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { relayout(); }); else relayout();   // fix any hidden push now
  }
  function hide() {
    if (!on) return;
    endText(); if (bar) { bar.remove(); bar = null; }
    several = false; placing = false; document.body.classList.remove('tw-placing');
    if (sel) sel.classList.remove('tw-selected');
    on = false; editOn = false; sel = null; clearGuides();
    document.body.classList.remove('tw-editing');
    box && box.remove(); panel && panel.remove(); box = panel = null;
    removeEventListener('pointerdown', onDown, true); removeEventListener('keydown', onKey); removeEventListener('click', blockClick, true); removeEventListener('dblclick', onDbl, true);
    document.removeEventListener('copy', onCopyEv); document.removeEventListener('cut', onCutEv); document.removeEventListener('paste', onPaste);
    removeEventListener('resize', place); removeEventListener('scroll', place);
    if (location.hash === '#edit') history.replaceState(null, '', location.pathname + location.search);
    if (unsaved()) download().then(() => toast('Your edits were saved to Downloads. Tell Claude to publish them when you are ready.'));   // 26 Dec: turning Edit off saves by itself
  }
  const hasFiles = (e) => e.dataTransfer && [...e.dataTransfer.types].includes('Files');
  let dropHint = null;
  const toolsOn = () => typeof window.twTools !== 'function' || window.twTools();
  const hasTray = (e) => e.dataTransfer && [...e.dataTransfer.types].includes(TRAY_TYPE);
  addEventListener('dragover', (e) => {
    if (canvas && hasTray(e) && innerWidth >= 700) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; return; }
    if (!canvas || !hasFiles(e) || innerWidth < 700 || !toolsOn()) return;
    e.preventDefault(); e.dataTransfer.dropEffect = 'copy';
    if (!dropHint) { dropHint = document.createElement('div'); dropHint.id = 'tw-drop'; dropHint.textContent = 'Drop to add to this page'; document.body.appendChild(dropHint); }
  });
  const unhint = () => { if (dropHint) { dropHint.remove(); dropHint = null; } };
  addEventListener('dragleave', (e) => { if (!e.relatedTarget) unhint(); });
  addEventListener('drop', (e) => {
    if (canvas && hasTray(e) && innerWidth >= 700) { e.preventDefault(); placeFromTray(e.dataTransfer.getData(TRAY_TYPE), e.clientX, e.clientY); return; }
    if (!canvas || !hasFiles(e) || innerWidth < 700 || !toolsOn()) return;
    e.preventDefault(); unhint();
    if (!on) open();
    addFiles(e.dataTransfer.files, e.clientX, e.clientY);
  });
  document.addEventListener('click', (e) => {
    const u = e.target.closest('[data-upload-toggle]');
    if (u) { e.preventDefault(); tray ? trayClose() : trayOpen(); return; }
    const at = e.target.closest('[data-text-add]');
    if (at) { e.preventDefault(); if (!on) open(); startPlacing(true); return; }
    const t = e.target.closest('[data-edit-toggle]');
    if (t) { e.preventDefault(); on ? hide() : open(); }
  });
  if (location.hash === '#edit') open();
  if (location.hash === '#text') { open(); startPlacing(true); history.replaceState(null, '', location.pathname + location.search); }
  if (location.hash === '#upload') trayOpen();
  addEventListener('hashchange', () => { if (location.hash === '#upload') trayOpen(); });
})();
