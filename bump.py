#!/usr/bin/env python3
"""Give every game file a new version: the ?v= tags in play/index.html and the stamp on line 1 of each script and stylesheet.
Usage: python3 bump.py sig102      (python3 bump.py --check only looks)
The page compares the two when it loads, so files from different versions never run together. Always bump with this."""
import re, sys, pathlib
play = pathlib.Path(__file__).resolve().parent / 'play'
page = play / 'index.html'
html = page.read_text()
files = [f for f in re.findall(r'(?:src|href)="([\w./-]+\.(?:js|css))\?v=', html)]
files += ['signature/' + f.name for f in sorted((play / 'signature').glob('*.js'))]
JS = re.compile(r"\A\(window\.FairBuild\|\|=\{\}\)\['[^']+'\]='([^']+)';\n")
CSS = re.compile(r"\A:root\{--build-[\w-]+:([\w]+)\}\n")
name = lambda f: '--build-' + re.sub(r'\W', '-', f[:-4])
if len(sys.argv) != 2: sys.exit(__doc__)
if sys.argv[1] == '--check':
    tags = set(re.findall(r"\.(?:js|css)\?v=(\w+)", html)) | set(re.findall(r"BUILD='(\w+)'", html))
    bad = [f for f in files if (m := (JS if f.endswith('js') else CSS).match((play / f).read_text())) is None or {m[1]} != tags]
    print('tags', tags, 'out of step:', bad or 'none'); sys.exit(bool(bad) or len(tags) != 1)
tag = sys.argv[1]
if not re.fullmatch(r'[a-z]+\d+', tag): sys.exit('Use letters then a number, like sig102.')
for f in files:
    p = play / f; t = p.read_text()
    p.write_text("(window.FairBuild||={})['%s']='%s';\n" % (f, tag) + JS.sub('', t) if f.endswith('js') else ':root{%s:%s}\n' % (name(f), tag) + CSS.sub('', t))
html = re.sub(r'(\.(?:js|css)\?v=)\w+', r'\g<1>' + tag, html); html = re.sub(r"BUILD='\w+'", "BUILD='%s'" % tag, html)
page.write_text(html); print(tag, len(files), 'files')
