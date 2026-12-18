import bpy as b, math, random,sys,os
from math import pi,cos,sin
from mathutils import Vector
random.seed(1)
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene
s.render.engine='CYCLES';s.cycles.samples=48;s.cycles.max_bounces=4;s.cycles.use_denoising=False
s.world=b.data.worlds.new('night');s.world.color=(.1,.14,.22)
s.render.resolution_x=1600;s.render.resolution_y=940;s.render.resolution_percentage=135
s.view_settings.look='AgX - Medium High Contrast'
cam=b.data.cameras.new('lens');cam.lens=27;cam.sensor_width=36
s.camera=b.data.objects.new('observer',cam);s.collection.objects.link(s.camera);s.camera.rotation_euler=(pi/2,0,0)
def mat(c,m=.52,r=.31,em=0):
 a=b.data.materials.new('material');a.use_nodes=True;n=a.node_tree.nodes['Principled BSDF']
 n.inputs['Base Color'].default_value=(*c,1);n.inputs['Metallic'].default_value=m;n.inputs['Roughness'].default_value=r
 if em:n.inputs['Emission Color'].default_value=(*c,1);n.inputs['Emission Strength'].default_value=em
 return a
wall=mat((.055,.08,.11));dark=mat((.017,.023,.032));iron=mat((.115,.16,.209));silver=mat((.42,.46,.5),.85);black=mat((.002,.004,.009),.15,.62);hull=mat((.195,.25,.297));stripe=mat((.8,.38,.042));teal=mat((.027,.76,1),.15,.2,4);lamp=mat((.62,.94,1),.1,.24,5);amber=mat((1,.32,.06),.14,.3,4);green=mat((.08,.95,.5),.1,.25,3)
def world(x,y,d):return ((x-800)*d/1200,d,(470-y)*d/1200)
def obj(v,f,m,be):
 mesh=b.data.meshes.new('surface');mesh.from_pydata(v,[],f);o=b.data.objects.new('part',mesh);s.collection.objects.link(o);mesh.materials.append(m)
 if be:
  a=o.modifiers.new('Bevel','BEVEL');a.width=be*.008;a.segments=3;a.harden_normals=True
 return o
def slab(pts,ds,m,be=2,deep=.13):
 if type(ds) not in [list,tuple]:ds=[ds]*4
 v=[world(x,y,d) for (x,y),d in zip(pts,ds)]
 v+=[(x,y+deep,z) for (x,y,z) in v]
 return obj(v,[(3,2,1,0),(4,5,6,7)]+[(i,i+4,(i+1)%4+4,(i+1)%4) for i in range(4)],m,be)
def rect(x,y,w,h,d,m,be=2,deep=.13):
 return slab([(x,y),(x+w,y),(x+w,y+h),(x,y+h)],d,m,be,deep)
def cyl(a,bp,r,m,n=20):
 p=Vector(world(*a));q=Vector(world(*bp));dr=q-p
 b.ops.mesh.primitive_cylinder_add(vertices=n,radius=r*a[2]/1200,depth=dr.length,location=(p+q)/2)
 o=b.context.object;o.rotation_euler=dr.to_track_quat('Z','Y').to_euler();o.data.materials.append(m)
 for f in o.data.polygons:f.use_smooth=len(f.vertices)==4
def bolt(x,y,d,r=4):
 cyl((x,y,d),(x,y,d+.025),r+1,black);cyl((x,y,d-.015),(x,y,d+.014),r,silver,6)
def area(x,y,d,target,w,h,energy,color):
 l=b.data.lights.new('area','AREA');l.energy=energy;l.shape='RECTANGLE';l.size=w;l.size_y=h;l.color=color
 o=b.data.objects.new('light',l);s.collection.objects.link(o);o.location=world(x,y,d);o.rotation_euler=(Vector(world(*target))-o.location).to_track_quat('-Z','Y').to_euler()
rect(-400,-300,2400,1550,15,wall)
# ribbed ceiling and perimeter conduits
for i in range(-5,6):
 x=800+i*215
 slab([(x-84+i*95,-80),(x+96+i*95,-80),(x+97,110),(x-95,110)],[12.1,12.1,14.85,14.85],iron,6)
 for j in [-60,0,60]:
  cyl((x+j+i*94,-80,11.96),(x+j,110,14.52),16,random.choice([silver,wall,iron]))
for i in [-1,1]:
 x=800+i*635
 for j in range(8):
  xx=800+i*(578+j*35)
  cyl((xx,-35,13),(xx,745,13),15,iron if j%2 else silver)
 for y in [86,223,379,551,631]:
  rect(x-192,y,380,32,12.57,iron)
 for j in range(3):
  xx=800+i*(499+100*j)
  cyl((xx+i*200,-50,7),(xx,145,13.8),14,dark)
  cyl((xx+i*200,-50,6.95),(xx,145,13.55),7,teal if j!=1 else lamp)
 for j in [0,1]:
  rect(800+i*(752+j*24)-8,91,16,559,10.8,black)
  rect(800+i*(752+j*24)-3,101,6,527,10.74,teal if j else amber)
for y in [100,596]:
 for j in range(6):cyl((-400,y+j*13,12.98),(2000,y+j*13,12.98),5,iron if j%3 else silver)
# Center overhead annunciator frame
rect(303,-40,994,123,11.42,dark,10,.7)
rect(330,-10,940,78,11.16,iron,6,.23)
rect(340,-11,920,71,11.1,dark,5)
rect(518,76,564,25,11.54,iron,4)
rect(534,82,532,8,11.48,lamp)
for x in (218,1303):
 rect(x,30,79,57,10.95,dark,7)
 rect(x+6,37,67,42,10.9,iron)
 for i in range(6):rect(x+11,42+i*6,57,2,10.88,black,0)
for x in [75,1382]:
 rect(x,61,143,29,11.23,dark,4)
 for j in range(12):rect(x+7+11*j,70,5,10,11.2,random.choice([green,dark,dark,amber]),1)
for x in [427,1173]:
 rect(x-25,67,50,535,11.68,wall,4)
 for i in range(3):cyl((x-15+i*15,84,11.47),(x-15+i*15,628,11.47),6,silver if i!=1 else iron)
# screen housings
def screen(x,y,w,h,d,dir=0):
 def xy(a,b):return (x+a,y+b+(a-w/2)*dir*(.073-.124*b/h))
 def depth(a,b):return d+dir*(a-w/2)*.0025
 def panel(a,b,w2,h2,depthoffset,m,be):
  ps=[(a,b),(a+w2,b),(a+w2,b+h2),(a,b+h2)]
  slab([xy(*q) for q in ps],[depth(*q)+depthoffset for q in ps],m,be,.36)
 for n,o,m,r in [(22,.39,dark,9),(19,.11,hull,5),(16,.04,wall,4),(7,0,black,3),(2,-.04,iron,1),(0,-.05,black,1)]:panel(-n,-n,w+2*n,h+2*n,o,m,r)
 for u in [-10,w+10]:
  for v in [-9,h*.29,h*.72,h+9]:bolt(*xy(u,v),depth(u,v)-.015,2.9)
 for j in range(10):panel(w/2-51+j*11,-13,7,3,0,iron,0)
 panel(w-47,h+8,31,3,0,teal,0)
screen(461,133,678,444,11.18)
screen(42,154,367,417,10.48,1);screen(1191,154,367,417,10.48,-1)
for x in [34,1186]:
 rect(x,613,380,32,10.9,dark)
 for i in range(18):rect(x+10+20*i,619,12,16,10.83,iron if i%4 else amber)
# desk and bank of switches
slab([(-5,641),(1605,641),(1950,1080),(-350,1080)],[11.5,11.5,5.8,5.8],iron,9,.6)
rect(400,606,800,50,10.37,iron,6,.45)
rect(412,611,776,36,10.29,black,4)
for x in [-40,1512]:
 rect(x,656,130,282,[9.6,9.6,5.9,5.9],wall,6,.4)
 for j in range(7):
  y=689+34*j
  for i in range(4):
   X=x+15+26*i;d=9.15-.41*j
   rect(X,y,18,21,d,dark,2);rect(X+2,y+2,14,12,d-.04,random.choice([dark,iron,hull,green,amber]),1)
for x,w in [(109,368),(501,533),(1058,242),(1324,167)]:
 for n,off,m in [(11,.13,dark),(8,0,hull),(5,-.04,wall)]:
  rect(x-n,665-n,w+2*n,237+2*n,[9.5+off,9.5+off,6.15+off,6.15+off],m,4,.27)
 for X in [x+5,x+w-5]:
  for Y,D in [(669,9.26),(897,6.16)]:bolt(X,Y,D,3)
for x in [92,480,1038,1307,1497]:
 rect(x,659,9,251,[9.3,9.3,6.05,6.05],silver,2)
rect(-180,922,1960,79,5.9,dark,10,.32)
for x in [170,1050]:rect(x,925,380,4,5.86,teal,1)
for x in [500,962]:rect(x,929,135,6,5.86,silver,2)
area(800,200,5,(800,310,11),9,3,400,(.63,.78,1))
area(800,270,8,(800,890,7),5,1,165,(.66,.88,1))
for i in [-1,1]:
 area(800+i*880,-18,8.5,(800+i*615,264,11),3,.45,410,(.22,.64,1))
 area(800+i*628,581,9.8,(800+i*615,848,8),2.85,.6,22,(.18,.64,1))
 area(800+i*1120,671,6.7,(800+i*780,721,8),2,.32,50,(1,.43,.16))
s.render.filepath=os.path.abspath('booth.png')
b.ops.render.render(write_still=True)
