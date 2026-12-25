# Impostor's lobby music, drawn from scratch: python3 tools/impostor-lobby.py [outdir]
# Same instruments as tools/impostor-sounds.py (plucked bass, low strings, a
# glassy bell), nothing sampled, nothing copied, no licence to carry.
from tune_kit import *

# ── the lobby, the first page and the results: the same street before anyone
# has moved. 90 beats a minute, 24 bars, exactly 64 s, so it can stand under a
# long wait: four slow chords, a bass that takes two steps and stops, and a
# lonely bell-like line that is never twice the same. No clock, no snaps. ──
B=2/3; sw=.66; m=np.zeros(int(round(96*B*SR)))
CH=[('A2',('A3','C4','E4')),('F2',('A3','C4','F4')),('D3',('A3','D4','F4')),('E2',('G#3','B3','E4')),
    ('A2',('A3','C4','E4')),('F2',('G3','A3','C4')),('B2',('A3','D4','F4')),('E2',('G#3','B3','D4'))]          # three bars each
for k,(b0,ns) in enumerate(CH):
    five=2**(6/12) if b0=='B2' else 1.5   # over B the fifth is F, as in its chord
    at=k*12*B; d=12*B+2.4; add(m,strings([hz(n) for n in ns],d,1150,[(0,0),(1.9,.8),(d-3.2,1),(d,0)]),at,.62)
    add(m,pluck(hz(b0),1.6),at,.85); add(m,pluck(hz(b0)*five,1.2),at+3*B,.42); add(m,pluck(hz(b0),1.4),at+4*B,.6)
    add(m,pluck(hz(b0),1.2),at+(8+sw)*B,.45); add(m,pluck(hz(b0)*(2**(-1/12) if k%2 else five),1.2),at+9*B,.5)
    for b in range(12):
        if b%2: add(m,brush(.2),at+b*B,.05)
TUNE=[(2,'E5',1),(3,'D#5',.7),(4,'E5',.9),(7,'C5',.8), (14,'A4',.9),(16,'C5',.8),(16+sw,'B4',.6),(17,'A4',.8), (26,'F5',.9),(28,'E5',.8),(29,'D5',.8),(31,'A4',.7), (38,'G#4',.9),(40,'B4',.8),(42,'E5',.9),
      (51,'C5',.8),(51+sw,'E5',.7),(52,'A5',.8),(55,'G#5',.6), (62,'G5',.7),(64,'E5',.8),(65,'C5',.7), (75,'D5',.8),(76,'F5',.8),(77,'E5',.7),(79,'B4',.7), (86,'G#4',.8),(88,'D5',.8),(89,'C5',.7),(90,'B4',.9)]
for b,n,g in TUNE: add(m,vibe(hz(n),2.6,4.2,.35),b*B,.34*g)
for b,n in [(22,'E4'),(22.5,'F4'),(23,'E4'),(46,'B4'),(46.5,'C5'),(47,'B4'),(70,'E4'),(70.5,'D#4'),(71,'E4'),(94,'G#4'),(94.5,'A4'),(95,'G#4')]: add(m,pluck(hz(n),.5,2800,.985),b*B,.20)   # someone creeping past, far off
loopfile('imp-bed-lobby',wetloop(m,1.8,.34),.62)
