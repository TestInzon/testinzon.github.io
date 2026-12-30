"""homeplan.py : what the village's houses are, in numbers: where one walks on them, where their door is, what smokes, what a house may wear in a colour of its own (homes.py draws them, pack.py writes this into
the head of places3d/homes.gz, square.py and village-houses.js read it there). All in the house's own metres: x to its right, z out of its front, y up; a mirrored house has every x the other way round.
  foot   [x0, x1, z0, z1]              what stands on the ground: nobody walks through it but on its floors, nothing else is built there
  front  how far its steps come out    side  half as wide as it is, eaves and all
  floors [[x0, x1, z0, z1, y0, y1], …]  where one stands: y0 at z0, y1 at z1 (stairs)
  door   [x, y, z]  the middle of its sill, seen from outside           chim  [[x, y, z], …]  where smoke comes out
  bell   [x, y, z]  where one stands who knocks                         wear  the colours it is drawn in, by slot: 1 walls, 2 roof, 3 door and shutters, 4 rails and lace
  looks  [[walls, roof, door, rails], …]  what else it may wear (null: as drawn); the first is as it is drawn"""
T=2.46
PLAN=dict(
 queenslander=dict(foot=[-2.15,3.1,-1.7,2.95],front=5.0,side=3.2,floors=[[-.62,.62,2.80,4.98,1.62,.06],[-1.95,2.9,1.72,2.80,1.64,1.64],[2.18,2.9,-1.5,1.72,1.64,1.64]],door=[0,1.65,1.63],bell=[0,1.64,2.2],chim=[],
  wear={'1':'#93ecd4','2':'#b9503f','3':'#e9b32e'},looks=[None,['#fbe3a4','#8f9ba0','#3f7f8c',None],['#f7c3ae','#6f8f7c','#4e6fa3',None],['#bcd8f2','#a8604a','#d9604f',None],['#fdf3de','#4f7f8a','#c9503f',None],['#dccdf0','#8b93a8','#e08a4a',None]]),
 federation=dict(foot=[-2.7,3.15,-1.9,2.7],front=3.4,side=3.25,floors=[[.80,1.84,2.40,3.42,.51,.04],[-.02,2.95,1.82,2.45,.51,.51]],door=[1.32,.48,1.80],bell=[1.32,.51,2.2],chim=[[.55,6.75,-.55],[2.1,6.1,.2]],
  wear={'1':'#b4573f','2':'#d1744a','3':'#4e7a62'},looks=[None,['#d9a878','#7b86a8','#a8483c',None],['#c98a6a','#6f7f6a','#35506e',None],['#e8d2ac','#b8583e','#5f7fa8',None]]),
 terrace=dict(foot=[-1.5*T-.15,1.5*T+.15,-1.85,2.85],front=3.4,side=3.9,floors=[q for i in (0,1,2) for q in ([(i-1)*T-1.02,(i-1)*T-.18,2.70,3.36,[.40,.50,.36][i],.04],[(i-1)*T-1.08,(i-1)*T+1.08,1.84,2.74,[.40,.50,.36][i],[.40,.50,.36][i]])],door=[-.58,.50,1.80],bell=[-.58,.50,2.3],chim=[[-1.55,7.35,-.7],[.91,7.45,-.7],[3.37,7.3,-.7]],wear={},looks=[None]),
 townhouse=dict(foot=[-.5*T-.15,.5*T+.15,-1.85,2.85],front=3.4,side=1.7,floors=[[-1.02,-.18,2.70,3.36,.40,.04],[-1.08,1.08,1.84,2.74,.40,.40]],door=[-.58,.40,1.80],bell=[-.58,.40,2.3],chim=[[.91,7.35,-.7]],
  wear={'1':'#fff0cc','3':'#c94f3f','4':'#3f6b5e'},looks=[None,['#d9c3dd',None,'#3d6a8f','#5a4a78'],['#bfe0cf',None,'#e2a93c','#fff3dd'],['#f3b49c',None,'#35586e','#fff3dd'],['#b7d3ea',None,'#d9604f','#35506e']]),
 beach=dict(foot=[-4.65,4.65,-1.2,1.2],front=1.7,side=4.8,floors=[],door=[-3.63,.44,1.1],bell=[-3.63,.0,1.9],chim=[],wear={},looks=[None]),
 homestead=dict(foot=[-3.55,5.25,-2.65,2.65],front=3.2,side=4.4,floors=[[-.70,.70,2.45,3.14,.40,.04],[-3.3,3.3,1.52,2.45,.40,.40],[-3.3,3.3,-2.4,-1.52,.40,.40],[-3.3,-2.42,-1.52,1.52,.40,.40],[2.42,3.3,-1.52,1.52,.40,.40]],door=[0,.41,1.45],bell=[0,.40,2.1],chim=[[-1.75,6.0,-.1],[1.75,6.0,-.1]],
  wear={'1':'#d8ab76','2':'#bcc4c1','3':'#5b7f5e'},looks=[None,['#f3e4c8','#b0523f','#3f6f8c',None],['#c9b0a0','#6f8f8a','#c8703c',None],['#e9c9b8','#8b93a8','#7a5f8f',None]]))
# the rooms one can walk into (rooms.py draws them, room-core.js walks in them), in the same metres: box the walls from inside, y the floor, top the ceiling, door [middle x, z, width, height], doors all their x when there are several,
# out how far in front its doorway counts, ramp from where to where its floor goes down to the ground, solid what stands in it [x0, x1, z0, z1, height], seats [x, z, height, turned; and where one steps up to it from, when that isn't straight before it: chairs at a table], and by name where one does something
ROOM=dict(
 queenslander=dict(box=[-1.98,1.98,-1.53,1.52],y=1.655,top=4.05,door=[0,1.60,.86,1.72],out=2.05,solid=[[-1.98,-1.42,-1.35,1.05,.47],[.62,1.98,-1.53,-1.0,.86],[-.72,.22,-1.53,-1.08,1.02],[1.38,1.98,.52,1.22,.47]],seats=[[-1.62,-.95,.47,1.571],[-1.62,-.15,.47,1.571],[-1.62,.65,.47,1.571],[1.58,.86,.47,-1.571]],read=[1.42,-1.18],lamp=[0,3.42,0]),
 beach=dict(box=[-4.60,4.60,-1.0,1.0],y=.425,top=2.02,door=[-3.6,1.05,1.02,1.50],doors=[-3.6,-1.2,1.2,3.6],out=1.92,ramp=[1.28,1.85],solid=[[-4.60,-4.12,-.95,.55,.44],[4.12,4.60,-.95,.55,.44],[-1.05,1.05,-1.0,-.62,.80]],seats=[[-4.28,-.55,.44,1.571],[-4.28,.15,.44,1.571],[4.28,-.55,.44,-1.571],[4.28,.15,.44,-1.571]],look=[2.40,.70],lamp=[0,1.92,0]),
 homestead=dict(box=[-2.17,2.17,-1.27,1.27],y=.415,top=2.78,door=[0,1.40,.94,1.70],out=1.85,solid=[[-2.17,-1.62,-.62,.62,1.20],[.50,1.80,-.38,.30,.74],[-1.16,-.16,-1.27,-.86,1.05]],seats=[[1.15,.62,.44,3.1416,.45,.74],[1.15,-.72,.44,0,.40,-.74],[2.02,-.04,.44,-1.571,1.86,.76]],play=[-.66,-1.06],lamp=[1.15,2.35,-.04]))
for n_ in ROOM: PLAN[n_]['room']=ROOM[n_]
