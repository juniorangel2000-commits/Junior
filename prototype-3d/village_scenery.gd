extends RefCounted
## Monta a propriedade com o catálogo local licenciado e os canteiros pintados.

const ROOT := "res://packs/fantastic-local/"
const MODELS := [
	"house", "foundation", "door", "window", "chimney", "shelter", "market",
	"outpost", "well", "fence", "gate", "bench", "barrel", "lantern", "streetlamp",
	"planter", "hay", "dock", "tree", "tree-edge", "grass", "leaves", "stone",
	"pebble", "firewood",
]
const WATER := preload("res://village_water.gdshader")
const MARKET_AREA := Rect2(33.2, 19.7, 9.3, 6.0)

var models: Dictionary = {}
var ground: Texture2D


func load_assets() -> bool:
	if not ResourceLoader.exists(ROOT + "ground.jpg", "Texture2D"):
		return false
	var loaded := {}
	for id: String in MODELS:
		var path := ROOT + id + ".glb"
		if not ResourceLoader.exists(path, "PackedScene"):
			push_warning("Catálogo local da vila incompleto: " + path)
			return false
		var scene := load(path) as PackedScene
		if scene == null:
			push_warning("Não foi possível abrir a peça da vila: " + path)
			return false
		loaded[id] = scene
	ground = load(ROOT + "ground.jpg") as Texture2D
	models = loaded
	return true


func asset(id: String) -> PackedScene:
	return models[id]


func lake_preview_material() -> StandardMaterial3D:
	const SIZE := 192
	var texture := Image.create_empty(SIZE, SIZE, false, Image.FORMAT_RGB8)
	for y in range(SIZE):
		for x in range(SIZE):
			var p := Vector2(x, y) / float(SIZE - 1) - Vector2.ONE * 0.5
			var shallow := smoothstep(0.28, 0.52, p.length())
			var wave := sin(p.x * 78.0 + sin(p.y * 14.0) * 2.2)
			var ripple := sin(p.y * 111.0 + p.x * 18.0)
			var gleam := smoothstep(1.48, 1.94, wave + ripple)
			var color := Color("#39787c").lerp(Color("#80ad8b"), shallow)
			texture.set_pixel(x, y, color.lightened(gleam * 0.20))
	texture.generate_mipmaps()
	var material := StandardMaterial3D.new()
	material.albedo_texture = ImageTexture.create_from_image(texture)
	material.roughness = 0.68
	return material


func house(world: Node3D, parent: Node3D) -> void:
	world.prop_node(parent, asset("foundation"), Vector3.ZERO, Vector3(5.68, 0.48, 4.75))
	world.prop_node(parent, asset("house"), Vector3(0, 0.41, 0), Vector3(6.38, 5.28, 5.24))
	world.prop_node(parent, asset("door"), Vector3(0, 0.40, 2.41), Vector3(1.22, 1.85, 0.46))
	for side in [-1, 1]:
		world.prop_node(parent, asset("window"), Vector3(side * 1.56, 1.15, 2.34), Vector3(0.98, 1.11, 0.36))
		world.prop_node(parent, asset("planter"), Vector3(side * 1.63, 0, 2.72), Vector3(0.61, 0.48, 0.52), side * 0.25)
	world.prop_node(parent, asset("chimney"), Vector3(1.44, 3.12, -0.89), Vector3(0.72, 2.91, 0.76))


func well(world: Node3D, parent: Node3D) -> void:
	world.prop_node(parent, asset("well"), Vector3.ZERO, Vector3(1.78, 2.48, 2.08), PI / 2)
	world.static_prop(asset("bench"), Vector3(30.0, 0, 14.9), Vector3(1.54, 0.56, 0.52), -0.32)
	world.obstacle(Rect2(29.24, 14.56, 1.52, 0.68))
	world.static_prop(asset("barrel"), Vector3(28.08, 0, 17.15), Vector3(0.44, 0.58, 0.46), 0.35)


func shelter(world: Node3D, parent: Node3D) -> void:
	var canopy: MeshInstance3D = world.prop_node(parent, asset("shelter"), Vector3.ZERO, Vector3(3.46, 2.68, 2.36))
	canopy.name = "VillageShelter"
	world.prop_node(parent, asset("hay"), Vector3(-0.88, 0, -0.55), Vector3(0.68, 0.40, 0.54), 0.28)
	world.prop_node(parent, asset("barrel"), Vector3(1.06, 0, 0.55), Vector3(0.53, 0.68, 0.53))
	world.prop_node(parent, asset("lantern"), Vector3(1.26, 1.28, 0.98), Vector3(0.32, 0.47, 0.31))


func village_corner(world: Node3D) -> void:
	world.static_prop(asset("outpost"), Vector3(39.8, 0, 21.6), Vector3(4.10, 4.63, 3.90), -0.17)
	world.obstacle(Rect2(37.88, 19.96, 3.84, 3.42))
	world.static_prop(asset("market"), Vector3(34.9, 0, 23.1), Vector3(2.34, 2.31, 2.0), 0.25)
	world.obstacle(Rect2(33.92, 22.55, 1.93, 1.35))
	world.static_prop(asset("hay"), Vector3(36.29, 0, 23.9), Vector3(0.62, 0.40, 0.51), -0.41)
	for p in [Vector3(20.5, 0, 18.0), Vector3(30.8, 0, 19.85), Vector3(37.1, 0, 22.05)]:
		world.static_prop(asset("streetlamp"), p, Vector3(0.56, 2.28, 0.96), PI/2)
		world.obstacle(Rect2(p.x-0.17, p.z-0.17, 0.34, 0.34))
	for p in [Vector3(33.75, 0, 23.8), Vector3(37.7, 0, 23.5), Vector3(41.15, 0, 23.41)]:
		world.static_prop(asset("planter"), p, Vector3(0.59, 0.46, 0.58), p.x)


func lake_edge(world: Node3D, center: Vector2) -> void:
	var radius := Vector2(sqrt(33.0), sqrt(15.0))
	for i in range(42):
		var angle := TAU * i / 42.0
		var ellipse := Vector2(cos(angle), sin(angle)) * radius
		var distance := 1.09 + 0.055 * sin(angle * 5.0)
		var edge := center + ellipse * distance
		var p := Vector3(edge.x, -0.02, edge.y)
		if i % 4 == 0:
			world.static_prop(asset("stone"), p, Vector3(0.67, 0.28, 0.53), angle)
		else:
			world.nature_library.add_static(asset("leaves" if i % 5 == 0 else "grass"), world.rooted(p), 0.26 + 0.035 * (i % 6), angle)
	world.static_prop(asset("dock"), Vector3(33.32, -0.13, 27.65), Vector3(1.13, 0.23, 1.28), -0.70)


func vegetation(world: Node3D) -> void:
	var rng := RandomNumberGenerator.new()
	rng.seed = 47838
	var protected := [
		Rect2(11.45, 9.45, 8.2, 8.65),
		Rect2(20.95, 9.55, 7.0, 7.6),
		world.PADDOCK.grow(0.55),
		MARKET_AREA,
	]
	var woods := [
		Rect2(7.75, 6.0, 3.40, 10.5), Rect2(12.7, 5.8, 27.7, 2.60),
		Rect2(40.8, 7.2, 2.45, 11.6), Rect2(40.8, 25.2, 2.45, 10.2),
		Rect2(8.0, 33.55, 13.4, 3.6), Rect2(26.4, 34.8, 15.9, 2.2),
	]
	for area: Rect2 in woods:
		for i in range(10):
			var point := area.position + Vector2(rng.randf(), rng.randf()) * area.size
			if world.trail_distance(point) < 1.62 or world.pond_distance(point) < 0.30:
				continue
			var p := Vector3(point.x, 0, point.y)
			# Recuo entre troncos evita árvores sobrepostas.
			if not world.can_walk(p):
				continue
			world.tree(p, i % 3 != 0, rng.randf_range(0.70, 1.08))
	for p in [Vector3(10.1,0,22.6), Vector3(14.2,0,25.4), Vector3(17.6,0,30.5),
			Vector3(30.6,0,11.8), Vector3(27.9,0,9.1), Vector3(42.9,0,20.8)]:
		if world.can_walk(p):
			world.tree(p, false, rng.randf_range(0.72, 0.92))

	for i in range(870):
		var point := Vector2(rng.randf_range(7.65,43.65), rng.randf_range(5.55,37.55))
		if world.trail_distance(point) < 1.22 or world.pond_distance(point) < 0.17:
			continue
		if protected.any(func(area): return area.has_point(point)):
			continue
		var p := Vector3(point.x, -0.025, point.y)
		if i % 9 == 0:
			world.nature_library.add_static(asset("leaves"), world.rooted(p), rng.randf_range(0.16,0.32), rng.randf()*TAU)
		else:
			world.nature_library.add_static(asset("grass"), world.rooted(p), rng.randf_range(0.12,0.31), rng.randf()*TAU)
	for i in range(3):
		world.static_prop(asset("pebble"), Vector3(24.5+sin(i*0.6)*0.15,0,16.15+i*0.57), Vector3(0.61,0.08,0.43), i*0.25)
