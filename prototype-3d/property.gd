extends Node3D
## A property slice in real 3D, with game-space tiles mapped to X/Z metres.
const BOUNDS := Rect2(7, 5, 37, 33)
const SPAWN := Vector3(24.5, 0.0, 20.0)
const HOUSE := Vector3(24.5, 0, 13.2)
const POND := Vector2(36.5, 30.5)
const NatureLibrary := preload("res://nature_library.gd")
const VillageScenery := preload("res://village_scenery.gd")
const FarmerMotion := preload("res://farmer_motion.gd")
const PaddockAnimal := preload("res://paddock_animal.gd")
const PADDOCK := Rect2(31, 9.5, 8, 7)
const PADDOCK_DOOR_X := 35
const FENCE := preload("res://packs/handpainted/Fence_Long.glb")
const SHELTER := preload("res://art/paddock-shelter.glb")
const DRY_SOIL := preload("res://packs/handpainted/PlantingSpot_2.glb")
const WET_SOIL := preload("res://packs/handpainted/PlantingSpot_2_Wet.glb")
const SPROUT := preload("res://packs/handpainted/Carrot_Growing1.glb")
const PUMPKIN := preload("res://packs/handpainted/Pumpkin_small_leafy.glb")
const CART := preload("res://packs/handpainted/Handcart.glb")
const WATERING_CAN := preload("res://packs/handpainted/WateringCan.glb")
const BASKET := preload("res://packs/handpainted/Basket_full.glb")
const POT := preload("res://packs/handpainted/Pot1.glb")
const BENCH := preload("res://packs/fantasy/Bench.gltf")
const CRATE := preload("res://packs/fantasy/FarmCrate_Carrot.gltf")
const CARROT := preload("res://packs/handpainted/Carrot_Crop1.glb")
const BUCKET := preload("res://packs/fantasy/Bucket_Wooden_1.gltf")
const BARREL := preload("res://packs/fantasy/Barrel.gltf")
const LANTERN := preload("res://packs/fantasy/Lantern_Wall.gltf")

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
var farmer_motion: AnimationPlayer
var paddock_animals: Array[Node3D] = []
var shed_light: OmniLight3D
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
var message := ""
var message_time := 0.0
var zoom := 17.5
var data: Dictionary
var textured: Dictionary = {}
var nature_library := NatureLibrary.new()
var village := VillageScenery.new()
var village_active := false
var imported_nature: Node3D
var pond_mesh: MeshInstance3D
var terrain_mesh: MeshInstance3D
var avatar_look: Node3D

func _ready() -> void:
	rng.seed = 91342
	data = JSON.parse_string(FileAccess.get_file_as_string("res://layout.json"))
	village_active = village.load_assets()
	lighting()
	terrain()
	homestead()
	build_paddock()
	if village_active:
		village.village_corner(self)
	nature()
	imported_nature = Node3D.new()
	imported_nature.name = "ImportedNature"
	add_child(imported_nature)
	nature_library.build(imported_nature, "--export-scene" in OS.get_cmdline_user_args())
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
		m.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS
		m.roughness = 0.96
		m.uv1_scale = repeat
		textured[key] = m
	return textured[key]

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
	n.position = rooted(pos) if parent == self else pos
	return n

func obstacle(rect: Rect2) -> void:
	colliders.append(rect)

func lighting() -> void:
	atmosphere = Environment.new()
	atmosphere.background_mode = Environment.BG_COLOR
	atmosphere.background_color = Color("#354d41")
	atmosphere.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	atmosphere.ambient_light_color = Color("#d7e8e4")
	atmosphere.ambient_light_energy = 0.62
	var env := WorldEnvironment.new()
	env.environment = atmosphere
	add_child(env)
	sun = DirectionalLight3D.new()
	add_child(sun)
	sun.rotation_degrees = Vector3(-52, -31, 0)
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
	var east := 40.0 if village_active else 35.0
	var crossroad_z := 19.0 + maxf(p.x - 34.0, 0.0) * 0.4 if village_active else 19.0
	var crossroad := p.distance_to(Vector2(clampf(p.x,10.0,east),crossroad_z))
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

func ground_height(p: Vector2) -> float:
	var shore := pond_distance(p)
	if not village_active:
		return -0.32 if shore < 0.0 else -0.035
	var rolling := 0.15*sin(p.x*0.46+p.y*0.17) + 0.13*cos(p.y*0.52-p.x*0.18)
	var meadow_rise := exp(-Vector2((p.x-13.0)/6.2,(p.y-27.0)/4.7).length_squared()) * 0.52
	var wooded_rise := exp(-Vector2((p.x-35.0)/8.0,(p.y-5.8)/2.3).length_squared()) * 0.36
	var relief := (rolling + meadow_rise + wooded_rise) * smoothstep(0.72, 2.1, trail_distance(p))
	for level_lot: Rect2 in [
		Rect2(11.7, 9.5, 8.4, 8.4), Rect2(21.0, 10.0, 6.85, 6.0),
		Rect2(30.7, 9.25, 8.55, 7.5), VillageScenery.MARKET_AREA,
		Rect2(28.0, 17.0, 2.0, 2.0),
	]:
		var closest := p.clamp(level_lot.position, level_lot.end)
		relief *= smoothstep(0.0, 1.5, p.distance_to(closest))
	var bank := smoothstep(-0.125, 0.13, shore)
	return lerpf(-0.36, -0.035 + relief * smoothstep(0.03, 0.36, shore), bank)

func foot_height(p: Vector3) -> float:
	return ground_height(Vector2(p.x, p.z)) + 0.035 if village_active else 0.0

func rooted(p: Vector3) -> Vector3:
	return p + Vector3.UP * foot_height(p)

func terrain() -> void:
	# Grade compartilhada entre materiais, para manter as normais contínuas.
	const STEP := 0.25
	const WIDTH := 165
	const DEPTH := 149
	const ORIGIN := Vector2(5, 3)
	var heights := PackedFloat32Array()
	heights.resize(WIDTH * DEPTH)
	for z in DEPTH:
		for x in WIDTH:
			heights[z * WIDTH + x] = ground_height(ORIGIN + Vector2(x, z) * STEP)

	var normals := PackedVector3Array()
	normals.resize(WIDTH * DEPTH)
	for z in DEPTH:
		for x in WIDTH:
			var west := maxi(x-1, 0)
			var east := mini(x+1, WIDTH-1)
			var north := maxi(z-1, 0)
			var south := mini(z+1, DEPTH-1)
			var dx := (heights[z*WIDTH+east] - heights[z*WIDTH+west]) / ((east-west)*STEP)
			var dz := (heights[south*WIDTH+x] - heights[north*WIDTH+x]) / ((south-north)*STEP)
			normals[z*WIDTH+x] = Vector3(-dx, 1, -dz).normalized() if village_active else Vector3.UP

	var surfaces := {}
	for z in DEPTH-1:
		for x in WIDTH-1:
			var p := ORIGIN + Vector2(x,z)*STEP
			var mid := p + Vector2(0.125,0.125)
			var kind := ground_kind(mid)
			if not surfaces.has(kind):
				var st := SurfaceTool.new()
				st.begin(Mesh.PRIMITIVE_TRIANGLES)
				surfaces[kind] = st
			var surface: SurfaceTool = surfaces[kind]
			for offset: Vector2i in [Vector2i(0,0), Vector2i(1,0), Vector2i(0,1),
					Vector2i(1,0), Vector2i(1,1), Vector2i(0,1)]:
				var index := (z + offset.y) * WIDTH + x + offset.x
				var v := p + Vector2(offset)*STEP
				var shade := 0.94 + 0.06*sin(v.x*0.28+cos(v.y*0.26))
				surface.set_uv((v-ORIGIN) / Vector2(41,37))
				surface.set_color(Color(shade,shade,shade))
				surface.set_normal(normals[index])
				surface.add_vertex(Vector3(v.x,heights[index],v.y))
	var ground := ArrayMesh.new()
	for kind in surfaces:
		var surface: SurfaceTool = surfaces[kind]
		var m := StandardMaterial3D.new()
		m.albedo_texture = village.ground if village_active else preload("res://textures/ground-painted.jpg")
		m.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS
		m.roughness = 1.0
		m.vertex_color_use_as_albedo = true
		m.cull_mode = BaseMaterial3D.CULL_DISABLED
		surface.set_material(m)
		surface.index()
		surface.commit(ground)
	terrain_mesh = MeshInstance3D.new()
	terrain_mesh.name = "VillageGround" if village_active else "OriginalGroundMaterials"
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
	water_material.shader = VillageScenery.WATER if village_active else preload("res://water.gdshader")
	pond_mesh.material_override = water_material
	if village_active:
		village.lake_edge(self, POND)
		return
	water_material.set_shader_parameter("water_pixels",preload("res://textures/water.png"))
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

func homestead() -> void:
	var home := pivot(self,HOUSE)
	home.name = "AuthoredCottage"
	if village_active:
		village.house(self, home)
	else:
		var cottage := preload("res://art/cottage.glb").instantiate() as Node3D
		cottage.name = "SculptedCottage"
		home.add_child(cottage)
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
				var furrows: Array[MeshInstance3D] = []
				for row in [-1, 0, 1]:
					furrows.append(prop_node(b, DRY_SOIL, Vector3(row*0.27,-0.025,0), Vector3(0.95,0.115,0.35), PI/2))
				beds.append({"node": b, "state": 0, "plant": null, "furrows": furrows, "pumpkin": x >= 17})
	var well := pivot(self,Vector3(28.8,0,18.0))
	well.name = "FarmWell"
	if village_active:
		village.well(self, well)
	else:
		build_original_well(well)
	place_well_props(well)
	obstacle(Rect2(28.0,17.2,1.6,1.6))

func build_original_well(well: Node3D) -> void:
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

func asset_pose(asset: PackedScene, pos: Vector3, dims: Vector3, yaw: float) -> Transform3D:
	var bounds := nature_library.mesh_for(asset).get_aabb()
	var basis := Basis(Vector3.UP, yaw) * Basis.from_scale(dims / bounds.size)
	var anchor := bounds.get_center()
	anchor.y = bounds.position.y
	return Transform3D(basis, pos - basis * anchor)

func static_prop(asset: PackedScene, pos: Vector3, dims: Vector3, yaw := 0.0) -> void:
	nature_library.add_static_transform(asset, asset_pose(asset, rooted(pos), dims, yaw))

func prop_node(parent: Node3D, asset: PackedScene, pos: Vector3, dims: Vector3, yaw := 0.0) -> MeshInstance3D:
	var instance := MeshInstance3D.new()
	instance.name = asset.resource_path.get_file().get_basename()
	instance.mesh = nature_library.mesh_for(asset)
	instance.transform = asset_pose(asset, pos, dims, yaw)
	parent.add_child(instance)
	return instance

func place_well_props(well: Node3D) -> void:
	if village_active:
		static_prop(village.asset("planter"), Vector3(19.7, 0, 15.1), Vector3(0.61, 0.43, 0.53), 0.18)
	else:
		prop_node(well, BUCKET, Vector3(0, 0.73, 0), Vector3(0.44, 0.31, 0.39))
		static_prop(BENCH, Vector3(30.1, 0, 14.9), Vector3(1.5, 0.53, 0.43), -0.30)
		obstacle(Rect2(29.38, 14.55, 1.44, 0.70))
		static_prop(CRATE, Vector3(19.7, 0, 15.1), Vector3(0.70, 0.40, 0.54), 0.18)
	obstacle(Rect2(19.34, 14.81, 0.72, 0.58))
	static_prop(CART, Vector3(18.75, 0, 17.45), Vector3(0.83, 0.68, 1.38), -0.35)
	obstacle(Rect2(18.18, 16.84, 1.14, 1.18))
	static_prop(WATERING_CAN, Vector3(17.38, 0, 16.86), Vector3(0.45, 0.32, 0.25), 0.76)
	static_prop(POT, Vector3(28.21, 0, 17.22), Vector3(0.37, 0.38, 0.37), -0.41)
	static_prop(BASKET, Vector3(29.68, 0, 15.49), Vector3(0.39, 0.48, 0.39), 0.2)

func fence_segment(parent: Node3D, position_: Vector3, vertical: bool) -> void:
	const DIMS := Vector3(1.04, 0.93, 0.19)
	var angle := PI / 2 if vertical else 0.0
	var model := FENCE
	if village_active:
		model = village.asset("fence" if parent == self else "gate")
	if parent == self:
		static_prop(model, position_, DIMS, angle)
	else:
		prop_node(parent, model, position_, DIMS, angle)

func build_paddock() -> void:
	var shelter := pivot(self, Vector3(34.0, 0, 10.9))
	shelter.name = "PaddockShelter"
	if village_active:
		village.shelter(self, shelter)
	else:
		var sculpted := SHELTER.instantiate() as Node3D
		sculpted.name = "CurvedThatchShelter"
		shelter.add_child(sculpted)
		prop_node(shelter, BARREL, Vector3(1.10, 0, 0.55), Vector3(0.59, 0.73, 0.59))
		prop_node(shelter, LANTERN, Vector3(1.42, 1.29, 0.98), Vector3(0.31, 0.47, 0.31))
	shed_light = OmniLight3D.new()
	shed_light.position = Vector3(1.42, 1.54, 1.13)
	shed_light.light_color = Color("#ffb472")
	shed_light.omni_range = 3.7
	shed_light.light_energy = 0
	shelter.add_child(shed_light)
	obstacle(Rect2(32.45, 9.95, 3.1, 1.88))

	for x in range(int(PADDOCK.position.x), int(PADDOCK.end.x)):
		var center := x + 0.5
		var back_z := PADDOCK.position.y
		var front_z := PADDOCK.end.y
		fence_segment(self, Vector3(center, 0, back_z), false)
		obstacle(Rect2(x, back_z - 0.08, 1.0, 0.16))
		if x != PADDOCK_DOOR_X:
			fence_segment(self, Vector3(center, 0, front_z), false)
			obstacle(Rect2(x, front_z - 0.08, 1.0, 0.16))
	for i in range(int(PADDOCK.size.y)):
		var z := PADDOCK.position.y + i + 0.5
		for x in [PADDOCK.position.x, PADDOCK.end.x]:
			fence_segment(self, Vector3(x, 0, z), true)
			obstacle(Rect2(x - 0.08, z - 0.5, 0.16, 1.0))

	add_paddock_animal("Vaca", preload("res://packs/animals/CowRounded.glb"), [
		Vector3(33.0, 0, 13.3), Vector3(33.2, 0, 15.0), Vector3(34.4, 0, 14.1)
	], 0.29)
	add_paddock_animal("Cavalo", preload("res://packs/animals/HorseRounded.glb"), [
		Vector3(37.3, 0, 13.0), Vector3(37.2, 0, 14.8), Vector3(36.8, 0, 14.0)
	], 0.34)

func add_paddock_animal(label: String, asset: PackedScene, route: PackedVector3Array, scale_factor: float) -> void:
	var animal := PaddockAnimal.new()
	add_child(animal)
	animal.name = label
	animal.setup(label, asset, route, scale_factor, foot_height)
	paddock_animals.append(animal)

func tree(p: Vector3, pine: bool, size_: float) -> void:
	var model: PackedScene
	if village_active:
		model = village.asset("tree-edge" if pine else "tree")
	else:
		var variants := NatureLibrary.PINES if pine else NatureLibrary.OAKS
		model = variants[posmod(roundi(p.x * 13 + p.z * 19), variants.size())]
	nature_library.add_static(model, rooted(p), (5.1 if pine else 4.4) * size_, p.x + p.z * 2.0)
	obstacle(Rect2(p.x-0.36,p.z-0.36,0.72,0.72))

func rock(p: Vector3) -> void:
	var n := pivot(self,p)
	if village_active:
		prop_node(n, village.asset("stone"), Vector3.ZERO, Vector3(0.68,0.29,0.64), p.z)
	else:
		var model: PackedScene = NatureLibrary.ROCKS[posmod(roundi(p.x + p.z), NatureLibrary.ROCKS.size())]
		nature_library.add_resource(n, model, 0.42, p.z)
	resources.append({"node":n,"kind":"stone","active":true})

func branch_resource(p: Vector3) -> void:
	var n := pivot(self,p)
	if village_active:
		prop_node(n, village.asset("firewood"), Vector3.ZERO, Vector3(0.74,0.24,0.50), p.z)
	else:
		box(n,Vector3(0,0.09,0),Vector3(0.83,0.10,0.13),Color("#77583a"),Vector3(0,0.6,0))
		box(n,Vector3(0.10,0.08,0.13),Vector3(0.57,0.09,0.11),Color("#a78254"),Vector3(0,-0.7,0))
	resources.append({"node":n,"kind":"wood","active":true})

func grass_blade(st: SurfaceTool, base: Vector3, h: float, angle: float, color: Color) -> void:
	var across := Vector3(cos(angle),0,sin(angle))*h*0.18
	var bend := Vector3(-sin(angle),0,cos(angle))*h*0.32
	var mid := base+Vector3.UP*h*0.56+bend*0.35
	var top := base+Vector3.UP*h+bend
	var vertices := [base-across,base+across,mid-across*0.55,mid+across*0.55,top]
	for idx in [0,2,1,1,2,3,2,4,3]:
		st.set_color(color.darkened(0.06) if idx<2 else color.lightened(0.11) if idx==4 else color)
		st.set_normal(Vector3.UP)
		st.add_vertex(vertices[idx])

func nature() -> void:
	if village_active:
		village.vegetation(self)
	else:
		original_vegetation()
	for p in [Vector3(22,0,21.5),Vector3(18,0,19.8),Vector3(29,0,22),Vector3(31,0,26)]:
		branch_resource(p)
	for p in [Vector3(27,0,20.2),Vector3(21,0,24.5),Vector3(33,0,20),Vector3(31,0,33)]:
		rock(p)

func original_vegetation() -> void:
	# Hand-authored map objects keep their original tile coordinates.
	for o in data.objects:
		var p := Vector3(o.x+0.5,0,o.y+0.5)
		var kind: String = o.kind
		if p.x>11 and p.x<29 and p.z>9 and p.z<19: continue
		if pond_distance(Vector2(p.x,p.z))<0.12 or PADDOCK.grow(0.6).has_point(Vector2(p.x,p.z)): continue
		if kind.begins_with("oak") or kind.begins_with("pine"):
			tree(p,kind.begins_with("pine"),rng.randf_range(0.8,1.12))
		elif kind.begins_with("lakeRock"):
			nature_library.add_static(NatureLibrary.ROCKS[0], p, 0.48, p.z)
	# Supplement the sparse authored edits with a bounded forest perimeter.
	for i in range(52):
		var p := Vector3(rng.randf_range(8,43),0,rng.randf_range(6,37))
		if not (p.z<8.5 or p.x<10.2 or p.x>42 or p.z>35): continue
		if pond_distance(Vector2(p.x,p.z))<0.16 or not can_walk(p) or PADDOCK.grow(0.6).has_point(Vector2(p.x,p.z)): continue
		tree(p,i%3!=0,rng.randf_range(0.72,1.08))
	var blades := SurfaceTool.new()
	blades.begin(Mesh.PRIMITIVE_TRIANGLES)
	var grass_mat := StandardMaterial3D.new()
	grass_mat.vertex_color_use_as_albedo=true
	grass_mat.cull_mode=BaseMaterial3D.CULL_DISABLED
	grass_mat.roughness=1.0
	blades.set_material(grass_mat)
	for i in range(2100):
		var p := Vector2(rng.randf_range(7.5,43.5),rng.randf_range(5.5,37.5))
		if pond_distance(p)<0.16 or trail_distance(p)<1.10: continue
		if Rect2(11.5,9.5,8.5,7.5).has_point(p) or Rect2(21.4,10.7,6.2,5.4).has_point(p): continue
		var height := rng.randf_range(0.09,0.35)
		var color := Color("#8bac5b").lerp(Color("#b4b86b"),rng.randf()*0.65)
		for j in range(4):
			grass_blade(blades,Vector3(p.x+j*0.033,0,p.y),height*rng.randf_range(0.65,1.2),i*0.23+j*1.75,color)
		if i % 23 == 0:
			nature_library.add_static(NatureLibrary.GRASS, Vector3(p.x, 0, p.y), height * 1.2, i)
	var grass_mesh := MeshInstance3D.new()
	grass_mesh.name="MeadowBlades"
	grass_mesh.mesh=blades.commit()
	grass_mesh.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(grass_mesh)
	for p in [Vector3(10.8,0,20.7),Vector3(12.1,0,25.6),Vector3(18.2,0,28.4),Vector3(30.3,0,12.4),Vector3(39.3,0,18.3),Vector3(34.5,0,8.6)]:
		if can_walk(p):
			tree(p,false,rng.randf_range(0.80,1.0))
	for p in [Vector3(20.6,0,16.6),Vector3(30.5,0,16.2),Vector3(13.8,0,18.0),Vector3(28.8,0,24.4),Vector3(32,0,21.8),Vector3(22.0,0,27.2)]:
		nature_library.add_static(NatureLibrary.BUSH, p, 0.62, p.z)
		nature_library.add_static(NatureLibrary.FERN, p + Vector3(0.54, 0, -0.36), 0.34, p.x)
	# Flores e samambaias em pequenos grupos, fora da trilha principal.
	for center in [Vector2(20.5,17.6),Vector2(25.8,17.4),Vector2(30.6,15.8),Vector2(11.8,21.0),Vector2(19.9,24.3),Vector2(31.7,26.1),Vector2(32.5,17.3)]:
		for j in range(5):
			var offset := Vector2(rng.randf_range(-0.52,0.52),rng.randf_range(-0.46,0.46))
			var pos: Vector2 = center+offset
			if trail_distance(pos)<1.05: continue
			nature_library.add_static(NatureLibrary.FLOWERS, Vector3(pos.x, 0, pos.y), 0.22 + j * 0.035, j * 1.7)
	for i in range(3):
		nature_library.add_static(NatureLibrary.PEBBLE, Vector3(24.5+sin(i*0.6)*0.15,0,17.0+i*0.58), 0.12, i * 0.66)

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
	player.position = rooted(SPAWN)
	avatar = pivot(player,Vector3.ZERO)
	avatar_look = avatar
	avatar.name = "Farmer"
	# Authored 3D mesh based on the original female farmer sprite.
	var farmer := preload("res://character/farmer.glb").instantiate() as Node3D
	avatar.add_child(farmer)
	farmer.rotation.y = PI
	farmer_motion = FarmerMotion.new()
	farmer.add_child(farmer_motion)
	farmer_motion.setup(farmer)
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
	var running := Input.is_physical_key_pressed(KEY_SHIFT)
	var speed := 4.8 if running else 3.3
	var start := player.position
	var step := Vector3(d.x,0,d.y)*speed*delta
	var candidate := player.position+Vector3(step.x,0,0)
	if can_walk(candidate): player.position=candidate
	candidate=player.position+Vector3(0,0,step.z)
	if can_walk(candidate): player.position=candidate
	player.position.y = foot_height(player.position)
	if d.length()>0.05:
		avatar.rotation.y = atan2(-d.x,-d.y)
	var moved := Vector2(player.position.x-start.x, player.position.z-start.z).length_squared()
	farmer_motion.locomotion(moved > 0.000001, running)

func _physics_process(delta: float) -> void:
	if not is_instance_valid(player): return
	minutes = fposmod(minutes+delta*4,1440)
	move_player(movement(),delta)
	camera.position = camera.position.lerp(player.position+Vector3(0,17,14),minf(delta*5,1))
	camera.size = lerpf(camera.size,zoom,minf(delta*6,1))
	var daylight := clampf(sin((minutes-360)/720*PI),0.0,1.0)
	sun.light_energy = 0.13+daylight*1.1
	sun.light_color = Color("#adc9ef").lerp(Color("#fff0cc"),daylight)
	atmosphere.ambient_light_energy = 0.38+daylight*0.55
	shed_light.light_energy = (1.0 - smoothstep(0.0, 0.45, daylight)) * 1.3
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
	if not PADDOCK.has_point(Vector2(player.position.x, player.position.z)):
		return found
	for animal in paddock_animals:
		var d := player.position.distance_to(animal.position)
		if d < best:
			best = d
			found = {"kind": "animal", "record": animal, "label": "Acariciar " + animal.label.to_lower()}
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
		"animal":
			var animal: Node3D = target.record
			animal.pause(&"Idle", 3.0)
			notify_player(animal.label + " se acalmou com o carinho.")
		"bed":
			var b: Dictionary = target.record
			b.state = (b.state + 1) % 3
			refresh_bed_visual(b)
			match b.state:
				1:
					notify_player("Semente plantada")
				2:
					notify_player("Cultivo regado · crescimento acelerado")
				0:
					harvest += 1
					notify_player("+1 Colheita")
	update_hud()

func refresh_bed_visual(b: Dictionary) -> void:
	var wet: bool = b.state == 2
	var soil := nature_library.mesh_for(WET_SOIL if wet else DRY_SOIL)
	for furrow: MeshInstance3D in b.furrows:
		furrow.mesh = soil
	if is_instance_valid(b.plant):
		b.plant.queue_free()
	b.plant = null
	if b.state == 0:
		return

	b.plant = pivot(b.node, Vector3(0, 0.055, 0))
	if wet and b.pumpkin:
		prop_node(b.plant, PUMPKIN, Vector3(-0.19,0,-0.12), Vector3(0.52,0.31,0.43), 0.21)
		prop_node(b.plant, PUMPKIN, Vector3(0.19,0,0.18), Vector3(0.40,0.26,0.35), -0.55)
	else:
		var plant_model := CARROT if wet else SPROUT
		var dims := Vector3(0.25,0.37,0.25) if wet else Vector3(0.17,0.16,0.16)
		for row in [-1, 0, 1]:
			prop_node(b.plant, plant_model, Vector3(row*0.25,-0.02,row*0.12), dims, row*0.7)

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
	subtitle.text="Propriedade  ·  Vila 3D 0.8.1" if village_active else "Propriedade  ·  Protótipo 3D 0.7"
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

func animal_has_painted_coat(animal: Node3D) -> bool:
	var skins: Array[Node] = animal.model.find_children("*", "MeshInstance3D", true, false)
	if skins.size() != 1:
		return false
	var coat := skins[0] as MeshInstance3D
	return coat.skin != null and coat.mesh.get_surface_count() == 1 and not coat.mesh.surface_get_arrays(0)[Mesh.ARRAY_COLOR].is_empty()

func smoke_test() -> void:
	await get_tree().physics_frame
	var failures:=0
	var checks:=[
		["casa principal no lote original", is_instance_valid(find_child("AuthoredCottage", true, false))
			and (village_active or is_instance_valid(find_child("SculptedCottage", true, false)))],
		["superfícies do terreno preservadas",terrain_mesh.mesh.get_surface_count() >= 4],
		["textura contínua de terreno", terrain_mesh.mesh.surface_get_material(0).albedo_texture.get_width() == 1536],
		["vegetação 3D instanciada", imported_nature.get_child_count() >= 8
			and imported_nature.get_children().all(func(n): return n.multimesh.instance_count > 0)],
		["grama em malha", is_instance_valid(find_child("grass" if village_active else "MeadowBlades", true, false))],
		["casa em grupos de materiais", find_child("AuthoredCottage", true, false).get_child_count() >= 1
			and (village_active or find_child("SculptedCottage", true, false).get_child_count() >= 20)],
		["material de água", water_material.shader == VillageScenery.WATER if village_active
			else water_material.get_shader_parameter("water_pixels") is Texture2D],
		["três clipes com oito pivôs", farmer_motion.get_animation_list().size() == 3
			and farmer_motion.get_animation("walk").get_track_count() == 8],
		["modelo 3D com joelhos e cotovelos",is_instance_valid(avatar.find_child("Knee_L",true,false)) and is_instance_valid(avatar.find_child("Elbow_R",true,false))],
		["30 canteiros",beds.size()==30],
		["cercado modular e entrada livre",is_instance_valid(find_child("VillageShelter" if village_active else "CurvedThatchShelter",true,false))
			and not can_walk(Vector3(32.5,0,PADDOCK.end.y)) and can_walk(Vector3(35.5,0,PADDOCK.end.y))],
		["dois animais com clipes", paddock_animals.size() == 2 and paddock_animals.all(
			func(animal): return animal.animation.has_animation("Walk") and animal.animation.has_animation("Eating")
		)],
		["pelagem pintada acompanha o esqueleto", paddock_animals.all(animal_has_painted_coat)],
		["nascimento livre",can_walk(SPAWN)],
		["casa bloqueada",not can_walk(HOUSE)],
		["lago bloqueado",not can_walk(Vector3(POND.x,0,POND.y))],
		["porteira fechada",not can_walk(Vector3(16.5,0,16.5))],
	]
	if "--require-village" in OS.get_cmdline_user_args():
		checks.append(["catálogo local da vila ativado", village_active])
	if village_active:
		checks.append(["cenário usa exclusivamente os dois novos pacotes", village_provenance_ok()])
		checks.append(["trilha dá acesso ao mercado da vila", can_walk(Vector3(35.75,0,20.55))
			and not can_walk(Vector3(34.9,0,23.1))])
		checks.append(["pasto com relevo e fundação nivelada", ground_height(Vector2(13,27)) > 0.25
			and absf(ground_height(Vector2(HOUSE.x,HOUSE.z)) + 0.035) < 0.01])
		player.position = Vector3(13,0,27)
		move_player(Vector2.ZERO, 0.1)
		checks.append(["personagem acompanha a altura do chão", is_equal_approx(player.position.y, foot_height(player.position))])
	player.position=Vector3(16.5,0,17.4)
	interact()
	checks.append(["porteira abre",gate_open and can_walk(Vector3(16.5,0,16.5))])
	player.position=resources[0].node.position+Vector3(0,0,0.2)
	interact()
	checks.append(["recurso coletado",wood==1 and not resources[0].active])
	var stone_resource := resources[4]
	player.position = stone_resource.node.position + Vector3(0, 0, 0.2)
	interact()
	checks.append(["pedra 3D coletada e removida", stone == 1 and not stone_resource.active and not stone_resource.node.visible])
	player.position=beds[0].node.position
	interact()
	interact()
	checks.append(["cultivo maduro usa cenouras 3D", beds[0].state == 2
		and beds[0].plant.get_children().filter(func(n): return n.mesh == nature_library.mesh_for(CARROT)).size() == 3])
	interact()
	checks.append(["ciclo cultivo",harvest==1 and beds[0].state==0
		and beds[0].furrows[0].mesh == nature_library.mesh_for(DRY_SOIL)])
	var pumpkin_bed: Dictionary = beds[4]
	player.position = pumpkin_bed.node.position
	interact()
	interact()
	checks.append(["abóboras decoram o canteiro regado", pumpkin_bed.state == 2
		and pumpkin_bed.furrows[0].mesh == nature_library.mesh_for(WET_SOIL)
		and pumpkin_bed.plant.get_child(0).mesh == nature_library.mesh_for(PUMPKIN)])
	var cow := paddock_animals[0]
	var original_position := cow.position
	cow.wait_time = 0.0
	cow._physics_process(0.25)
	checks.append(["vaca caminha dentro do cercado", cow.position.distance_to(original_position) > 0.1
		and PADDOCK.has_point(Vector2(cow.position.x, cow.position.z)) and cow.animation.current_animation == &"Walk"
		and is_equal_approx(cow.position.y, foot_height(cow.position))])
	player.position = cow.position + Vector3(0, 0, 0.1)
	interact()
	checks.append(["carinho faz a vaca parar", cow.wait_time > 0.0 and cow.animation.current_animation == &"Idle"])
	player.position = SPAWN
	move_player(Vector2.RIGHT, 0.1)
	checks.append(["movimento",player.position.x>SPAWN.x and farmer_motion.current_animation == &"walk"])
	var knee := avatar.find_child("Knee_L", true, false) as Node3D
	farmer_motion.stop()
	farmer_motion.play("walk")
	farmer_motion.seek(0.17, true)
	var angle_a := knee.rotation.x
	farmer_motion.seek(0.40, true)
	checks.append(["caminhada anima o joelho original", absf(knee.rotation.x - angle_a) > 0.05])
	for check in checks:
		print(("PASS " if check[1] else "FAIL ")+check[0])
		if not check[1]: failures+=1
	get_tree().quit(failures)

func village_provenance_ok() -> bool:
	if terrain_mesh.mesh.surface_get_material(0).albedo_texture != village.ground:
		return false
	for asset: PackedScene in nature_library.meshes:
		var path := asset.resource_path
		if not path.begins_with(VillageScenery.ROOT) and not path.begins_with("res://packs/handpainted/"):
			return false
	var approved_meshes := nature_library.meshes.values()
	for node in find_children("*", "MeshInstance3D", true, false):
		if node in [terrain_mesh, pond_mesh] or player.is_ancestor_of(node):
			continue
		if paddock_animals.any(func(animal): return animal.is_ancestor_of(node)):
			continue
		if node.mesh not in approved_meshes:
			return false
	return imported_nature.get_children().all(func(node): return node.multimesh.mesh in approved_meshes)


func export_scene() -> void:
	# Offline geometry inspection; the game itself uses the live Godot renderer.
	if "--preview-crops" in OS.get_cmdline_user_args():
		for i in beds.size():
			var bed: Dictionary = beds[i]
			bed.state = 2 if i % 7 != 3 else 1
			refresh_bed_visual(bed)
	var preview_water: StandardMaterial3D
	if village_active:
		preview_water = village.lake_preview_material()
	else:
		preview_water = texture_material("water",Color("#b5d7c4"),Vector3(3,2,1))
	preview_water.cull_mode = BaseMaterial3D.CULL_DISABLED
	pond_mesh.material_override = preview_water
	var doc := GLTFDocument.new()
	var state := GLTFState.new()
	var err := doc.append_from_scene(self,state)
	if err==OK:
		err=doc.write_to_filesystem(state,"/tmp/after-rain-village.glb" if village_active else "/tmp/after-rain3d.glb")
	print("GLTF export: ",err)
	get_tree().quit(err)
