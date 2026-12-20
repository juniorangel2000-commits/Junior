extends Node3D
## Passeia entre pontos internos do cercado, sem alterar os sistemas de criação do 2D.

var label: String
var route: PackedVector3Array
var animation: AnimationPlayer
var model: Node3D
var waypoint := 1
var wait_time := 0.0
var ground_height: Callable


func setup(display_name: String, scene: PackedScene, points: PackedVector3Array, scale_factor: float, height_at: Callable) -> void:
	label = display_name
	route = points
	ground_height = height_at
	position = route[0]
	position.y = ground_height.call(position)
	var initial_heading := route[1] - route[0]
	rotation.y = atan2(initial_heading.x, initial_heading.z)
	model = scene.instantiate()
	add_child(model)
	model.scale *= scale_factor
	animation = model.find_child("AnimationPlayer", true, false) as AnimationPlayer
	for clip in [&"Idle", &"Walk", &"Eating"]:
		animation.get_animation(clip).loop_mode = Animation.LOOP_LINEAR
	pause(&"Idle", 2.0)


func pause(clip: StringName, seconds: float) -> void:
	wait_time = seconds
	if animation.current_animation != clip:
		animation.play(clip, 0.2)


func _physics_process(delta: float) -> void:
	if wait_time > 0.0:
		wait_time = maxf(wait_time - delta, 0.0)
		return
	var offset := route[waypoint] - position
	offset.y = 0.0
	if offset.length() <= 0.05:
		waypoint = (waypoint + 1) % route.size()
		pause(&"Eating" if waypoint % 2 == 0 else &"Idle", 2.8)
		return
	var direction := offset.normalized()
	rotation.y = lerp_angle(rotation.y, atan2(direction.x, direction.z), minf(1.0, delta * 5.0))
	position = position.move_toward(position + offset, delta * 0.75)
	position.y = ground_height.call(position)
	if animation.current_animation != &"Walk":
		animation.play(&"Walk", 0.2)
