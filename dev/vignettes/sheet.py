#!/usr/bin/env python3
"""Contact sheet of key frames, one row per scene, read from the exported MP4s. Needs ffmpeg and Pillow."""
import argparse, io, pathlib, subprocess
from PIL import Image, ImageDraw, ImageFont

ROWS = [('posting', "1. I'm not posting this round", [0.6, 1.4, 2.4, 3.3, 5.0]),
        ('drone', '2. Drone delivery', [0.9, 2.1, 2.65, 3.1, 4.3]),
        ('double', '3. Make it a double', [0.6, 1.85, 2.8, 3.4, 4.3]),
        ('caddy', '4. The caddy knows', [0.4, 1.4, 2.1, 2.8, 4.0])]
ap = argparse.ArgumentParser(); ap.add_argument('--out', default='exports'); out = pathlib.Path(ap.parse_args().out)
W, H, GAP, HEAD = 324, 576, 14, 44
sheet = Image.new('RGB', (GAP + 5 * (W + GAP), len(ROWS) * (H + HEAD + GAP) + GAP), '#193126'); d = ImageDraw.Draw(sheet)
font = ImageFont.load_default(24); small = ImageFont.load_default(18)
for r, (name, title, times) in enumerate(ROWS):
    y = GAP + r * (H + HEAD + GAP); d.text((GAP, y + 6), title, fill='#f5c86f', font=font)
    for i, t in enumerate(times):
        png = subprocess.run(['ffmpeg', '-loglevel', 'error', '-ss', str(t), '-i', str(out / f'cymgolf-vignette-{name}.mp4'), '-frames:v', '1', '-f', 'image2pipe', '-c:v', 'png', '-'], capture_output=True, check=True).stdout
        x = GAP + i * (W + GAP); sheet.paste(Image.open(io.BytesIO(png)).convert('RGB').resize((W, H), Image.LANCZOS), (x, y + HEAD))
        d.rectangle((x, y + HEAD + H - 26, x + 58, y + HEAD + H), fill='#193126'); d.text((x + 7, y + HEAD + H - 24), f'{t:.1f} s', fill='#f3f1e4', font=small)
sheet.save(out / 'cymgolf-vignettes-contact-sheet.png'); print(sheet.size)
