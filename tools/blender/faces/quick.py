"""quick.py NAME OUT [wear,wear] [size] [samples] [density] : one small picture to look at"""
import sys,os,time; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); t=time.time()
import importlib,kit; n,out=sys.argv[1:3]; w=tuple(x for x in (sys.argv[3] if len(sys.argv)>3 else '').split(',') if x); M=importlib.import_module(n); M.build(wear=w,density=float(sys.argv[6]) if len(sys.argv)>6 else .7); kit.render(out,int(sys.argv[4]) if len(sys.argv)>4 else 512,int(sys.argv[5]) if len(sys.argv)>5 else 20); print('QUICK',n,round(time.time()-t))
