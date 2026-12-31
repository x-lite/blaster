import sys
out = sys.argv[1]
W, H = 1200, 1130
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
text(30, 34, 'Blaster: 3-row display wiring (breadboard)', 22, weight='bold')
text(1170, 34, 'Dot = connection. Crossing wires without a dot are not connected.', 12, 'end', fill='#666')

# ---- Matrix rows: (name, y, chain indices left->right, game y range, group, turned 180°) ----
# The middle module is turned 180° (ROW_ROTATED in display.ts), so its DIN is on the left
# beside the bottom row's DOUT, and its DOUT is on the right beside the top row's DIN.
rows = [('TOP row', 60, range(0, 4), 'y 16–23', 'chain group 0 · last on chain', False),
        ('MIDDLE row', 230, range(7, 3, -1), 'y 8–15', 'chain group 1 · turned 180°', True),
        ('BOTTOM row', 400, range(8, 12), 'y 0–7', 'chain group 2 · first after micro:bit', False)]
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
    text(20, y + 77, grp.split(' · ')[0], 12, fill='#555')
    if ' · ' in grp: text(20, y + 94, grp.split(' · ')[1], 12, fill='#555')
text(600, 548, 'Three 4-in-1 MAX7219 modules, viewed from the LED side. Top and bottom: DIN on the right. Middle: turned 180°, DIN on the left.', 13, 'middle', fill='#444')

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
wire([(1080, 826), (1080, 100)], C['gnd']); dot(1080, 826, C['gnd']); dot(1080, 634, C['gnd'])
wire([(1120, 848), (1120, 80)], C['v5']); dot(1120, 848, C['v5'])
for _, y, _i, _y, _g, rot in rows:
    vcc, gnd = (y + 100, y + 80) if rot else (y + 20, y + 40)
    wire([(1120, vcc), (930, vcc)], C['v5']); dot(1120, vcc, C['v5'])
    wire([(1080, gnd), (930, gnd)], C['gnd']); dot(1080, gnd, C['gnd'])

# ---- micro:bit signals to bottom row DIN/CS/CLK ----
wire([(570, 690), (570, 560), (970, 560), (970, 500), (930, 500)], C['clk'])
wire([(690, 690), (690, 572), (990, 572), (990, 480), (930, 480)], C['cs'])
wire([(650, 690), (650, 584), (1010, 584), (1010, 460), (930, 460)], C['din'])

# ---- Chain: short links at the row ends ----
# bottom DOUT/CS/CLK (left) -> middle DIN/CS/CLK (left, pins reversed because it is turned)
wire([(270, 500), (210, 500), (210, 250), (270, 250)], C['clk'])
wire([(270, 480), (225, 480), (225, 270), (270, 270)], C['cs'])
wire([(270, 460), (240, 460), (240, 290), (270, 290)], C['din'])
# middle DOUT/CS/CLK (right) -> top DIN/CS/CLK (right)
wire([(930, 250), (950, 250), (950, 160), (930, 160)], C['clk'])
wire([(930, 270), (965, 270), (965, 140), (930, 140)], C['cs'])
wire([(930, 290), (980, 290), (980, 120), (930, 120)], C['din'])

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
         'Chain order is taken from the code (ROW_CHAIN_GROUP = [2, 1, 0]). If rows light in the wrong order',
         'at start-up, change ROW_CHAIN_GROUP in display.ts rather than rewiring.',
         'The middle module is mounted upside down so every link is a short jumper; ROW_ROTATED',
         '= [false, true, false] in display.ts turns its picture back the right way up.']
for i, n in enumerate(notes):
    bullet = i in (0, 2, 3, 4, 6, 8)
    text(nx + (0 if bullet else 12), ly + 22 + i * 19, ('• ' if bullet else '') + n, 12, fill='#333')
a('</svg>')
open(out, 'w').write('\n'.join(e))
