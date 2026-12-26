#!/usr/bin/env python3
"""Copy the site from staging/ to the top folder, which is what the main address shows (26 Dec 2026).

    python3 src/publish_to_main.py            only lists what would change
    python3 src/publish_to_main.py --go       does it (then commit and push)

Copies what is ON STAGING ONLINE (staging/ as in origin/main): refuses if staging/ here is different, so nothing reaches
Main before Joe has seen it on staging. Leaves out "To Be Reassigned - Renamed". Takes the "not for Google" tag
(data-staging) off the pages. Removes files that an earlier run put on Main and staging no longer has (.main-files).
"""
import os, re, subprocess, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(ROOT)
SKIP = ('staging/To Be Reassigned - Renamed/',)
NEVER = {'CNAME', '.nojekyll', '.gitignore', 'CLAUDE.md', '404.html', '.main-files'}
TAG = re.compile(rb'\n?<meta name="robots" content="noindex" data-staging>')
git = lambda *a: subprocess.run(['git', *a], capture_output=True, check=True).stdout

def main(go):
    if git('status', '--porcelain', '--', 'staging') or git('diff', '--name-only', 'origin/main', '--', 'staging'):
        sys.exit('STOP: staging/ has changes that are not on staging online yet. Publish to Staging first.')
    want = {}
    for p in git('ls-files', '-z', 'staging').decode().split('\0'):
        if p and not p.startswith(SKIP):
            data = open(p, 'rb').read()
            want[p[len('staging/'):]] = TAG.sub(b'', data) if p.endswith('.html') else data
    clash = [p for p in want if p in NEVER or p.split('/')[0] in ('src', 'staging', 'sign')]
    if clash: sys.exit('STOP: these names belong to the top folder: ' + ', '.join(clash))
    old = set(open('.main-files', encoding='utf-8').read().split('\n')) - {''} if os.path.exists('.main-files') else set()
    new = [p for p in want if not os.path.exists(p)]
    changed = [p for p in want if os.path.exists(p) and open(p, 'rb').read() != want[p]]
    gone = [p for p in sorted(old - set(want)) if os.path.exists(p)]
    for t, l in (('new', new), ('changed', changed), ('removed', gone)):
        print(f'{t}: {len(l)}'); [print('   ', p) for p in sorted(l)[:60]]
    if not go: return print('Nothing done. Add --go to do it.')
    for p in new + changed:
        os.makedirs(os.path.dirname(p) or '.', exist_ok=True); open(p, 'wb').write(want[p])
    for p in gone: os.remove(p)
    open('.main-files', 'w', encoding='utf-8').write('\n'.join(sorted(want)) + '\n')
    print('Done. Now commit and push.')

main('--go' in sys.argv)
