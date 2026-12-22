# Builds monkey-arena/pixel.css: our own 5x7 pixel font (a real TrueType file, made here, embedded in the CSS).
# Usage: python tools/build-pixel-font.py
import base64, struct

# each letter is 7 rows of 5 bits, top to bottom
G = {
 'A': '0E 11 11 1F 11 11 11', 'B': '1E 11 11 1E 11 11 1E', 'C': '0E 11 10 10 10 11 0E', 'D': '1E 11 11 11 11 11 1E', 'E': '1F 10 10 1E 10 10 1F',
 'F': '1F 10 10 1E 10 10 10', 'G': '0E 11 10 17 11 11 0F', 'H': '11 11 11 1F 11 11 11', 'I': '0E 04 04 04 04 04 0E', 'J': '07 02 02 02 02 12 0C',
 'K': '11 12 14 18 14 12 11', 'L': '10 10 10 10 10 10 1F', 'M': '11 1B 15 15 11 11 11', 'N': '11 19 15 13 11 11 11', 'O': '0E 11 11 11 11 11 0E',
 'P': '1E 11 11 1E 10 10 10', 'Q': '0E 11 11 11 15 12 0D', 'R': '1E 11 11 1E 14 12 11', 'S': '0F 10 10 0E 01 01 1E', 'T': '1F 04 04 04 04 04 04',
 'U': '11 11 11 11 11 11 0E', 'V': '11 11 11 11 11 0A 04', 'W': '11 11 11 15 15 1B 11', 'X': '11 11 0A 04 0A 11 11', 'Y': '11 11 0A 04 04 04 04', 'Z': '1F 01 02 04 08 10 1F',
 '0': '0E 11 13 15 19 11 0E', '1': '04 0C 04 04 04 04 0E', '2': '0E 11 01 02 04 08 1F', '3': '1E 01 01 0E 01 01 1E', '4': '02 06 0A 12 1F 02 02',
 '5': '1F 10 1E 01 01 11 0E', '6': '06 08 10 1E 11 11 0E', '7': '1F 01 02 04 08 08 08', '8': '0E 11 11 0E 11 11 0E', '9': '0E 11 11 0F 01 02 0C',
 '.': '00 00 00 00 00 0C 0C', ',': '00 00 00 00 0C 04 08', '!': '04 04 04 04 04 00 04', '?': '0E 11 01 02 04 00 04', ':': '00 0C 0C 00 0C 0C 00', ';': '00 0C 0C 00 0C 04 08',
 "'": '04 04 08 00 00 00 00', '"': '0A 0A 00 00 00 00 00', '-': '00 00 00 1F 00 00 00', '+': '00 04 04 1F 04 04 00', '=': '00 00 1F 00 1F 00 00', '/': '01 01 02 04 08 10 10',
 '\\': '10 10 08 04 02 01 01', '(': '02 04 08 08 08 04 02', ')': '08 04 02 02 02 04 08', '[': '0E 08 08 08 08 08 0E', ']': '0E 02 02 02 02 02 0E', '<': '02 04 08 10 08 04 02', '>': '08 04 02 01 02 04 08',
 '*': '00 04 15 0E 15 04 00', '#': '0A 0A 1F 0A 1F 0A 0A', '%': '18 19 02 04 08 13 03', '&': '0C 12 14 08 15 12 0D', '@': '0E 11 17 15 17 10 0E', '_': '00 00 00 00 00 00 1F', '$': '04 0F 14 0E 05 1E 04',
 '^': '04 0A 11 00 00 00 00', '~': '00 00 08 15 02 00 00', '|': '04 04 04 04 04 04 04', '{': '02 04 04 08 04 04 02', '}': '08 04 04 02 04 04 08', '`': '08 04 00 00 00 00 00',
 '\u2019': '04 04 08 00 00 00 00', '\u00b7': '00 00 00 0C 0C 00 00', '\u2026': '00 00 00 00 00 00 15', '\u203c': '0A 0A 0A 0A 0A 00 0A',
 '\U0001F34C': '02 03 03 03 07 1E 0C', '\u23f1': '0E 15 15 17 11 11 0E', '\U0001F480': '0E 1F 15 1F 0E 0A 00', '\u270a': '00 15 1F 1F 1F 0E 0E', '\u2691': '1F 1F 1F 10 10 10 10',
}
PX, ADV = 100, 600
# accented capitals (Spanish, French, Portuguese): the mark sits two rows above the letter, the cedilla two rows below
MARKS = {'acute': '02 04', 'grave': '08 04', 'circ': '04 0A', 'tilde': '0D 16', 'uml': '0A 00'}
for ch, base, mark in [(c, b, m) for m, s in [('acute', 'ÁAÉEÍIÓOÚU'), ('grave', 'ÀAÈEÌIÒOÙU'), ('circ', 'ÂAÊEÎIÔOÛU'), ('tilde', 'ÃAÑNÕO'), ('uml', 'ËEÏIÜU')] for c, b in zip(s[::2], s[1::2])]:
    G[ch] = MARKS[mark] + ' ' + G[base]
G['Ç'] = G['C'] + ' 04 0C'
TOP = {c: 8 for c in G if len(G[c].split()) == 9 and c != 'Ç'}
G['¡'] = '04 00 04 04 04 04 04'
G['¿'] = '04 00 04 08 10 11 0E'
chars = [' '] + sorted(G)
# the letter I is only 3 wide: move it to the left edge and give it less room, or it leaves a hole ("BANDI TS")
NARROW = set('IÍÌÎÏ')
for c in NARROW: G[c] = ' '.join('%02X' % ((int(v, 16) << 1) & 0x1F) for v in G[c].split())

def glyph(rows, top=6):
    squares = []
    for r, row in enumerate(rows):
        x = 0
        while x < 5:
            if row >> (4 - x) & 1:
                e = x
                while e < 5 and row >> (4 - e) & 1: e += 1
                squares.append((x * PX, (top - r) * PX, e * PX, (top + 1 - r) * PX)); x = e
            else: x += 1
    if not squares: return b''
    pts, ends = [], []
    for x0, y0, x1, y1 in squares:          # clockwise
        pts += [(x0, y0), (x0, y1), (x1, y1), (x1, y0)]; ends.append(len(pts) - 1)
    xs, ys = [p[0] for p in pts], [p[1] for p in pts]
    d = struct.pack('>hhhhh', len(ends), min(xs), min(ys), max(xs), max(ys)) + struct.pack('>%dH' % len(ends), *ends) + struct.pack('>H', 0) + bytes([1]) * len(pts)
    px = py = 0; bx = by = b''
    for x, y in pts: bx += struct.pack('>h', x - px); px = x
    for x, y in pts: by += struct.pack('>h', y - py); py = y
    d += bx + by
    return d + b'\0' * (-len(d) % 4)

glyphs = [glyph([0x1F, 0x11, 0x11, 0x11, 0x11, 0x11, 0x1F])] + [b'' if c == ' ' else glyph([int(v, 16) for v in G[c].split()], TOP.get(c, 6)) for c in chars]
ids = {c: i + 1 for i, c in enumerate(chars)}
for c in list(ids):
    if c.isupper() and len(c.lower()) == 1: ids[c.lower()] = ids[c]
glyf = b''.join(glyphs); loca, at = [], 0
for g in glyphs: loca.append(at); at += len(g)
loca.append(at); loca = struct.pack('>%dI' % len(loca), *loca)
n = len(glyphs)
head = struct.pack('>IIIIHHqqhhhhHHhhh', 0x00010000, 0x00010000, 0, 0x5F0F3CF5, 3, 800, 0, 0, 0, -200, 500, 900, 0, 8, 2, 1, 0)
hhea = struct.pack('>IhhhHhhhhhhhhhhhH', 0x00010000, 800, -100, 0, ADV, 0, 100, 500, 1, 0, 0, 0, 0, 0, 0, 0, n)
maxp = struct.pack('>IHHHHHHHHHHHHHH', 0x00010000, n, 220, 55, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0)
hmtx = b''.join(struct.pack('>Hh', 400 if c in NARROW else ADV, 0) for c in [None] + chars)
# character map: format 4 for the ordinary plane, format 12 for the little pictures above it
pairs = sorted((ord(c), i) for c, i in ids.items())
bmp = [(c, i) for c, i in pairs if c < 0xFFFF]
segs = [(c, c, (i - c) & 0xFFFF) for c, i in bmp] + [(0xFFFF, 0xFFFF, 1)]
sc = len(segs); es = 0
while 2 ** (es + 1) <= sc: es += 1
sr = 2 * 2 ** es
f4 = struct.pack('>HHHHHHH', 4, 16 + 8 * sc, 0, sc * 2, sr, es, sc * 2 - sr) + struct.pack('>%dH' % sc, *[s[1] for s in segs]) + b'\0\0' + struct.pack('>%dH' % sc, *[s[0] for s in segs]) + struct.pack('>%dH' % sc, *[s[2] for s in segs]) + struct.pack('>%dH' % sc, *[0] * sc)
f12 = struct.pack('>HHIII', 12, 0, 16 + 12 * len(pairs), 0, len(pairs)) + b''.join(struct.pack('>III', c, c, i) for c, i in pairs)
cmap = struct.pack('>HHHHIHHI', 0, 2, 3, 1, 20, 3, 10, 20 + len(f4)) + f4 + f12
names = [(1, 'ArenaPixel'), (2, 'Regular'), (3, 'ArenaPixel 1'), (4, 'ArenaPixel'), (5, 'Version 1.0'), (6, 'ArenaPixel')]
strs, recs = b'', b''
for nid, s in names:
    e = s.encode('utf-16-be'); recs += struct.pack('>HHHHHH', 3, 1, 0x409, nid, len(e), len(strs)); strs += e
name = struct.pack('>HHH', 0, len(names), 6 + 12 * len(names)) + recs + strs
os2 = struct.pack('>HhHHHhhhhhhhhhhh10sIIII4sHHHhhhHHIIhhHHH', 4, ADV, 400, 5, 0, 500, 500, 0, 100, 500, 500, 0, 400, 100, 300, 0, b'\0' * 10, 1, 0, 0, 0, b'NONE', 0x40, 32, 0xFFFF, 800, -100, 0, 800, 100, 1, 0, 500, 700, 0, 32, 1)
post = struct.pack('>IIhhIIIII', 0x00030000, 0, -100, 50, 0, 0, 0, 0, 0)
tables = sorted({b'OS/2': os2, b'cmap': cmap, b'glyf': glyf, b'head': head, b'hhea': hhea, b'hmtx': hmtx, b'loca': loca, b'maxp': maxp, b'name': name, b'post': post}.items())
def csum(d): d += b'\0' * (-len(d) % 4); return sum(struct.unpack('>%dI' % (len(d) // 4), d)) & 0xFFFFFFFF
nt = len(tables); es = 0
while 2 ** (es + 1) <= nt: es += 1
off = 12 + 16 * nt; directory, body = b'', b''
for tag, d in tables:
    directory += struct.pack('>4sIII', tag, csum(d), off + len(body), len(d)); body += d + b'\0' * (-len(d) % 4)
font = struct.pack('>IHHHH', 0x00010000, nt, 16 * 2 ** es, es, nt * 16 - 16 * 2 ** es) + directory + body
# head's loca format flag: 1 = long offsets
i = font.index(b'head'); hoff = struct.unpack('>I', font[i + 8:i + 12])[0]
font = font[:hoff + 50] + struct.pack('>h', 1) + font[hoff + 52:]
adj = (0xB1B0AFBA - csum(font)) & 0xFFFFFFFF
font = font[:hoff + 8] + struct.pack('>I', adj) + font[hoff + 12:]
open('monkey-arena/pixel.css', 'w', newline='\n').write("/* built by tools/build-pixel-font.py */\n@font-face{font-family:'ArenaPixel';src:url(data:font/ttf;base64," + base64.b64encode(font).decode() + ") format('truetype');font-display:block}\n")
print(len(chars), 'glyphs,', len(font), 'bytes')
