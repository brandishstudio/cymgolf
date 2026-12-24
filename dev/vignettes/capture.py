#!/usr/bin/env python3
"""Export a vignette: a 1080 x 1920 H.264 MP4 and a half-size GIF preview.

    python3 dev/vignettes/capture.py posting --out exports

Needs ffmpeg, Google Chrome and Playwright for Python. Frames are asked for one at a time by
number, so the timing never depends on how fast this computer draws.
"""
import argparse, base64, functools, hashlib, http.server, pathlib, subprocess, threading
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('scene'); ap.add_argument('--out', default='exports')
    ap.add_argument('--chrome', default='/usr/bin/google-chrome')
    ap.add_argument('--hash-only', action='store_true', help='print a fingerprint of every frame and write nothing')
    a = ap.parse_args()
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    out = pathlib.Path(a.out); base = out / f'cymgolf-vignette-{a.scene}'; digest = hashlib.sha256(); enc = None
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=a.chrome); pg = b.new_page(); errors = []
        pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.goto(f'http://127.0.0.1:{srv.server_port}/dev/vignettes/?capture&scene={a.scene}')
        pg.wait_for_selector('body[data-ready]')
        n, fps = pg.evaluate('[Vignette.frames(), Vignette.FPS]')
        if not a.hash_only:
            out.mkdir(parents=True, exist_ok=True)
            enc = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'png', '-framerate', str(fps), '-i', '-',
                '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '12', '-tune', 'animation',
                '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', f'{base}.mp4'], stdin=subprocess.PIPE)
        for i in range(n):
            png = base64.b64decode(pg.evaluate('i => { Vignette.frame(i); return Vignette.png() }', i).split(',')[1])
            digest.update(png)
            if enc: enc.stdin.write(png)
        b.close()
    if errors: raise SystemExit('Page errors: ' + '; '.join(errors))
    if enc:
        enc.stdin.close()
        if enc.wait(): raise SystemExit('ffmpeg failed')
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{base}.mp4', '-vf',
            'fps=20,scale=540:960:flags=neighbor,split[a][b];[a]palettegen=max_colors=200:stats_mode=diff[p];[b][p]paletteuse=dither=none', f'{base}.gif'], check=True)
    print(n, 'frames', digest.hexdigest()[:16])

main()
