# the village's own plan (square.py) without Blender: enough of its matrices for where things stand; shapes that Blender itself makes come out empty
import sys,types,math,numpy as np
class Any:
    def __init__(s,*a,**k): pass
    def __getattr__(s,k): return Any()
    def __call__(s,*a,**k): return Any()
    def __iter__(s): return iter(())
    def __getitem__(s,k): return Any()
    def __setitem__(s,k,v): pass
    def __len__(s): return 0
    def __matmul__(s,o): return s
class Matrix(np.ndarray):
    def __new__(c,m): return np.array(m,float).view(c)
    @staticmethod
    def Rotation(a,n,ax):
        c,s=math.cos(a),math.sin(a); m=np.eye(4); i,j={'X':(1,2),'Y':(2,0),'Z':(0,1)}[ax]; m[i,i]=c;m[j,j]=c;m[i,j]=-s;m[j,i]=s; return m.view(Matrix)
    @staticmethod
    def Translation(p): m=np.eye(4); m[:3,3]=list(p); return m.view(Matrix)
    @staticmethod
    def Diagonal(d): return np.diag(np.array(d,float)).view(Matrix)
    def transposed(s): return s.T
    def to_3x3(s): return s[:3,:3]
class Vector(np.ndarray):
    def __new__(c,v): return np.array(list(v),float).view(c)
    x=property(lambda s:float(s[0])); y=property(lambda s:float(s[1])); z=property(lambda s:float(s[2]))
    length=property(lambda s:float(np.linalg.norm(s)))
    def dot(s,o): return float(np.dot(s,o))
    def cross(s,o): return np.cross(np.asarray(s),np.asarray(o)).view(Vector)
    def normalized(s): n=np.linalg.norm(s); return (s/n if n else s).view(Vector)
def mod(n):
    m=types.ModuleType(n); m.__getattr__=lambda k:Any(); sys.modules[n]=m; return m
for n in ('bpy','bmesh','mathutils','mathutils.bvhtree','mathutils.geometry','mathutils.noise'): mod(n)
sys.modules['mathutils'].Matrix=Matrix; sys.modules['mathutils'].Vector=Vector
