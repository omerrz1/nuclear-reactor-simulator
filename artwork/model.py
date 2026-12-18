import bpy as b,math,random,sys
from math import pi,sin,cos
from mathutils import Vector
random.seed(7)
b.ops.wm.read_factory_settings(use_empty=True)
S=b.context.scene
S.render.engine='CYCLES'; S.cycles.samples=65;S.cycles.max_bounces=5;S.cycles.use_denoising=False
S.render.film_transparent=True
S.render.resolution_x=S.render.resolution_y=1440
S.render.resolution_percentage=100
S.world=b.data.worlds.new('world'); S.world.color=(.24,.29,.36)
def mat(c,m=.85,r=.3):
 a=b.data.materials.new('mat');a.use_nodes=True
 n=a.node_tree.nodes.get('Principled BSDF');n.inputs['Base Color'].default_value=(*c,1);n.inputs['Metallic'].default_value=m;n.inputs['Roughness'].default_value=r
 return a
steel=mat((.41,.48,.52));silver=mat((.73,.74,.71),.86,.21);cut=mat((.63,.63,.59),.55,.4);dark=mat((.12,.15,.18));brass=mat((.52,.34,.14));steel2=mat((.24,.29,.34));black=mat((.01,.012,.016),0); fuel=mat((.048,.048,.045),.19,.47)
nt=fuel.node_tree; noise=nt.nodes.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=155
bump=nt.nodes.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.38;bump.inputs['Distance'].default_value=.009
nt.links.new(noise.outputs['Fac'],bump.inputs['Height']);nt.links.new(bump.outputs[0],nt.nodes.get('Principled BSDF').inputs['Normal'])
def mesh(v,f,m,be=0,smooth=True,ends=False):
 me=b.data.meshes.new('part');me.from_pydata(v,[],f);o=b.data.objects.new('part',me);S.collection.objects.link(o);me.materials.append(m)
 if ends:me.materials.append(cut)
 for p in me.polygons:
  if ends and p.index>=len(f)-2:p.material_index=1
  elif smooth:p.use_smooth=True
 if be:
  a=o.modifiers.new('machined edge','BEVEL');a.width=be;a.segments=3;a.harden_normals=True
 return o
def lathe(profile,m=steel,x=0,y=0,half=False,N=80,be=.008):
 a,b=(0,pi) if half else (0,2*pi)
 v=[]; f=[];k=len(profile)
 for i in range(N+int(half)):
  t=a+(b-a)*i/N
  v.extend([(x+r*cos(t),y+r*sin(t),z) for r,z in profile])
 for i in range(N):
  for j in range(k):
   l=(i+1)%(N+int(half));j1=(j+1)%k
   f.append((i*k+j,l*k+j,l*k+j1,i*k+j1))
 if half:f.extend([tuple(range(k)),tuple(range((N+1)*k-1,N*k-1,-1))])
 return mesh(v,f,m,be,N>10,half)
def cyl(x,y,a,b,r,m=steel,ri=.00001,h=False,n=48,be=.006):
 return lathe([(r,a),(r,b),(ri,b),(ri,a)],m,x,y,h,n,be)
def box(x,y,z,w,d,h,m=steel):
 v=[(x+i*w/2,y+j*d/2,z+k*h/2) for k in [-1,1] for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]]
 return mesh(v,[(3,2,1,0),(4,5,6,7)]+[(i,(i+1)%4,(i+1)%4+4,i+4) for i in range(4)],m,.004,False)
def cap(z,r,depth,sign,h=True,m=steel,t=.17):
 p=[(max(.001,(r-j*t)*cos(i*pi/48)),z+sign*(depth-j*t)*sin(i*pi/48)) for j in range(2) for i in (range(25) if not j else range(24,-1,-1))]
 lathe(p if sign==1 else p[::-1],m,half=h)
def nozzle(x,z,d,r):
 for a,l,R,M in [(0,.31,r*1.2,steel2),(.19,.88,r,steel),(.97,.07,r*1.04,silver),(1.05,.45,r,steel), (1.49,.08,r*1.04,silver)]:
  o=cyl(0,0,a,l+a,R,M,r*.78,True);o.rotation_euler[1]=pi/2*d;o.location=(x,0,z)
def bolts(r,z,count):
 for i in range(count):
  x=r*sin(i*2*pi/count);y=r*cos(i*2*pi/count)
  cyl(x,y,z,z+.045,.125,dark,n=20);cyl(x,y,z+.045,z+.20,.11,silver,n=6);cyl(x,y,z+.2,z+.245,.076,steel2,n=20)
def reactor():
 cap(-4.55,2.38,1.66,-1);cyl(0,0,-4.55,3,2.38,steel,2.135,True)
 for z in [-4.55,-4.45,-.8,2.55]:cyl(0,0,z,z+.04,2.4,silver,2.35,True)
 cap(3.36,2.32,1.34,1,False)
 for i in range(2):cyl(0,0,2.79+i*.335,3.115+i*.335,2.67,steel if not i else silver)
 bolts(2.47,3.45,44)
 for d in [-1,1]:nozzle(d*2.12,1.58,d,.45)
 cyl(0,0,-4.36,1.03,1.79,dark,1.70,True)
 for z in [-4.38,-4.13,.48,2.32]:cyl(0,0,z,z+.145,1.8,steel)
 for i in range(-6,7):
  x=i*.245
  cyl(x,.02,-4.86,-4.25,.076,steel2);cyl(x,.02,-4.5,-4.3,.096,silver)
 for j in range(12):
  for i in range(-17,18):
   x=i*.091;y=.1*j
   if x*x+y*y>2.51:continue
   cyl(x,y,-4,.42,.04,random.choice([steel,silver,steel,silver,steel2]),n=12,be=0)
 for z in [-3.96,-3.21,-2.38,-1.55,-.72,.11,.36]:
  for i in range(-2,3):
   x=i*.644
   box(x,-.065,z,.635,.07,.116,steel2)
   for k in range(-3,4):box(x+k*.088,-.107,z,.048,.018,.069,steel)
 for i in range(-4,5):
  x=i*.38
  for j in range(-2,3):cyl(x+.061*j,.08,.6,2.5,.025,silver,n=14)
  for z in [.68,1.97,2.21]:cyl(x,.08,z,z+.14,.17,steel)
 for j in [-1,0,1]:
  for i in range(-4,5):
   x=i*.41;y=j*.46;top=6.36-.11*(i%2)-.16*abs(j)
   cyl(x,y,3.94,top,.119,steel)
   for z,r,l,m in [(4.43,.149,.41,steel2),(4.85,.164,.09,silver),(5.02,.151,.67,steel),(5.72,.157,.06,dark),(top-.22,.138,.16,silver),(top,.065,.08,steel2)]:
    cyl(x,y,z,z+l,r,m)
def rod(closed):
 if closed:
  cyl(0,0,-10,10,1.47,silver,1.27,n=160);return
 cyl(0,0,-10,10,1.47,silver,1.27,True,140)
 for i in range(-3,4):
  z=i*2.8
  lathe([(r,z+h) for r,h in [(1.207,-1.38),(1.24,-1.32),(1.24,1.32),(1.19,1.38),(.94,1.38),(.78,1.31),(.001,1.24),(.001,-1.24),(.78,-1.31),(.94,-1.38)]],fuel,N=160,be=.018)
def steam():
 cap(-4.46,1.69,1.48,-1);box(0,.65,-5.11,.10,1.32,1.41)
 for d in [-1,1]:nozzle(1.31*d,-4.97,d,.33)
 cyl(0,0,-4.46,-4.08,1.7,steel)
 lathe([(1.69,-4.1),(1.69,1.72),(2.21,2.56),(2.21,5.04),(2.06,5.04),(2.06,2.61),(1.56,1.76),(1.56,-4.1)],steel,half=True)
 for z,r in [(-4.32,1.72),(-3.89,1.72),(1.69,1.72),(2.59,2.24),(4.92,2.24)]:cyl(0,0,z,z+.065,r,silver,r-.09,True)
 cap(5.04,2.21,1.04,1);cyl(0,0,5.98,6.52,.47,steel,.34,True);cyl(0,0,6.42,6.51,.54,silver,.4,True)
 for j in range(8):
  for i in range(1,17-j//2):
   r=.081*i;y=j*.092;z=.99
   p=[(-r,y,-4.1)]+[(-r*cos(t*pi/48),y,z+r*sin(t*pi/48)) for t in range(49)]+[(r,y,-4.1)]
   cu=b.data.curves.new('tube','CURVE');cu.dimensions='3D';cu.bevel_depth=.034;cu.bevel_resolution=3
   sp=cu.splines.new('POLY');sp.points.add(len(p)-1)
   for a,q in zip(sp.points,p):a.co=(*q,1)
   ob=b.data.objects.new('tube',cu);S.collection.objects.link(ob);cu.materials.append(random.choice([silver,steel]))
 for z in [-3.45,-2.5,-1.55,-.60,.35,.97]:box(0,-.07,z,2.74,.09,.054,steel2)
 for d in [-1,1]:box(1.387*d,.19,-.35,.047,.52,6.6)
 nozzle(2.01,2.78,1,.17)
 for z in [3.04,4.21]:cyl(0,0,z,z+.09,1.91,steel)
 for i in range(-3,4):
  x=i*.51
  lathe([(.09,3.1),(.09,3.35),(.228,3.79),(.228,4.22),(.01,4.22),(.01,3.1)],silver,x)
  cyl(x,0,3.98,4.08,.241,steel2)
  for j in range(5):
   for d in [-1,1]:o=box(0,0,0,.284,.85,.038,steel);o.location=(x+.124*d,0,4.41+j*.123);o.rotation_euler[1]=d*.46
def light(pos,p,w,h,c):
 l=b.data.lights.new('soft','AREA');l.energy=p;l.shape='RECTANGLE';l.size=w;l.size_y=h;l.color=c
 o=b.data.objects.new('light',l);S.collection.objects.link(o);o.location=pos;o.rotation_euler=(-Vector(pos)).to_track_quat('-Z','Y').to_euler()
light((-5,-6,5),920,3,11,(.85,.93,1));light((5,-3,1),680,1.5,12,(1,.89,.73));light((-4,3,2),1250,3,12,(.41,.72,1));light((2,4,6),1200,2,9,(.73,.88,1));light((1,-6,-6),260,3,2,(.71,.84,1))
cam=b.data.cameras.new('camera');cam.type='ORTHO';cam.ortho_scale=14;S.camera=b.data.objects.new('camera',cam);S.collection.objects.link(S.camera);S.camera.location=(0,-32,2);S.camera.rotation_euler=(-S.camera.location).to_track_quat('-Z','Y').to_euler()
for name in sys.argv[sys.argv.index('--')+1:]:
 for o in list(S.objects):
  if o.type in ['MESH','CURVE']:b.data.objects.remove(o,do_unlink=True)
 if name=='core':reactor()
 elif name=='steam':steam()
 else:rod(name=='closed')
 S.render.filepath='//'+name+'.png' if False else __import__('os').path.abspath(name+'.png')
 b.ops.render.render(write_still=True)
