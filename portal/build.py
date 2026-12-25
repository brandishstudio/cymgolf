#!/usr/bin/env python3
"""Build the CrazyGames version of CymGolf from play/.

    python3 portal/build.py            writes portal/dist/crazygames/ and portal/dist/cymgolf-crazygames.zip

The game code stays in play/. This copies it, drops our analytics and site tags, starts new players on
the practice hole, and swaps the few lines that don't suit a PEGI 12 rating. Every swap must match the
source exactly once, so an edit in play/ that breaks one stops the build instead of shipping quietly.
"""
import pathlib, re, shutil, sys, zipfile
ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'portal/dist/crazygames'
ZIP = ROOT / 'portal/dist/cymgolf-crazygames.zip'

SWAPS = {
  # Straight into the practice hole: no welcome screen to click through.
  'ui.js': [
    ("if(!S.sound)return;", "if(!S.sound||window.PortalMuted)return;"),
    ("window.FairStory.open(()=>{storySeen=true;if(window.FairPractice)window.FairPractice.open(()=>terrainPicker());else terrainPicker()});return}",
     "storySeen=true;window.FairPractice.open(()=>terrainPicker());return}"),
    # Our preview links are for testing only.
    ("if(aw>0&&!/(^|\\.)cymgolf\\.com$/.test(location.hostname))", "if(false)"),
    ("if(cs&&!/(^|\\.)cymgolf\\.com$/.test(location.hostname)&&G.controversy.force(cs))", "if(false)"),
    ("if(cp&&window.FairControversy.ids.includes(cp))", "if(false)"),
  ],
  # Starting over waits for the SDK to pass the deletion on before the page reloads.
  'engine.js': [("localStorage.removeItem('cymgolf-onboarding-v1')}catch{}\n    location.reload();", "localStorage.removeItem('cymgolf-onboarding-v1')}catch{}\n    setTimeout(()=>location.reload(),1600);")],
  'practice.js': [("setHint((coarse()?'Tap':'Select')+' Swing to hit it.')", "setHint('Welcome, boss! '+(coarse()?'Tap':'Click')+' Swing to hit it.')")],
  # The pro and yoga instructor story never opens.
  'controversy.js': [
    ("if (!o?.owned || !o.trading || !canOpen('affair')) return;", "return;"),
    ("Gordon “The Bookie” Feldman", "Gordon “The Rulebook” Feldman"),
  ],
  # Nicotine, whiskey and betting lines.
  'chatter.js': [
    ("{id:'zyn',text:'Do you sell any flavored Zyn?'", "{id:'pencils',text:'Do you sell any of those tiny pencils?'"),
    ("sips whiskey between holes", "sips sweet tea between holes"),
    ("Gordon the Bookie: turns everything into a side bet with rules", "Gordon the Rulebook: turns everything into a side game with rules"),
    ("Five bucks says nobody hits it into the ocean. I’m not taking that bet myself.", "Nobody hits it into the ocean on my card. I’ve already ruled myself out."),
    ("Five bucks says nobody hits it that far left.", "Hitting it that far left is a penalty on page three."),
    ("Ten bucks says the {animal} makes the green before we do.", "At this pace the {animal} makes the green before we do."),
    ("Ten bucks says the {animal} makes the green before Mortimer.", "At this pace the {animal} makes the green before Mortimer."),
  ],
  'regulars.js': [
    ("Calls his between-hole whiskey ritual “birdie juice.”", "Carries a thermos of sweet tea he calls “birdie juice.”"),
    ("Gordon “The Bookie” Feldman", "Gordon “The Rulebook” Feldman"),
    ("Has a laminated side-bet card and is the only one who brought cash.", "Has a laminated card of side games and is the only one who has read it."),
  ],
  'names.js': [("Grip It & Sip It", "Grip It & Rip It")],
}
# Nothing below may be left anywhere in the build.
BANNED = r'googletagmanager|gtag\(|G-3N49TP8F8H|\bzyn\b|whiskey|\bbookie\b|side.bet|localStorage|https?://(?!www\.w3\.org|sdk\.crazygames\.com)'
SDK = 'https://sdk.crazygames.com/crazygames-sdk-v3.js'
LOADING = '<div id="portal-loading" style="position:fixed;inset:0;z-index:9999;display:grid;place-content:center;justify-items:center;gap:18px;background:#223e31;color:#fff6d8;font:600 16px sans-serif"><img src="assets/cymgolf-logo.png" alt="CymGolf" width="364" height="80" style="image-rendering:pixelated;max-width:80vw;height:auto"><p style="margin:0">Getting the course ready…</p></div>'

def main():
    if OUT.exists(): shutil.rmtree(OUT)
    shutil.copytree(ROOT / 'play', OUT)
    for name, pairs in SWAPS.items():
        p = OUT / name; s = p.read_text()
        for a, b in pairs:
            if s.count(a) != 1: sys.exit(f'{name}: expected one match, found {s.count(a)} for: {a[:80]}')
            s = s.replace(a, b)
        p.write_text(s)
    p = OUT / 'index.html'; s = p.read_text()
    s, n1 = re.subn(r'<!-- Google tag \(gtag\.js\) -->.*?</script>\s*<script>.*?</script>\s*', '', s, count=1, flags=re.S)
    s, n2 = re.subn(r'\s*<(?:link rel="canonical"|link rel="apple-touch-icon"|meta (?:property="og:|name="twitter:))[^>]*>', '', s)
    s, n3 = re.subn(r'\s*<script defer src="analytics\.js[^>]*></script>', '', s)
    s = re.sub(r'<title>.*?</title>', '<title>CymGolf</title>', s)
    if n1 != 1 or n2 < 5 or n3 != 1: sys.exit(f'index.html changed shape: {n1} {n2} {n3}')
    # The game loads after the SDK: its scripts move into boot.js, preloaded so nothing waits in line.
    files = re.findall(r'<script defer src="([^"]+)"></script>', s)
    if len(files) < 30: sys.exit(f'only {len(files)} game scripts found')
    s = re.sub(r'\s*<script defer src="[^"]+"></script>', '', s)
    s = s.replace('</head>', '\n  ' + '\n  '.join(f'<link rel="preload" as="script" href="{f}">' for f in files) + f'\n  <script src="{SDK}"></script>\n  <script defer src="boot.js"></script>\n</head>', 1)
    s, n4 = re.subn(r'(<body[^>]*>)', lambda m: m.group(1) + LOADING, s, count=1)
    if n4 != 1: sys.exit('no <body> found')
    p.write_text(s)
    boot = (ROOT / 'portal/boot.js').read_text()
    if boot.count('/*FILES*/[]') != 1: sys.exit('boot.js has no file list')
    (OUT / 'boot.js').write_text(boot.replace('/*FILES*/[]', repr(files)))
    # Club saves go through the SDK (boot.js), never straight to browser storage.
    for f in OUT.glob('*.js'):
        if f.name not in ('boot.js', 'analytics.js'): f.write_text(f.read_text().replace('localStorage.', 'PortalStore.'))
    (OUT / 'analytics.js').unlink()
    bad = []
    for f in OUT.rglob('*'):
        if f.suffix in ('.js', '.html', '.css'):
            t = f.read_text()
            if f.name == 'boot.js': t = t.replace('localStorage', '')
            bad += [f'{f.name}: {m.group(0)} … {t[max(0, m.start()-30):m.end()+30]!r}' for m in re.finditer(BANNED, t, re.I)]
            bad += [f'{f.name}: absolute path {m.group(0)}' for m in re.finditer(r'(?:src|href)="/[^"]*|url\(["\']?/[^)]*', t)]
    if bad: sys.exit('Left in the build:\n' + '\n'.join(bad))
    files = sorted(f for f in OUT.rglob('*') if f.is_file())
    ZIP.unlink(missing_ok=True)
    with zipfile.ZipFile(ZIP, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for f in files: z.write(f, f.relative_to(OUT))
    print(f'{len(files)} files, {sum(f.stat().st_size for f in files)/1e6:.2f} MB, zip {ZIP.stat().st_size/1e6:.2f} MB')
main()
