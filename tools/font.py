"""Cuts Mona Sans down to what the site uses. python font.py SOURCE.woff2 OUT.woff2
The licence reserves the name "Mona" for the original, so the cut-down file is called Trowel Sans."""
import io, sys
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools import subset
f = TTFont(sys.argv[1]); o = subset.Options(); o.layout_features = ['kern', 'liga', 'calt', 'ccmp', 'locl', 'mark']; o.notdef_outline = True
s = subset.Subsetter(o); s.populate(unicodes=[*range(0x20, 0x7f), 0xa0, 0xa3, 0xa9, 0xb2, 0xb7, 0xd7, 0xe9, 0x2013, 0x2014, 0x2018, 0x2019, 0x201c, 0x201d, 0x2026, 0x2190, 0x2192, 0x2194, 0x2212]); s.subset(f)
b = io.BytesIO(); f.flavor = None; f.save(b); b.seek(0); f = instancer.instantiateVariableFont(TTFont(b), {'wght': (400, 800), 'wdth': (75, 100)})
for n in f['name'].names:
    if n.nameID in (1, 3, 4, 6, 16, 25): n.string = 'TrowelSans' if n.nameID in (3, 6, 25) else 'Trowel Sans'
f.flavor = 'woff2'; f.save(sys.argv[2])
