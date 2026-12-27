# Notes for Claude (TetraWave website)

## Staging and Main (26 Dec 2026)
One branch (`main`), two places. GitHub Pages serves this folder as it is:
- `staging/` = the site being worked on, online (unlisted, noindex) at https://www.tetrawave.com/staging/
  ALL site work happens in `staging/`; paths elsewhere in these notes (js/, css/, images/, stargate-poems/, *.html) mean inside it.
- the top folder = https://www.tetrawave.com/ : for now only the "Something is Coming" sign (a copy of the splash page, the Spinor always turning; Joe asks for changes to it directly)
  (index.html, contact.html, 404.html, sign/). 404.html sends any unknown address to the opening page.

Joe's phrases:
- **"Publish to Staging"**: commit, then push as described below. Do not touch the top folder's pages.
- **"Publish to Main"**: `python3 src/publish_to_main.py` lists what will change (it refuses if staging/ is not yet
  online); tell Joe the list, then `--go`, commit, push. The first time it replaces the sign.
- **"Publish"** alone (27 Dec, Joe): always means Staging, with his newest saved ToolBox edits built in first (no need to ask).
  Publish to Main only when he explicitly says Main / the main URL.

Before EITHER publish, check for ToolBox edits: look in Joe's Downloads (ask for access) for the newest
`tetrawave-edits*.json`, compare its "saved" time and edits with each page's data-edits-built, and tell him, e.g. "Your last
save was today at 5:10, with edits on 2 pages. Build those in?" If there is nothing new, ask if he has edited since.
Edits always go into staging/ first; for Publish to Main, stop and say so if there are edits not yet on staging.
Joe edits in Chrome only. Turning Edit off saves the file by itself; the ToolBox button shows the number of unsaved edits.

Rollback: git tag `before-staging` is the whole site as it was before this change.

## Prelude (26 Dec 2026)
The old Prelude (Pythagoras quiz) is set aside, unlinked, in "staging/To Be Reassigned - Renamed/prelude.html" (its links
start with ../). The former Interlude ("Catch the Wave", wave.html) is now the Prelude: prelude.html, page key still WAVE.
wave.html only redirects to it. Splash -> Prelude -> Part I.

## Publishing = commit + push to GitHub

Once it is clear which place Joe means (above), commit the current state of this folder and push it to
GitHub: `origin` = https://github.com/joematto/tetrawave (branch `main`).
(It does not mean publishing an artifact.)

- Commit everything except `_to_delete/` (`originals/`, screenshots etc. are already in `.gitignore`):
  `git add -A -- . ':(exclude)_to_delete'`
- The site is about 100 MB in git; the largest file is ~8 MB, well within GitHub's limits
  (100 MB per file, ~1 GB per repository recommended). Keep big masters in `originals/`.

## How to push (what actually works)

The Mac's SSH key (`~/.ssh`) is **not** usable from Claude's shell on this computer: that shell runs in a
sandboxed Linux VM that cannot read `~/.ssh` and cannot open SSH connections (github.com does not even
resolve for ssh). HTTPS `git push` from that shell is blocked too ("only git clone, git fetch and plain
downloads from GitHub work here"). Fetch/clone from GitHub do work.

What works (used 22 Nov 2026, commit 5d0c7e9):
1. On the Mac (device shell): commit, then `git bundle create _to_delete/publish.bundle origin/main..main`
   (git needs file-deletion permission in this folder for its lock files; ask for it once per session).
2. Attach the repo to the cloud session with push access (`add_repo` joematto/tetrawave, access "push"),
   shallow-clone it, stage the bundle from the Mac, then in the clone:
   `git fetch <bundle> main:publish && git -c push.negotiate=true push origin publish:main`.
3. Back on the Mac: `git fetch origin` (status should show `main...origin/main` in step); delete the bundle.

Joe can also push himself from Terminal on the Mac: `cd ~/Documents/"Tetrawave Website" && git push`.
Note `origin` is an HTTPS address; to use his SSH key from Terminal it would need
`git remote set-url origin git@github.com:joematto/tetrawave.git` (not yet verified).

## Golden Mean archive
Joe keeps a running archive in "Archive - Golden Mean, Architecture & Living Forms/" (start with "00 Index.md"). When he asks to add something to it, write a new numbered note (05, 06 …) and add it to the index table. Read it when he returns to RIO/GHO, the golden ring, the 600-cell, quasicrystals, classical proportion, Fuller or living forms.

## Private material (never publish)
The Golden Mean archive and anything in `_private/` are Joe's private material and intellectual property. Both are in .gitignore: never commit, push, publish as an artifact, or share them. Anything Joe marks as his intellectual property goes in `_private/` and is treated as confidential.

## Building in edits: buttons
For `el-B` buttons the edit file's `html` is the whole inside of the button element (the `.wbtn` span or link, with its href), not a `.txt` box. Pasted buttons are stored as new items (`NB:` ids, `new: "button"`, with x, y, w, h and that html): build them in as `<div class="el el-B" data-eid=…>` items.
Header lines on the poem pages (data-hd) are `<div>`s, not `<p>`s, since 27 Dec: typed line breaks add `<div>`s inside, which a `<p>` cannot hold.
Edited page titles are stored as `H1:title` (html = the inside of `main .page-title`, words only, x/y/w/h 0): build in by replacing the h1's inside, and update <title>, Contents and Next/Previous to match if the name changed.

## Building in saved edits (28 Nov 2026)
Edits made with the in-page Edit tool live only in Joe's browser until built into the page files; the live site
shows only what is in the files. When Joe saves (Downloads/tetrawave-edits - <time>.json) and asks to update the
site, build the newest file in for every page (into staging/), then publish to staging:
`python3 src/build_in_edits.py "../Downloads/tetrawave-edits - <time>.json"` (optionally followed by page KEYs).
It applies positions, sizes, words, titles, layers, crops and removals, writes new pictures to images/<KEY>/, and
lists each edit in the page's data-edits-built so the browser forgets it. Check: page with saved edits applied
(old files + localStorage) vs. the new files, side by side.

The Screen setting (Edit panel: how dark the background is) is in the file too since 27 Dec ("screens"); it is built in as
`<html style="--screen:0.4">`.

## Reordering pages (4 Dec 2026)
`python3 src/relink_pages.py --move KEY --after KEY` moves a page in every page's Contents, renumbers all sections,
and fixes every page's "Part · Section" label and Previous / Next from the Contents order. Without arguments it just
re-checks the whole chain. It also updates js/sortgrid.js (27 Dec); src/build.py's PAGES order is still changed by hand.

## The StarGate Poems (companion site, `stargate-poems/`, online at tetrawave.com/staging/stargate-poems/)
Copied 6 Dec 2026 from the Wix site "StarGate Poems 2026" (joematto14.wixsite.com/stargate-poems-v3) with
`src/stargate/extract.js` (run in the built-in browser) -> `src/stargate/pages.json` -> `src/stargate/build_sgp.py`.
The pages are now edited by hand and with the ToolBox like TetraWave pages (keys `SG-...`); do NOT rebuild them
with build_sgp.py (that would lose edits). `stargate-poems/sp.css` and `sp.js` are its own style and layout script;
it also loads ../css/site.css and the ToolBox/Edit scripts from ../js/. Pictures, background videos and the sound
are still served from Wix's media servers (the cloud cannot download from Wix).
The poem index is `the-stargate-poems.html` (key POEMS, Part I): since 27 Dec one page serves both sections (tetrahelix, live list of
poems in `.poem-list`, narrative). stargate-poems/index.html only forwards to it; link to `the-stargate-poems.html`.
Header lines marked `data-hd` (title, dates, conference, tetrawave) are editable in Edit mode (double-click); saved
as `HD:<name>`; build_in_edits.py writes such an edit onto every poems page.
