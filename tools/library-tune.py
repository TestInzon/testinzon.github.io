# The music of "What's that verse again?", drawn from scratch: python3 tools/library-tune.py [outdir]
# A light walk along the shelves: plucked bass, a glassy bell with the tune, pizzicato, brushes, a finger snap,
# and a page that turns where a drummer would play a fill. Same instruments as tools/impostor-lobby.py
# (tune_kit.py), nothing sampled, nothing copied, no licence to carry. All of it in F major, never a sad turn.
from tune_kit import *

# 104 beats a minute, swung. Two parts of the same walk, so one can take over from the other:
#   wh-calm  24 bars, 96 beats, 720/13 s: the tune, for the lobby and the results
#   wh-play  16 bars, 64 beats, 480/13 s: bass, brushes and a few far bells; nobody looking for a verse has a tune in the way
B=60/104; sw=.64
def pizz(f,d=.5): return pluck(f,d,3000,.984)
def page():                                        # a leaf that turns: a soft rush up, a small tap as it lands
    t=T(.34); x=bp(R.standard_normal(len(t)),1400,6200)*np.interp(t,[0,.2,.26,.34],[0,.55,1,0]); k=T(.05); x[int(.27*SR):int(.27*SR)+len(k)]+=.8*bp(R.standard_normal(len(k)),500,1800)*np.exp(-k*90); return fade(x)
F=('F2','C3',('A3','C4','D4')); D=('D2','A2',('A3','C4','F4')); G=('G2','D3',('A#3','D4','F4')); C=('C3','G2',('A#3','C4','E4')); Bb=('A#2','F2',('A#3','D4','F4')); A=('A2','E3',('G3','C4','E4'))
def bed(bars,chords,strength,full):
    global m; m=np.zeros(int(round(bars*4*B*SR)))
    for k in range(bars):
        b0,b5,ns=chords[k%len(chords)]; at=k*4*B; nx=chords[(k+1)%len(chords)][0]
        if k%2==0: add(m,strings([hz(n) for n in ns],8*B+1.2,1300,[(0,0),(1.1,.8),(8*B-.8,1),(8*B+1.2,0)]),at,.30*strength)
        add(m,pluck(hz(b0),1.0),at,.80); add(m,pluck(hz(b5),.8),at+2*B,.55)
        if full or k%2: add(m,pluck(hz(nx)*2**(-1/12 if k%4==3 else 2/12),.5),at+(3+sw)*B,.34)       # a step towards the next one
        for b,g in ((1,.30),(1+sw,.16),(3,.30)): 
            for n in ns[1:]: add(m,pizz(hz(n)),at+b*B,g*strength)
        for b in range(4):
            add(m,brush(.15),at+b*B,.10 if b%2 else .05); add(m,brush(.09),at+(b+sw)*B,.045)
        if full: add(m,snap(),at+1*B,.10); add(m,snap(),at+3*B,.13)
        if k%8==7: add(m,page(),at+2.4*B,.30)
def tune(notes,g,ring=1.7):
    for b,n,v in notes: add(m,vibe(hz(n),ring,4.6,.42),b*B,g*v)

reseed(5); bed(24,[F,D,G,C, F,A,Bb,C],1,True)
s=sw
A1=[(0,'C5',.9),(1,'A4',.7),(1+s,'C5',.7),(2,'D5',.9),(3,'C5',.7), (4,'F5',1),(5+s,'E5',.7),(6,'D5',.8), (8,'D5',.9),(9,'A#4',.7),(9+s,'D5',.7),(10,'E5',.9),(11,'D5',.7), (12,'G5',1),(13+s,'E5',.7),(14,'C5',.8)]
A2=[(16,'C5',.9),(17,'A4',.7),(17+s,'C5',.7),(18,'F5',.9),(19,'A5',.9), (20,'G5',1),(21+s,'E5',.7),(22,'C5',.7),(22+s,'D5',.7), (24,'F5',.9),(25,'D5',.7),(25+s,'F5',.7),(26,'G5',.9),(27,'F5',.7), (28,'E5',.9),(29,'G5',.8),(30,'C6',.9)]
B1=[(32,'A5',1),(33+s,'G5',.6),(34,'F5',.8),(35,'C5',.6), (36,'D5',.8),(37,'F5',.7),(38,'A5',.9), (40,'A#5',1),(41+s,'A5',.6),(42,'G5',.8),(43,'D5',.6), (44,'E5',.8),(45,'G5',.7),(46,'A#5',.8),(46+s,'G5',.6)]
B2=[(48,'A5',.9),(49,'F5',.7),(49+s,'A5',.7),(50,'C6',1), (52,'G5',.8),(53,'E5',.7),(54,'G5',.8), (56,'F5',.9),(57,'D5',.7),(57+s,'F5',.7),(58,'D5',.7), (60,'C5',.8),(61,'E5',.7),(62,'G5',.8)]
tune(A1+A2+B1+B2+[(b+64,n,v) for b,n,v in A1]+[(80,'C5',.9),(81,'F5',.8),(82,'A5',.9), (84,'G5',.9),(85+s,'E5',.7),(86,'G5',.7), (88,'F5',.9),(89,'D5',.7),(90,'A#4',.7), (92,'C5',.8),(92+s,'D5',.6),(93,'E5',.7),(94,'G5',.7)],.40)
for b in (7,23,39,55,71,87): add(m,pizz(hz('F5')),b*B,.16); add(m,pizz(hz('A5')),(b+s)*B,.13)          # somebody taps two spines in passing
loopfile('wh-calm',wetloop(m,1.5,.28),.60)

reseed(9); bed(16,[F,D,G,C, F,A,Bb,C],.62,False)
tune([(6,'A5',.7),(6+s,'C6',.5), (22,'D5',.6),(23,'F5',.6), (38,'C6',.6),(38+s,'A5',.5), (54,'F5',.6),(54+s,'A5',.5),(55,'C6',.5)],.24,2.4)
loopfile('wh-play',wetloop(m,1.7,.34),.52)
