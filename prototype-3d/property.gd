extends Node3D
## A property slice in real 3D, with game-space tiles mapped to X/Z metres.
const BOUNDS := Rect2(7, 5, 37, 33)
const SPAWN := Vector3(24.5, 0.0, 20.0)
const HOUSE := Vector3(24.5, 0, 13.2)
const POND := Vector2(36.5, 30.5)
var rng := RandomNumberGenerator.new()
var materials := {}
var colliders: Array[Rect2] = []
var resources: Array[Dictionary] = []
var beds: Array[Dictionary] = []
var gate: Node3D
var gate_open := false
var gate_rect := Rect2(16, 16.32, 1, 0.30)
var player: CharacterBody3D
var avatar: Node3D
var limbs: Array[Node3D] = []
var camera: Camera3D
var sun: DirectionalLight3D
var atmosphere: Environment
var water_material: ShaderMaterial
var status: Label
var prompt: Label
var clock: Label
var touch_dir := Vector2.ZERO
var wood := 0
var stone := 0
var harvest := 0
var minutes := 8.0 * 60
var elapsed := 0.0
var message := ""
var message_time := 0.0
var zoom := 17.5
var data: Dictionary
var batched: Dictionary = {}
var textured: Dictionary = {}
var foliage_batches: Dictionary = {}
var pond_mesh: MeshInstance3D
var terrain_mesh: MeshInstance3D
var avatar_look: Node3D

func _ready() -> void:
	rng.seed = 91342
	data = JSON.parse_string(FileAccess.get_file_as_string("res://layout.json"))
	lighting()
	terrain()
	homestead()
	nature()
	flush_batches()
	flush_foliage()
	make_player()
	make_hud()
	update_hud()
	if "--export-scene" in OS.get_cmdline_user_args():
		call_deferred("export_scene")
	if "--smoke-test" in OS.get_cmdline_user_args():
		call_deferred("smoke_test")

func material(color: Color) -> StandardMaterial3D:
	var key := color.to_html()
	if not materials.has(key):
		var m := StandardMaterial3D.new()
		m.albedo_color = color
		m.roughness = 0.94
		materials[key] = m
	return materials[key]

func texture_material(id: String, tint := Color.WHITE, repeat := Vector3.ONE) -> StandardMaterial3D:
	var key := id + tint.to_html() + str(repeat)
	if not textured.has(key):
		var m := StandardMaterial3D.new()
		m.albedo_texture = load("res://textures/" + id + ".png")
		m.albedo_color = tint
		m.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST_WITH_MIPMAPS
		m.roughness = 0.96
		m.uv1_scale = repeat
		textured[key] = m
	return textured[key]

func textured_box(parent: Node3D, pos: Vector3, dims: Vector3, id: String, tint := Color.WHITE, repeat := Vector3.ONE, rot := Vector3.ZERO) -> MeshInstance3D:
	var n := box(parent,pos,dims,Color.WHITE,rot)
	n.material_override = texture_material(id,tint,repeat)
	return n

func mesh_node(parent: Node3D, mesh: Mesh, color: Color, pos: Vector3, rot := Vector3.ZERO) -> MeshInstance3D:
	var n := MeshInstance3D.new()
	n.mesh = mesh
	n.material_override = material(color)
	parent.add_child(n)
	n.position = pos
	n.rotation = rot
	return n

func box(parent: Node3D, pos: Vector3, dims: Vector3, color: Color, rot := Vector3.ZERO) -> MeshInstance3D:
	var m := BoxMesh.new()
	m.size = dims
	return mesh_node(parent, m, color, pos, rot)

func ellipsoid(parent: Node3D, pos: Vector3, dims: Vector3, color: Color, segments := 10) -> MeshInstance3D:
	var m := SphereMesh.new()
	m.radial_segments = segments
	m.rings = 5
	var n := mesh_node(parent, m, color, pos)
	n.scale = dims
	return n

func cylinder(parent: Node3D, pos: Vector3, top: float, bottom: float, height: float, color: Color, sides := 9) -> MeshInstance3D:
	var m := CylinderMesh.new()
	m.top_radius = top
	m.bottom_radius = bottom
	m.height = height
	m.radial_segments = sides
	m.rings = 1
	return mesh_node(parent, m, color, pos)

func pivot(parent: Node3D, pos: Vector3) -> Node3D:
	var n := Node3D.new()
	parent.add_child(n)
	n.position = pos
	return n

func obstacle(rect: Rect2) -> void:
	colliders.append(rect)

func lighting() -> void:
	atmosphere = Environment.new()
	atmosphere.background_mode = Environment.BG_COLOR
	atmosphere.background_color = Color("#354d41")
	atmosphere.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	atmosphere.ambient_light_color = Color("#c2d4cd")
	atmosphere.ambient_light_energy = 0.62
	var env := WorldEnvironment.new()
	env.environment = atmosphere
	add_child(env)
	sun = DirectionalLight3D.new()
	add_child(sun)
	sun.rotation_degrees = Vector3(-49, -38, 0)
	sun.light_color = Color("#fff0cc")
	sun.light_energy = 0.95
	sun.shadow_enabled = true
	sun.directional_shadow_max_distance = 46.0
	sun.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS

func pond_distance(p: Vector2) -> float:
	var q := (p-POND) / Vector2(sqrt(33.0), sqrt(15.0))
	return q.length() - (1.0 + 0.055*sin(atan2(q.y,q.x)*5.0))

func trail_distance(p: Vector2) -> float:
	var center := 24.5 + sin((p.y-16.0)*0.31)*1.4
	var vertical := Vector2(p.x-center,p.y-clampf(p.y,16.0,38.0)).length()
	var crossroad := p.distance_to(Vector2(clampf(p.x,10.0,35.0),19.0))
	return minf(vertical,crossroad)

func ground_kind(p: Vector2) -> String:
	var shore := pond_distance(p)
	if shore < 0.13:
		return "shore"
	if trail_distance(p) < 1.02 + 0.08*sin(p.y*4.3):
		return "path"
	if not BOUNDS.has_point(p):
		return "forest"
	var kind: String = data.terrain.get("%d,%d" % [floori(p.x),floori(p.y)], "grass")
	match kind:
		"forest", "moss", "meadow": return kind
		"path": return "path"
		_: return "grass"

func mirrored_uv(p: Vector2, cell: Vector2) -> Vector2:
	var uv := p / 3.0 - cell
	if posmod(int(cell.x),2) == 1: uv.x = 1.0-uv.x
	if posmod(int(cell.y),2) == 1: uv.y = 1.0-uv.y
	return uv

func terrain() -> void:
	# The same 96px original ground surfaces cover three world tiles, as in 2D.
	# A single mesh has one surface for each material, not one node per tile.
	var surfaces := {}
	var step := 0.25
	for z in range(12,160):
		for x in range(20,184):
			var p := Vector2(x*step,z*step)
			var mid := p + Vector2(0.125,0.125)
			var kind := ground_kind(mid)
			if not surfaces.has(kind):
				var st := SurfaceTool.new()
				st.begin(Mesh.PRIMITIVE_TRIANGLES)
				surfaces[kind] = st
			var surface: SurfaceTool = surfaces[kind]
			var cell := (mid/3.0).floor()
			var shade := 0.95 + 0.05*sin(mid.x*0.51+cos(mid.y*0.43))
			var corners := [p,p+Vector2(step,0),p+Vector2(0,step),p+Vector2(step,step)]
			for idx in [0,1,2,1,3,2]:
				var v: Vector2 = corners[idx]
				surface.set_uv(mirrored_uv(v,cell))
				surface.set_color(Color(shade,shade,shade))
				surface.set_normal(Vector3.UP)
				surface.add_vertex(Vector3(v.x,-0.32 if pond_distance(v)<0 else -0.035,v.y))
	var ground := ArrayMesh.new()
	for kind in surfaces:
		var surface: SurfaceTool = surfaces[kind]
		var m := texture_material(kind,Color("#dedcc7") if kind=="grass" else Color("#f2e9d8"))
		m.vertex_color_use_as_albedo = true
		m.cull_mode = BaseMaterial3D.CULL_DISABLED
		surface.set_material(m)
		surface.commit(ground)
	terrain_mesh = MeshInstance3D.new()
	terrain_mesh.name = "OriginalGroundMaterials"
	terrain_mesh.mesh = ground
	add_child(terrain_mesh)
	# Organic lake outline follows the very same mathematical shape as collision.
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var radius := Vector2(sqrt(33.0),sqrt(15.0))
	for i in range(96):
		var vertices := [Vector2.ZERO]
		for j in [i,i+1]:
			var a := TAU*float(j)/96.0
			var r := 0.985*(1.0+0.055*sin(a*5.0))
			vertices.append(Vector2(cos(a),sin(a))*radius*r)
		for v in vertices:
			st.set_normal(Vector3.UP)
			st.set_uv(Vector2(v.x/(radius.x*2)+0.5,v.y/(radius.y*2)+0.5))
			st.add_vertex(Vector3(v.x,0,v.y))
	pond_mesh = MeshInstance3D.new()
	pond_mesh.name = "PondWater"
	pond_mesh.mesh = st.commit()
	add_child(pond_mesh)
	pond_mesh.position = Vector3(POND.x,-0.14,POND.y)
	water_material = ShaderMaterial.new()
	water_material.shader = load("res://water.gdshader")
	water_material.set_shader_parameter("water_pixels",load("res://textures/water.png"))
	pond_mesh.material_override = water_material
	for i in range(30):
		var a := TAU*i/30
		var r := 1.08*(1.0+0.055*sin(a*5.0))
		var p := POND + Vector2(cos(a),sin(a))*radius*r
		if i % 4 == 0:
			ellipsoid(self,Vector3(p.x,0.05,p.y),Vector3(0.75,0.45,0.56),Color("#858b7a"),7)
		else:
			for j in range(4):
				var h := rng.randf_range(0.30,0.67)
				box(self,Vector3(p.x+j*0.07,h/2,p.y),Vector3(0.045,h,0.065),Color("#67843b"),Vector3(0,0,j*0.12))
				if j%2==0:
					box(self,Vector3(p.x+j*0.07,h*0.9,p.y),Vector3(0.09,0.16,0.08),Color("#87603d"))

func roof(parent: Node3D, width: float, depth: float) -> void:
	var angle := atan2(1.6,depth/2)
	var slope := sqrt(pow(depth/2,2)+pow(1.6,2))
	for sign_value in [-1,1]:
		var sign_f := float(sign_value)
		var roof_panel := pivot(parent,Vector3(0,3.05+0.8,sign_f*depth/4))
		roof_panel.rotation.x = sign_f*angle
		textured_box(roof_panel,Vector3.ZERO,Vector3(width+0.6,0.18,slope+0.4),"roof",Color("#f4e2cc"),Vector3(9.0,4.5,1))
		# A continuous clay lip and dark fascia ground the textured roof plane.
		box(roof_panel,Vector3(0,-0.055,sign_f*(slope/2+0.18)),Vector3(width+0.62,0.13,0.13),Color("#75452d"))
	for i in range(13):
		var cap := cylinder(parent,Vector3(-width/2+i*width/12,4.72,0),0.19,0.19,0.49,Color("#b8683b"),10)
		cap.rotation.z=PI/2
	for side in [-1,1]:
		var st := SurfaceTool.new()
		st.begin(Mesh.PRIMITIVE_TRIANGLES)
		for v in [Vector3(side*width/2,3.0,-depth/2),Vector3(side*width/2,4.6,0),Vector3(side*width/2,3.0,depth/2)]:
			st.add_vertex(v)
		st.generate_normals()
		var g := mesh_node(parent,st.commit(),Color("#927355"),Vector3.ZERO)
		var gm := material(Color("#927355")).duplicate() as StandardMaterial3D
		gm.cull_mode = BaseMaterial3D.CULL_DISABLED
		g.material_override = gm

func homestead() -> void:
	var home := pivot(self,HOUSE)
	box(home,Vector3(0,0.17,0),Vector3(6.1,0.35,5.0),Color("#77776b"))
	textured_box(home,Vector3(0,1.66,0),Vector3(5.7,2.85,4.65),"plaster",Color("#f5e4c4"),Vector3(5.0,3.0,1))
	# Worn pale plaster, olive shutters and terracotta recall the original facade.
	for i in range(42):
		var x := rng.randf_range(-2.65,2.65)
		var y := rng.randf_range(0.42,2.91)
		box(home,Vector3(x,y,2.337),Vector3(rng.randf_range(0.07,0.25),0.055,0.015),Color("#bca784").lightened(rng.randf_range(0.0,0.12)))
	for y in [0.38,2.99]:
		box(home,Vector3(0,y,2.38),Vector3(5.8,0.14,0.14),Color("#76583d"))
	for x in [-2.83,2.83]:
		for z in [-2.3,2.3]:
			box(home,Vector3(x,1.7,z),Vector3(0.21,2.9,0.21),Color("#694b35"))
	box(home,Vector3(0,1.16,2.4),Vector3(1.18,2.15,0.17),Color("#57402d"))
	for x in range(5):
		textured_box(home,Vector3(-0.46+x*0.23,1.16,2.51),Vector3(0.20,1.98,0.05),"wood",Color("#dfbc93"),Vector3(1,2,1))
	ellipsoid(home,Vector3(0.38,1.1,2.57),Vector3(0.1,0.1,0.1),Color("#e1c37b"))
	for x in [-1.86,1.86]:
		box(home,Vector3(x,1.75,2.42),Vector3(1.3,1.22,0.15),Color("#664b37"))
		box(home,Vector3(x,1.75,2.53),Vector3(1.06,0.98,0.06),Color("#78949a"))
		box(home,Vector3(x,1.75,2.58),Vector3(0.07,1.04,0.06),Color("#dec59b"))
		box(home,Vector3(x,1.75,2.59),Vector3(1.1,0.07,0.06),Color("#dec59b"))
		for s in [-1,1]:
			box(home,Vector3(x+s*0.81,1.75,2.45),Vector3(0.40,1.15,0.16),Color("#39766b"),Vector3(0,s*0.14,0))
		box(home,Vector3(x,1.07,2.65),Vector3(1.45,0.25,0.48),Color("#866044"))
		for j in range(5):
			ellipsoid(home,Vector3(x-0.54+j*0.26,1.26,2.69),Vector3(0.34,0.26,0.26),Color("#68894c"),7)
			ellipsoid(home,Vector3(x-0.54+j*0.26,1.39,2.71),Vector3(0.13,0.13,0.13),Color("#e8d7b9") if j%2 else Color("#e5aeaa"),7)
	box(home,Vector3(0,0.18,2.88),Vector3(2,0.25,0.85),Color("#8c8069"))
	box(home,Vector3(0,0.07,3.37),Vector3(2.15,0.14,0.38),Color("#8c8069"))
	roof(home,5.9,4.8)
	box(home,Vector3(1.85,4.35,-0.85),Vector3(0.65,1.8,0.72),Color("#7b756d"))
	box(home,Vector3(1.85,5.25,-0.85),Vector3(0.85,0.2,0.86),Color("#5c5c53"))
	# Original cottage details: beams, ivy, lantern and small tiled entrance canopy.
	for x in [-2.64,-1.32,0.0,1.32,2.64]:
		box(home,Vector3(x,2.87,2.49),Vector3(0.15,0.28,0.37),Color("#765033"))
	for x in [-1.85,1.85]:
		for side in [-1,1]:
			for slat in range(4):
				box(home,Vector3(x+side*0.81+(slat-1.5)*0.087,1.75,2.55),Vector3(0.026,1.00,0.045),Color("#275a55"))
	textured_box(home,Vector3(0,2.48,2.77),Vector3(1.68,0.16,0.94),"roof",Color.WHITE,Vector3(1,1,1),Vector3(0.29,0,0))
	for x in [-0.72,0.72]:
		box(home,Vector3(x,2.18,2.65),Vector3(0.13,0.52,0.14),Color("#64462d"))
	box(home,Vector3(-0.90,1.75,2.55),Vector3(0.13,0.23,0.15),Color("#f5c969"))
	box(home,Vector3(-0.90,1.92,2.55),Vector3(0.17,0.08,0.19),Color("#5a4937"))
	box(home,Vector3(-0.90,1.59,2.55),Vector3(0.17,0.08,0.19),Color("#5a4937"))
	for i in range(16):
		var x := 2.71+sin(i*0.6)*0.13
		var y := 0.18+i*0.17
		ellipsoid(home,Vector3(x,y,2.47),Vector3(0.27,0.21,0.13),Color("#4a793d").lightened(0.09*(i%3)),7)
	# Dormer has an independent triangular roof and real inset window.
	var dormer := pivot(home,Vector3(0,3.42,1.05))
	box(dormer,Vector3(0,0.40,0),Vector3(1.30,0.88,1.02),Color("#d9bf94"))
	box(dormer,Vector3(0,0.46,0.56),Vector3(0.80,0.64,0.08),Color("#353e3c"))
	box(dormer,Vector3(0,0.46,0.62),Vector3(0.06,0.66,0.08),Color("#a68450"))
	box(dormer,Vector3(0,0.46,0.63),Vector3(0.82,0.06,0.08),Color("#a68450"))
	for side in [-1,1]:
		box(dormer,Vector3(side*0.53,0.44,0.58),Vector3(0.24,0.70,0.11),Color("#39766b"))
		textured_box(dormer,Vector3(side*0.36,1.02,0),Vector3(0.91,0.14,1.22),"roof",Color.WHITE,Vector3(1,1,1),Vector3(0,0,-side*0.48))
	# Segmented foundation stones, like the source sprite.
	for x in range(12):
		box(home,Vector3(-2.72+x*0.49,0.20,2.48),Vector3(0.46,0.34,0.14),Color("#a19b87").darkened(float(x%4)*0.045))
	obstacle(Rect2(HOUSE.x-3,HOUSE.z-2.5,6,5))
	# Original garden bounds, 30 starter beds and the south-facing gate.
	for z in range(10,17):
		for x in range(12,20):
			if x==12 or x==19 or z==10 or z==16:
				if x==16 and z==16:
					gate = pivot(self,Vector3(x+0.05,0,z+0.47))
					fence_segment(gate,Vector3(0.45,0,0),false)
				else:
					var vertical := x==12 or x==19
					fence_segment(self,Vector3(x+0.5,0,z+0.5),vertical)
					obstacle(Rect2(x+0.25,z+0.05,0.5,0.90) if vertical else Rect2(x+0.05,z+0.33,0.9,0.34))
			else:
				var b := pivot(self,Vector3(x+0.5,0,z+0.5))
				textured_box(b,Vector3(0,0.045,0),Vector3(0.91,0.12,0.94),"soil",Color("#e2d6c6"))
				for row in [-1,0,1]:
					textured_box(b,Vector3(row*0.27,0.108,0),Vector3(0.15,0.055,0.80),"soil",Color("#ead2b2"),Vector3(1,1,1))
				beds.append({"node":b,"state":0,"plant":null})
	# A small stone well and water bucket for the visual comparison.
	var well := pivot(self,Vector3(28.8,0,18.0))
	for row in range(2):
		for i in range(12):
			var a := TAU*(i+row*0.5)/12.0
			box(well,Vector3(cos(a)*0.61,0.18+row*0.31,sin(a)*0.61),Vector3(0.32,0.30,0.33),Color("#989583").darkened(0.05*(i%3)),Vector3(0,-a+PI/2,0))
	var rim := TorusMesh.new()
	rim.inner_radius=0.43
	rim.outer_radius=0.77
	rim.rings=12
	rim.ring_segments=8
	mesh_node(well,rim,Color("#b0aa95"),Vector3(0,0.62,0))
	cylinder(well,Vector3(0,0.16,0),0.45,0.45,0.15,Color("#527e80"))
	for x in [-0.76,0.76]:
		box(well,Vector3(x,1.1,0),Vector3(0.13,2.2,0.13),Color("#73533c"))
	box(well,Vector3(0,2.14,0),Vector3(1.8,0.16,0.16),Color("#73533c"))
	box(well,Vector3(0,1.45,0),Vector3(0.035,1.3,0.035),Color("#c2aa7a"))
	cylinder(well,Vector3(0,0.84,0),0.18,0.14,0.30,Color("#765138"))
	obstacle(Rect2(28.0,17.2,1.6,1.6))

func fence_segment(parent: Node3D, position_: Vector3, vertical: bool) -> void:
	var n := pivot(parent,position_)
	if vertical: n.rotation.y = PI/2
	for x in [-0.46,0.46]:
		box(n,Vector3(x,0.57,0),Vector3(0.13,1.14,0.13),Color("#6c4c34"))
	for y in [0.35,0.77]:
		textured_box(n,Vector3(0,y,0),Vector3(0.95,0.12,0.09),"wood",Color("#d3b084"),Vector3(1,1,1))

func foliage_piece(mesh: Mesh, mat: StandardMaterial3D, transform_: Transform3D) -> void:
	var key := mat.get_instance_id()
	if not foliage_batches.has(key):
		var st := SurfaceTool.new()
		st.begin(Mesh.PRIMITIVE_TRIANGLES)
		st.set_material(mat)
		foliage_batches[key] = st
	var surface: SurfaceTool = foliage_batches[key]
	surface.append_from(mesh,0,transform_)

func flush_foliage() -> void:
	for st in foliage_batches.values():
		var n := MeshInstance3D.new()
		n.name = "ForestBatch"
		n.mesh = st.commit()
		add_child(n)

func tree_limb(base: Vector3, tip: Vector3, radius: float, mat: StandardMaterial3D) -> void:
	var direction := tip-base
	var mesh := CylinderMesh.new()
	mesh.top_radius = radius*0.47
	mesh.bottom_radius = radius
	mesh.height = direction.length()
	mesh.radial_segments = 7
	mesh.rings = 1
	var rotation := Basis(Quaternion(Vector3.UP,direction.normalized()))
	foliage_piece(mesh,mat,Transform3D(rotation,(tip+base)*0.5))

func crown(pos: Vector3, dims: Vector3, mat: StandardMaterial3D, turn: float) -> void:
	var mesh := SphereMesh.new()
	mesh.radial_segments = 9
	mesh.rings = 5
	foliage_piece(mesh,mat,Transform3D(Basis(Vector3.UP,turn).scaled(dims),pos))

func tree(p: Vector3, pine: bool, size_: float) -> void:
	var bark := texture_material("wood",Color("#ad8456"),Vector3(1,2,1))
	var leaf := texture_material("pine" if pine else "leaves",Color("#d8e5a6"))
	var shade := texture_material("pine" if pine else "leaves",Color("#99b68b"))
	var height := (5.1 if pine else 4.4)*size_
	tree_limb(p,p+Vector3(0,height*0.84,0),0.30*size_,bark)
	# Knotted trunks and radial roots replace simple cylinders.
	for i in range(5):
		var a := TAU*i/5.0+0.17
		tree_limb(p+Vector3(cos(a)*0.63,0.06,sin(a)*0.63)*size_,p+Vector3(0,0.62,0)*size_,0.13*size_,bark)
	if pine:
		for row in range(5):
			var y := (1.36+row*0.67)*size_
			var spread := (1.50-row*0.25)*size_
			for i in range(6):
				var a := TAU*i/6.0+row*0.45
				var off := Vector3(cos(a)*spread*0.46,0,sin(a)*spread*0.46)
				crown(p+Vector3(0,y,0)+off,Vector3(spread*0.98,0.95*size_,spread*0.93),leaf if i%3 else shade,a)
		crown(p+Vector3(0,height*0.92,0),Vector3(0.66,1.21,0.66)*size_,leaf,0)
	else:
		for i in range(7):
			var a := TAU*i/7.0
			var point := p+Vector3(cos(a)*0.86,2.67+rng.randf_range(-0.2,0.3),sin(a)*0.86)*size_
			tree_limb(p+Vector3(0,1.15,0)*size_,point,0.12*size_,bark)
			crown(point+Vector3(0,0.37,0)*size_,Vector3(1.46,1.50,1.38)*size_,shade,a)
			crown(point+Vector3(cos(a)*0.40,0.95,sin(a)*0.4)*size_,Vector3(1.26,1.10,1.26)*size_,leaf,a+0.6)
		for i in range(3):
			crown(p+Vector3(cos(i*2.1)*0.48,3.95,sin(i*2.1)*0.48)*size_,Vector3(1.36,1.12,1.37)*size_,leaf,i)
	obstacle(Rect2(p.x-0.36,p.z-0.36,0.72,0.72))

func rock(p: Vector3) -> void:
	var n := pivot(self,p)
	ellipsoid(n,Vector3(0,0.18,0),Vector3(0.73,0.55,0.61),Color("#8e9686"),7)
	ellipsoid(n,Vector3(0.25,0.10,0.17),Vector3(0.40,0.29,0.36),Color("#6e7d70"),7)
	resources.append({"node":n,"kind":"stone","active":true})

func branch_resource(p: Vector3) -> void:
	var n := pivot(self,p)
	box(n,Vector3(0,0.09,0),Vector3(0.83,0.10,0.13),Color("#77583a"),Vector3(0,0.6,0))
	box(n,Vector3(0.10,0.08,0.13),Vector3(0.57,0.09,0.11),Color("#a78254"),Vector3(0,-0.7,0))
	resources.append({"node":n,"kind":"wood","active":true})

func batch_box(pos: Vector3, dims: Vector3, color: Color, angle: float) -> void:
	var key := color.to_html()
	if not batched.has(key):
		batched[key] = {"color": color, "transforms":[]}
	var basis := Basis(Vector3.UP,angle).scaled(dims)
	batched[key].transforms.append(Transform3D(basis,pos))

func flush_batches() -> void:
	for entry in batched.values():
		var surface := SurfaceTool.new()
		surface.begin(Mesh.PRIMITIVE_TRIANGLES)
		var cube := BoxMesh.new()
		cube.size = Vector3.ONE
		for t in entry.transforms:
			surface.append_from(cube,0,t)
		var n := MeshInstance3D.new()
		n.mesh=surface.commit()
		n.material_override=material(entry.color)
		n.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		add_child(n)

func nature() -> void:
	# Hand-authored map objects keep their original tile coordinates.
	for o in data.objects:
		var p := Vector3(o.x+0.5,0,o.y+0.5)
		var kind: String = o.kind
		if p.x>11 and p.x<29 and p.z>9 and p.z<19: continue
		if pond_distance(Vector2(p.x,p.z))<0.12: continue
		if kind.begins_with("oak") or kind.begins_with("pine"):
			tree(p,kind.begins_with("pine"),rng.randf_range(0.8,1.12))
		elif kind.begins_with("lakeRock"):
			ellipsoid(self,p+Vector3(0,0.18,0),Vector3(0.8,0.6,0.7),Color("#858b77"))
	# Supplement the sparse authored edits with a bounded forest perimeter.
	for i in range(52):
		var p := Vector3(rng.randf_range(8,43),0,rng.randf_range(6,37))
		if not (p.z<8.5 or p.x<10.2 or p.x>42 or p.z>35): continue
		if pond_distance(Vector2(p.x,p.z))<0.16 or not can_walk(p): continue
		tree(p,i%3!=0,rng.randf_range(0.72,1.08))
	for i in range(1150):
		var p := Vector2(rng.randf_range(7.5,43.5),rng.randf_range(5.5,37.5))
		if pond_distance(p)<0.16 or trail_distance(p)<1.15: continue
		if Rect2(11.5,9.5,8.5,7.5).has_point(p) or Rect2(21.4,10.7,6.2,5.4).has_point(p): continue
		var height := rng.randf_range(0.07,0.25)
		var color := Color("#65843e") if i%3 else Color("#a1ad64")
		for j in range(2):
			batch_box(Vector3(p.x+j*0.06,height/2,p.y),Vector3(0.037,height,0.04),color,i*0.12)
		if i%19==0:
			batch_box(Vector3(p.x,height,p.y),Vector3(0.09,0.05,0.09),Color("#e5d094"),i)
	for p in [Vector3(10.8,0,20.7),Vector3(12.1,0,25.6),Vector3(18.2,0,28.4),Vector3(30.3,0,12.4),Vector3(39.3,0,18.3),Vector3(34.5,0,8.6)]:
		if can_walk(p):
			tree(p,false,rng.randf_range(0.80,1.0))
	for p in [Vector3(20.6,0,16.6),Vector3(30.5,0,16.2),Vector3(13.8,0,18.0),Vector3(28.8,0,24.4),Vector3(32,0,21.8),Vector3(22.0,0,27.2)]:
		for i in range(5):
			var offset:=Vector3(rng.randf_range(-0.48,0.48),0.23,rng.randf_range(-0.35,0.35))
			ellipsoid(self,p+offset,Vector3(0.62,0.5,0.68),Color("#5b823f").lightened(i*0.025),7)
			ellipsoid(self,p+offset+Vector3(0,0.23,0),Vector3(0.12,0.09,0.12),Color("#f1dec4") if i%2 else Color("#e2bc69"),6)
	# Small pale/pink wildflower pockets resemble the original property sprite groups.
	for center in [Vector2(20.5,17.6),Vector2(25.8,17.4),Vector2(30.6,15.8),Vector2(11.8,21.0),Vector2(19.9,24.3),Vector2(31.7,26.1),Vector2(32.5,17.3)]:
		for j in range(11):
			var offset := Vector2(rng.randf_range(-0.52,0.52),rng.randf_range(-0.46,0.46))
			var pos: Vector2 = center+offset
			if trail_distance(pos)<1.05: continue
			var h := rng.randf_range(0.11,0.26)
			batch_box(Vector3(pos.x,h/2,pos.y),Vector3(0.035,h,0.035),Color("#536e31"),j)
			for side in [-1,1]:
				batch_box(Vector3(pos.x+side*0.045,h,pos.y),Vector3(0.09,0.05,0.08),Color("#f3e6ba") if j%3 else Color("#d6a0aa"),j)
			batch_box(Vector3(pos.x,h+0.016,pos.y),Vector3(0.055,0.048,0.05),Color("#d8b34f"),j)
	# Stepping stones along the entrance path, not collision objects.
	for i in range(3):
		box(self,Vector3(24.5+sin(i*0.6)*0.15,0.025,17.0+i*0.58),Vector3(0.67,0.08,0.41),Color("#aaa38d").darkened(i*0.025),Vector3(0,i*0.1,0))
	for p in [Vector3(22,0,21.5),Vector3(18,0,19.8),Vector3(29,0,22),Vector3(31,0,26)]:
		branch_resource(p)
	for p in [Vector3(27,0,20.2),Vector3(21,0,24.5),Vector3(33,0,20),Vector3(31,0,33)]:
		rock(p)

func can_walk(p: Vector3) -> bool:
	var v := Vector2(p.x,p.z)
	if not BOUNDS.grow(-0.36).has_point(v) or pond_distance(v)<0.08:
		return false
	for r in colliders:
		if r.grow(0.26).has_point(v): return false
	if not gate_open and gate_rect.grow(0.26).has_point(v): return false
	return true

func make_player() -> void:
	player = CharacterBody3D.new()
	add_child(player)
	player.position = SPAWN
	avatar = pivot(player,Vector3.ZERO)
	avatar_look = avatar
	avatar.name = "Farmer"
	var denim := Color("#3d6073")
	var shirt := Color("#efe2c7")
	var skin := Color("#dca477")
	var hair := Color("#684128")
	var pants := Color("#3a5669")
	# Same outfit and silhouette as the original female farmer sprite.
	ellipsoid(avatar,Vector3(0,0.98,0),Vector3(0.55,0.66,0.36),shirt)
	ellipsoid(avatar,Vector3(0,0.78,-0.02),Vector3(0.55,0.48,0.37),denim)
	box(avatar,Vector3(0,1.00,-0.18),Vector3(0.30,0.38,0.10),denim)
	box(avatar,Vector3(0,1.03,-0.24),Vector3(0.17,0.15,0.04),Color("#587b91"))
	for side in [-1,1]:
		box(avatar,Vector3(side*0.14,1.16,-0.18),Vector3(0.085,0.30,0.06),denim)
		box(avatar,Vector3(side*0.14,1.10,-0.22),Vector3(0.055,0.065,0.025),Color("#d9ae58"))
	ellipsoid(avatar,Vector3(0,1.52,-0.035),Vector3(0.58,0.60,0.51),skin,12)
	ellipsoid(avatar,Vector3(0,1.70,0.04),Vector3(0.62,0.42,0.53),hair,12)
	ellipsoid(avatar,Vector3(0,1.48,0.15),Vector3(0.60,0.52,0.37),hair,12)
	ellipsoid(avatar,Vector3(0.25,1.42,0.17),Vector3(0.28,0.30,0.29),hair,9)
	# Sculpted fringe and rectangular eyes are deliberately stylized, not realistic.
	var fringe := ellipsoid(avatar,Vector3(-0.15,1.66,-0.235),Vector3(0.39,0.19,0.10),hair,10)
	fringe.rotation.z=0.45
	for side in [-1,1]:
		box(avatar,Vector3(side*0.115,1.52,-0.274),Vector3(0.068,0.09,0.018),Color("#372b26"))
		box(avatar,Vector3(side*0.115+0.012,1.55,-0.286),Vector3(0.022,0.022,0.009),Color("#fff3d9"))
	box(avatar,Vector3(0,1.40,-0.263),Vector3(0.058,0.023,0.018),Color("#a66849"))
	for side in [-1,1]:
		var leg := pivot(avatar,Vector3(side*0.145,0.66,0))
		box(leg,Vector3(0,-0.22,0),Vector3(0.23,0.44,0.25),pants)
		box(leg,Vector3(0,-0.44,0),Vector3(0.235,0.10,0.26),Color("#63849a"))
		box(leg,Vector3(0,-0.55,-0.05),Vector3(0.25,0.19,0.35),Color("#754828"))
		limbs.append(leg)
		var arm := pivot(avatar,Vector3(side*0.31,1.17,0))
		ellipsoid(arm,Vector3(0,-0.13,0),Vector3(0.20,0.30,0.22),shirt)
		ellipsoid(arm,Vector3(0,-0.33,0),Vector3(0.17,0.22,0.17),skin)
		limbs.append(arm)
	camera = Camera3D.new()
	add_child(camera)
	camera.projection = Camera3D.PROJECTION_ORTHOGONAL
	camera.size = zoom
	camera.current = true
	camera.position = player.position+Vector3(0,17,14)
	camera.look_at(player.position+Vector3(0,0,-2))

func movement() -> Vector2:
	var d := Vector2.ZERO
	d.x = float(Input.is_physical_key_pressed(KEY_D) or Input.is_key_pressed(KEY_RIGHT))-float(Input.is_physical_key_pressed(KEY_A) or Input.is_key_pressed(KEY_LEFT))
	d.y = float(Input.is_physical_key_pressed(KEY_S) or Input.is_key_pressed(KEY_DOWN))-float(Input.is_physical_key_pressed(KEY_W) or Input.is_key_pressed(KEY_UP))
	return (d+touch_dir).limit_length(1)

func move_player(d: Vector2, delta: float) -> void:
	var speed := 4.8 if Input.is_physical_key_pressed(KEY_SHIFT) else 3.3
	var step := Vector3(d.x,0,d.y)*speed*delta
	var candidate := player.position+Vector3(step.x,0,0)
	if can_walk(candidate): player.position=candidate
	candidate=player.position+Vector3(0,0,step.z)
	if can_walk(candidate): player.position=candidate
	if d.length()>0.05:
		avatar.rotation.y = atan2(-d.x,-d.y)
	var swing := sin(elapsed*10)*0.58*d.length()
	for i in range(limbs.size()):
		limbs[i].rotation.x = swing * (1 if i==0 or i==3 else -1)

func _physics_process(delta: float) -> void:
	if not is_instance_valid(player): return
	elapsed += delta
	minutes = fposmod(minutes+delta*4,1440)
	move_player(movement(),delta)
	camera.position = camera.position.lerp(player.position+Vector3(0,17,14),minf(delta*5,1))
	camera.size = lerpf(camera.size,zoom,minf(delta*6,1))
	var daylight := clampf(sin((minutes-360)/720*PI),0.0,1.0)
	sun.light_energy = 0.13+daylight*1.1
	sun.light_color = Color("#adc9ef").lerp(Color("#fff0cc"),daylight)
	atmosphere.ambient_light_energy = 0.26+daylight*0.50
	message_time=maxf(0,message_time-delta)
	update_hud()

func nearest_action() -> Dictionary:
	var best := 1.65
	var found := {}
	var gate_dist := player.position.distance_to(Vector3(16.5,0,16.5))
	if gate_dist<best:
		best=gate_dist
		found={"kind":"gate","label":"Abrir porteira" if not gate_open else "Fechar porteira"}
	for r in resources:
		if not r.active: continue
		var d: float = player.position.distance_to(r.node.position)
		if d<best:
			best=d
			found={"kind":"resource","record":r,"label":"Recolher madeira" if r.kind=="wood" else "Recolher pedra"}
	for b in beds:
		var d: float = player.position.distance_to(b.node.position)
		if d<best and gate_dist>0.85:
			best=d
			found={"kind":"bed","record":b,"label":["Plantar","Regar e amadurecer","Colher"][b.state]}
	return found

func interact() -> void:
	var target := nearest_action()
	if target.is_empty(): return
	match target.kind:
		"gate":
			if gate_open and gate_rect.grow(0.32).has_point(Vector2(player.position.x,player.position.z)):
				notify_player("Afaste-se para fechar a porteira.")
				return
			gate_open = not gate_open
			gate.rotation.y = -PI/2 if gate_open else 0.0
		"resource":
			var r: Dictionary = target.record
			r.active=false
			r.node.hide()
			if r.kind=="wood": wood+=1
			else: stone+=1
			notify_player("+1 Madeira" if r.kind=="wood" else "+1 Pedra")
		"bed":
			var b: Dictionary = target.record
			match b.state:
				0:
					b.plant=pivot(b.node,Vector3(0,0.15,0))
					for i in range(4):
						ellipsoid(b.plant,Vector3(cos(i*PI/2)*0.12,0.25,sin(i*PI/2)*0.12),Vector3(0.23,0.45,0.17),Color("#60893f"))
					b.state=1
					notify_player("Semente plantada")
				1:
					b.plant.scale=Vector3.ONE*1.45
					ellipsoid(b.plant,Vector3(0,0.10,0),Vector3(0.32,0.26,0.32),Color("#d5a96d"))
					b.state=2
					notify_player("Cultivo regado · crescimento acelerado")
				2:
					b.plant.queue_free()
					b.plant=null
					b.state=0
					harvest+=1
					notify_player("+1 Colheita")
	update_hud()

func notify_player(s: String) -> void:
	message=s
	message_time=2.5

func _unhandled_key_input(event: InputEvent) -> void:
	if event is InputEventKey and event.pressed and not event.echo:
		match event.physical_keycode:
			KEY_E: interact()
			KEY_T: minutes=21*60 if minutes<18*60 else 8*60
			KEY_Q: zoom=clampf(zoom-2,11,24)
			KEY_R: zoom=clampf(zoom+2,11,24)
			KEY_ESCAPE: touch_dir=Vector2.ZERO

func _notification(what: int) -> void:
	if what==NOTIFICATION_APPLICATION_FOCUS_OUT:
		touch_dir=Vector2.ZERO

func panel_style(bg: Color, border: Color) -> StyleBoxFlat:
	var s := StyleBoxFlat.new()
	s.bg_color=bg
	s.border_color=border
	s.set_border_width_all(2)
	s.set_corner_radius_all(5)
	s.content_margin_left=14
	s.content_margin_right=14
	s.content_margin_top=9
	s.content_margin_bottom=9
	return s

func make_hud() -> void:
	var canvas := CanvasLayer.new()
	add_child(canvas)
	var root := Control.new()
	canvas.add_child(root)
	root.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	root.mouse_filter=Control.MOUSE_FILTER_IGNORE
	var theme_ := Theme.new()
	theme_.default_font_size=18
	theme_.set_color("font_color","Label",Color("#f5e9c9"))
	theme_.set_color("font_color","Button",Color("#fff1cc"))
	theme_.set_stylebox("normal","Button",panel_style(Color("#455b3b"),Color("#b28a58")))
	theme_.set_stylebox("pressed","Button",panel_style(Color("#84673d"),Color("#e0c089")))
	theme_.set_stylebox("hover","Button",panel_style(Color("#59704b"),Color("#e0c089")))
	root.theme=theme_
	var top := PanelContainer.new()
	root.add_child(top)
	top.position=Vector2(16,16)
	top.add_theme_stylebox_override("panel",panel_style(Color("#314b35ed"),Color("#ad8b55")))
	var lines := VBoxContainer.new()
	top.add_child(lines)
	var title := Label.new()
	title.text="AFTER RAIN"
	title.add_theme_font_size_override("font_size",27)
	lines.add_child(title)
	var subtitle := Label.new()
	subtitle.text="Propriedade  ·  Protótipo 3D 0.2"
	lines.add_child(subtitle)
	clock=Label.new()
	lines.add_child(clock)
	var inventory := PanelContainer.new()
	root.add_child(inventory)
	inventory.set_anchors_and_offsets_preset(Control.PRESET_TOP_RIGHT)
	inventory.offset_left=-238
	inventory.offset_right=-16
	inventory.offset_top=16
	inventory.add_theme_stylebox_override("panel",panel_style(Color("#314b35ed"),Color("#ad8b55")))
	var inv_row := HBoxContainer.new()
	inventory.add_child(inv_row)
	var bag_icon := TextureRect.new()
	bag_icon.texture = load("res://textures/bag-icon.png")
	bag_icon.custom_minimum_size = Vector2(44,44)
	bag_icon.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	bag_icon.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	inv_row.add_child(bag_icon)
	status=Label.new()
	inv_row.add_child(status)
	var actions:=VBoxContainer.new()
	root.add_child(actions)
	actions.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_RIGHT)
	actions.offset_left=-182
	actions.offset_right=-16
	actions.offset_top=-190
	actions.offset_bottom=-16
	for entry in [["Ação · E",func():interact()],["Dia / noite · T",func():minutes=1260 if minutes<1080 else 480],["Zoom + · Q",func():zoom=clampf(zoom-2,11,24)],["Zoom − · R",func():zoom=clampf(zoom+2,11,24)]]:
		var b:=Button.new()
		b.text=entry[0]
		b.custom_minimum_size=Vector2(155,40)
		b.pressed.connect(entry[1])
		actions.add_child(b)
	var control:=GridContainer.new()
	control.columns=3
	root.add_child(control)
	control.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_LEFT)
	control.offset_top=-168
	control.offset_left=16
	for i in range(9):
		var dirs: Dictionary={1:Vector2.UP,3:Vector2.LEFT,5:Vector2.RIGHT,7:Vector2.DOWN}
		if dirs.has(i):
			var b:=Button.new()
			b.text={1:"↑",3:"←",5:"→",7:"↓"}[i]
			b.custom_minimum_size=Vector2(48,48)
			var d: Vector2=dirs[i]
			b.button_down.connect(func():touch_dir=d)
			b.button_up.connect(func():touch_dir=Vector2.ZERO)
			b.mouse_exited.connect(func():touch_dir=Vector2.ZERO)
			control.add_child(b)
		else:
			var blank:=Control.new()
			blank.custom_minimum_size=Vector2(48,48)
			control.add_child(blank)
	prompt=Label.new()
	root.add_child(prompt)
	prompt.set_anchors_and_offsets_preset(Control.PRESET_CENTER_BOTTOM)
	prompt.offset_left=-250
	prompt.offset_right=250
	prompt.offset_top=-75
	prompt.offset_bottom=-20
	prompt.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER
	prompt.add_theme_color_override("font_shadow_color",Color.BLACK)
	prompt.add_theme_constant_override("shadow_offset_x",2)
	prompt.add_theme_constant_override("shadow_offset_y",2)

func update_hud() -> void:
	if not is_instance_valid(clock): return
	clock.text="Dia de teste   %02d:%02d" % [floori(minutes/60),floori(fposmod(minutes,60))]
	status.text="Mochila\nMadeira   %d\nPedra       %d\nColheita    %d" % [wood,stone,harvest]
	var a:=nearest_action()
	prompt.text=message if message_time>0 else (a.label+" · E" if not a.is_empty() else "WASD / setas para explorar")

func smoke_test() -> void:
	await get_tree().physics_frame
	var failures:=0
	var checks:=[
		["materiais originais do terreno",terrain_mesh.mesh.get_surface_count() >= 4],
		["textura de água",water_material.get_shader_parameter("water_pixels") is Texture2D],
		["membros articulados",limbs.size()==4],
		["30 canteiros",beds.size()==30],
		["nascimento livre",can_walk(SPAWN)],
		["casa bloqueada",not can_walk(HOUSE)],
		["lago bloqueado",not can_walk(Vector3(POND.x,0,POND.y))],
		["porteira fechada",not can_walk(Vector3(16.5,0,16.5))],
	]
	player.position=Vector3(16.5,0,17.4)
	interact()
	checks.append(["porteira abre",gate_open and can_walk(Vector3(16.5,0,16.5))])
	player.position=resources[0].node.position+Vector3(0,0,0.2)
	interact()
	checks.append(["recurso coletado",wood==1 and not resources[0].active])
	player.position=beds[0].node.position
	interact()
	interact()
	interact()
	checks.append(["ciclo cultivo",harvest==1 and beds[0].state==0])
	player.position=SPAWN
	move_player(Vector2.RIGHT,0.1)
	checks.append(["movimento",player.position.x>SPAWN.x])
	for check in checks:
		print(("PASS " if check[1] else "FAIL ")+check[0])
		if not check[1]: failures+=1
	get_tree().quit(failures)

func export_scene() -> void:
	# Offline geometry inspection; the game itself uses the live Godot renderer.
	var preview_water := texture_material("water",Color("#b5d7c4"),Vector3(3,2,1))
	preview_water.cull_mode = BaseMaterial3D.CULL_DISABLED
	pond_mesh.material_override = preview_water
	var doc := GLTFDocument.new()
	var state := GLTFState.new()
	var err := doc.append_from_scene(self,state)
	if err==OK:
		err=doc.write_to_filesystem(state,"/tmp/after-rain3d.glb")
	print("GLTF export: ",err)
	get_tree().quit(err)
