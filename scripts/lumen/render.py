"""Blender 4.3 · original floating emblem and four business scenes.
blender -b -t 2 -P scripts/lumen/render.py -- clan cobra cochera alquiler stream
"""
from pathlib import Path
import bpy, sys
from mathutils import Vector
from math import pi,sin,cos
out=Path(__file__).resolve().parents[2]/'assets'/'lumen'
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=24
scene.cycles.max_bounces=5
scene.cycles.use_denoising=False
scene.render.film_transparent=True
scene.render.image_settings.file_format='WEBP'
scene.render.image_settings.color_mode='RGBA'
scene.render.image_settings.quality=94
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
scene.world=bpy.data.worlds.new('Cielo')
scene.world.color=(.16,.21,.37)
def mat(c,metal=.42,rough=.22,glow=0):
 m=bpy.data.materials.new(c);m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF')
 rgb=tuple((int(c[k:k+2],16)/255)**2.2 for k in (0,2,4))+(1,)
 p.inputs['Base Color'].default_value=rgb
 p.inputs['Metallic'].default_value=metal
 p.inputs['Roughness'].default_value=rough
 p.inputs['Coat Weight'].default_value=.32
 p.inputs['Emission Color'].default_value=rgb
 p.inputs['Emission Strength'].default_value=glow
 return m
ice,white,navy,steel=mat('badbff',.78,.19),mat('effaff',.22),mat('112652',.68),mat('526eaf',.8)
mint,aqua,lit=mat('01dcaf',.55),mat('07edfd',.44,.19,.4),mat('52fcff',.08,.16,3)
gold,amber=mat('ffac23',.68),mat('ffaf19',.47,.23,1.1)
indigo,blue,purple,pink=mat('3532ba'),mat('287eff'),mat('913bee'),mat('f852b4',.38,.2,.3)
def finish(o,m,bevel=0):
 o.data.materials.append(m)
 if bevel:
  b=o.modifiers.new('Contorno','BEVEL');b.width=bevel;b.segments=4;b.harden_normals=True
  n=o.modifiers.new('Normal','WEIGHTED_NORMAL');n.keep_sharp=True
 return o
def box(pos,size,m,r=.05,rot=(0,0,0)):
 bpy.ops.mesh.primitive_cube_add(size=1,location=pos)
 o=bpy.context.object;o.dimensions=size
 bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 o.rotation_euler=rot
 return finish(o,m,r)
def disc(pos,r,d,m,b=.035,axis='z',angle=0):
 bpy.ops.mesh.primitive_cylinder_add(vertices=96,radius=r,depth=d,location=pos,rotation=(pi/2,0,angle) if axis=='y' else (0,0,0))
 return finish(bpy.context.object,m,b)
def path(points,d,m):
 c=bpy.data.curves.new('Trazo','CURVE');c.dimensions='3D';c.bevel_depth=d;c.bevel_resolution=3;c.use_fill_caps=True
 s=c.splines.new('POLY');s.points.add(len(points)-1)
 for p,v in zip(s.points,points):p.co=(*v,1)
 o=bpy.data.objects.new('Trazo',c);scene.collection.objects.link(o)
 return finish(o,m)
def ring(z,r,d,m,start=0,end=2*pi):
 path([(r*cos(a),r*sin(a),z) for a in (start+(end-start)*i/128 for i in range(129))],d,m)
def poly(points,y,t,m,r=.04):
 n=len(points);vs=[(x,d,z) for d in (y-t/2,y+t/2) for x,z in points]
 faces=[list(range(n)),list(reversed(range(n,2*n)))]+[(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)]
 mesh=bpy.data.meshes.new('Perfil');mesh.from_pydata(vs,[],faces)
 o=bpy.data.objects.new('Perfil',mesh);scene.collection.objects.link(o)
 bpy.context.view_layer.objects.active=o;o.select_set(True)
 bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT')
 bpy.ops.mesh.normals_make_consistent(inside=False);bpy.ops.object.mode_set(mode='OBJECT');o.select_set(False)
 return finish(o,m,r)
def light(pos,col,energy,size,vertical=0):
 data=bpy.data.lights.new('Reflejo','AREA');data.energy=energy;data.color=col;data.shape='RECTANGLE';data.size=size;data.size_y=vertical or size
 o=bpy.data.objects.new('Reflejo',data);scene.collection.objects.link(o)
 o.location=pos;o.rotation_euler=(-Vector(pos)).to_track_quat('-Z','Y').to_euler()
def emblem():
 # Same silhouette as cartan-app.svg, as interlocking machined strips.
 parts=[([(288,184),(256,129),(141,328),(276,328),(276,356),(93,356),(256,73),(312,170)],ice,.13),
 ([(171,335),(256,187),(322,302),(298,316),(256,243),(195,349)],mint,-.26),
 ([(205,226),(343,226),(418,356),(321,356),(321,328),(370,328),(327,254),(205,254)],ice,-.66),
 ([(326,171),(344,202),(308,202)],amber,-.56)]
 for shape,m,y in parts:
  pts=[((x-256)/68,(218-z)/68+.22) for x,z in shape]
  poly(pts,y,.37,m,.049)
  poly(pts,y+.21,.095,lit if m==mint else steel,.028)
 for i in range(3):
  ring(-2.055-.19*i,2.22+.31*i,.012 if i!=1 else .024,[aqua,ice,mint][i])
 for i in range(60):
  a=i*pi/30
  ring(-2.1,2.46,.012,lit if i%4==0 else steel,a,a+(.073 if i%4 else .026))
def coin(x,y,z,r,front=False):
 if front:
  disc((x,y,z),r,.21,gold,.055,'y');disc((x,y-.117,z),r*.84,.047,amber,.022,'y')
  bpy.ops.object.text_add(location=(x,y-.16,z),rotation=(pi/2,0,0))
  o=bpy.context.object;o.data.body='S/';o.data.align_x='CENTER';o.data.align_y='CENTER';o.data.size=r*1.09;o.data.extrude=.035;o.data.bevel_depth=.012;finish(o,gold)
 else:disc((x,y,z),r,.145,gold,.025)
def cobra():
 for i,h in enumerate([.78,1.22,1.7,2.29]):
  x=i*.63-1.17
  box((x,.08,-1.07+h/2),(.48,.66,h),[indigo,blue,mint,aqua][i],.08)
  box((x,.08,-1.03+h),(.46,.6,.052),lit,.02)
 poly([(-1.78,.04),(-.84,.8),(-.32,.65),(.54,1.32),(.31,1.5),(1.21,1.64),(1, .8),(.8,1.08),(-.27,.3),(-.82,.46),(-1.61,-.19)],-.15,.15,amber,.035)
 for i in range(4):coin(-1.45,-.65,-.89+i*.155,.62)
 coin(.83,-.77,-.25,.84,True)
def cochera():
 for x in (-1.06,1.06):
  box((x,.02,.56),(.078,.082,1.45),ice)
  for y in (-.51,.51):
   disc((x,y,-.92),.44,.19,navy,.06,'y');disc((x,y-.1,-.92),.3,.045,ice,.02,'y');disc((x,y-.13,-.92),.155,.045,blue,.02,'y')
 box((0,0,-.39),(2.79,1.08,.96),blue,.17)
 box((.0,0,.07),(3.05,1.26,.17),white)
 box((0,-.556,-.38),(1.22,.04,.37),navy)
 for i in range(3):box((-.31+i*.31,-.599,-.38),(.16,.064,.127),lit)
 for i in range(7):
  x=(i-3)*.45;m=gold if i%2==0 else white
  box((x,0,1.31),(.45,1.35,.16),m,.04,(.25,0,0))
  box((x,-.635,1.06),(.448,.216,.403),m,.107)
 box((0,0,1.54),(3.36,.34,.22),blue,.106)
 for x in [-.42,-.07,.28]:
  disc((x,0,.31),.145,.38,amber,.05)
 path([(1.37,0,-.48),(1.86,0,.1),(2.04,0,.1)],.073,ice)
def alquiler():
 poly([(-1.34,-1.13),(-1.34,.42),(0,1.58),(1.34,.42),(1.34,-1.13)],0,1.85,white,.053)
 for side in (-1,1):
  box((side*.781,-.015,.965),(2.21,2.25,.21),mint,.05,(0,side*.72,0))
 box((.9,.39,1.07),(.36,.42,.92),ice)
 box((0,0,-1.19),(3.51,2.42,.23),steel,.11)
 box((.33,-.97,-.498),(.63,.15,1.17),blue,.07)
 for x in (-.88,-.48):
  for z in (-.49,-.061):box((x,-.97,z),(.334,.15,.36),amber)
 for y in (-.49,.2):box((-1.38,y,-.19),(.16,.55,.65),lit)
 disc((0,-.967,.702),.239,.107,aqua,.015,'y')
 disc((.15,-1.075,-.55),.055,.094,amber,.012,'y')
 for i in range(2):box((.33,-1.36+i*.2,-1.196+i*.12),(1,.56,.122),white)
def stream():
 box((0,0,.06),(3.06,.72,2.22),indigo,.36)
 box((0,-.29,.06),(2.87,.35,2.02),navy,.175)
 poly([(-.36,-.63),(.75,.06),(-.36,.75)],-.53,.24,purple,.103)
 poly([(-.33,-.59),(.71,.06),(-.33,.71)],-.693,.13,white,.05)
 for side in (-1,1):
  for i,h in enumerate([1.45,2.38,1.04,.56]):
   x=side*(1.82+i*.269)
   box((x,.13,.03),(.184,.25,h),[pink,purple,blue,aqua][i],.091)
 for x in (-1.04,1.04):
  for i in range(5):box((x,-.468,.68-i*.315),(.254,.036,.18),steel,.028)
args=sys.argv[sys.argv.index('--')+1:]
motion=args[0]=='motion'
for name in (args[1:] if motion else args):
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
 hero=name=='clan'
 scene.render.resolution_x=1080 if hero else 736
 scene.render.resolution_y=940 if hero else 432
 bpy.ops.object.camera_add(location=(3 if hero else -4.7,-14,2.5 if hero else 4.5))
 cam=bpy.context.object;scene.camera=cam;cam.data.type='ORTHO'
 cam.data.ortho_scale=7.45 if hero else 6.79
 cam.rotation_euler=(-cam.location).to_track_quat('-Z','Y').to_euler()
 light((-3,-4,6),(1,.91,.89),810,4,3)
 light((4,-5,2),(.57,.75,1),390,1.4,5)
 light((-5,3,1),(.13,.9,1),1200,3)
 light((3,3,4),(.54,.21,1),1270,4)
 light((2,-2,-4),(.2,.58,1),480,4,1)
 if hero:
  light((-3,-5,1),(.92,1,1),350,.56,6)
  light((1,-4,4),(1,.95,1),820,3,2)
  emblem()
 else:
  ring(-1.29,2.17,.019,lit);ring(-1.32,2.4,.011,ice)
  disc((0,0,-1.375),2.08,.129,navy)
  globals()[name]()
 if not motion:
  scene.render.filepath=str(out/(name+'.webp'))
  bpy.ops.render.render(write_still=True)
 else:
  # Sample a half orbit. Hold the model stationary in world space so the reflections follow the camera.
  directory=out.parents[1]/'artifacts'/'motion487'/name
  directory.mkdir(exist_ok=True,parents=True)
  scene.render.resolution_x,scene.render.resolution_y=580,360
  scene.cycles.samples=6
  scene.cycles.max_bounces=3
  scene.render.image_settings.file_format='PNG'
  scene.render.image_settings.compression=15
  for n in range(49):
   a=pi*n/48
   theta=-.57*cos(a)-.11
   cam.location=(14*sin(theta),-14*cos(theta),4.25-1.45*sin(a))
   cam.rotation_euler=(-cam.location).to_track_quat('-Z','Y').to_euler()
   scene.render.filepath=str(directory/('%02d.png'%n))
   bpy.ops.render.render(write_still=True)
