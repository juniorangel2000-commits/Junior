"""Original sculpted 3D cottage, based on the active After Rain 2D sprite.
Run: blender -b -P prototype-3d/art/build_cottage.py
Dimensions and +Z Godot-facing front match original prototype footprint.
"""
import bpy, math, random
from mathutils import Vector
from pathlib import Path
from collections import defaultdict
HERE=Path(__file__).resolve().parent
random.seed(122)
bpy.ops.wm.read_factory_settings(use_empty=True)
objects=[]
def mat(name,color,texture=None):
    m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True
    bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(*color,1);bs.inputs['Roughness'].default_value=.92
    if texture:
        t=m.node_tree.nodes.new('ShaderNodeTexImage');t.image=bpy.data.images.load(str(HERE.parent/'textures'/f'{texture}.png'),check_existing=True);t.interpolation='Linear'
        m.node_tree.links.new(t.outputs['Color'],bs.inputs['Base Color'])
    return m
wood=mat('Warm oak',(.28,.12,.055),'wood')
door=mat('Honey oak',(.44,.22,.095),'cottage-door')
endgrain=mat('Cut timber',(.50,.27,.12))
dark=mat('Dark recess',(.070,.047,.027))
mortar=mat('Warm mortar',(.26,.24,.18))
stones=[mat(f'Limestone {i}',(v,v*.94,v*.77)) for i,v in enumerate([.42,.47,.52,.56,.60])]
chim=[mat(f'Chimney stone {i}',(v,v*.94,v*.82)) for i,v in enumerate([.30,.36,.41])]
straw=[mat(f'Thatch {i}',(v,v*.52,v*.15)) for i,v in enumerate([.40,.44,.49,.53,.58])]
strawtex=mat('Thatch painted fibers',(.55,.38,.15),'straw')
glass=mat('Blue green glass',(.055,.13,.15))
glasslit=mat('Glass reflection',(.14,.25,.26))
iron=mat('Wrought iron',(.12,.12,.095))
greens=[mat(f'Ivy {i}',c) for i,c in enumerate([(.11,.25,.07),(.18,.37,.09),(.27,.43,.12),(.38,.49,.14)])]
flower=mat('Ivory blooms',(.83,.70,.39))
def finish(o,m,bevel=0,smooth=False):
    o.data.materials.append(m);objects.append(o)
    if bevel:
        bpy.context.view_layer.objects.active=o
        b=o.modifiers.new('Rounded hand-shaped edges','BEVEL');b.width=bevel;b.segments=2
        bpy.ops.object.modifier_apply(modifier=b.name)
        n=o.modifiers.new('Weighted normals','WEIGHTED_NORMAL');n.keep_sharp=True
        bpy.ops.object.modifier_apply(modifier=n.name)
    if smooth:
        for p in o.data.polygons:p.use_smooth=True
    return o
def cube(name,p,d,m,b=.035,rot=(0,0,0)):
    bpy.ops.mesh.primitive_cube_add(size=1,location=p);o=bpy.context.object;o.name=name;o.scale=d;o.rotation_euler=rot
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    return finish(o,m,b)
def beam(name,a,b,r,m,shape=1):
    a,b=Vector(a),Vector(b);o=cube(name,(a+b)/2,(r,r*shape,(b-a).length),m,min(r*.17,.035))
    o.rotation_euler=(b-a).to_track_quat('Z','Y').to_euler();return o
def rod(name,a,b,r1,r2,m,n=10):
    a,b=Vector(a),Vector(b);bpy.ops.mesh.primitive_cone_add(vertices=n,radius1=r1,radius2=r2,depth=(b-a).length,location=(a+b)/2);o=bpy.context.object;o.name=name;o.rotation_euler=(b-a).to_track_quat('Z','Y').to_euler();return finish(o,m,0,True)
def mesh(name,verts,faces,m,uv=None,smooth=False):
    me=bpy.data.meshes.new(name);me.from_pydata(verts,[],faces);me.update()
    if uv:
        u=me.uv_layers.new(name='UVMap')
        for p in me.polygons:
            for li in p.loop_indices:u.data[li].uv=uv[me.loops[li].vertex_index]
    o=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(o);return finish(o,m,0,smooth)
# Foundation lower than door sill, all sides modelled.
cube('Stone foundation core',(0,0,.15),(5.75,4.78,.3),mortar,.06)
for side in [-1,1]:
    for i in range(14):
        x=-2.68+i*.412
        cube('Foundation dressed block',(x,side*2.40,.20),(random.uniform(.38,.40),.24,.34),random.choice(chim),.07,rot=(0,random.uniform(-.035,.035),0))
    for i in range(12):
        y=-2.12+i*.385
        cube('Foundation side block',(side*2.83,y,.20),(.22,.36,.34),random.choice(chim),.06)
# Wall core, masonry skin in visible strips with staggered rows.
cube('Lime mortar wall',(0,0,1.67),(5.45,4.5,2.75),mortar,.05)
for side in [-1,1]:
    for row in range(7):
        z=.42+row*.37
        for i in range(-1,10):
            x=-2.64+i*.56+(row%2)*.28
            if abs(x)>2.60: continue
            width=min(.53,2*(2.74-abs(x)))
            if side==-1 and ((abs(x)<.84 and z<2.48) or (1.24<abs(x)<2.44 and 1.20<z<2.40)):continue
            cube('Hand dressed wall stone',(x,side*2.275,z),(width,.19,.33),random.choice(stones),.055,(0,random.uniform(-.035,.035),0))
        for j in range(-1,9):
            y=-2.15+j*.56+(row%2)*.28
            if abs(y)>2.12:continue
            cube('Side wall stone',(side*2.75,y,z),(.18,min(.53,2*(2.28-abs(y))),.33),random.choice(stones),.058)
# Outward timber corner posts and sill / beam
for x in [-2.76,2.76]:
    for y in [-2.29,2.29]:
        cube('Corner timber',(x,y,1.63),(.23,.24,2.73),wood,.045)
for y in [-2.34,2.34]:
    cube('Wall plate',(0,y,3.00),(5.67,.25,.23),wood,.045)
# Door carved planks, frame, ring on darker iron plate, broad stone steps.
cube('Door recess',(0,-2.31,1.35),(1.65,.1,2.35),dark,.035)
for i in range(7):
    x=(i-3)*.205
    cube('Door plank',(x,-2.42,1.35),(.195,.15,2.22),door,.027)
    cube('Door plank edge',(x-.075,-2.506,1.35),(.02,.012,2.10),endgrain,.009)
for x in [-.80,.80]:
    cube('Door jamb',(x,-2.49,1.40),(.19,.24,2.49),wood,.045)
cube('Door lintel',(0,-2.49,2.61),(1.86,.29,.23),door,.047)
cube('Iron lock plate',(.47,-2.53,1.28),(.14,.035,.22),iron,.018)
bpy.ops.mesh.primitive_torus_add(major_radius=.092,minor_radius=.022,major_segments=16,minor_segments=6,location=(.47,-2.57,1.23),rotation=(math.pi/2,0,0));finish(bpy.context.object,iron,0,True)
for i in range(3):
    cube('Broad limestone stair',(0,-2.58-i*.26,.26-i*.09),(1.73+i*.14,.64,.20),stones[2+i%2],.048)
# Deep casement windows with angled sill and reflections.
def window(x,y):
    sign=-1 if y<0 else 1
    cube('Window shadow',(x,y,1.79),(1.18,.13,1.20),dark,.04)
    for sx in [-1,1]:
        for sz in [-1,1]:
            cube('Window pane',(x+sx*.235,y+sign*.075,1.79+sz*.225),(.42,.045,.40),glass,.018)
            cube('Muted window reflection',(x+sx*.235-.075,y+sign*.102,1.79+sz*.225+.06),(.040,.012,.25),glasslit,.009,(0,.24,0))
    for sx in [-1,1]:
        cube('Window vertical casing',(x+sx*.54,y+sign*.12,1.79),(.16,.23,1.18),door,.039)
    for sz in [-1,1]:
        cube('Window timber sill',(x,y+sign*.15,1.79+sz*.58),(1.35,.32,.17),door,.04)
    cube('Window mullion',(x,y+sign*.13,1.79),(.085,.10,.98),wood,.017)
    cube('Window transom',(x,y+sign*.14,1.79),(.98,.11,.085),wood,.017)
for x in [-1.85,1.85]:window(x,-2.40)
window(0,2.34)
# Rounded gable and timber bracing. Roof keeps exactly the original silhouette.
peak=5.38;half=3.26;fall=2.26
for sign in [-1,1]:
    y=sign*2.35
    mesh('Gable masonry',[(-2.76,y,3.0),(2.76,y,3.0),(0,y,5.11)],[(0,1,2)] if sign>0 else [(2,1,0)],stones[1])
    beam('Gable king post',(0,y+sign*.075,3.04),(0,y+sign*.075,5.11),.24,wood)
    for side in [-1,1]:
        beam('Gable brace',(side*.20,y+sign*.08,3.17),(side*1.34,y+sign*.08,4.12),.21,wood)
        beam('Rake fascia',(0,y+sign*.13,5.29),(side*3.14,y+sign*.13,3.01),.25,door)
# Roof is curved along pitch and slightly overhanging at each end.
def roofpos(side,t,v,lift=0):
    return(side*half*t,v,peak-fall*t+.21*t*(1-t)+.075*math.cos(v/2.75*math.pi)+lift)
for side in [-1,1]:
    nx=12;ny=16;vtx=[];uv=[];faces=[]
    for i in range(nx+1):
        t=i/nx
        for j in range(ny+1):
            v=-2.8+5.6*j/ny
            vtx.append(roofpos(side,t,v));uv.append((v/2.0,t*2))
    for i in range(nx):
        for j in range(ny):
            a=i*(ny+1)+j; f=(a,a+1,a+ny+2,a+ny+1)
            faces.append(f if side<0 else tuple(reversed(f)))
    mesh('Curved thatch surface',vtx,faces,strawtex,uv,True)
    # Four broad overlapping straw courses. Uneven bundles taper and curve over each lip.
    for row in range(4):
        t0=row*.25;t1=min(1.0,t0+.33)
        for k in range(27):
            v=-2.72+k*.205+random.uniform(-.025,.025)
            w=random.uniform(.095,.119)
            verts=[]
            for i,t in enumerate([t0,t0+(t1-t0)*.35,t0+(t1-t0)*.72,t1]):
                lift=[.055,.12,.145,.060][i]
                for j in [-1,0,1]:
                    verts.append(roofpos(side,t,v+w*j,lift-(abs(j)*.045)))
            faces=[]
            for i in range(3):
                for j in range(2):
                    a=i*3+j; f=(a,a+1,a+4,a+3)
                    faces.append(f if side<0 else tuple(reversed(f)))
            mesh('Sculpted tapered straw bundle',verts,faces,random.choice(straw),smooth=True)
            if row==3:
                a=roofpos(side,.965,v,.09);b=(side*(half+random.uniform(.015,.10)),v,roofpos(side,1,v)[2]-.12)
                rod('Loose straw overhang',a,b,.033,.014,random.choice(straw),5)
# Ridge log and endgrain round face.
rod('Rounded timber ridge',(0,-2.85,5.45),(0,2.85,5.45),.18,.16,door,12)
rod('Ridge endgrain',(0,-2.89,5.45),(0,-2.85,5.45),.145,.145,endgrain,12)
# Chimney with individual stone courses and a genuinely open flue.
cx,cy=1.80,.88
cube('Chimney core',(cx,cy,4.58),(.62,.65,1.52),mortar,.025)
for row in range(5):
    z=3.96+row*.31
    for side in [-1,1]:
        for j in [-1,1]:
            cube('Chimney ashlar',(cx+j*.17,cy+side*.34,z),(.32,.16,.285),random.choice(chim),.038)
            cube('Chimney side ashlar',(cx+side*.34,cy+j*.17,z),(.16,.32,.285),random.choice(chim),.038)
for side in [-1,1]:
    cube('Chimney coping',(cx+side*.31,cy,5.48),(.23,.86,.19),chim[2],.04)
    cube('Chimney coping',(cx,cy+side*.31,5.48),(.56,.23,.19),chim[2],.04)
cube('Chimney flue shadow',(cx,cy,5.32),(.43,.43,.05),dark,.012)
# Leaf geometry, branches and creeping ivy around the facade.
def leaf(x,y,z,s,angle,m):
    dx=math.cos(angle)*s;dz=math.sin(angle)*s;px=-math.sin(angle)*s*.43;pz=math.cos(angle)*s*.43
    mesh('Ivy leaf',[(x,y,z),(x+dx*.42+px,y-.025,z+dz*.42+pz),(x+dx,y-.01,z+dz),(x+dx*.42-px,y-.025,z+dz*.42-pz),(x+dx*.42,y-.055,z+dz*.42)],[(0,1,4),(1,2,4),(2,3,4),(3,0,4)],m)
for side in [-1,1]:
    prev=(side*2.60,-2.68,.05)
    for i in range(11):
        p=(side*(2.64+.13*math.sin(i*.73)),-2.61,.10+i*.12)
        rod('Ivy stem',prev,p,.024,.016,greens[0],5);prev=p
        for j in range(4):
            leaf(p[0]+random.uniform(-.1,.1),p[1]-.04,p[2],random.uniform(.18,.32),random.uniform(-math.pi,math.pi),random.choice(greens))
    for i in range(15):
        leaf(side*(2.8-i*.055),-2.7-random.uniform(0,.20),.12,random.uniform(.18,.32),random.uniform(-1,3),random.choice(greens))
    for i in range(3):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=1,location=(side*(2.8+i*.13),-2.65-i*.11,.14));o=bpy.context.object;o.scale=(.32,.23,.22);finish(o,random.choice(chim),0,True)
# Combine by material to keep draw calls low. UVs and smooth shading preserved.
groups=defaultdict(list)
for o in objects:groups[o.data.materials[0].name].append(o)
for name,group in groups.items():
    bpy.ops.object.select_all(action='DESELECT')
    for o in group:o.select_set(True)
    bpy.context.view_layer.objects.active=group[0];bpy.ops.object.join();bpy.context.object.name=name
# Export genuine engine-readable geometry.
bpy.ops.export_scene.gltf(filepath=str(HERE/'cottage.glb'),export_format='GLB',export_apply=True)
print('COTTAGE_MATERIAL_GROUPS',len(groups))
