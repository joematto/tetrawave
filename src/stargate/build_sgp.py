"""Build The StarGate Poems companion site (stargate-poems/ inside the TetraWave site) from pages.json,
the layout captured from the published Wix site (joematto14.wixsite.com/stargate-poems-v3) at 1440px.

Every element keeps its Wix position on the 980px page (the same canvas system as TetraWave), so the
ToolBox (Edit, Text, Upload, Pic Index ...) works on these pages too. Pictures, background videos and
the sound are still served from Wix's media servers for now.
"""
import json, re, html, os, sys, time

SRC = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(SRC, 'out', 'stargate-poems')
VER = time.strftime('%Y%m%d%H%M%S')
P = json.load(open(os.path.join(SRC, 'pages.json')))
BASE = 'https://joematto14.wixsite.com/stargate-poems-v3'
E = html.escape

# Wix page slug -> (file, key, menu name)   (order = the poem list on the Wix home page)
ORDER = [('', 'index.html', 'SG-INDEX', 'Index'), ('about-me', 'about-me.html', 'SG-ABOUT', 'About Me'), ('contact-page', 'contact.html', 'SG-CONTACT', 'Contact')]
POEMS = [('surf-s-up', "Surf's Up"), ('star-coil', 'Star Coil'), ('star-gate', 'Star Gate 1'), ('yield-point', 'Yield Point'), ('on-line', 'On-Line'),
         ('river-runner', 'The Veil'), ('annunciation', 'Annunciation'), ('starbirth', 'Fusion'), ('jacobsladder', "Jacob's Ladder"), ('broadcast', 'Broadcast'),
         ('butterflystitch', 'Butterfly Stitch'), ('ripples', 'Ripples'), ('center', 'Center'), ('clippings', 'Clippings'), ('cellfire', 'Cell Fire'),
         ('phoenix', 'Phoenix'), ('lecorbusierslight', "LeCorbusier's Light"), ('holo-night', 'Holo-Night'), ('lace-of-consciousness', 'Lace of Consciousness'),
         ('passage', 'Transcendence'), ('just-a-thought', 'Just a Thought'), ('road-flight', 'Road Flight'), ('melacolia-redreamed', 'Melancholia Re-Dreamed'),
         ('lurking-ahead', 'Lurking Ahead'), ('ireland-calling', 'Ireland Calling'), ('harmonics', 'Harmonics'), ('fall-meditation', 'Fall Meditation'),
         ('harvest', 'Harvest'), ('something-a-foot', "Something A'foot"), ('dream-of-the-duomo', 'Dream of The Duomo'), ('core-inversion', 'Core Inversion'), ('alchemy', 'Alchemy')]
for slug, name in POEMS:
    ORDER.append((slug, slug + '.html', 'SG-' + re.sub(r'[^A-Z0-9]', '', slug.upper())[:14], name))
FILE = {s: f for s, f, k, n in ORDER}
NAME = {s: n for s, f, k, n in ORDER}
POEM_SLUGS = [s for s, n in POEMS]

def local(href):
    """Wix address -> the copied page (or the TetraWave home for the old 'Link to TetraWave')."""
    if not href: return href
    if 'joematto14.wixsite.com/website-2' in href: return '../index.html'
    if href.startswith(BASE):
        slug = href[len(BASE):].strip('/').split('?')[0].split('#')[0]
        if slug in FILE: return FILE[slug]
    return href

FONTS = [
    (r'helvetica-w01-light[^;"]*', "'Helvetica Neue', Helvetica, Arial, sans-serif;font-weight:300"),
    (r'helvetica-w0[12]-(?:roman|bold)[^;"]*', "'Helvetica Neue', Helvetica, Arial, sans-serif"),
    (r'futura-lt-w01-light[^;"]*', "Jost, Futura, 'Century Gothic', sans-serif;font-weight:300"),
    (r'futura-lt-w01-book[^;"]*', "Jost, Futura, 'Century Gothic', sans-serif"),
    (r'avenir-lt-w01_35-light1475496[^;"]*', "'Avenir Next', Avenir, Nunito, sans-serif;font-weight:300"),
    (r'avenir-lt-w01_85-heavy1475544[^;"]*', "'Avenir Next', Avenir, Nunito, sans-serif;font-weight:800"),
    (r'cinzel[^;"]*', 'Cinzel, serif'),
]

def clean_html(h):
    h = re.sub(r';?text-shadow:rgba\(0, 0, 0, 0\) 0px 0px 0px(?:, rgba\(0, 0, 0, 0\) 0px 0px 0px)*', '', h)
    h = re.sub(r';?font-style:normal(?=;|")', '', h)
    h = re.sub(r';?letter-spacing:normal(?=;|")', '', h)
    for pat, rep in FONTS:
        h = re.sub(r'font-family:' + pat, 'font-family:' + rep, h)
    h = re.sub(r'(href=")([^"]+)(")', lambda m: m.group(1) + E(local(html.unescape(m.group(2)))) + m.group(3), h)
    h = h.replace(' target="_self"', '')
    h = re.sub(r'style=";', 'style="', h)
    h = re.sub(r' style=""', '', h)
    return h

def img_url(media, tf, w, h):
    w2, h2 = max(1, round(w * 2)), max(1, round(h * 2))
    crop = re.search(r'crop/(x_\d+,y_\d+,w_\d+,h_\d+)', tf or '')
    mode = 'fit' if re.search(r'(?:^|/)fit/', tf or '') else 'fill'
    al = (re.search(r'al_([a-z]+)', tf or '') or [None, 'c'])[1]
    name = media.split('/')[-1]
    pre = f'crop/{crop.group(1)}/' if crop else ''
    return f'https://static.wixstatic.com/media/{media}/v1/{pre}{mode}/w_{w2},h_{h2},al_{al},q_90,enc_auto/{name}'

def bg_url(src):
    m = re.search(r'media/([^/]+?)(?:/v1/|$)', src or '')
    if not m: return src
    return f'https://static.wixstatic.com/media/{m.group(1)}/v1/fill/w_1920,h_1200,al_c,q_85,enc_auto/{m.group(1)}'

def rd(v): return ('%.1f' % v).rstrip('0').rstrip('.')

ARROW = {'prev': '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M14 3 5 10l9 7z"/></svg>',
         'next': '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M6 3l9 7-9 7z"/></svg>'}

def items_html(slug, d):
    out, z = [], 0
    arrows = sorted([it for it in d['items'] if it['t'] == 'L'], key=lambda it: it['b'][0])
    for it in d['items']:
        x, y, w, h = it['b']
        if x + w < -50 or x > 1030 or w < 2 or h < 2: continue   # parked off the page on Wix
        z += 1
        geo = f'left:{rd(x)}px;top:{rd(y)}px;width:{rd(w)}px'
        if it['t'] == 'T':
            out.append(f'<div class="el el-T" data-eid="T:{it["id"]}" data-y="{rd(y)}" data-h="{rd(h)}" style="{geo};z-index:{z};--ar:{rd(w)}/{rd(h)}" data-text><div class="txt">{clean_html(it["html"])}</div></div>')
        elif it['t'] == 'I':
            src = img_url(it['media'], it.get('tf'), w, h)
            fit = 'contain' if it.get('fit') == 'contain' else 'cover'
            img = f'<img src="{E(src)}" alt="{E(it.get("alt") or "")}" loading="lazy" decoding="async" style="left:0;top:0;width:100%;height:100%;object-fit:{fit}">'
            if it.get('link'): img = f'<a href="{E(local(it["link"]))}">{img}</a>'
            out.append(f'<figure class="el el-I" data-eid="I:{it["id"]}" data-y="{rd(y)}" data-h="{rd(h)}" style="{geo};height:{rd(h)}px;z-index:{z};--ar:{rd(w)}/{rd(h)}" data-file="{E(it["media"])}">{img}</figure>')
        elif it['t'] == 'V':
            out.append(f'<figure class="el el-V" data-eid="V:{it["id"]}" data-y="{rd(y)}" data-h="{rd(h)}" style="{geo};height:{rd(h)}px;z-index:{z};--ar:{rd(w)}/{rd(h)}"><video src="{E(it["src"])}" poster="{E(it.get("poster") or "")}" autoplay muted loop playsinline style="width:100%;height:100%;object-fit:cover"></video></figure>')
        elif it['t'] == 'L':
            href = local(it['href'])
            kind = 'prev' if arrows.index(it) == 0 and len(arrows) > 1 else 'next'
            out.append(f'<div class="el el-B sg-arrow" data-eid="B:{it["id"]}" data-y="{rd(y)}" data-h="{rd(h)}" style="{geo};height:{rd(h)}px;z-index:{z}"><a class="wbtn" href="{E(href)}" title="{"Previous" if kind == "prev" else "Next"} poem">{ARROW[kind]}</a></div>')
        elif it['t'] == 'R':
            out.append(f'<div class="el el-R" data-eid="R:{it["id"]}" data-y="{rd(y)}" data-h="{rd(h)}" style="{geo};height:{rd(h)}px;z-index:{z}"><div class="rect" style="background:{it["bg"]};border:{it.get("border") or "0"};border-radius:{it.get("radius") or 0}"></div></div>')
    # buttons that are plain links on Wix (About Me page)
    text_links = {l['href'] for it in d['items'] if it['t'] == 'T' for l in []}
    for l in d.get('links', []):
        inside = any(it['t'] in ('T', 'L', 'I') and it['b'][0] - 2 <= l['b'][0] <= it['b'][0] + it['b'][2] and it['b'][1] - 2 <= l['b'][1] <= it['b'][1] + it['b'][3] for it in d['items'])
        if inside or not l['text'] or l['b'][2] < 5: continue
        x, y, w, h = l['b']; z += 1
        out.append(f'<div class="el el-B sg-btn" data-eid="B:{E(l["text"][:40])}" data-y="{rd(y)}" data-h="{rd(h)}" style="left:{rd(x)}px;top:{rd(y)}px;width:{rd(w)}px;height:{rd(h)}px;z-index:{z}"><a class="wbtn" href="{E(local(l["href"]))}"{" target=\"_blank\" rel=\"noopener\"" if not local(l["href"]).endswith(".html") else ""}>{E(l["text"])}</a></div>')
    return '\n'.join(out)

TOOLBOX = ('<span class="tl-dev"><button type="button" class="tb-btn" aria-expanded="false" title="ToolBox (Ctrl+Option+T turns it on and off)">ToolBox ▾</button><span class="tb-menu">'
    '<a href="#edit" data-edit-toggle title="Edit: drag pictures and text boxes, resize pictures by their handles, then Save">Edit</a>'
    '<a href="#text" data-text-add title="Text: click anywhere on the page to add a new text box there and type in it">Text</a>'
    '<a href="#upload" data-upload-toggle title="Upload: a tray to drop pictures and PDFs onto, then drag them onto the page">Upload</a>'
    '<a href="#guide" data-guide-toggle title="Vertical alignment guide">Guide</a>'
    '<a href="#symmetry" data-sym-toggle title="Symmetry guides: a centre line and two lines equally either side">Symmetry</a>'
    '<a href="#margins" data-margins-toggle title="Margins: fixed lines on the page, centre at 490 (the page centre) and dotted margins 400 either side (span 800)">Margins</a>'
    '<a href="#type" data-typepal-toggle title="Fonts: floating palette of every lettering style">Fonts</a>'
    '<a href="#ruler" data-ruler-toggle>Ruler</a>'
    '<a href="#" data-nums-toggle title="Pic Index: show or hide the small index number on every picture (remembered in this browser)">Pic Index</a>'
    '<a href="#" data-tools-off class="tb-off" title="Hide the ToolBox in this browser (Ctrl+Option+T brings it back)">Turn ToolBox off</a></span></span>')

ABSTRACT = 'https://490ba2ec-2f7b-4a81-8cfc-9438f21bc265.filesusr.com/ugd/9c79f0_11f7d2c6aa6f4a0096130d5d52b3272a.pdf'
CONF = 'https://490ba2ec-2f7b-4a81-8cfc-9438f21bc265.filesusr.com/ugd/9c79f0_75ddcda792a248a1977659c3e5fc8fe3.pdf'

def header():
    return f'''<header class="sg-head">
  <div class="sg-top">
    <a class="sg-tl" href="about-me.html">About Me</a>
    <div class="sound">
      <button class="sound-btn" type="button" aria-pressed="false" aria-label="Play sound: White Winds"><svg viewBox="0 0 20 20" aria-hidden="true"><path class="i-play" d="M6 4l10 6-10 6z"/><path class="i-pause" d="M5 4h4v12H5zM11 4h4v12h-4z"/></svg></button>
      <span class="sound-label">Sound</span>
      <audio id="sound" preload="none" loop><source src="../audio/white-winds.mp3" type="audio/mpeg"><source src="https://music.wixstatic.com/mp3/9c79f0_10475247e07343a38bf0dcd2472a76ec.mp3" type="audio/mpeg"></audio>
    </div>
    <a class="sg-tl" href="contact.html">Contact</a>
    {TOOLBOX}
  </div>
  <p class="sg-title" data-hd="title"><a href="index.html">The StarGate Poems</a></p>
  <p class="sg-conf" data-hd="conference"><a href="{CONF}" target="_blank" rel="noopener">2022 International Remote Viewing Conference - Menlo Park California</a><br>
    <a href="{ABSTRACT}" target="_blank" rel="noopener"><u>Abstract</u></a>&nbsp; <a href="{ABSTRACT}" target="_blank" rel="noopener"><u>Presentation</u></a></p>
  <p class="sg-sub" data-hd="dates"><a href="index.html">Joseph Matto 1986 - 1990 +</a></p>
  <p class="sg-tw" data-hd="tetrawave"><a href="../index.html">Link To TetraWave</a></p>
</header>'''

TOOLS_FLAG = "<script>document.documentElement.classList.add('js');try{if(localStorage.getItem('tw-tools')==='on')document.documentElement.classList.add('tools-on');if(localStorage.getItem('tw-nums')==='off')document.documentElement.classList.add('nums-off')}catch(e){}</script>"

def page(slug, file, key, name):
    d = P[BASE + ('/' + slug if slug else '')]
    title = re.sub(r'^\.\s*', '', d['title'].split(' | ')[0]).strip()
    if slug == '': title = 'Index'
    bg = ''
    if d.get('bgv'):
        vid = d['bgv'].replace('/1080p/', '/720p/')
        poster = bg_url(d.get('bgImg'))
        bg = f'<video class="sg-bg" autoplay muted loop playsinline poster="{E(poster)}"><source src="{E(d["bgv"])}" type="video/mp4"></video>'
    elif d.get('bgImg'):
        bg = f'<div class="sg-bg sg-bg-img" style="background-image:url(\'{E(bg_url(d["bgImg"]))}\')"></div>'
    color = d.get('bgColor') or 'rgb(20, 20, 20)'
    if 'rgba(0, 0, 0, 0)' in color or color.replace(' ', '') in ('rgb(255,255,255)', 'rgba(255,255,255,1)'): color = 'rgb(20, 20, 20)'
    # previous / next poem
    nav = ''
    if slug in POEM_SLUGS:
        i = POEM_SLUGS.index(slug)
        pv = POEM_SLUGS[i - 1] if i else ''
        nx = POEM_SLUGS[i + 1] if i + 1 < len(POEM_SLUGS) else ''
        nav = '<nav class="pager sg-pager">' + (f'<a class="prev" href="{FILE[pv]}"><small>Previous</small>{E(NAME[pv])}</a>' if pv else '<a class="prev" href="index.html"><small>Back to</small>The Index</a>') + \
              (f'<a class="next" href="{FILE[nx]}"><small>Next</small>{E(NAME[nx])}</a>' if nx else '<a class="next" href="index.html"><small>Back to</small>The Index</a>') + '</nav>'
    height = max([it['b'][1] + it['b'][3] for it in d['items']] + [200])
    return f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="dark">
<style>body{{background:{color}}}</style>
<!-- The StarGate Poems · page key: {key} · copied from {BASE}/{slug} -->
<title>{E(title)} · The StarGate Poems</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@400;500;600;700&family=Jost:wght@300;400;500&family=Source+Sans+3:ital,wght@0,400;0,600;1,400&display=swap" rel="stylesheet">
<link rel="stylesheet" href="../css/site.css?v={VER}">
<link rel="stylesheet" href="sp.css?v={VER}">
{TOOLS_FLAG}
</head>
<body class="inner sgp" data-key="{key}" data-image-numbers style="--page-bg:{color}">
{bg}
{header()}
<main class="page">
<div class="canvas-wrap"><div class="canvas" style="height:{rd(height + 40)}px">
{items_html(slug, d)}
</div></div>
</main>
{nav}
<footer class="foot sg-foot"><p>The StarGate Poems · Joseph Matto · <a href="../index.html">TetraWave</a></p></footer>
<script src="../js/toolbox.js?v={VER}" defer></script>
<script src="sp.js?v={VER}" defer></script>
<script src="../js/ruler.js?v={VER}" defer></script>
<script src="../js/typepal.js?v={VER}" defer></script>
<script src="../js/guide.js?v={VER}" defer></script>
<script src="../js/symmetry.js?v={VER}" defer></script>
<script src="../js/margins.js?v={VER}" defer></script>
<script src="../js/edit.js?v={VER}" defer></script>
</body>
</html>
'''

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    only = sys.argv[2:]
    for slug, file, key, name in ORDER:
        if only and slug not in only: continue
        if BASE + ('/' + slug if slug else '') not in P: print('missing', slug); continue
        open(os.path.join(OUT, file), 'w', encoding='utf-8').write(page(slug, file, key, name))
    print('built', len(only) or len(ORDER), 'pages into', OUT, 'v', VER)
