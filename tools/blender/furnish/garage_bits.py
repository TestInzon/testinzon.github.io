"""what the things need beside things.py: the little table, what hangs over the door, and the parts that move by themselves"""
from kit import *; import kit, things as t
PART=['x-']; PIVOT={}
def part(n,at): PIVOT[(PART[0][2:],n)]=at; kit.group(PART[0]+'-'+n)
def back(): kit.group(PART[0])
def side_table(w='#7d5433',top='#d9b07a'): lathe(mat(top,'wood',.55,coat=.2),[(0,.62),(.36,.62),(.38,.64),(.38,.665),(.36,.68),(0,.68)],seg=34,along=0); lathe(mat(w,'wood',.6),[(.22,0),(.23,.03),(.07,.08),(.05,.35),(.08,.6),(.16,.63)],seg=20)
def on_table(fn,s=1):
    side_table(); X=XF[0]; XF[0]=X @ T((0,.68,0),(0,0,0),s); fn(); XF[0]=X
def lights(w=2.6,sag=.26,n=11):
    P=lambda u:(-w/2+w*u,-sag*4*u*(1-u),0); tube(mat('#5a4632',None,.8),[P(i/14) for i in range(15)],.012,5,2); cs=('#ffd27a','#ffb38a','#fff0b8')
    for i in range(n): x,y,z=P((i+.5)/n); rod(mat('#5a4632',None,.8),(x,y,z),(x,y-.05,z),.014,5); ball(mat(cs[i%3],glow=4),.056,(x,y-.1,z),(1,1.25,1),u=12,v=9)
def flags(w=2.9,sag=.16,n=13):
    cs=('#ee5f52','#f7c531','#fffaf0','#35b5a5','#4a90d8'); P=lambda u:(-w/2+w*u,-sag*4*u*(1-u),0); tube(mat('#fffaf0',None,.8),[P(i/14) for i in range(15)],.012,5,2)
    for i in range(n):
        x,y,z=P((i+.5)/n); m=mat(cs[i%5],'linen',.9); f=lambda u,v:((u-.5)*.25*(1-v),-.27*v,.02*math.sin(v*2.4+i)*(u-.5)*4+.015*math.sin(i*2+v*3)); sheet(m,f,2,4,M=T((x,y,z)),uvs=(.25,.27),vary=0)
def goldfish():
    ball(mat('#f3dba6','sand',.95),.19,(0,.035,0),(1,.22,1),u=18,v=8); r=random.Random(4); [ball(mat(c,rough=.4),.03,(math.cos(a)*d,.075,math.sin(a)*d),(1,.7,1),u=8,v=6) for c,a,d in (('#8fd4ee',.6,.1),('#f59bb0',2.6,.13),('#ffffff',4.4,.12),('#7fcba4',5.4,.06))]
    w=mat('#6fae62',None,.7); [leaf(w,(-.1+.02*i,.06,-.08),(.1*(i-1),1,.1),.22+.03*i,.03,.0) for i in range(3)]
    part('fish',(0,.21,0)); o=mat('#ff8a2b',rough=.45,glow=.12); y=.21; ball(o,.088,(0,y,0),(1.3,.95,.75),u=18,v=12); [ball(o,.066,(-.15,y+s*.045,0),(1.1,.5,.25),(0,0,-s*.6),u=12,v=8) for s in (-1,1)]; ball(o,.046,(-.02,y+.085,0),(1.3,.6,.2),u=10,v=7)
    for s in (-1,1): ball(mat('#ffffff',rough=.3),.028,(.07,y+.028,s*.047),u=12,v=9); ball(mat('#1d2430',rough=.2),.0165,(.086,y+.03,s*.064),u=9,v=7)
    k=mat('#23b5a8',rough=.4); tube(k,[(.11,y-.01,.045),(.14,y+.04,.068),(.085,y+.14,.068),(.085,y+.30,.068)],.012,8,5); rod(mat('#ff5a4a',rough=.4),(.085,y+.25,.068),(.085,y+.305,.068),.0155,8); back()
def singer():
    import types; src=t.wall_singer.__code__; t.wall_singer(split=lambda:part('sings',(-.42,-.02,.1)),whole=back)
def alarm(): t.corner_alarm()
