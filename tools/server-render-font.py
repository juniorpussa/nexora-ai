#!/usr/bin/env python3
"""Instantiate the existing licensed NEXORA Montserrat variable font at 800.
Only local trusted repo font; no font download or fallback substitution.
"""
import sys
import json
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

if len(sys.argv) != 4:
    raise SystemExit('font input, output and caption text path required')
font = TTFont(sys.argv[1])
with open(sys.argv[3], encoding='utf-8') as source:
    requested = source.read().upper()
if any(ord(char) not in font.getBestCmap() for char in requested if not char.isspace()):
    raise SystemExit('caption glyph not covered by the approved Latin font')
font = instantiateVariableFont(font, {'wght': 800}, inplace=True, updateFontNames=True)
font.flavor = None
font.save(sys.argv[2])

cmap = font.getBestCmap()
widths = {char: font['hmtx'].metrics[cmap[ord(char)]][0] / font['head'].unitsPerEm for char in set(requested + " ") if ord(char) in cmap}
print(json.dumps(widths, ensure_ascii=False))
