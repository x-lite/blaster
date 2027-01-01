# Usage: python3 docs/wiring.py docs/wiring.svg [rows]   (rows defaults to 3; match MATRIX_ROWS)
import sys
out = sys.argv[1]
NROWS = int(sys.argv[2]) if len(sys.argv) > 2 else 3
ROW_PITCH = 170
T = (NROWS - 3) * ROW_PITCH  # everything below the title is drawn for 3 rows, then shifted by T
W, H = 1200, 1130 + T
C = dict(v5='#d0342c', gnd='#222', v3='#e08a00', din='#1e9e4a', cs='#0a9396', clk='#2463c9', jx='#8a3ffc', jy='#d6457f')
e = []
def a(s): e.append(s)
def wire(pts, col, w=3):
    a('<polyline fill="none" stroke="%s" stroke-width="%d" stroke-linejoin="round" stroke-linecap="round" points="%s"/>' % (col, w, ' '.join('%d,%d' % p for p in pts)))
def dot(x, y, col): a('<circle cx="%d" cy="%d" r="5" fill="%s"/>' % (x, y, col))
def text(x, y, s, size=13, anchor='start', weight='normal', fill='#222'):
    a('<text x="%d" y="%d" font-size="%d" text-anchor="%s" font-weight="%s" fill="%s">%s</text>' % (x, y, size, anchor, weight, fill, s))

a('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 %d %d" font-family="Helvetica, Arial, sans-serif">' % (W, H))
a('<rect width="100%" height="100%" fill="#fff"/>')
text(30, 34, 'Blaster: %d-row display wiring (breadboard)' % NROWS, 22, weight='bold')
text(1170, 34, 'Dot = connection. Crossing wires without a dot are not connected.', 12, 'end', fill='#666')
a('<g transform="translate(0,%d)">' % T)

# ---- Matrix rows: (name, y, chain indices left->right, game y range, notes, turned 180°) ----
# Matches display.ts with DISPLAY_LAYOUT = SerpentineFromBottom: the chain climbs from the bottom row, and every
# second row is turned 180°, so each DOUT sits beside the next row's DIN.
# Row r (0 = bottom) is drawn at y = 400 - r * ROW_PITCH, so the bottom row stays beside the breadboard.
rows = []
for r in range(NROWS - 1, -1, -1):
    g = NROWS - 1 - r
    rot = r % 2 == 1
    idx = range(g * 4 + 3, g * 4 - 1, -1) if rot else range(g * 4, g * 4 + 4)
    name = 'Row %d' % (r + 1) + (' (bottom)' if r == 0 else ' (top)' if r == NROWS - 1 else '')
    notes = ['chain group %d' % g]
    if rot: notes.append('turned 180°')
    if r == 0: notes.append('first after micro:bit')
    elif r == NROWS - 1: notes.append('last on chain')
    rows.append((name, 400 - r * ROW_PITCH, idx, 'y %d–%d' % (r * 8, r * 8 + 7), notes, rot))
top_y = rows[0][1]
top_vcc, top_gnd = (top_y + 100, top_y + 80) if rows[0][5] else (top_y + 20, top_y + 40)
for name, y, idx, yr, grp, rot in rows:
    a('<rect x="270" y="%d" width="660" height="120" rx="6" fill="#1d3b2a"/>' % y)
    for i, n in enumerate(idx):
        mx = 300 + i * 150
        a('<rect x="%d" y="%d" width="146" height="112" rx="3" fill="#0d0d0d"/>' % (mx + 2, y + 4))
        for r in range(8):
            for c in range(8):
                a('<circle cx="%.1f" cy="%.1f" r="4.2" fill="#5a1410"/>' % (mx + 19 + c * 16, y + 12 + r * 13.7))
        text(mx + 75, y + 116, 'chain #%d' % n, 11, 'middle', fill='#9fd3b0')
    # headers
    # turning the module 180° swaps the headers left/right and reverses their pin order
    out_pins, in_pins = ['VCC', 'GND', 'DOUT', 'CS', 'CLK'], ['VCC', 'GND', 'DIN', 'CS', 'CLK']
    headers = ((270, in_pins[::-1]), (900, out_pins[::-1])) if rot else ((270, out_pins), (900, in_pins))
    for hx, labels in headers:
        a('<rect x="%d" y="%d" width="30" height="112" fill="#2b5a3e"/>' % (hx, y + 4))
        for k, lab in enumerate(labels):
            py = y + 20 + k * 20
            px = hx if hx == 270 else hx + 30
            a('<rect x="%d" y="%d" width="8" height="8" fill="#d4af37"/>' % (px - 4, py - 4))
            text(hx + 15, py + 4, lab, 9, 'middle', fill='#fff')
    text(20, y + 40, name, 15, weight='bold')
    text(20, y + 60, 'game ' + yr, 12, fill='#555')
    for k, line in enumerate(grp):
        text(20, y + 77 + k * 17, line, 12, fill='#555')
caption = '%d × 4-in-1 MAX7219 modules, viewed from the LED side.' % NROWS
if NROWS > 1:
    caption += ' Rows 1, 3, …: DIN on the right. Rows 2, 4, …: turned 180°, DIN on the left.'
else:
    caption += ' DIN on the right.'
text(600, 548, caption, 13, 'middle', fill='#444')

# ---- Breadboard ----
a('<rect x="30" y="590" width="1140" height="282" rx="10" fill="#f4f0e6" stroke="#d8d0bc"/>')
for yy in range(668, 812, 14):
    for xx in range(50, 1160, 14):
        a('<rect x="%d" y="%d" width="4" height="4" fill="#d9d1bf"/>' % (xx, yy))
for yy, col, lab in ((612, C['v3'], '+3V (from micro:bit)'), (634, C['gnd'], 'GND'), (826, C['gnd'], 'GND'), (848, C['v5'], '+5V (from supply)')):
    a('<line x1="40" y1="%d" x2="1160" y2="%d" stroke="%s" stroke-width="2" stroke-dasharray="2 4"/>' % (yy, yy, col))
    text(44, yy - 4, lab, 10, fill=col)

# 5V supply
a('<rect x="50" y="690" width="140" height="110" rx="6" fill="#30343a"/>')
text(120, 722, '5V supply', 14, 'middle', 'bold', '#fff')
text(120, 742, 'USB breadboard', 11, 'middle', fill='#ccc')
text(120, 757, 'power module', 11, 'middle', fill='#ccc')
text(120, 775, '≥ 2 A', 11, 'middle', fill='#ccc')
wire([(80, 800), (80, 826)], C['gnd']); dot(80, 826, C['gnd'])
wire([(160, 800), (160, 848)], C['v5']); dot(160, 848, C['v5'])

# Joystick: pins on right edge, top->bottom VCC, GND, VRy, VRx, SW
a('<rect x="210" y="680" width="130" height="120" rx="6" fill="#30343a"/>')
a('<circle cx="268" cy="740" r="34" fill="#555"/><circle cx="268" cy="740" r="18" fill="#222"/>')
text(268, 814, 'Analog joystick', 12, 'middle', 'bold')
jp = [('VCC', 700), ('GND', 720), ('VRy', 740), ('VRx', 760), ('SW', 780)]
for lab, py in jp:
    a('<rect x="336" y="%d" width="8" height="8" fill="#d4af37"/>' % (py - 4))
    text(330, py + 4, lab, 9, 'end', fill='#fff')
text(352, 784, 'n/c', 10, fill='#888')

# micro:bit breakout
a('<rect x="440" y="690" width="360" height="100" rx="6" fill="#1b1b1b"/>')
mp = [('P0', 470), ('P2', 510), ('P13', 570), ('P14', 610), ('P15', 650), ('P16', 690), ('3V', 740), ('GND', 780)]
for lab, px in mp:
    a('<rect x="%d" y="686" width="10" height="10" fill="#d4af37"/>' % (px - 5))
    text(px, 714, lab, 11, 'middle', 'bold', '#fff')
text(620, 748, 'micro:bit (V1 or V2)', 14, 'middle', 'bold', '#fff')
text(620, 767, 'on an edge-connector breakout', 11, 'middle', fill='#bbb')
text(610, 732, 'n/c', 9, 'middle', fill='#888')

# capacitor across 5V rail
a('<rect x="978" y="772" width="44" height="34" rx="8" fill="#2c4fa3"/>')
text(1000, 794, '1000µF', 10, 'middle', fill='#fff')
text(1000, 766, '+', 12, 'middle', 'bold', C['v5'])
wire([(990, 806), (990, 826)], C['gnd'], 2); dot(990, 826, C['gnd'])
wire([(1010, 806), (1010, 848)], C['v5'], 2); dot(1010, 848, C['v5'])

# ---- micro:bit + joystick to the 3V rail ----
wire([(740, 690), (740, 612)], C['v3']); dot(740, 612, C['v3'])
wire([(780, 690), (780, 634)], C['gnd']); dot(780, 634, C['gnd'])
wire([(340, 700), (355, 700), (355, 612)], C['v3']); dot(355, 612, C['v3'])
wire([(340, 720), (370, 720), (370, 634)], C['gnd']); dot(370, 634, C['gnd'])
wire([(340, 740), (390, 740), (390, 648), (510, 648), (510, 690)], C['jy'])
wire([(340, 760), (405, 760), (405, 660), (470, 660), (470, 690)], C['jx'])

# ---- Display power: buses up the right side, one tap per row ----
wire([(1080, 826), (1080, top_gnd)], C['gnd']); dot(1080, 826, C['gnd']); dot(1080, 634, C['gnd'])
wire([(1120, 848), (1120, top_vcc)], C['v5']); dot(1120, 848, C['v5'])
for _, y, _i, _y, _g, rot in rows:
    vcc, gnd = (y + 100, y + 80) if rot else (y + 20, y + 40)
    wire([(1120, vcc), (930, vcc)], C['v5']); dot(1120, vcc, C['v5'])
    wire([(1080, gnd), (930, gnd)], C['gnd']); dot(1080, gnd, C['gnd'])

# ---- micro:bit signals to bottom row DIN/CS/CLK ----
wire([(570, 690), (570, 560), (970, 560), (970, 500), (930, 500)], C['clk'])
wire([(690, 690), (690, 572), (990, 572), (990, 480), (930, 480)], C['cs'])
wire([(650, 690), (650, 584), (1010, 584), (1010, 460), (930, 460)], C['din'])

# ---- Chain: short links at the row ends ----
for r in range(NROWS - 1):
    L = 400 - r * ROW_PITCH   # lower row
    U = L - ROW_PITCH         # row above
    if r % 2 == 0:
        # normal row's DOUT/CS/CLK (left) -> turned row's DIN/CS/CLK (left, pins reversed)
        wire([(270, L + 100), (210, L + 100), (210, U + 20), (270, U + 20)], C['clk'])
        wire([(270, L + 80), (225, L + 80), (225, U + 40), (270, U + 40)], C['cs'])
        wire([(270, L + 60), (240, L + 60), (240, U + 60), (270, U + 60)], C['din'])
    else:
        # turned row's DOUT/CS/CLK (right) -> normal row's DIN/CS/CLK (right)
        wire([(930, L + 20), (950, L + 20), (950, U + 100), (930, U + 100)], C['clk'])
        wire([(930, L + 40), (965, L + 40), (965, U + 80), (930, U + 80)], C['cs'])
        wire([(930, L + 60), (980, L + 60), (980, U + 60), (930, U + 60)], C['din'])

# ---- Legend ----
lx, ly = 30, 900
text(lx, ly, 'Wires', 15, weight='bold')
leg = [('v5', '+5V display power'), ('gnd', 'GND (all grounds joined)'), ('v3', '+3V logic power'), ('din', 'DIN / DOUT data'),
       ('cs', 'CS (LOAD)'), ('clk', 'CLK'), ('jx', 'Joystick X → P0'), ('jy', 'Joystick Y → P2')]
for i, (k, lab) in enumerate(leg):
    x = lx + (i % 2) * 190; y = ly + 22 + (i // 2) * 22
    a('<line x1="%d" y1="%d" x2="%d" y2="%d" stroke="%s" stroke-width="4" stroke-linecap="round"/>' % (x, y - 4, x + 26, y - 4, C[k]))
    text(x + 34, y, lab, 12)

nx = 450
text(nx, ly, 'Notes', 15, weight='bold')
notes = ['Power the display from its own 5V supply, not the micro:bit. A fully lit matrix can draw a few',
         'hundred mA; the micro:bit 3V pin gives about 90 mA (V1) or 270 mA (V2).',
         'Join all grounds. The micro:bit, joystick and 5V supply share GND through the bridged rails.',
         'Power the joystick from 3V, not 5V: the micro:bit analog inputs read 0–3.3 V.',
         'MAX7219 on 5V wants ≥ 3.5 V logic; the micro:bit gives 3.3 V. It usually works. If the display',
         'glitches, put a 74HCT125 level shifter on DIN, CS and CLK.',
         'The chain starts at the bottom row and climbs a row at a time. Set MATRIX_ROWS = %d in display.ts.' % NROWS,
         'Rows light top to bottom at start-up; another order means the chain is wired differently.',
         'Every second row is mounted upside down so every link is a short jumper; DISPLAY_LAYOUT ='
         'SerpentineFromBottom in display.ts turns those rows back the right way up.']
for i, n in enumerate(notes):
    bullet = i in (0, 2, 3, 4, 6, 8)
    text(nx + (0 if bullet else 12), ly + 22 + i * 19, ('• ' if bullet else '') + n, 12, fill='#333')
a('</g>')
a('</svg>')
open(out, 'w').write('\n'.join(e))
