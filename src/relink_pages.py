"""Keep the site's page order consistent (4 Dec 2026).

    python3 src/relink_pages.py [--move KEY --after KEY]

Optionally moves one page in the Contents (every page's copy) to just after another, then, from the Contents order:
renumbers every Part's sections, sets each page's "Part X · Section n" label, and points every page's Previous / Next
(top and bottom) at its neighbours. The first page of Part I keeps its Previous and the last page of Part IV its Next.
"""
import glob, json, os, re, sys, time
SITE = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'staging')   # (26 Dec) the working copy of the site
os.chdir(SITE)
PART_RE = re.compile(r'(<p class="toc-part-name">(Part ([IVX]+)) · [^<]*</p><ul>)(.*?)(</ul>)', re.S)
LI_RE = re.compile(r'<li><a href="([^"]+)"[^>]*><span class="k">([^<]+)</span><span class="idx" title="[^"]*">\d+</span>(.*?)</a></li>')

def move(t, key, after):   # (4 Dec: also across Parts) take KEY's line out of its Part and put it just after AFTER's line
    parts = list(PART_RE.finditer(t))
    mv = [x for m in parts for x in re.findall(r'<li>.*?</li>', m.group(4)) if f'<span class="k">{key}</span>' in x]
    if not mv or not any(f'<span class="k">{after}</span>' in m.group(4) for m in parts): return t
    out, last = [], 0
    for m in parts:
        lis = [x for x in re.findall(r'<li>.*?</li>', m.group(4)) if x not in mv]
        for j, x in enumerate(lis):
            if f'<span class="k">{after}</span>' in x: lis[j + 1:j + 1] = mv; break
        out.append(t[last:m.start(4)] + '\n' + '\n'.join(lis) + '\n'); last = m.end(4)
    return ''.join(out) + t[last:]

def renumber(t):
    def part(m):
        roman, n = m.group(3), [0]
        def li(k):
            n[0] += 1
            return f'<span class="idx" title="Part {roman}, Section {n[0]}">{n[0]}</span>'
        return m.group(1) + re.sub(r'<span class="idx" title="Part [IVX]+, Section \d+">\d+</span>', li, m.group(4)) + m.group(5)
    return PART_RE.sub(part, t)

def main(argv):
    files = sorted(glob.glob('*.html'))
    if '--move' in argv:
        key, after = argv[argv.index('--move') + 1], argv[argv.index('--after') + 1]
    else:
        key = after = None
    changed = set()
    for f in files:
        t = open(f, encoding='utf-8').read(); o = t
        if not PART_RE.search(t): continue
        if key: t = move(t, key, after)
        t = renumber(t)
        if t != o: open(f, 'w', encoding='utf-8').write(t); changed.add(f)
    # the order, from the home page's Contents
    order = []
    for m in PART_RE.finditer(open('index.html', encoding='utf-8').read()):
        for i, (href, k, name) in enumerate(LI_RE.findall(m.group(4)), 1):
            order.append((href, name, m.group(3), i))
    for j, (href, name, roman, sec) in enumerate(order):
        if not os.path.exists(href): continue
        t = open(href, encoding='utf-8').read(); o = t
        t = re.sub(r'<p class="addr">Part [IVX]+ · Section \d+</p>', f'<p class="addr">Part {roman} · Section {sec}</p>', t, count=1)
        if j > 0:
            ph, pn = order[j - 1][:2]
            t = re.sub(r'(<nav class="pager-top"[^>]*>(?:(?!</nav>).)*?)<a class="prev" href="[^"]*" title="[^"]*">Previous</a>', lambda m: m.group(1) + f'<a class="prev" href="{ph}" title="Previous: {pn}">Previous</a>', t, count=1)
            t = re.sub(r'(<nav class="pager">)<a class="prev" href="[^"]*"><small>Previous</small>.*?</a>', lambda m: m.group(1) + f'<a class="prev" href="{ph}"><small>Previous</small>{pn}</a>', t, count=1)
        if j < len(order) - 1:
            nh, nn = order[j + 1][:2]
            t = re.sub(r'<a class="next" href="[^"]*" title="[^"]*">Next</a>(</nav>)', lambda m: f'<a class="next" href="{nh}" title="Next: {nn}">Next</a>' + m.group(1), t, count=1)
            t = re.sub(r'<a class="next" href="[^"]*"><small>Next</small>.*?</a>(</nav>)', lambda m: f'<a class="next" href="{nh}"><small>Next</small>{nn}</a>' + m.group(1), t, count=1)
            t = re.sub(r'<a class="next next-plain" href="[^"]*" title="[^"]*">Next</a>', lambda m: f'<a class="next next-plain" href="{nh}" title="Next: {nn}">Next</a>', t, count=1)   # 12 Dec: a bottom Next that says only "Next" (P1 S1)
            t = re.sub(r'<a class="next next-label" href="[^"]*" title="[^"]*">', lambda m: f'<a class="next next-label" href="{nh}" title="Next: {nn}">', t, count=1)   # 13 Dec: a bottom Next with its own words (P1 S1: "The Debrief"): only the link follows the order
        if t != o: open(href, 'w', encoding='utf-8').write(t); changed.add(href + ' (links)')
    # 27 Dec: the Media Matrix (js/sortgrid.js: address, order) and the set-aside page's Contents follow too
    idx = open('index.html', encoding='utf-8').read()
    keys = [(k, m.group(3), i) for m in PART_RE.finditer(idx) for i, (h, k, n) in enumerate(LI_RE.findall(m.group(4)), 1)]
    g = 'js/sortgrid.js'; t = open(g, encoding='utf-8').read(); m = re.search(r'const DATA = (\[.*?\]);?\n', t); d = json.loads(m.group(1))
    addr = {k: (r, i) for k, r, i in keys}; rank = {k: j for j, (k, r, i) in enumerate(keys)}
    for e in d:
        if e['key'] in addr: r, i = addr[e['key']]; e['addr'] = f'Part {r} \u00b7 Sec {i}'; e['short'] = f'{r}\u00b7{i}'
    slots = [j for j, e in enumerate(d) if e['key'] in rank]; ordered = sorted((d[j] for j in slots), key=lambda e: rank[e['key']])
    for j, e in zip(slots, ordered): d[j] = e
    u = t[:m.start(1)] + json.dumps(d) + t[m.end(1):]
    if u != t:
        open(g, 'w', encoding='utf-8').write(u); changed.add(g)
        v = time.strftime('%Y%m%d%H%M%S')
        for f in glob.glob('*.html') + glob.glob('*/*.html'):
            t = open(f, encoding='utf-8').read(); w = re.sub(r'js/sortgrid\.js\?v=\d+', 'js/sortgrid.js?v=' + v, t)
            if w != t: open(f, 'w', encoding='utf-8').write(w)
    f = 'To Be Reassigned - Renamed/prelude.html'
    if os.path.exists(f):
        P = '<div class="toc-part"><p class="toc-part-name">Part I '
        t = open(f, encoding='utf-8').read(); i = idx.index(P); toc = re.sub(r'href="(?!\.\./)', 'href="../', idx[i:idx.index('</div></nav>', i)])
        a = t.index(P); w = t[:a] + toc + t[t.index('</div></nav>', a):]
        if w != t: open(f, 'w', encoding='utf-8').write(w)
    print('order:', ' > '.join(f'{r}.{s} {h}' for h, n, r, s in order))
    print('changed:', len(changed), sorted(x for x in changed if 'links' in x))

if __name__ == '__main__':
    main(sys.argv[1:])
