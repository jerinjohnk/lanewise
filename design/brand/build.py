#!/usr/bin/env python3
"""Builds Lanewise's icon set and the Play feature graphic from one vector mark.

Run:  python3 design/brand/build.py   (needs rsvg-convert on PATH)
Writes assets/images/*.png, store/icon-1024.png, store/play/icon-512.png and
store/play/feature-graphic.png. The .svg files beside this script are its output too.

The mark: a gold L drawn as two lanes meeting at a base, and a teal line rising from that
corner like the middle lane, ending in a node. Read the other way it is a chart's axes
with a trend going up, which is what the app is for.
"""
import os
import subprocess

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
HERE = os.path.dirname(os.path.abspath(__file__))
INK = '#010A13'    # the app's dark background
GOLD = '#C8AA6E'   # the app's frame gold
TEAL = '#0AC8B9'   # the app's highlight

DEFS = f'''
  <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#F0E6D2"/><stop offset="0.35" stop-color="{GOLD}"/><stop offset="1" stop-color="#785A28"/>
  </linearGradient>
  <linearGradient id="teal" x1="0" y1="1" x2="1" y2="0">
    <stop offset="0" stop-color="#0A7C89"/><stop offset="1" stop-color="#5FF2E4"/>
  </linearGradient>
  <radialGradient id="deep" cx="0.5" cy="0.45" r="0.75">
    <stop offset="0" stop-color="#0E2A3F"/><stop offset="0.6" stop-color="#061523"/><stop offset="1" stop-color="{INK}"/>
  </radialGradient>
'''


def mark(mono=None):
    """Drawn around (0,0), about 560 wide and 560 tall."""
    gold = mono or 'url(#gold)'
    teal = mono or 'url(#teal)'
    hole = '#000' if mono else INK
    body = (
        # The rising middle lane, under the L so the corner stays clean.
        f'<path d="M -150 150 L 172 -172" fill="none" stroke="{teal}" stroke-width="64" stroke-linecap="round"/>'
        f'<circle cx="196" cy="-196" r="74" fill="{teal}"/>'
        # The two lanes that meet at the base.
        f'<path d="M -230 -270 L -230 230 L 270 230" fill="none" stroke="{gold}" stroke-width="104" '
        f'stroke-linecap="round" stroke-linejoin="round"/>'
    )
    node = f'<circle cx="196" cy="-196" r="30" fill="{hole}"/>'
    if mono:  # cut the node's centre out of the silhouette
        return (f'<mask id="cut"><rect x="-600" y="-600" width="1200" height="1200" fill="#fff"/>{node}</mask>'
                f'<g mask="url(#cut)">{body}</g>')
    return body + node


def doc(w, h, body):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">'
            f'<defs>{DEFS}</defs>{body}</svg>')


def write(name, svg, out, width=None):
    src = os.path.join(HERE, name + '.svg')
    with open(src, 'w') as handle:
        handle.write(svg)
    target = os.path.join(ROOT, out)
    os.makedirs(os.path.dirname(target), exist_ok=True)
    cmd = ['rsvg-convert', src, '-o', target]
    if width:
        cmd += ['-w', str(width)]
    subprocess.run(cmd, check=True)
    print('wrote', out)


def placed(scale, x=512, y=512, mono=None):
    return f'<g transform="translate({x} {y}) scale({scale})">{mark(mono)}</g>'


# A faint ring of the map's shape behind the mark gives the flat square some depth.
BACKDROP = ('<rect width="1024" height="1024" fill="url(#deep)"/>'
            f'<rect x="132" y="132" width="760" height="760" rx="150" fill="none" stroke="{GOLD}" '
            'stroke-opacity="0.16" stroke-width="6"/>')

icon = doc(1024, 1024, BACKDROP + placed(1.0, 506, 530))
write('icon', icon, 'assets/images/icon.png')
write('icon', icon, 'store/icon-1024.png')
write('icon', icon, 'store/play/icon-512.png', 512)

# Android crops the foreground to a circle or squircle: the mark stays inside the middle 60%.
write('adaptive-foreground', doc(1024, 1024, placed(0.62, 508, 522)), 'assets/images/android-icon-foreground.png')
write('adaptive-monochrome', doc(1024, 1024, placed(0.62, 508, 522, mono='#FFFFFF')),
      'assets/images/android-icon-monochrome.png')
write('splash', doc(1024, 1024, placed(1.25, 500, 540)), 'assets/images/splash-icon.png', 512)

feature = doc(1024, 500, (
    '<rect width="1024" height="500" fill="url(#deep)"/>'
    + placed(0.5, 190, 258)
    + f'<text x="372" y="250" font-family="Georgia, serif" font-weight="700" font-size="104" fill="#F0E6D2">Lanewise</text>'
    + f'<text x="376" y="312" font-family="Helvetica Neue, Arial, sans-serif" font-size="30" fill="{GOLD}">'
      'Match history, builds and map replays</text>'
))
write('feature-graphic', feature, 'store/play/feature-graphic.png')
