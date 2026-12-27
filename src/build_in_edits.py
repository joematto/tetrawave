"""Build a saved tetrawave-edits.json (from the in-page Edit tool) into the page files, so the live site matches
what Joe sees in his own browser.   (28 Nov 2026)

    python3 src/build_in_edits.py "<Downloads>/tetrawave-edits - <time>.json" [KEY ...]

Does what edit.js's apply() does in the browser, but in the html: position and size (left/top/width/height, data-y,
data-h, --ar), layer (z-index), group, edited words (.txt of a text box, the inside of a button, the page title),
crop (fit), removed items (deleted from the page). New items are written in: pictures dropped on a page are saved as
images/<KEY>/<KEY>-NN_<name>.<ext> (an identical file already on the site is reused), pasted text boxes, pasted
buttons, pictures moved from another page. Every entry built in is listed in <body data-edits-built="id@time">, so
the browser forgets it (only that edit: anything changed later is kept and applied on top).
"""
import base64, glob, hashlib, html as H, io, json, os, re, sys
from PIL import Image

SITE = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'staging')   # (26 Dec) the working copy of the site
COVER = 'left:0;top:0;width:100%;height:100%;object-fit:cover'
num = lambda v: ('%.2f' % v).rstrip('0').rstrip('.')

def tag_span(s, start):
    """(end of opening tag, end of element) for the element whose opening tag starts at s[start]."""
    name = re.match(r'<([a-zA-Z0-9]+)', s[start:]).group(1)
    i = s.index('>', start) + 1
    depth = 1; pat = re.compile(r'<(/?)%s\b[^>]*>' % name, re.I); j = i
    while depth:
        m = pat.search(s, j)
        if not m: raise ValueError('unclosed <%s> at %d' % (name, start))
        depth += -1 if m.group(1) else 1; j = m.end()
    return i, j

def find_eid(s, eid):
    for m in re.finditer(r'<[a-zA-Z0-9]+\b[^>]*\bdata-eid="([^"]*)"', s):
        if H.unescape(m.group(1)) == eid: return m.start()
    return -1

def style_set(tag, props):
    m = re.search(r'\sstyle="([^"]*)"', tag)
    cur = m.group(1) if m else ''
    parts = [p for p in cur.split(';') if p.strip()]
    d = {}; order = []
    for p in parts:
        k, _, v = p.partition(':'); k = k.strip(); d[k] = v.strip(); order.append(k)
    for k, v in props.items():
        if v is None: d.pop(k, None); order = [o for o in order if o != k]; continue
        if k not in d: order.append(k)
        d[k] = v
    st = ';'.join(f'{k}:{d[k]}' for k in order)
    if m: return tag[:m.start(1)] + st + tag[m.end(1):]
    return re.sub(r'(<[a-zA-Z0-9]+)', r'\1 style="%s"' % st, tag, count=1)

def attr_set(tag, name, val):
    m = re.search(r'\s%s(="[^"]*")?(?=[\s>])' % re.escape(name), tag)
    if val is None: return tag[:m.start()] + tag[m.end():] if m else tag
    new = ' %s="%s"' % (name, H.escape(str(val), quote=True))
    if m: return tag[:m.start()] + new + tag[m.end():]
    return re.sub(r'(<[a-zA-Z0-9]+\b[^>]*?\bdata-eid="[^"]*")', lambda mm: mm.group(1) + new, tag, count=1)

def geom(tag, v, text):
    props = {'left': num(v['x']) + 'px', 'top': num(v['y']) + 'px', 'width': num(v['w']) + 'px'}
    if not text:
        props['height'] = num(v['h']) + 'px'; props['--ar'] = num(v['w']) + '/' + num(max(1, v['h']))
    if v.get('z') is not None: props['z-index'] = str(int(v['z']))
    tag = style_set(tag, props)
    tag = attr_set(tag, 'data-y', num(v['y']))
    if v.get('h'): tag = attr_set(tag, 'data-h', num(v['h']))
    if 'g' in v: tag = attr_set(tag, 'data-group', v['g'] or None)
    return tag

def slug(name):
    s = re.sub(r'\.[A-Za-z0-9]+$', '', name or 'picture').lower()
    return (re.sub(r'[^a-z0-9]+', '-', s).strip('-')[:48]) or 'picture'

def save_picture(key, v, made):
    raw = base64.b64decode(v['data'].split(',', 1)[1]); h = hashlib.md5(raw).hexdigest()
    if h in made: return made[h]
    for f in glob.glob(os.path.join(SITE, 'images', '**', '*'), recursive=True):   # already on the site?
        if os.path.isfile(f) and os.path.getsize(f) == len(raw) and hashlib.md5(open(f, 'rb').read()).hexdigest() == h:
            made[h] = os.path.relpath(f, SITE); return made[h]
    im = Image.open(io.BytesIO(raw))
    d = os.path.join(SITE, 'images', key); os.makedirs(d, exist_ok=True)
    nums = [int(m.group(1)) for f in os.listdir(d) for m in [re.match(rf'{key}-(\d+)_', f)] if m]
    n = max(nums, default=0) + 1
    if im.format in ('JPEG', 'PNG') and len(raw) < 4_000_000:
        ext = 'png' if im.format == 'PNG' else 'jpg'; data = raw
    else:   # very large (or another format): a good JPEG, at most 2400 px
        im = im.convert('RGB'); im.thumbnail((2400, 2400), Image.LANCZOS); b = io.BytesIO(); im.save(b, 'JPEG', quality=90); data = b.getvalue(); ext = 'jpg'
    path = f'images/{key}/{key}-{n:02d}_{slug(v.get("name"))}.{ext}'
    open(os.path.join(SITE, path), 'wb').write(data); made[h] = path
    print('   new picture file:', path)
    return path

HEADER_EDITS = {}

def set_header_line(s, name, inner):
    """Replace the inside of the element marked data-hd="name" (StarGate Poems header lines)."""
    m = re.search(r'<[a-zA-Z0-9]+\b[^>]*\bdata-hd="%s"[^>]*>' % re.escape(name), s)
    if not m: return s, False
    a, b = tag_span(s, m.start())
    close = s.rindex('</', a, b)
    if s[a:close] == inner: return s, False
    return s[:a] + inner + s[close:], True

def build_page(path, key, items, made):
    s = open(path, encoding='utf-8').read(); orig = s
    built = {}; bm = re.search(r'\sdata-edits-built="([^"]*)"', s)
    if bm:
        for x in bm.group(1).split():
            i, _, t = x.partition('@'); built[i] = t
    late = re.search(r'<figure[^>]*\sdata-late="([^"]*)"[^>]*>', s)
    new_items = []; done = []
    for eid, v in sorted(items.items(), key=lambda kv: kv[1].get('t', 0)):
        if eid in built and (not built[eid] or v.get('t', 0) <= int(built[eid])): continue
        if eid == 'H1:title':
            m = re.search(r'<h1 class="page-title[^"]*"[^>]*>', s)
            if not m or 'html' not in v: continue
            a, b = tag_span(s, m.start())
            if s[a:b - 5] != v['html']:
                print('   title:', re.sub('<[^>]+>', '', s[a:b - 5])[:60], '->', re.sub('<[^>]+>', '', v['html'])[:60])
                s = s[:a] + v['html'] + s[b - 5:]
            done.append(eid); continue
        if eid.startswith('HD:'):   # (6 Dec) a StarGate Poems header line: this page now, every poems page in main()
            if 'html' not in v: continue
            s, ch = set_header_line(s, eid[3:], v['html'])
            if ch: print('   header line', eid[3:], '->', re.sub('<[^>]+>', '', v['html'])[:60])
            HEADER_EDITS[eid[3:]] = v['html']; done.append(eid); continue
        st = find_eid(s, eid)
        if st < 0:
            if v.get('hide') or not v.get('new'): 
                if v.get('hide'): done.append(eid)
                continue
            new_items.append((eid, v)); done.append(eid); continue
        a, b = tag_span(s, st)
        if v.get('hide'):
            e = b + (1 if s[b:b + 1] == '\n' else 0); s = s[:st] + s[e:]; done.append(eid); continue
        tag = s[st:a]; inner = s[a:b]; closing_len = len(re.search(r'</[a-zA-Z0-9]+>$', inner).group(0))
        body = inner[:-closing_len]; closing = inner[-closing_len:]
        text = 'data-text' in tag; btn = re.search(r'class="el el-B', tag) is not None
        tag2 = geom(tag, v, text)
        body2 = body
        if 'html' in v:
            if text:
                tm = re.search(r'<div class="txt[^"]*"[^>]*>', body)
                if tm:
                    ta, tb = tag_span(body, tm.start())
                    body2 = body[:ta] + v['html'] + body[tb - 6:]
            elif btn: body2 = v['html']
        if v.get('fit') == 'cover':
            body2 = re.sub(r'(<img\b[^>]*\sstyle=")[^"]*(")', lambda mm: mm.group(1) + COVER + mm.group(2), body2, count=1)
        if tag2 != tag or body2 != body:
            s = s[:st] + tag2 + body2 + closing + s[b:]; done.append(eid)
    # new items, each placed among the page's items in reading order (by height on the page)
    for eid, v in new_items:
        kind = v.get('new')
        if kind == 'text':
            el = f'<div class="el el-T" data-eid="{H.escape(eid)}" style="z-index:{int(v.get("z", 950))}" data-text><div class="txt">{v.get("html") or "<p></p>"}</div></div>'
            text = True
        elif kind == 'button':
            el = f'<div class="el el-B" data-eid="{H.escape(eid)}" style="z-index:{int(v.get("z", 950))}">{v.get("html") or ""}</div>'
            text = False
        else:
            if kind == 'moved': src, ist = v['src'], v.get('imgStyle') or COVER
            elif v.get('data'): src, ist = os.path.relpath(os.path.join(SITE, save_picture(key, v, made)), os.path.dirname(path)), COVER   # relative to the page (pages in stargate-poems/ get ../images/...)
            else: print('   (no picture data for', eid, '- skipped)'); done.remove(eid); continue
            alt = H.escape(slug(os.path.basename(src)).split('-', 1)[-1].replace('-', ' ') if kind == 'moved' else slug(v.get('name')).replace('-', ' '))
            lt = ''
            if late:
                lt = f' data-late="{late.group(1)}"'
            el = f'<figure class="el el-I" data-eid="{H.escape(eid)}" style="z-index:{int(v.get("z", 900))}" data-file="{src}"{lt}><img src="{src}" alt="{alt}" loading="lazy" decoding="async" style="{ist}"></figure>'
            if late:
                for k in ('--at', '--dur'):
                    mm = re.search(r'%s:\s*([^;"]+)' % k, late.group(0))
                    if mm: el = style_set(el, {k: mm.group(1)})
            text = False
        open_end = el.index('>') + 1
        el = geom(el[:open_end], v, text) + el[open_end:]
        cm = re.search(r'<div class="canvas"[^>]*>', s); ca, cb = tag_span(s, cm.start())
        ins = cb - 6
        for m in re.finditer(r'<(?:div|figure)\b[^>]*\bdata-y="([-\d.]+)"', s[ca:cb - 6]):
            if float(m.group(1)) > v['y']: ins = ca + m.start(); break
        s = s[:ins] + el + '\n' + s[ins:]
    if not done: return False
    for eid in done: built[eid] = str(items[eid].get('t', '')) if items[eid].get('t') else ''
    # (an id with a space in it cannot be listed; the browser drops that edit anyway once the page matches it)
    val = ' '.join(i + ('@' + t if t else '') for i, t in built.items() if not re.search(r'[\s@]', i))
    if bm: s = s[:bm.start()] + f' data-edits-built="{H.escape(val, quote=True)}"' + s[bm.end():]
    else: s = re.sub(r'(<body\b[^>]*?)>', lambda mm: mm.group(1) + f' data-edits-built="{H.escape(val, quote=True)}">', s, count=1)
    if s != orig: open(path, 'w', encoding='utf-8').write(s)
    print(f'{key} ({os.path.basename(path)}): built in {len(done)}')
    return True

def main(src, only=()):
    data = json.load(open(src)); pages = data['pages']
    keys = {}
    for f in glob.glob(os.path.join(SITE, '*.html')) + glob.glob(os.path.join(SITE, 'stargate-poems', '*.html')):   # (6 Dec: the StarGate Poems pages too)
        m = re.search(r'<body[^>]*\sdata-key="([^"]*)"', open(f, encoding='utf-8').read())
        if m: keys.setdefault(m.group(1), f)
    made = {}
    for key, items in pages.items():
        if only and key not in only: continue
        if key not in keys: print('no page for', key); continue
        build_page(keys[key], key, items, made)
    # 27 Dec: the Screen settings (how dark the page's background is), page key in small letters -> 0..1
    want = {k.lower() for k in only} if only else None
    for k, v in (data.get('screens') or {}).items():
        path = next((p for q, p in keys.items() if q.lower() == k), None)
        if not path or (want and k not in want): continue
        t = open(path, encoding='utf-8').read(); o = t
        tag = re.search(r'<html\b[^>]*>', t).group(0)
        t = t.replace(tag, style_set(tag, {'--screen': ('%g' % float(v))}), 1)
        if t != o: open(path, 'w', encoding='utf-8').write(t); print('screen', k, '%d%%' % round(float(v) * 100))
    # a header line edited on one StarGate Poems page goes onto all of them (and into the page builder's template)
    if HEADER_EDITS:
        n = 0
        for f in glob.glob(os.path.join(SITE, 'stargate-poems', '*.html')) + [os.path.join(SITE, 'the-stargate-poems.html')]:   # (27 Dec) + the poem index page (its conference line)
            t = open(f, encoding='utf-8').read(); o = t
            for name, inner in HEADER_EDITS.items(): t, _ = set_header_line(t, name, inner)
            if t != o: open(f, 'w', encoding='utf-8').write(t); n += 1
        print('StarGate Poems header lines', ', '.join(HEADER_EDITS), 'updated on', n, 'more pages')

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2:])
