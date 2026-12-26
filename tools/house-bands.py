# The ten bands of My house, read in by house-tune.py. Bars count from 0: 0-7 the tune, 8-15 the middle
# (bar 15 is the home's own joke, everybody else stops), 16-23 the tune again, fuller. The stings at the end of a
# press on the shop's button are played by the same people.
R8=lambda a,b: list(range(a,b))
ALL=R8(0,15)+R8(16,24)
def koala():
    """Koda sleeps twenty hours: a lullaby on an old piano, the clock ticks, and an alarm that nobody hears"""
    h=Home(11,.07); d=tools()
    h.p('lead','pno',A1,0,v=.45,leg=1.5,rel=.4,pan=-.1); h.p('lead','vib',B1,8,v=.8,leg=1.6,rel=.6,pan=.1); h.p('second','cla',below(B1),8,tr=0,v=.4,rel=.2,early=.03,pan=-.3)
    h.p('lead','pno',A2,16,v=.5,leg=1.5,rel=.4,pan=-.1); h.p('lead2','vib',A2,16,v=.6,leg=1.8,rel=.6,pan=.25); h.p('second','cla',below(A2,5),16,v=.4,rel=.2,early=.03,pan=-.3)
    h.arp('comp','harp',R8(0,8),(0,1,2,3,2,1,2,1),g=.8,leg=2.2,rel=.4); h.arp('comp','harp',R8(8,15),(0,2,3,4,3,2,3,2),g=.9,leg=2.2,rel=.4); h.arp('comp','harp',R8(16,24),(0,1,2,3,4,3,2,1),leg=2.2,rel=.4)
    h.hold('pad','vla',R8(4,15)+R8(16,24),g=.9,n=2); h.hold('pad','vc',R8(8,15)+R8(16,24),base=48,g=.7,n=1)
    h.bass('cbp',ALL,[(0,'r',1.8),(2,'5',1.4),(3.5,'n',.5)],v=.55,leg=1.1,rel=.2)
    for b in range(24):                                     # tick, tock: the clock never stops, not even for the alarm
        for t in range(4): h.s.hit('wood',d['wb'],b*4+t,.45,.5,.45,(5,-1)[t%2])
    h.pat('hat',d['shk'],'x...x.o.x...x.o.',ALL,.35,g=.8,pan=-.3); h.pat('kick',d['bd'],'x.........o.....',R8(4,15)+R8(16,24),.35); h.pat('hands',d['fd'],'........x.......',R8(8,15)+R8(16,24),.35)
    h.x('fx',alarm(1.15),60.5,.55,.3); h.x('fx',snore(1.7),60,1.0,-.15); h.x('fx',snore(1.7)*.6,94,.8,-.15)
    h.p('spark','glock',[('G5',.25),('C6',.25),('E6',.5)],23+3/4,v=.3,leg=3,rel=.6,pan=.3)
    return done(h,dict(lead=(1,-8,[(100,-6),(400,1),(2500,-2),(7000,-9)]),wood=(-15,-12,[(200,-8),(1500,0),(5000,-3)]),fx=(-9,-7,[(150,-10),(500,0),(6000,-6)]),hat=(-20,-18,None),comp=(-6,-9,[(120,-6),(700,0),(4000,-2)])),-20,1.6,4200)
def kangaroo():
    """Roo boxes: a gym with a loud radio, brass that jabs, a speed bag, and the bell"""
    h=Home(12,.03); d=tools(); s=h.s
    B=ALL; h.pat('kick',d['k'],'X..x..x...X..x.. X..x..x.x.X...x.',B,.85); h.pat('snare',d['s2'],'....X..o.o..X..o',B,.8); h.pat('hat',d['h'],'x.xox.xox.xox.xx',B,.6,pan=.25); h.pat('hands',d['caj'],'x..x..x.x..x..x.',B,.5,pan=-.3)
    h.bass('bass',B,[(0,'r',.5),(.75,'r',.25),(1.5,'o',.25),(1.75,'5',.25),(2,'r',.5),(2.75,'6',.25),(3,'5',.5),(3.5,'n',.5)],v=.9,leg=.7,rel=.04)
    h.p('lead','sax',A1,0,tr=0,v=.8,leg=.92,rel=.08,early=.02); h.comp('comp','clv',B,(.5,1.25,2.5,3.25),g=.9,v=.7,leg=.45)
    h.p('lead','tpt',B1,8,v=.8,leg=.92,rel=.07,early=.01,pan=-.1); h.p('second','sax',below(B1),8,v=.7,leg=.92,rel=.08,early=.02,pan=.2)
    h.p('lead','sax',A2,16,v=.9,leg=.92,rel=.08,early=.02,pan=.1); h.p('lead2','tpt',A2,16,v=.75,leg=.9,rel=.07,early=.01,pan=-.2); h.p('second','tb',below(A2,5),16,v=.6,leg=.92,rel=.08,early=.02,pan=.3)
    for b in R8(4,15)+R8(16,24):                            # one, two: the jabs
        for t in((1.5,1.75) if b%2 else (3.5,)): h.p('horn','tpts',[(tr3(CH[b][int(t>=2)],67)[1:],.25)],b+t/4,v=.9,g=.9,pan=-.25); h.p('horn','tbs',[(tr3(CH[b][int(t>=2)],55)[:2],.25)],b+t/4,v=.9,g=.8,pan=.25)
    for b in(3,7,11,19,22):                                 # the speed bag rolls into the next line
        for i in range(12): s.hit('toms',d['qn'],b*4+2+i/6,.45+.4*(i%3==0)+.1*i/12,.9,.4)
    h.x('fx',gong(),60,1.6,.1); s.hit('kick',d['k'],60,.9); h.pat('claps',d['cl'],'........x.x.x.xx',[15],.8); h.pat('toms',d['t2'],'............X.XX',[15],.8); h.x('fx',gong(n=1),92,.7,.1)
    h.pat('claps',d['cl'],'....x.......x...',R8(8,15)+R8(16,24),.7); s.hit('crash',d['c'],0,.7); s.hit('crash',d['c'],32,.8); s.hit('crash',d['c'],64,.9)
    return done(h,dict(claps=(-9,-12,[(300,-20),(1000,0),(9000,-2)]),lead=(1,-10,[(150,-10),(600,0),(2500,1),(8000,-3)]),fx=(-3,-8,None),kick=(-1.5,-26,[(40,0),(70,3),(250,-3),(2000,2),(4000,5)]),snare=(-4,-14,[(150,-4),(4000,2)]),toms=(-7,-13,None),horn=(-3,-10,[(120,-10),(600,0),(5000,0)])),-19,.8,7000)
def cockatoo():
    """Sunny is proud of the crest: a hair salon, bossa on the radio, scissors on the beat, a dryer, and the mirror at last"""
    h=Home(13); d=tools(); s=h.s; B=ALL
    h.p('lead','flu',A1,0,tr=12,v=.7,leg=.98,rel=.12,early=.03); h.p('second','vib',A1,0,v=.4,leg=1.4,rel=.4,g=.8,pan=.3)
    h.p('lead','clas' if 0 else 'cla',B1,8,v=.8,leg=.98,rel=.1,early=.03,pan=.05); h.p('second','flu',below(B1),8,tr=12,v=.5,rel=.12,early=.03,g=.7,pan=-.2)
    h.p('lead','flu',A2,16,tr=12,v=.8,leg=.98,rel=.12,early=.03); h.p('lead2','cla',below(A2,5),16,tr=12,v=.7,rel=.1,early=.03,pan=.25); h.p('second','vib',A2,16,v=.5,leg=1.4,rel=.4,pan=.35)
    h.comp('comp','fm',B,(0,1.5,3),base=57,v=.6,leg=.9,g=1); h.comp('comp','fm',B,(2.5,),base=57,v=.45,leg=.5,g=.8)
    h.bass('cbp',B,[(0,'r',1.4),(1.5,'5',.5),(2,'5',1.4),(3.5,'r',.5)],v=.7,leg=1,rel=.1)
    h.pat('hat',d['cab'],'x.xxx.xxx.xxx.xx',B,.55,pan=.3); h.pat('wood',d['clv'],'x..x..x...x..x.. x..x..x...x..x..'.replace(' ','')[:16]+'..x...x...x..x..'[:16],B,.55,pan=-.35); h.pat('kick',d['k'],'x.....xxx.....xx',B,.5); h.pat('hands',d['co'],'......x.......xx',B,.6,pan=-.25)
    for b in B:                                             # snip, snip-snip
        for i,t in enumerate((1,3,3.5) if b%2 else (1,3)): h.x('spark',snip(i+b%3),b*4+t,1,.4)
    for t in(3,3.25,3.5,3.75): h.x('spark',snip(int(t*4)),28+t,1.1,.3)
    h.x('fx',dryer(1.35),60,1,.1); s.hit('fx',d['bt'],62.4,.9,1.1,.2); h.p('horn','glock',[('C6',.25),('E6',.25),('G6',1)],15+2.5/4,v=.6,leg=3,rel=.6,pan=.3)
    return done(h,dict(spark=(-11,-14,None),wood=(-13,-12,None),hat=(-15,-18,[(500,-24),(2500,0),(12000,-4)]),fx=(-6,-10,None),lead=(1.5,-8,[(180,-12),(700,0),(3000,0),(9000,-4)])),-19,1.2,6500)
def kookaburra():
    """Kiki laughs all day: a comedy stage with a piano that needs tuning, a tuba, and a drummer for every joke"""
    h=Home(14,.10); d=tools(); s=h.s; B=ALL
    h.p('lead','clas',A1,0,tr=12,v=.8,leg=1,rel=.05); h.p('lead','cla',A1,0,tr=12,v=.7,leg=.9,rel=.06,early=.02,g=.7)
    h.p('lead','tpm',B1,8,v=.9,leg=.92,rel=.07,early=.02,pan=.1); h.p('second','cla',below(B1),8,v=.6,leg=.9,rel=.07,early=.02,pan=-.25)
    h.p('lead','cla',A2,16,tr=12,v=.85,leg=.92,rel=.06,early=.02,pan=-.1); h.p('lead2','tpm',A2,16,v=.8,leg=.9,rel=.07,early=.02,pan=.25); h.p('second','bsns',below(A2,7),16,tr=-12,v=.8,leg=1,rel=.05,pan=-.35)
    for b in B:                                             # oom-pah, on a piano and a tuba
        for t in(0,2): c=CH[b][int(t>=2)]; r=rt(c)-12; r=r if r>=31 else r+12; h.p('bass','tubas',[((r if t==0 else (r+7 if r+7<44 else r-5)),.8)],b+t/4,v=.8,g=1,rel=.06)
    h.comp('comp','pno',B,(1,3),base=60,v=.75,leg=.5,g=1); h.comp('comp','pno',B,(1,3),base=72,v=.7,leg=.4,g=.6,n=2); h.comp('comp','pno',R8(8,15)+R8(16,24),(1.5,3.5),base=60,v=.6,leg=.35,g=.6)
    h.pat('kick',d['k'],'x.......x.......',B,.5); h.pat('snare',d['s2'],'....x..o....x.oo',B,.4); h.pat('wood',d['wb'],'x...x.x.x...x.xx',B,.5,pan=.4); h.pat('hat',d['h'],'..x...x...x...x.',B,.45,pan=.25)
    h.x('fx',slide(67,84,.42),59.4,.8,.2); s.hit('snare',d['s2'],60,.8,1.4); s.hit('toms',d['t3'],60.5,.85,1.3); s.hit('crash',d['c'],61,.8,1.3,cut=.7); s.hit('kick',d['k'],61,.8)   # ba dum tss
    h.x('fx',laugh(1,9,430,.12),61.6,1.25,-.1); h.pat('claps',d['sc'],'..........x.xx.x',[15],.6); h.pat('claps',d['cl'],'............x.xx',[15],.7)
    s.hit('snare',d['s2'],94.6,.6); s.hit('toms',d['t3'],95,.7); s.hit('crash',d['c'],95.4,.6,1,cut=.5)
    return done(h,dict(claps=(-11,-10,[(300,-20),(1000,0),(9000,-2)]),wood=(-15,-12,None),crash=(-9,-10,[(200,-30),(600,-6),(5000,-2)]),snare=(-11,-13,None),comp=(-6,-10,[(150,-6),(700,0),(3000,2),(7000,-2)]),lead=(2,-9,[(180,-12),(700,0),(3000,1),(9000,-3)])),-19,.7,5500)
def magpie():
    """Maggie loves what shines: a museum at night, plucked strings on tiptoe, a harpsichord, and everything glitters"""
    h=Home(15); d=tools(); s=h.s; B=ALL
    h.p('lead','vlp',A1,0,v=.85,leg=1.3,rel=.2,pan=-.15); h.p('lead2','glock',A1,0,v=.5,leg=2,rel=.5,pan=.3)
    h.p('lead','obo',B1,8,v=.7,leg=.98,rel=.1,early=.02); h.p('second','glock',B1,8,v=.35,leg=2,rel=.5,pan=.35,g=.7)
    h.p('lead','hps',A2,16,tr=12,v=.85,leg=1.05,rel=.1); h.p('lead2','vlp',A2,16,v=.85,leg=1.3,rel=.2,pan=-.2); h.p('second','vln',below(A2,5),16,v=.45,leg=1,rel=.2,early=.05,att=.04,pan=-.3)
    h.arp('comp','hps',R8(0,15)+R8(16,24),(0,2,1,2,3,2,1,2),base=60,v=.7,leg=1,rel=.08,pan=.25,step=.5); h.arp('comp2','vap',B,(None,0,None,1),step=1,base=55,v=.7,leg=1.2,pan=.35)
    h.bass('cbp',B,[(0,'r',.9),(1,'3',.9),(2,'5',.9),(3,'n',.9)],v=.6,leg=.8,rel=.08); h.hold('pad','vla',R8(8,15)+R8(16,24),n=2,g=.9)
    h.pat('spark',d['tri'],'x.......o.x.....',B,.4,pan=.4); h.pat('hat',d['fc'],'........x.......',R8(0,8),.35,pan=-.4); h.pat('wood',d['wb'],'..o...o...o...o.',B,.35,pan=-.2)
    s.hit('fx',d['bt'],60,.9,1.2,-.1); s.hit('fx',d['chm'],61.2,.8,1.0,.3); h.x('fx',clink(3136),62.5,.9,.3); h.x('fx',clink(4186),63,.8,-.3); h.x('fx',clink(3520),63.25,.7,.1)
    for t,f in((95,3136),(95.5,4186)): h.x('fx',clink(f),t,.6,.2)
    return done(h,dict(spark=(-15,-8,[(500,-18),(2000,0),(12000,-4)]),fx=(-7,-7,[(300,-14),(2000,0),(12000,-3)]),comp=(-9,-11,[(150,-6),(700,0),(4000,-1)]),hat=(-19,-9,[(500,-24),(2500,0),(12000,-5)]),wood=(-17,-12,None),lead2=(-5,-9,[(180,-10),(700,0),(4000,-2)])),-19.5,1.9,6000)
def platypus():
    """Paddy dives: the tune under water, on a thumb piano and marimba, off-beats like slow waves, a breath and a trail of bubbles"""
    h=Home(16,.04); d=tools(); s=h.s; B=ALL
    h.p('lead','kak',A1,0,v=.9,leg=1.8,rel=.3,pan=-.05); h.p('lead2','mar',A1,0,v=.7,leg=1.3,rel=.2,pan=.2,g=.8)
    h.p('lead','oca',B1,8,v=.8,leg=1,rel=.12,early=.03); h.p('second','kak',below(B1),8,v=.7,leg=1.6,rel=.3,pan=.3)
    h.p('lead','kak',A2,16,v=.95,leg=1.8,rel=.3,pan=-.1); h.p('lead2','oca',A2,16,v=.7,leg=1,rel=.12,early=.03,pan=.2); h.p('second','vib',below(A2,5),16,v=.6,leg=1.8,rel=.5,pan=-.3)
    h.comp('comp','fm',B,(1,3),base=57,v=.65,leg=.5,g=1); h.comp('comp','mar',B,(.5,1.5,2.5,3.5),base=55,v=.6,leg=.9,g=.6,n=2,pan=-.35)
    h.bass('bass',B,[(0,'r',.9),(1.5,'r',.4),(2,'5',.9),(3,'3',.4),(3.5,'r',.4)],v=.75,leg=.9,rel=.06)
    h.pat('kick',d['k'],'........x.......',B,.7); h.pat('wood',d['rim'],'........x.......',B,.4,pan=.15); h.pat('hat',d['shk'],'x.x.x.x.x.x.x.x.',B,.4,pan=.35); h.pat('hands',d['co'],'..x..x....x..x.x',B,.55,pan=-.3); h.pat('hands',d['sld'],'x.....x.......x.',R8(8,15)+R8(16,24),.5,pan=.3)
    for b in(3,7,11,19,22): h.x('fx',bubbles(6,.7,b),b*4+2.6,.5,(-.4,.4)[b%2])
    h.x('fx',breath(.95),60,1.0); h.x('fx',bubbles(16,1.25,99),61.7,1.05,.1); h.x('fx',bubbles(9,1.0,98),62.1,.7,-.5); h.x('fx',breath(.8),93.8,.4)
    h.s.t['lead']=water(h.s.t['lead'],h.s.n)
    return done(h,dict(fx=(-7,-9,[(150,-10),(500,0),(6000,-5)]),wood=(-16,-9,None),kick=(-3,-22,MX['kick'][2]),lead=(3,-7,[(150,-10),(500,0),(2500,1),(8000,-5)]),bass=(1,-26,[(35,-3),(60,2),(130,2),(400,-3),(1500,-2),(6000,-12)]),hat=(-19,-18,None)),-19.5,1.8,3800)
def water(x,n):
    """seen through the surface: the pitch leans a little to and fro, slowly"""
    t=np.arange(n); w=np.sin(2*np.pi*round(4.5*n/SR)*t/n)*38+np.sin(2*np.pi*round(.6*n/SR)*t/n)*120; q=t+w; i=np.floor(q).astype(int); f=(q-i)[:,None]; return (x[i%n]*(1-f)+x[(i+1)%n]*f).astype(np.float32)
def turtle():
    """Lumi is very old and in no hurry: silk strings, a recorder, a singing glass, and tea in a thin cup"""
    h=Home(17,.03); d=tools(); s=h.s
    G1=grace(A1); h.p('lead','dtr',A1,0,v=.85,leg=1.8,rel=.4,pan=-.1)
    h.p('lead','ret',B1,8,v=.8,leg=1,rel=.15,early=.03,pan=.05); h.p('second','dtr',below(B1,5),8,v=.6,leg=1.5,rel=.3,pan=-.35)
    h.p('lead','rec',A2,16,v=.8,leg=1,rel=.15,early=.03,pan=.1); h.p('lead2','dtr',A2,16,v=.85,leg=1.8,rel=.4,pan=-.2); h.p('second','cla',below(A2,5),16,v=.35,leg=1,rel=.2,early=.03,pan=.35)
    h.arp('comp','harp',R8(0,24)[:15]+R8(16,24),(0,None,2,None,3,None,2,None),v=.55,leg=2.6,rel=.5,pan=.3); h.arp('comp','harp',R8(8,15)+R8(16,24),(None,1,None,4,None,4,None,1),v=.45,leg=2.6,rel=.5,pan=.3,g=.8)
    h.bass('cbp',ALL,[(0,'r',2.8),(3,'5',.9)],v=.5,leg=1.1,rel=.25); h.hold('pad','vla',ALL,n=2,g=.8); h.hold('pad','vc',R8(8,15)+R8(16,24),base=48,n=1,g=.7)
    for b in ALL:
        s.hit('hands',d['fd'],b*4,.45,.9,-.2); 
        if b%2: s.hit('hands',d['fd'],b*4+2.5,.3,.7,-.2)
        if b%4==3: s.hit('spark',d['fc'],b*4+3,.5,.8,.35)
        if b%2==0: s.hit('wood',d['sld'],b*4+2,.35,.7,.4)
    h.x('fx',pour(1.7),60,1.1,.15); h.x('fx',clink(2349),63,.9,.3); h.x('fx',clink(2637),93.5,.6,.3); s.hit('fx',d['chm'],31,.4,.35,-.3)
    return done(h,dict(fx=(-7,-8,[(200,-12),(700,0),(9000,-3)]),hands=(-8,-9,[(50,-2),(120,2),(2000,0)]),spark=(-16,-6,None),wood=(-15,-9,None),lead=(1.5,-8,[(150,-8),(600,0),(3000,0),(9000,-4)])),-20,2.1,4800)
def dolphin():
    """Finn finds lunch by sonar: a submarine with a table laid, walking bass, a cool vibraphone, and the ping that says fish"""
    h=Home(18,.15); d=tools(); s=h.s; B=ALL
    h.p('lead','vih',A1,0,v=.8,leg=1.3,rel=.3,pan=-.05); h.p('second','hrp0' if 0 else 'harp',A1,0,tr=-12,v=.4,leg=.8,rel=.1,g=.6,pan=.25)
    h.p('lead','saxs' if 0 else 'sax',B1,8,tr=-12,v=.6,leg=.97,rel=.1,early=.03,pan=.08); h.p('lead2','vih',B1,8,v=.55,leg=1.2,rel=.3,pan=-.25)
    h.p('lead','vih',A2,16,v=.9,leg=1.3,rel=.3,pan=-.1); h.p('lead2','tpm',A2,16,v=.6,leg=.95,rel=.08,early=.02,pan=.25); h.p('second','sax',below(A2,5),16,tr=-12,v=.45,leg=.97,rel=.1,early=.03,pan=-.3)
    h.bass('cbp',B,[(0,'r',.95),(1,'3',.95),(2,'5',.95),(3,'n',.95)],v=.85,leg=.95,rel=.06); h.comp('comp','fm',B,(1.5,3.5),base=58,v=.6,leg=.6,g=1); h.comp('comp','fm',B[1::2],(0,),base=58,v=.5,leg=.5,g=.8)
    h.pat('ride',d['rd'],'x...x.x.x...x.x.',B,.45,pan=.25); h.pat('hat',d['h'],'....x.......x...',B,.45,pan=-.25); h.pat('hands',d['bh'],'x..x..xx..x.x.x.',B,.45,pan=-.4); h.pat('hands',d['bl'],'......x.......x.',B,.5,pan=-.3); h.pat('claps',d['sc'],'....x.......x...',R8(8,15)+R8(16,24),.5,pan=.1)
    for b in(3,7,11,19): h.x('fx',ping(1046.5 if b!=11 else 1318.5,1.6),b*4+3,.5,.3)
    for i,(t,f) in enumerate(((0,1046.5),(1,1046.5),(1.75,1046.5),(2.25,1174.7),(2.6,1318.5),(2.85,1318.5))): h.x('fx',ping(f,1.3),60+t,.75+.07*i,.4-.16*i)
    s.hit('fx2',d['tri'],63.3,.7,1,.3); h.x('fx',clink(3951)*.6,63.5,.8,-.2)                       # closer, closer, and a fork on a plate
    return done(h,dict(ride=(-15,-16,[(300,-30),(900,-6),(6000,0)]),claps=(-15,-10,[(300,-20),(1000,0),(9000,-3)]),fx=(-9,-5,[(300,-20),(900,0),(9000,-3)]),fx2=(-11,-8,None),hands=(-10,-12,MX['hands'][2]),lead=(1.5,-9,[(100,-10),(400,0),(3000,0),(9000,-3)])),-19,1.3,5500)
def wombat():
    """Wommy digs all night: a work song, hammers on the beat, a saw, a mouth organ, and something that falls down"""
    h=Home(19,.05); d=tools(); s=h.s; B=ALL
    h.p('lead','hrm',A1,0,v=.8,leg=.96,rel=.08,early=.02); h.p('second','bsn',below(A1,7),0,tr=0,v=.6,leg=.9,rel=.08,early=.02,pan=-.3)
    h.p('lead','bsn',B1,8,tr=-12,v=.9,leg=.92,rel=.07,early=.02,pan=-.05); h.p('lead2','hrm',B1,8,v=.55,leg=.95,rel=.08,early=.02,pan=.25,g=.8)
    h.p('lead','hrm',A2,16,v=.9,leg=.96,rel=.08,early=.02,pan=.05); h.p('lead2','tb',A2,16,tr=-12,v=.7,leg=.9,rel=.08,early=.02,pan=-.2); h.p('second','bsn',below(A2,7),16,v=.6,leg=.9,rel=.08,early=.02,pan=-.35)
    h.arp('comp','stk',B,(0,1,2,3,2,1,2,3),base=55,v=.8,leg=1,rel=.1,pan=.35); h.comp('comp2','stk',B,(1,3),base=60,v=.8,leg=.5,pan=-.35)
    for b in B:
        for t in(0,2): c=CH[b][int(t>=2)]; r=rt(c)-12; r=r if r>=31 else r+12; h.p('bass','tubas',[(r if t==0 else (r+7 if r+7<44 else r-5),.9)],b+t/4,v=.85,rel=.07)
    h.pat('kick',d['bd'],'X.......X.......',B,.7); h.pat('hands',d['caj'],'x.....x.x.....x.',B,.6); h.pat('wood',d['anv'],'....x.......x...',B,.5,pan=.3); h.pat('wood',d['brk'],'............x.x.',B[1::2],.5,pan=-.3); h.pat('claps',d['cl'],'....X.......X...',R8(8,15)+R8(16,24),.6)
    h.pat('hat',d['guh'],'..x...x...x...x.',B,.4,pan=-.4)
    h.x('fx',saw(5,.2),60,1,.2); s.hit('fx',d['rat'],61.9,.7,.7,-.2); s.hit('toms',d['t3'],63,.95,1.4); s.hit('kick',d['bd'],63,.95); [s.hit('wood',d['wb'],63+t,.8-.5*t,1,.5-t,(3,-2,1,-5,-7)[i]) for i,t in enumerate((.12,.25,.33,.5,.7))]; h.x('fx',saw(2,.2),94.8,.5,.2)
    return done(h,dict(wood=(-13,-12,[(200,-10),(1500,0),(5000,-3),(10000,-8)]),claps=(-11,-11,[(300,-20),(1000,0),(9000,-3)]),fx=(-8,-12,[(200,-14),(900,0),(8000,-4)]),kick=(-4,-18,[(30,-6),(60,1),(300,-2)]),hat=(-20,-18,None),lead=(1,-10,[(150,-8),(600,0),(2500,-1),(7000,-6)]),comp=(-7,-12,[(150,-8),(700,0),(4000,0)])),-19,1.0,5500)
def wallaby():
    """Wally hops: a xylophone on a trampoline, short plucked notes, whistling, and a spring that lets go"""
    h=Home(20,.06); d=tools(); s=h.s; B=ALL
    h.p('lead','xyl',A1,0,v=.8,leg=1.2,rel=.15,pan=-.05); h.p('lead2','ocs' if 0 else 'pic',A1,0,v=.35,leg=.7,rel=.06,early=.02,g=.5,pan=.25)
    h.p('lead','oca',B1,8,v=.85,leg=.9,rel=.08,early=.03); h.p('lead2','xyl',B1,8,v=.6,leg=1,rel=.15,pan=-.25); h.p('second','clas',below(B1),8,v=.7,leg=1,rel=.05,pan=.3)
    h.p('lead','xyl',A2,16,v=.9,leg=1.2,rel=.15,pan=-.1); h.p('lead2','oca',A2,16,v=.75,leg=.9,rel=.08,early=.03,pan=.15); h.p('second','clas',below(A2,5),16,v=.75,leg=1,rel=.05,pan=.3)
    h.comp('comp','vlp',B,(.5,1.5,2.5,3.5),base=60,v=.8,leg=.8,g=1,pan=.25); h.comp('comp2','hps',B,(.5,1.5,2.5,3.5),base=67,v=.6,leg=.35,g=.8,n=2,pan=-.3)
    h.bass('bsns',B,[(0,'r',.45),(1,'5',.45),(2,'o',.45),(3,'5',.45)],v=.85,leg=1,rel=.05,low=34); h.bass('cbp',B,[(0,'r',.5),(1,'5',.5),(2,'r',.5),(3,'5',.5)],v=.75,leg=.8,rel=.05)
    h.pat('kick',d['k'],'x...x...x...x...',B,.55); h.pat('hands',d['caj'],'..x...x...x...x.',B,.45,pan=.2); h.pat('hat',d['ta'],'..x...x...x...xx',B,.45,pan=.35); h.pat('claps',d['cl'],'....x.......x...',R8(8,15)+R8(16,24),.6); h.pat('wood',d['wb'],'x.....x...x.x...',B,.5,pan=-.4)
    for b in(3,7,11,19,22): h.x('fx',boing(150 if b%2 else 120,.8,.55),b*4+3,.65,(-.3,.3)[b%2])
    for t,f,g in((0,110,1.1),(1,140,1.1),(1.85,175,1),(2.45,215,.9),(2.85,260,.8),(3.1,310,.7),(3.3,370,.6)): h.x('fx',boing(f,1.1,.62),60+t,g,.4-.25*t)     # every hop lower and sooner
    return done(h,dict(claps=(-11,-11,[(300,-20),(1000,0),(9000,-3)]),fx=(-7,-12,[(80,-8),(300,0),(5000,-4)]),wood=(-15,-12,None),hat=(-17,-17,None),lead=(1.5,-11,[(180,-12),(700,0),(3000,0),(9000,-4)]),comp2=(-13,-12,None),kick=(-6,-24,MX['kick'][2])),-19,.8,6000)
LOOPS=dict(koala=koala,kangaroo=kangaroo,cockatoo=cockatoo,kookaburra=kookaburra,magpie=magpie,platypus=platypus,turtle=turtle,dolphin=dolphin,wombat=wombat,wallaby=wallaby)
# ---------------------------------------------------------------- the stings: something new is shown, or somebody poses
# when it lands (beats), how long the file is (seconds), the run up to it, the tune from there, its chords (beat, chord, how long)
STING=dict(pose=(.5,2.7,[('G4',.25),('C5',.25)],[('E5',.25),('G5',1.6)],[(0,'C',.25),(.25,'C',1.6)]),
  col=(1,3.6,[('G4',.5),('C5',.5)],[('E5',.5),('D5',.25),('E5',.25),('G5',2)],[(0,'C',.45),(1,'C',2)]),
  acc=(2,5.2,[('G4',.5),('A4',.5),('B4',.5),('D5',.5)],[('G4',1),('C5',1.5),('D5',.5),('E5',.5),('F5',.5),('G5',2.2)],[(0,'C',.8),(1,'C',.5),(3,'G',.5),(4,'C',2.2)]),
  ride=(3,7.4,[('G4',.5),('G4',.5),('A4',.5),('A4',.5),('B4',.5),('D5',.5)],[('G4',1),('C5',1.5),('D5',.5),('E5',1),('F5',.5),('A5',.5),('G5',.5),('B5',.5),('C6',2.6)],[(0,'C',.8),(1,'C',1.4),(3,'C',.8),(4,'F',.9),(5,'G',.9),(6,'C',2.6)]))
# who plays: tune, second voice, bass, chords (and where they lie)
CAST=dict(koala=(('vib',0),('pno',0),'cbp',('harp',60)),kangaroo=(('tpt',0),('sax',0),'bass',('tpts',67)),cockatoo=(('flu',12),('cla',0),'cbp',('fm',60)),kookaburra=(('cla',12),('tpm',0),'tubas',('pno',60)),magpie=(('hps',12),('glock',0),'cbp',('vlp',60)),
  platypus=(('mar',12),('kak',0),'bass',('fm',60)),turtle=(('rec',0),('dtr',0),'cbp',('harp',60)),dolphin=(('vih',0),('tpm',0),'cbp',('fm',60)),wombat=(('hrm',0),('tb',-12),'tubas',('stk',62)),wallaby=(('xyl',0),('oca',0),'bsns',('vlp',60)))
def rise(h,who,d,to):
    """what the home does before the curtain goes"""
    s=h.s; n=int(to*4)
    if who=='koala': h.x('fx',snore(1.0)[:int(to*BT*SR)],0,.8); s.hit('fx',d['chm'],max(0,to-2.2),.5,.7)
    elif who=='kangaroo': [s.hit('toms',d['qn'],i/6,.45+.4*i/(to*6),1,.3*(-1)**i) for i in range(int(to*6))]
    elif who=='cockatoo': [h.x('fx',snip(i),i*.25,.6+.5*i/n,.4*(-1)**i) for i in range(n)]
    elif who=='kookaburra': h.x('fx',slide(60,84,to*BT*.97,.35),0,1); [s.hit('snare',d['s2'],i/8,.2+.5*i/(to*8),1) for i in range(int(to*8))]
    elif who=='magpie': [h.x('fx',clink(2093*2**(k/12)),i*.25,.3+.5*i/n,.5*(-1)**i) for i,k in zip(range(n),(0,4,7,12,16,19,24,28,31,36,40,43))]
    elif who=='platypus': h.x('fx',bubbles(int(6+to*5),to*BT*.9,5),0,1)
    elif who=='turtle': h.x('fx',pour(max(.45,to*BT))[:int(to*BT*SR)],0,.9); s.hit('fx',d['chm'],max(0,to-2.2),.6,.8)
    elif who=='dolphin': [h.x('fx',ping(1046.5*2**(i*2/12),.9),t*to,.4+.12*i,.3*(-1)**i) for i,t in enumerate((0,.4,.68,.86))]
    elif who=='wombat': h.x('fx',saw(max(2,int(to*2.6)),.2),0,.9); s.hit('fx',d['rat'],max(0,to-1),.7,.6)
    elif who=='wallaby': [h.x('fx',boing(f,1.1,.4),t*to,.8,.3*(-1)**i) for i,(t,f) in enumerate(((0,130),(.45,190),(.76,270)))]
def tag(h,who,d,b,big):
    """the last word: the home's joke, once the music has made its bow"""
    s=h.s
    if who=='koala': h.x('fx',slide(76,60,.7,.16),b,.9)                              # a yawn
    elif who=='kangaroo': h.x('fx',gong(n=2 if big else 1),b,1.1)
    elif who=='cockatoo': h.x('fx',snip(3),b,1.3); h.x('fx',snip(4),b+.35,1.3)
    elif who=='kookaburra': h.x('fx',laugh(2,7 if big else 4,460,.11),b,1.4)
    elif who=='magpie': h.x('fx',clink(4186),b,1.2); h.x('fx',clink(5274),b+.2,.9)
    elif who=='platypus': h.x('fx',bubbles(8,.7,7),b,1.1)
    elif who=='turtle': h.x('fx',clink(2349),b,1.1)
    elif who=='dolphin': h.x('fx',ping(1568,1.2),b,1); h.x('fx',clink(3951),b+.4,.6)
    elif who=='wombat': [s.hit('wood',d['wb'],b+t,.8-.5*t,1.1,.4-t,(3,-2,1,-5,-7)[i]) for i,t in enumerate((0,.16,.27,.45,.7))]
    elif who=='wallaby': h.x('fx',boing(330,1.2,.6),b,1.1)
def sting(who,kind):
    to,sec,run_,tune,ch=STING[kind]; h=Home(31,0,sec/BT/4); d=tools(); s=h.s; (L,lt),(M,mt),bs,(C,base)=CAST[who]; big=kind in('acc','ride'); soft=who in('koala','turtle','magpie')
    rise(h,who,d,to); h.p('lead',L,run_,0,tr=lt,v=.7,leg=.9,rel=.12); h.p('second',M,run_,0,tr=mt,v=.6,leg=.9,rel=.12,pan=-.2)
    h.p('lead',L,tune,to/4,tr=lt,v=.95,leg=1.1,rel=.35); h.p('second',M,below(tune,5),to/4,tr=mt,v=.8,leg=1.05,rel=.3,pan=-.25); h.p('spark','glock',tune,to/4,tr=0,v=.6,leg=2,rel=.5,pan=.3)
    for t,c,l in ch:
        b=(to+t)/4; x=tr3(c,base); h.p('comp',C,[(x,l)],b,v=.9,leg=1,rel=.25,pan=.25,human=.002); r=rt(c)-12; r=r if r>=34 else r+12; h.p('bass',bs,[(r,l)],b,v=.9,leg=.9,rel=.15,human=.002); s.hit('kick',d['bd' if soft else 'k'],to+t,.85 if t==0 else .6)
        if not soft: s.hit('snare',d['s2'],to+t,.6)
        if kind=='ride' or(big and not soft): h.p('horn','tpts' if l<1.5 else 'tpt',[(tr3(c,67)[1:],l)],b,v=.75,leg=.95,rel=.15,pan=-.3,human=.002); h.p('horn','tb',[(tr3(c,52)[:2],l)],b,v=.7,leg=.95,rel=.15,pan=.3,human=.002)
    s.hit('crash',d['c'] if not soft else d['tri'],to,.85 if big else .6,cut=None if big else 1.2)
    if big:
        s.hit('claps',d['cl'],to,.9); [s.hit('claps',d['cl'],to+t,.7) for t in(1,2,3)]; s.hit('fx2',d['bt'],to,.8)
        for i in range(int(to*(4 if soft else 8))): s.hit('roll',d['sh' if soft else 's2'],i/(4 if soft else 8),.15+.6*(i/(to*(4 if soft else 8)))**2,1)
    if kind=='ride': timp(s,'timp',48,to,.9); timp(s,'timp',43,to+5,.7); timp(s,'timp',48,to+6,.95); [s.hit('claps',d['cl'],to+t,.75) for t in(4,5,6)]
    tag(h,who,d,to+ch[-1][0]+(1.05 if kind=='pose' else 1.6),big)
    m=dict(MX,lead=(2,-9,MX['lead'][2]),second=(-3,-9,None),fx=(-3,-9,[(120,-14),(400,0),(9000,-3)]),fx2=(-12,-8,None),roll=(-13,-11,[(200,-8),(3000,0)]),timp=(-4,-10,None),claps=(-8,-10,[(300,-20),(1000,0),(9000,-2)]),spark=(-7,-7,[(500,-14),(2000,0),(12000,-3)]),horn=(-4,-9,MX['horn'][2]),comp=(-4,-10,None),wood=(-7,-9,None))
    x=level(s,m,room(s.n,1.3 if soft else 1.0,5500),-15.5 if soft else -14.5); k=int(.35*SR); x[-k:]*=(np.cos(np.linspace(0,np.pi,k))*.5+.5)[:,None].astype(np.float32); x[:60]*=np.linspace(0,1,60)[:,None].astype(np.float32); return s,x
def grand():
    """the dearest thing in the shop: a choir, bells and the wind over the ride's own music"""
    to,sec,_,tune,ch=STING['ride']; h=Home(41,0,sec/BT/4); d=tools(); s=h.s
    n=int(sec*SR); t=np.arange(n)/SR; w=nz(sec,250,1500,51)*(np.clip(t/1.6,0,1)**2*np.clip((3.2-t)/1.4,0,1)); h.x('wind',w*.5,0)
    for a,c,l in ch:
        for j,m in enumerate(tr3(c,60)+[tr3(c,60)[0]+12]): x=aah(m,l*BT+.35).copy(); k=int(.3*SR); x[-k:]*=np.linspace(1,0,k)[:,None]; s.put('choir',x,to+a,1,(-.35,0,.35,.1)[j],.03,.002)
        h.p('tub','tub',[(tr3(c,64)[0],l)],(to+a)/4,v=.8,leg=2,rel=.6)
    h.arp('harp','harp',[],(0,)); [h.p('harp','harp',[(m,.5)],i/12/4+(to-1.6)/4,v=.5+.03*i,leg=3,rel=.5) for i,m in enumerate((60,62,64,67,69,72,74,76,79,81,84,86,88,91,93,96))]; s.hit('swell',d['cs'],max(0,to-3.2),.8)
    x=level(s,dict(wind=(-6,-9,None),choir=(0,-6,[(120,-14),(300,-2),(1000,1),(4000,0)]),tub=(-7,-6,[(200,-10),(800,0),(6000,-4)]),harp=(-5,-8,None),swell=(-10,-10,None)),room(s.n,2.2,6000),-17.5); k=int(.5*SR); x[-k:]*=np.linspace(1,0,k)[:,None].astype(np.float32); return s,x
def once(name,x,rate='80k'):
    """no loop: it starts at its first moment"""
    p=TMP+name+'.wav'; wav(x,p); subprocess.run(['ffmpeg','-y','-loglevel','error','-i',p,'-b:a',rate,'-map_metadata','-1',f'{OUT}/{name}.mp3'],check=True)
def run():
    want=sys.argv[1:]
    for k,f in LOOPS.items():
        if want and 'hs-'+k not in want: continue
        s,x=f(); loopfile('hs-'+k,x); print('hs-'+k,round(s.n/SR,2),'s; loudness, peak, range:',lufs(x),flush=True)
        if os.environ.get('STEMS'): np.savez(os.environ['STEMS']+k,x=x,**{a:b.astype(np.float16) for a,b in s.stems.items()})
    for k in LOOPS:
        if want and 'hs-'+k+'-stings' not in want: continue
        for q in STING: s,x=sting(k,q); once(f'hs-{k}-{q}',x); print(f'hs-{k}-{q}',round(len(x)/SR,2),'s; loudness, peak:',lufs(x)[:2],flush=True)
    if not want or 'hs-grand' in want: s,x=grand(); once('hs-grand',x); print('hs-grand',round(len(x)/SR,2),lufs(x)[:2])
