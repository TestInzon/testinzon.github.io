"""One face picture, or a full turn, of one character.
face.py NAME OUT.png [--size 1024] [--samples 80] [--wear leaf+cap] [--eyes blue] [--turn 35] [--density 1]
face.py NAME OUTDIR --spin 60 ...        a full turn, one picture per step
face.py NAME OUTDIR --eyeset x0,y0,x1,y1 only the eye area in every colour (small pieces that lie over the same face)"""
import sys,math,os,importlib,argparse; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
p=argparse.ArgumentParser(); p.add_argument('name'); p.add_argument('out')
for a,d,t in (('size',1024,int),('samples',80,int),('wear',None,str),('eyes','own',str),('turn',0,float),('density',1,float),('spin',0,int),('eyeset','',str),('look','smile',str),('blend','',str)): p.add_argument('--'+a,default=d,type=t)
a=p.parse_args(); import kit; M=importlib.import_module(a.name); kw={}
if a.wear is not None: kw['wear']=tuple(x for x in a.wear.split('+') if x)
if a.look!='smile': kw['look']=a.look
M.build(eyes=a.eyes,density=a.density,**kw)
if a.blend: import bpy; bpy.ops.wm.save_as_mainfile(filepath=a.blend,compress=True)
if a.spin:
    os.makedirs(a.out,exist_ok=True)
    for i in range(a.spin): kit.render(f'{a.out}/{i:03d}.png',a.size,a.samples,turn=2*math.pi*i/a.spin)
elif a.eyeset:
    import bpy; m=bpy.data.materials['eye'].node_tree.nodes; os.makedirs(a.out,exist_ok=True)
    for k,(x,y) in kit.EYES.items():
        m['iris'].outputs[0].default_value=(*kit.lin(x),1); m['iris2'].outputs[0].default_value=(*kit.lin(y),1); kit.render(f'{a.out}/{k}.png',a.size,a.samples,crop=[int(v) for v in a.eyeset.split(',')])
else: kit.render(os.path.abspath(a.out),a.size,a.samples,turn=math.radians(-a.turn))
