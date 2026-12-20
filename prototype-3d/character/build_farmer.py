"""Create the original After Rain female farmer as articulated low-poly geometry.
Run: blender -b -t 8 -P prototype-3d/character/build_farmer.py
All colours/proportions reference public/assets/visual/characters/farmer-female/Idle/rotations.
"""
import bpy, math, os
from mathutils import Vector
from pathlib import Path
OUT=Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene
def color(hex):
    rgb=[int(hex[i:i+2],16)/255 for i in (0,2,4)]
    return tuple(v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4 for v in rgb)+(1,)
def mat(name,hex):
    m=bpy.data.materials.new(name);m.diffuse_color=color(hex);m.use_nodes=True
    n=m.node_tree.nodes.get('Principled BSDF');n.inputs['Base Color'].default_value=color(hex);n.inputs['Roughness'].default_value=.87
    return m
skin=mat('Pele pêssego','e3a579'); skin_shadow=mat('Pele sombra','c4875c')
hair=mat('Castanho','683d25'); hair_dark=mat('Castanho sombra','472c20'); hair_lit=mat('Castanho luz','8a502c')
cream=mat('Linho creme','eee1c6'); cuff=mat('Linho dobra','d0bca1')
denim=mat('Jeans azul','42667e'); denim_dark=mat('Jeans sombra','2b4659'); denim_light=mat('Jeans costura','7394a7')
leather=mat('Couro castanho','864b2c'); sole=mat('Sola','4d3022'); brass=mat('Fivelas','d9a34d')
dark=mat('Olhos contorno','34231e'); iris=mat('Olhos castanho','654326'); white=mat('Olhos marfim','fff3de'); lips=mat('Boca','a46c4b')
def parent(o,p):
    o.parent=p
    return o
def empty(name,p=None,pos=(0,0,0)):
    o=bpy.data.objects.new(name,None);s.collection.objects.link(o);o.parent=p;o.location=pos;return o
root=empty('FarmerModel')
hips=empty('Body',root,(0,0,0))
def mesh(name,verts,faces,m,p, smooth=True):
    me=bpy.data.meshes.new(name);me.from_pydata(verts,[],faces);me.update()
    o=bpy.data.objects.new(name,me);s.collection.objects.link(o);o.parent=p;me.materials.append(m)
    for f in me.polygons:f.use_smooth=smooth
    return o
def loft(name,rings,m,p,segments=18):
    # rings: (z,xradius,yradius,centerx,centery)
    vs=[];fs=[]
    for z,rx,ry,cx,cy in rings:
        for i in range(segments):
            a=math.tau*i/segments;vs.append((cx+rx*math.cos(a),cy+ry*math.sin(a),z))
    for row in range(len(rings)-1):
        for i in range(segments):
            j=(i+1)%segments;a=row*segments
            fs.append((a+i,a+j,a+j+segments,a+i+segments))
    fs += [tuple(reversed(range(segments))),tuple(range((len(rings)-1)*segments,len(rings)*segments))]
    return mesh(name,vs,fs,m,p)
def oval(name,pos,scale,m,p,segments=16,rings=10):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments,ring_count=rings,location=(0,0,0))
    o=bpy.context.object;o.name=name;o.parent=p;o.location=pos;o.scale=scale
    o.data.materials.append(m)
    for q in o.data.polygons:q.use_smooth=True
    return o
def box(name,pos,size,m,p,bevel=.015):
    bpy.ops.mesh.primitive_cube_add(size=1,location=(0,0,0));o=bpy.context.object;o.name=name;o.parent=p;o.location=pos
    o.dimensions=size;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    o.data.materials.append(m)
    if bevel:
        b=o.modifiers.new('Rounded edges','BEVEL');b.width=bevel;b.segments=2
        b=o.modifiers.new('Weighted normals','WEIGHTED_NORMAL')
    return o
def cord(name,points,r,m,p):
    # actual tubular mesh (curved seams, fringe and stitching).
    vs=[];fs=[];n=8
    for i,c in enumerate(points):
        tangent=Vector(points[min(i+1,len(points)-1)])-Vector(points[max(i-1,0)])
        t=tangent.normalized()
        ref=Vector((0,1,0)) if abs(t.y)<.9 else Vector((1,0,0))
        u=t.cross(ref).normalized();v=t.cross(u).normalized()
        for j in range(n):
            a=math.tau*j/n;vs.append(Vector(c)+r*(u*math.cos(a)+v*math.sin(a)))
    for i in range(len(points)-1):
        for j in range(n):fs.append((i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j))
    fs.extend([tuple(reversed(range(n))),tuple(range((len(points)-1)*n,len(points)*n))])
    return mesh(name,vs,fs,m,p)
# Balanced proportions: just under 1.9 units; silhouette and clothing from source sprite.
loft('Overalls waist',[(.69,.21,.139,0,0),(.78,.245,.154,0,0),(.89,.226,.146,0,0),(.95,.21,.14,0,0)],denim,hips)
loft('Cream shirt',[(.84,.200,.132,0,0),(.97,.220,.146,0,0),(1.13,.229,.136,0,0),(1.24,.154,.110,0,0),(1.265,.105,.087,0,0)],cream,hips)
oval('Neck',(0,0,1.255),(.078,.073,.116),skin,hips)
# bib with gently tapered shape; rounded edges and separate pocket.
loft('Front bib',[(.84,.19,.030,0,-.139),(.99,.185,.034,0,-.139),(1.12,.146,.026,0,-.125)],denim,hips,16)
box('Bib pocket',(0,-.181,1.00),(.195,.037,.142),denim_dark,hips,.018)
box('Pocket face',(0,-.204,1.002),(.160,.018,.107),denim,hips,.012)
cord('Pocket seam',[(-.070,-.215,1.036),(.070,-.215,1.036)],.0055,denim_light,hips)
for side in [-1,1]:
    x=side*.153
    cord('Front strap',[(x,-.14,1.06),(x,-.135,1.18),(x,-.075,1.25),(x,.045,1.24),(x,.13,1.13)],.038,denim,hips)
    box('Brass buckle',(x,-.190,1.11),(.065,.025,.063),brass,hips,.009)
    cord('Hip seam',[(side*.09,-.148,.885),(side*.17,-.137,.855),(side*.195,-.113,.81)],.009,denim_dark,hips)
    box('Back pocket',(side*.103,.151,.805),(.137,.023,.097),denim_dark,hips,.012)
    box('Back pocket face',(side*.103,.164,.805),(.114,.015,.078),denim,hips,.009)
loft('Back bib',[(.85,.19,.022,0,.137),(1.07,.14,.028,0,.127),(1.16,.10,.021,0,.118)],denim,hips)
# Actual articulated hip/knee/shoulder/elbow pivots.
for side,suf in [(-1,'L'),(1,'R')]:
    leg=empty('Leg_'+suf,hips,(side*.137,0,.735))
    loft('Trouser thigh',[(0,.114,.125,0,0),(-.10,.132,.125,0,0),(-.23,.119,.113,0,0),(-.28,.103,.104,0,0)],denim,leg)
    knee=empty('Knee_'+suf,leg,(0,0,-.265))
    loft('Trouser shank',[(0,.114,.113,0,0),(-.14,.111,.108,0,0),(-.25,.103,.103,0,0)],denim,knee)
    loft('Turned cuff',[(-.209,.115,.117,0,0),(-.26,.121,.119,0,0),(-.29,.114,.115,0,0)],denim_light,knee)
    cord('Side stitching',[(side*.109,0,-.03),(side*.111,0,-.12),(side*.11,0,-.20)],.0045,denim_dark,knee)
    boot=empty('Boot_'+suf,knee,(0,0,-.279))
    loft('Ankle boot',[(.02,.104,.11,0,0),(-.07,.108,.12,0,0),(-.135,.118,.15,0,-.055),(-.16,.124,.173,0,-.058)],leather,boot)
    oval('Rounded toe',(0,-.118,-.132),(.117,.138,.050),leather,boot)
    loft('Sole',[(-.164,.128,.177,0,-.065),(-.195,.128,.178,0,-.065),(-.205,.12,.17,0,-.065)],sole,boot,16)
    box('Boot strap',(0,-.116,-.058),(.18,.035,.040),sole,boot,.009)
    arm=empty('Arm_'+suf,hips,(side*.222,0,1.176))
    # Arm silhouette naturally slopes away from torso.
    loft('Shirt sleeve',[(.02,.080,.079,0,0),(-.08,.090,.089,side*.025,0),(-.165,.081,.081,side*.066,0),(-.19,.077,.074,side*.075,0)],cream,arm)
    elbow=empty('Elbow_'+suf,arm,(side*.075,0,-.18))
    loft('Rolled sleeve cuff',[(.02,.084,.081,0,0),(-.03,.087,.080,0,0),(-.055,.075,.072,0,0)],cuff,elbow)
    loft('Forearm',[(-.035,.064,.065,0,0),(-.105,.062,.059,side*.018,0),(-.145,.050,.053,side*.028,0)],skin,elbow)
    oval('Hand',(side*.033,-.008,-.177),(.068,.062,.091),skin,elbow)
    oval('Thumb',(side*.033-side*.047,-.049,-.15),(.030,.036,.054),skin,elbow,12,8)
# Head and scalp, with fuller cheeks and smaller lower jaw.
head=empty('Head',hips,(0,0,1.28))
loft('Face',[(.018,.115,.107,0,-.005),(.065,.193,.163,0,-.018),(.15,.246,.218,0,-.012),(.25,.268,.226,0,.0),(.36,.259,.214,0,.008),(.45,.214,.173,0,.014),(.52,.117,.097,0,.01),(.545,.025,.025,0,0)],skin,head,28)
for side in [-1,1]:
    oval('Ear',(side*.256,-.011,.205),(.059,.066,.083),skin,head)
    oval('Ear inner',(side*.277,-.047,.208),(.026,.022,.045),skin_shadow,head,12,8)
# Rounded rectangular painted-eye geometry conforms to the convex face.
def eye_patch(name,cx,cz,w,h,y,m):
    vs=[(cx,y,cz)]
    for i in range(28):
        a=math.tau*i/28
        ca=math.cos(a);sa=math.sin(a)
        x=cx+w*.5*math.copysign(abs(ca)**.63,ca)
        z=cz+h*.5*math.copysign(abs(sa)**.63,sa)
        vs.append((x,y+0.022*(abs(x)-abs(cx))/max(w,.01)+.012*((z-cz)/h)**2,z))
    return mesh(name,vs,[(0,i+1,(i+1)%28+1) for i in range(28)],m,head)
for side in [-1,1]:
    x=side*.107
    eye_patch('Eye outline',x,.235,.124,.138,-.213,dark)
    eye_patch('Eye white',x,.225,.107,.116,-.219,white)
    eye_patch('Iris',x-side*.011,.226,.065,.105,-.229,iris)
    eye_patch('Pupil',x-side*.011,.235,.045,.084,-.235,dark)
    eye_patch('Catchlight',x-.015,.259,.021,.031,-.241,white)
    cord('Brow',[(x-.053,-.207,.326),(x,-.222,.342),(x+.049,-.207,.33)],.011,hair_dark,head)
oval('Nose',(0,-.224,.168),(.033,.031,.039),skin,head,12,8)
cord('Mouth',[(-.025,-.192,.108),(0,-.206,.104),(.025,-.192,.108)],.008,lips,head)
# A sculpted back cap, bun and swept bangs, shaped rather than spherical placeholders.
def hair_cap():
    vs=[];fs=[];n=32;nr=10
    for row in range(nr+1):
        t=row/nr
        for i in range(n):
            a=math.tau*i/n
            front=max(0,-math.sin(a)); back=max(0,math.sin(a))
            lim=1.74+back*.48-front*.78
            theta=.03+t*lim
            vs.append((.282*math.sin(theta)*math.cos(a),.242*math.sin(theta)*math.sin(a)+.018,.345+.275*math.cos(theta)))
    for row in range(nr):
        for i in range(n):fs.append((row*n+i,row*n+(i+1)%n,(row+1)*n+(i+1)%n,(row+1)*n+i))
    return mesh('Scalp and back hair',vs,fs,hair,head)
hair_cap()
oval('Tied bun',(.238,.175,.207),(.144,.137,.139),hair,head,20,12)
cord('Bun ridge',[(.16,.266,.263),(.24,.303,.277),(.32,.253,.238),(.33,.226,.176)],.017,hair_lit,head)
# Hair locks: tapered, flattened elliptical sections along curves.
def lock(name,points,widths,m):
    n=12;vs=[];fs=[]
    for i,(x,y,z) in enumerate(points):
        p=Vector(points[i]);t=Vector(points[min(i+1,len(points)-1)])-Vector(points[max(i-1,0)])
        t.normalize();u=t.cross(Vector((0,1,0))).normalized();v=t.cross(u).normalized()
        for j in range(n):
            a=math.tau*j/n;vs.append(p+widths[i]*(u*math.cos(a)+v*math.sin(a)*.51))
    for row in range(len(points)-1):
        for j in range(n):fs.append((row*n+j,row*n+(j+1)%n,(row+1)*n+(j+1)%n,(row+1)*n+j))
    fs.extend([tuple(reversed(range(n))),tuple(range((len(points)-1)*n,len(points)*n))])
    return mesh(name,vs,fs,m,head)
lock('Swept fringe',[(.07,-.092,.55),(-.08,-.20,.49),(-.15,-.246,.415),(-.224,-.225,.32),(-.254,-.14,.21)], [.092,.131,.121,.078,.011],hair)
lock('Outer left strand',[(-.109,-.08,.55),(-.235,-.16,.426),(-.272,-.16,.23),(-.24,-.10,.052)], [.073,.078,.056,.014],hair_dark)
lock('Right fringe',[(.08,-.089,.55),(.192,-.19,.44),(.249,-.172,.29),(.239,-.107,.053)], [.075,.079,.061,.010],hair)
lock('Fringe highlight',[(.015,-.178,.52),(-.086,-.266,.446),(-.16,-.279,.365),(-.216,-.237,.274)], [.013,.019,.016,.003],hair_lit)
lock('Right hair highlight',[(.12,-.152,.52),(.201,-.25,.42),(.241,-.213,.28)], [.010,.015,.004],hair_lit)
# export the same mesh used to render the checkpoints
bpy.ops.object.select_all(action='DESELECT')
for o in s.objects:
    if o.type in {'MESH','EMPTY'}:o.select_set(True)
bpy.context.view_layer.objects.active=root
bpy.ops.export_scene.gltf(filepath=str(OUT/'farmer.glb'),export_format='GLB',use_selection=True,export_apply=True)
print('CHARACTER_MESHES',sum(o.type=='MESH' for o in s.objects))
# Neutral studio, not a fabricated gameplay screenshot.
stage=mat('Studio floor','b4b5a3')
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.014))
bpy.context.object.data.materials.append(stage)
s.world=bpy.data.worlds.new('Studio');s.world.color=(.24,.24,.24)
def area(location,energy,size):
    bpy.ops.object.light_add(type='AREA',location=location);o=bpy.context.object;o.data.energy=energy;o.data.shape='DISK';o.data.size=size
    o.rotation_euler=(Vector((0,0,1))-o.location).to_track_quat('-Z','Y').to_euler()
area((2,-4,5),480,4);area((-4,-1,3),270,4);area((1,4,4),320,3)
bpy.ops.object.camera_add(location=(2.5,-5,2.45));cam=bpy.context.object
cam.data.type='ORTHO';cam.data.ortho_scale=2.37;s.camera=cam
s.render.engine='CYCLES';s.cycles.samples=32;s.cycles.use_denoising=False;s.cycles.max_bounces=3
s.render.resolution_x=560;s.render.resolution_y=640;s.render.resolution_percentage=100
s.render.image_settings.file_format='PNG';s.view_settings.view_transform='AgX'
def capture(name,pos):
    cam.location=pos;cam.rotation_euler=(Vector((0,0,.91))-cam.location).to_track_quat('-Z','Y').to_euler()
    s.render.filepath='/tmp/ar3d-char-'+name+'.png';bpy.ops.render.render(write_still=True)
clay=mat('Argila estudo','b2aa9c')
bpy.context.view_layer.material_override=clay
capture('clay',(2.5,-5,2.2))
bpy.context.view_layer.material_override=None
capture('front',(0,-5,1.94))
capture('threequarter',(2.6,-5,2.22))
capture('back',(1.6,5,2.15))
