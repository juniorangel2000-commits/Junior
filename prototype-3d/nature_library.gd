extends RefCounted
## Reaproveita uma malha por modelo. Objetos coletáveis recebem instâncias próprias.

const OAKS := [
	preload("res://nature/CommonTree_1.gltf"),
	preload("res://nature/CommonTree_3.gltf"),
]
const PINES := [
	preload("res://nature/Pine_2.gltf"),
	preload("res://nature/Pine_5.gltf"),
]
const ROCKS := [
	preload("res://nature/Rock_Medium_1.gltf"),
	preload("res://nature/Rock_Medium_2.gltf"),
]
const PEBBLE := preload("res://nature/Pebble_Round_2.gltf")
const BUSH := preload("res://nature/Bush_Common_Flowers.gltf")
const FERN := preload("res://nature/Fern_1.gltf")
const FLOWERS := preload("res://nature/Flower_3_Group.gltf")
const GRASS := preload("res://nature/Grass_Common_Short.gltf")

var meshes: Dictionary = {}
var batches: Dictionary = {}


func mesh_for(model: PackedScene) -> Mesh:
	if not meshes.has(model):
		var scene := model.instantiate()
		# Cada arquivo selecionado contém uma única malha na origem.
		var instance := scene.find_children("*", "MeshInstance3D", true, false)[0] as MeshInstance3D
		meshes[model] = instance.mesh
		scene.free()
	return meshes[model]


func placement(mesh: Mesh, position: Vector3, height: float, angle: float) -> Transform3D:
	var bounds := mesh.get_aabb()
	var scale_factor := height / bounds.size.y
	var basis := Basis(Vector3.UP, angle).scaled(Vector3.ONE * scale_factor)
	return Transform3D(basis, position - Vector3.UP * bounds.position.y * scale_factor)


func add_static(model: PackedScene, position: Vector3, height: float, angle: float) -> void:
	add_static_transform(model, placement(mesh_for(model), position, height, angle))


func add_static_transform(model: PackedScene, pose: Transform3D) -> void:
	if not batches.has(model):
		batches[model] = [] as Array[Transform3D]
	batches[model].append(pose)


func add_resource(parent: Node3D, model: PackedScene, height: float, angle: float) -> void:
	var instance := MeshInstance3D.new()
	instance.mesh = mesh_for(model)
	instance.transform = placement(instance.mesh, Vector3.ZERO, height, angle)
	parent.add_child(instance)


func build(parent: Node3D, for_export: bool) -> void:
	for model: PackedScene in batches:
		var transforms: Array[Transform3D] = batches[model]
		var mesh := mesh_for(model)
		var name_prefix := model.resource_path.get_file().get_basename()
		var ground_cover := model in [GRASS, FLOWERS, FERN] or name_prefix in ["grass", "leaves"]
		if for_export:
			# O renderizador headless não devolve os transforms do MultiMesh ao exportador.
			for i in transforms.size():
				var node := MeshInstance3D.new()
				node.name = "%s_%d" % [name_prefix, i]
				node.mesh = mesh
				node.transform = transforms[i]
				parent.add_child(node)
			continue
		var group := MultiMesh.new()
		group.transform_format = MultiMesh.TRANSFORM_3D
		group.mesh = mesh
		group.instance_count = transforms.size()
		for i in transforms.size():
			group.set_instance_transform(i, transforms[i])
		var instance := MultiMeshInstance3D.new()
		instance.name = name_prefix
		instance.multimesh = group
		if ground_cover:
			instance.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		parent.add_child(instance)
	batches.clear()
