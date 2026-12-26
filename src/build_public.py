#!/usr/bin/env python3
"""Build the PUBLIC copy of the site while TetraWave is "under construction" (8 Dec 2026).

Only the opening page, the Prelude and the Interlude stay open. Every other page of
TetraWave and of The StarGate Poems is replaced by a short "under construction" page
(same file name, so old links and Google results land on it) that tells search
engines not to list it. Pictures and PDFs that only the held pages use are left out.

    python3 src/build_public.py OUT_DIR

OUT_DIR is emptied and filled; it is what GitHub Pages serves (branch `public`).
The full site in this folder and on branch `main` is not changed.
To open the whole site later, point GitHub Pages back at `main`.
"""
import os, re, shutil, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OPEN = ["index.html", "prelude.html", "wave.html"]          # Splash, Prelude (Catch the Wave), wave.html = redirect to it (26 Dec)
KEEP_DIRS = ["css", "js", "audio", "video"]                  # shared style, scripts, sound, background
KEEP_FILES = ["CNAME", ".nojekyll"]

PLACEHOLDER = """<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<meta name="color-scheme" content="dark">
<title>{site} · Under Construction</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@500;600&family=Source+Sans+3:wght@400;600&display=swap" rel="stylesheet">
<style>
  html, body {{ margin: 0; height: 100%; }}
  body {{ background: #05060b url("{up}video/background-poster.jpg") center / cover no-repeat fixed; color: #e9e4d8;
         font-family: "Source Sans 3", system-ui, sans-serif; display: flex; align-items: center; justify-content: center; }}
  .card {{ max-width: 34rem; margin: 1.5rem; padding: 2.6rem 2.4rem 2.2rem; text-align: center;
          background: rgba(5, 6, 11, 0.72); border: 1px solid rgba(212, 164, 90, 0.45); border-radius: 4px; }}
  h1 {{ font-family: Cinzel, serif; font-weight: 600; letter-spacing: 0.06em; font-size: 2.1rem; margin: 0 0 0.3rem; color: #d4a45a; }}
  .sub {{ font-family: Cinzel, serif; font-size: 0.95rem; letter-spacing: 0.08em; margin: 0 0 1.6rem; opacity: 0.85; }}
  p {{ font-size: 1.1rem; line-height: 1.6; margin: 0 0 1.8rem; }}
  a.btn {{ display: inline-block; padding: 0.6rem 1.4rem; border: 1px solid #d4a45a; color: #d4a45a; text-decoration: none;
          font-family: Cinzel, serif; letter-spacing: 0.06em; font-size: 0.95rem; }}
  a.btn:hover {{ background: #d4a45a; color: #05060b; }}
</style>
</head>
<body>
<main class="card">
  <h1>{site}</h1>
  <div class="sub">{sub}</div>
  <p>This part of the site is under construction<br>and will be available in the near future.</p>
  <a class="btn" href="{up}index.html">Return to the Opening Page</a>
</main>
</body>
</html>
"""

def asset_refs(text):
    """Local files (images/, docs/) named anywhere in a page or style sheet."""
    return set(re.findall(r'(?:images|docs)/[^"\'()\s@<>]+\.(?:jpe?g|png|gif|webp|svg|pdf|mp4|mp3)', text, re.I))

def main(out):
    if os.path.exists(out):
        for n in os.listdir(out):
            if n == ".git": continue
            p = os.path.join(out, n)
            shutil.rmtree(p) if os.path.isdir(p) else os.remove(p)
    else:
        os.makedirs(out)

    refs = set()
    for d in KEEP_DIRS:
        if os.path.isdir(os.path.join(ROOT, d)):
            shutil.copytree(os.path.join(ROOT, d), os.path.join(out, d))
    for f in KEEP_FILES:
        if os.path.exists(os.path.join(ROOT, f)):
            shutil.copy2(os.path.join(ROOT, f), out)
    for css in os.listdir(os.path.join(ROOT, "css")):
        refs |= asset_refs(open(os.path.join(ROOT, "css", css), encoding="utf-8").read())

    held = []
    for f in sorted(os.listdir(ROOT)):
        if not f.endswith(".html"): continue
        if f in OPEN:
            text = open(os.path.join(ROOT, f), encoding="utf-8").read()
            refs |= asset_refs(text)
            open(os.path.join(out, f), "w", encoding="utf-8").write(text)
        else:
            held.append(f)
            open(os.path.join(out, f), "w", encoding="utf-8").write(
                PLACEHOLDER.format(site="TetraWave", sub="Discoveries in Tetrahedral Geometry", up=""))

    sg = os.path.join(ROOT, "stargate-poems")
    if os.path.isdir(sg):
        os.makedirs(os.path.join(out, "stargate-poems"))
        for f in sorted(os.listdir(sg)):
            if f.endswith(".html"):
                held.append("stargate-poems/" + f)
                open(os.path.join(out, "stargate-poems", f), "w", encoding="utf-8").write(
                    PLACEHOLDER.format(site="The StarGate Poems", sub="1987 – 1990", up="../"))

    for r in sorted(refs):
        src = os.path.join(ROOT, r)
        if os.path.isfile(src):
            os.makedirs(os.path.dirname(os.path.join(out, r)), exist_ok=True)
            shutil.copy2(src, os.path.join(out, r))

    open(os.path.join(out, "robots.txt"), "w").write("User-agent: *\nAllow: /\n")   # crawlers must reach the pages to read their noindex
    print(f"open: {', '.join(OPEN)}  |  held: {len(held)} pages  |  pictures/PDFs kept: {len(refs)}")

if __name__ == "__main__":
    if len(sys.argv) != 2: sys.exit(__doc__)
    main(os.path.abspath(sys.argv[1]))
