# "Race Day", second version: Fast & Victorious's own music. The owner, 25 Dec 2026:
# "more upbeat", "a variety of different instruments commonly used in games",
# "Car racing theme". E minor with its hook in G major, 150 beats a minute, and
# 168 for the last stretch. Played by tools/band.py.
#   fv2-pit   first page, lobby, results   126, 24 bars
#   fv2-race  the race: riff, hook twice, chorus, a break, chorus at full height   150, 40 bars
#   fv2-last  the last stretch, from the chorus on   168, 24 bars
from band import *
HOOK=[('E5',1.5),('G5',1.5),('A5',1), ('B5',1.5),('A5',.5),('G5',1),('E5',1), ('D5',1.5),('G5',1.5),('A5',1), ('B5',1),('A5',1),('F#5',2),
      ('E5',1.5),('G5',1.5),('A5',1), ('B5',1.5),('D6',.5),('E6',2), ('D6',1),('B5',1),('A5',1),('G5',1), ('A5',3),(None,1)]
SOAR=[('E5',.5),('G5',.5),('C6',2),('B5',1), ('A5',1.5),('B5',.5),('A5',1),('F#5',1), ('G5',.5),('A5',.5),('B5',2),('E5',1), ('D6',1.5),('B5',.5),('G5',2),
      ('E5',.5),('G5',.5),('C6',2),('D6',1), ('E6',1.5),('D6',.5),('A5',2), ('B5',1),('C6',1),('D6',1),('E6',1), ('D6',3),(None,1)]
SOARH=[('C5',.5),('E5',.5),('G5',2),('G5',1), ('F#5',1.5),('F#5',.5),('F#5',1),('D5',1), ('E5',.5),('E5',.5),('G5',2),('B4',1), ('B5',1.5),('G5',.5),('D5',2),
      ('C5',.5),('E5',.5),('G5',2),('G5',1), ('A5',1.5),('A5',.5),('F#5',2), ('G5',1),('G5',1),('B5',1),('C6',1), ('A5',3),(None,1)]
CA=['E','C','G','D','E','C','G','D']; CB=['C','D','E','G','C','D','C','D']
R={'E':40,'C':36,'G':43,'D':38,'A':45,'B':47}; MIN={'E'}
def tri(c,base): r=R[c]; t=[r,r+(3 if c in MIN else 4),r+7]; return sorted(((x-base)%12)+base for x in t)
def dr():
    return dict(k=KICK(),s=RIM(),s2=SNARE(),h=HH(),o=HO(),c=CR(),r=RD(),t1=T1(),t2=T2(),t3=T3(),cl=CLAP(),ta=TAMB(),cs=CRESC())
def fill(s,d,bar,kind=0):
    b=bar*4
    if kind==0: L=[('t1',2),('t1',2.25),('t1',2.5),('t2',2.75),('t2',3),('t2',3.25),('t3',3.5),('t3',3.75)]
    elif kind==1: L=[('s',2),('s',2.5),('t1',2.75),('s',3),('t2',3.25),('t3',3.5),('s',3.75)]
    else: L=[('s',i/4) for i in range(0,8)]+[('t1',2),('t1',2.25),('t2',2.5),('t2',2.75),('t3',3),('t3',3.25),('s',3.5),('s',3.75)]
    for i,(k,t) in enumerate(L): s.hit('toms' if k[0]=='t' else 'snare',d[k],b+t,.55+.4*i/len(L),pan={'t1':-.35,'t2':.1,'t3':.4}.get(k,0))
def chug(s,ch,start,mode='drive',v=.9):
    """two guitar players, one each side"""
    for i,c in enumerate(ch):
        r=R[c]; 
        for side,(bus) in enumerate(('gl','gr')):
            b=(start+i)*4
            if mode=='drive':      # palm-muted eighths, open chords pushing on the 3+3+2
                for e in range(8):
                    op=e in(0,3,6); x=[r,r+7]+([r+12] if op else [])
                    s.play(bus,'gtr',[(x,.5 if not op else 1.0)],start=b+e*.5,v=v if op else v*.75,leg=.9 if op else .42,rel=.03,human=.006,g=1 if op else .75)
            elif mode=='open':
                for t,l in((0,1.5),(1.5,1.5),(3,1)): s.play(bus,'gtr',[([r,r+7,r+12],l)],start=b+t,v=v,leg=.97,rel=.04,human=.007)
            elif mode=='gallop':
                for t in(0,.5,.75,1,1.5,1.75,2,2.5,2.75,3,3.5,3.75):
                    op=t in(0,3); s.play(bus,'gtr',[([r,r+7]+([r+12] if op else []),.5)],start=b+t,v=v if op else v*.75,leg=.9 if op else .35,rel=.03,human=.005,g=1 if op else .75)
            elif mode=='riff':
                for t,m,l in((0,0,.5),(.5,0,.25),(.75,0,.25),(1,3 if c in MIN else 4,.5),(1.5,5,.5),(2,0,.5),(2.5,0,.25),(2.75,0,.25),(3,7,.5),(3.5,5,.5)):
                    s.play(bus,'gtr',[([r+m,r+m+7] if m in(0,5,7) else [r+m],l)],start=b+t,v=v,leg=.8,rel=.03,human=.005)
def bass(s,ch,start,mode='eights',v=.85):
    for i,c in enumerate(ch):
        r=R[c]-12; r=r if r>=26 else r+12; b=(start+i)*4
        P={'eights':[(0,0),(.5,0),(1,0),(1.5,12),(2,0),(2.5,0),(3,7),(3.5,12)],
           'slap':[(0,0),(.75,12),(1,0),(1.5,12),(1.75,0),(2.5,0),(2.75,12),(3,7),(3.5,10 if c in MIN else 9),(3.75,12)],
           'run':[(k/2,m) for k,m in enumerate((0,0,12,0,7,0,12,7))]}[mode]
        for j,(t,m) in enumerate(P):
            n=(P[j+1][0] if j+1<len(P) else 4)-t; s.play('bass','bass',[(r+m,n)],start=b+t,v=v if m!=12 else .95,leg=.7 if m==12 else .88,rel=.03,g=1)
def arp(s,ch,start,g=1,base=72,wave='saw'):
    for i,c in enumerate(ch):
        t=tri(c,base); L=[t[0],t[1],t[2],t[0]+12,t[2],t[1],t[2],t[0]+12]*2; synth(s,'syn',L,(start+i)*4,g=g,pan=.5,wave=wave)
def brass(s,ch,start,hits,v=.95,g=1):
    for i,c in enumerate(ch):
        for t in hits[i%len(hits)]:
            x=tri(c,60); b=(start+i)*4+t; l=.45
            s.play('brass','tpts',[(x[1]+12,l),],start=b,v=v,pan=.2,g=g); s.play('brass','tpts',[(x[0]+12,l)],start=b,v=v,pan=.35,g=g); s.play('brass','tbs',[([x[0]-12,x[2]-12],l)],start=b,v=v,pan=-.25,g=g)
def kit(s,d,bars,feel,crash=True,open_=False):
    bars=list(bars)
    if feel=='drive':
        s.pat('kick',d['k'],'X..x..x.X..x.... X..x..x.X.x...x.',bars,.88); s.pat('snare',d['s'],'....X.......X...',bars,.9); s.pat('snare',d['s2'],'.......o.o.....o',bars,.35)
        s.pat('hat',d['h'],'X.x.X.x.X.x.X.x.',bars,.72,pan=.3)
    if feel=='chorus':
        s.pat('kick',d['k'],'X...x.x.X..x..x. X..x..x.X.x.x...',bars,.9); s.pat('snare',d['s'],'....X.......X...',bars,.95); s.pat('hat',d['o'],'x...x...x...x...',bars,.7,pan=.3,cut=.32); s.pat('ride',d['r'],'X.x.X.x.X.x.X.x.',bars,.65,pan=-.3); s.pat('claps',d['cl'],'....X.......X...',bars,.8)
    if feel=='double':
        s.pat('kick',d['k'],'X..xx..xX..xx.x.',bars,.9); s.pat('snare',d['s'],'..X...X...X...X.',bars,.85); s.pat('hat',d['h'],'xoxoxoxoxoxoxoxo',bars,.75,pan=.3); s.pat('claps',d['cl'],'....X.......X...',bars,.8)
    if feel=='four':
        s.pat('kick',d['k'],'X...X...X...X.x.',bars,.88); s.pat('snare',d['s'],'....X.......X...',bars,.85); s.pat('hat',d['h'],'xoXoxoXoxoXoxoXo',bars,.7,pan=.3); s.pat('claps',d['cl'],'....X.......X...',bars,.8); s.pat('hat',d['ta'],'..x...x...x...x.',bars,.5,pan=-.4,g=.8)
    if feel=='light':
        s.pat('kick',d['k'],'X......x..X.....',bars,.75); s.pat('snare',d['s2'],'....x.......x..o',bars,.6); s.pat('hat',d['h'],'xoxoxoxoxoxoxoxo',bars,.55,pan=.3); s.pat('claps',d['cl'],'....x.......x...',bars,.6)
    if crash: s.hit('crash',d['c'],bars[0]*4,.9,pan=-.3)
def lead(s,seq,start,tr=0,bus='lead',v=.95,g=1,pan=0): s.play(bus,'gtr',seq,start=start*4,tr=tr,v=v,leg=1.02,rel=.05,vib=1,pan=pan,g=g)
MIXR=dict(kick=(0,-30,[(40,0),(70,3),(250,-3),(400,-5),(1800,2),(3500,9),(7000,4)]),snare=(1,-16,[(100,-12),(200,2),(900,-2),(4000,2),(12000,1)]),hat=(-7.5,-26,[(300,-30),(800,-6),(6000,0),(16000,-3)]),ride=(-11,-24,[(300,-30),(900,-6),(6000,0)]),crash=(-6.5,-18,[(200,-30),(600,-6),(5000,-1),(16000,-4)]),toms=(1.5,-16,[(60,0),(100,2),(400,-3),(3000,7)]),claps=(-5,-14,[(300,-20),(1000,0),(9000,-2)]),
   gl=(-1,-22,None),gr=(-1,-22,None),lead=(0,-13,None),leadh=(-4,-13,None),bass=(0,-40,[(35,-6),(60,1),(120,2),(300,-3),(800,2),(2200,4),(6000,-8)]),syn=(-6.5,-14,[(200,-30),(500,-3),(3000,1),(9000,-3)]),brass=(0.5,-12,[(120,-12),(300,-1),(2500,2),(9000,0)]),tpt=(-1,-11,[(200,-12),(1500,1),(3000,2)]),clean=(-5,-12,[(120,-14),(300,-1),(3000,0),(9000,-2)]),fx=(-8,-14,None))
def finish(s,target,mix=MIXR,ride=None):
    t=s.t
    for k,d in(('gl',9),('gr',9)):
        if k in t:
            x=t[k]; y=amp(comp(x,-30,2,20),d,CAB,140); t[k]=y*np.array([1,.18] if k=='gl' else [.18,1],np.float32)
    for k in('lead','leadh'):
        if k in t: p=t[k]; t[k]=amp(comp(p,-34,3,25),7,[(60,-40),(200,-5),(500,2),(1200,3),(2400,1),(4000,-3),(6000,-14),(9000,-40)],220)*np.array([1,1] if k=='lead' else [.5,1],np.float32)
    if 'clean' in t: t['clean']=comp(t['clean'],-26,3,25)
    if 'bass' in t: b=t['bass']; t['bass']=comp(b,-26,4,30)*.8+amp(b,3,[(60,-20),(200,-6),(700,0),(2500,2),(4000,-10),(8000,-40)],90)*.12
    return level(s,mix,room(s.n,1.0,5500),target,ride)
def race():
    s=Song(150,40,5); d=dr()
    # intro 0-3
    chug(s,['E','E','E','D'],0,'riff',.95); bass(s,['E','E'],2,'eights'); s.pat('kick',d['k'],'X...X...X...X...',[0,1,2,3],.8); s.pat('hat',d['h'],'x.x.x.x.x.x.x.x.',[1,2,3],.7,pan=.3); s.pat('claps',d['cl'],'....X.......X...',[1,2],.8); s.hit('crash',d['c'],0,.95)
    brass(s,['E','D'],2,[(0,1.5),(0,1.5,3)]); fill(s,d,3,2); s.hit('fx',d['cs'],3*4-.6,.8)
    # A 4-11
    kit(s,d,range(4,12),'drive'); chug(s,CA,4,'drive'); bass(s,CA,4); lead(s,HOOK,4); fill(s,d,11,0); arp(s,CA[4:],8,.8)
    # A2 12-19
    kit(s,d,range(12,20),'drive'); chug(s,CA,12,'drive'); bass(s,CA,12,'run'); lead(s,HOOK,12); arp(s,CA,12,1); brass(s,CA,12,[(1.5,),(2.5,3)]); s.play('tpt','tpt',HOOK[14:],start=16*4,tr=-12,v=.8,early=.01,pan=.25,rel=.08); fill(s,d,19,1); s.hit('fx',d['cs'],19*4,.7)
    # B 20-27
    kit(s,d,range(20,28),'chorus'); chug(s,CB,20,'open'); bass(s,CB,20,'run'); lead(s,SOAR,20); s.play('tpt','tpt',SOARH,start=80,tr=0,v=.9,early=.01,pan=.25,rel=.08); arp(s,CB,20,.9); fill(s,d,27,0)
    # break 28-31: slap bass, clean guitar, claps
    BR=['E','G','E','D']; s.pat('kick',d['k'],'X..x..x...X..... ',[28,29,30],.85); s.pat('claps',d['cl'],'....X.......X.x.',[28,29,30,31],.9); s.pat('hat',d['h'],'xoxoxoxoxoxoxoxo',[28,29,30,31],.7,pan=.3); s.hit('crash',d['c'],112,.8)
    bass(s,BR,28,'slap',.95)
    for i,c in enumerate(BR):
        for t in(.5,.75,1.5,2.25,2.5,3.5): s.play('clean','gtc',[(tri(c,64),.2)],start=(28+i)*4+t,v=.8,leg=.8,rel=.03,pan=.35)
    brass(s,BR,28,[(2,),(3,3.5)]); fill(s,d,31,2); s.hit('fx',d['cs'],31*4,.9)
    # lift 32-39
    kit(s,d,range(32,40),'double'); chug(s,CB,32,'gallop'); bass(s,CB,32,'run'); lead(s,SOAR,32); lead(s,SOARH,32,bus='leadh',pan=0); s.play('tpt','tpt',SOAR,start=128,tr=0,v=.95,early=.01,pan=.25,rel=.08); brass(s,CB,32,[(0,),(0,3.5)],g=.8); arp(s,CB,32,1,84); fill(s,d,39,2); s.hit('crash',d['c'],36*4,.9)
    return s,finish(s,-17,ride=[(0,0),(4,-1.5),(12,-1),(20,-.3),(28,.5),(32,.8)])
def last():
    s=Song(168,24,6); d=dr()
    s.hit('crash',d['c'],0,.98)
    kit(s,d,range(0,8),'double'); chug(s,CB,0,'gallop'); bass(s,CB,0,'run'); lead(s,SOAR,0); arp(s,CB,0,1,84); brass(s,CB,0,[(0,1.5),(0,1.5,3)]); s.play('tpt','tpt',SOARH,start=0,v=.95,early=.01,pan=.25,rel=.08); fill(s,d,7,2)
    kit(s,d,range(8,16),'double'); chug(s,CA,8,'gallop'); bass(s,CA,8,'run'); lead(s,HOOK,8); lead(s,HOOK,8,tr=-12,bus='leadh'); arp(s,CA,8,1.1,84); brass(s,CA,8,[(1.5,3),(2.5,3,3.5)]); fill(s,d,15,0); s.hit('fx',d['cs'],15*4,.9)
    kit(s,d,range(16,24),'double'); s.pat('kick',d['k'],'..x...x...x...x.',range(16,24),.7); chug(s,CB,16,'gallop'); bass(s,CB,16,'run'); lead(s,SOAR,16); lead(s,SOARH,16,bus='leadh'); s.play('tpt','tpt',SOAR,start=64,v=.98,early=.01,pan=.25,rel=.08); s.play('tpt','tpt',SOARH,start=64,v=.9,early=.01,pan=-.25,rel=.08); arp(s,CB,16,1.2,84); brass(s,CB,16,[(0,),(0,3.5)]); s.pat('ride',d['r'],'X.x.X.x.X.x.X.x.',range(16,24),.7,pan=-.3); fill(s,d,23,2); s.hit('crash',d['c'],80,.95)
    return s,finish(s,-16.5,ride=[(0,0),(8,-.8),(16,.8)])
def pit():
    s=Song(126,24,7); d=dr()
    def strum(ch,st,g=1):
        for i,c in enumerate(ch):
            for t in(0,.75,1.5,2.5,3,3.5): s.play('clean','gtc',[(tri(c,64),.4)],start=(st+i)*4+t,v=.7,leg=.75,rel=.05,pan=.35,g=g,human=.007)
    kit(s,d,range(0,8),'light'); bass(s,CA,0,'slap',.8); strum(CA,0); s.play('mel','gtc',HOOK,start=0,v=.85,leg=1,rel=.08,vib=.6,pan=-.1); 
    kit(s,d,range(8,16),'four'); bass(s,CB,8,'slap',.85); strum(CB,8,.8); s.play('tpt','tpt',SOARH,start=32,tr=0,v=.5,early=.01,pan=.2,rel=.08); arp(s,CB,8,1); s.play('mel','gtc',SOAR,start=32,v=.85,leg=1,rel=.08,vib=.6,pan=-.1); fill(s,d,15,0)
    kit(s,d,range(16,24),'four'); bass(s,CA,16,'slap',.85); strum(CA,16); arp(s,CA,16,1); s.play('mel','gtc',HOOK,start=64,v=.85,leg=1,rel=.08,vib=.6,pan=-.1); brass(s,CA,16,[(1.5,),(2.5,3)],v=.6); fill(s,d,23,1)
    m=dict(MIXR); m['mel']=(1,-11,[(150,-14),(400,1),(1500,1),(3000,-2),(9000,-2)]); m['kick']=(-1,-30,m['kick'][2]); m['snare']=(-1.5,-16,m['snare'][2]); m['bass']=(1,-40,m['bass'][2])
    return s,finish(s,-18,m,[(0,-.5),(8,.3),(16,0)])
make({'fv2-race':race,'fv2-last':last,'fv2-pit':pit})
