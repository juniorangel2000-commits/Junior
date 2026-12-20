extends AnimationPlayer
## Clips do KayKit adaptados aos oito pivôs da fazendeira original.

const CURVES := preload("res://character/farm_motion_curves.gd")


func setup(model: Node3D) -> void:
	root_node = get_path_to(model)
	var library := AnimationLibrary.new()
	var clips: Dictionary = CURVES.CLIPS
	for label: String in clips:
		var source: Dictionary = clips[label]
		var curves: Dictionary = source.tracks
		var clip := Animation.new()
		clip.length = float(source.duration)
		clip.loop_mode = Animation.LOOP_LINEAR
		for joint: String in curves:
			var pivot_node := model.find_child(joint, true, false)
			assert(pivot_node is Node3D, "Pivô ausente na fazendeira: " + joint)
			var path := NodePath(str(model.get_path_to(pivot_node)) + ":rotation:x")
			var track := clip.add_track(Animation.TYPE_VALUE)
			clip.track_set_path(track, path)
			var samples: Array = curves[joint]
			for i in samples.size():
				var time := clip.length * float(i) / float(samples.size() - 1)
				clip.track_insert_key(track, time, float(samples[i]))
		library.add_animation(label, clip)
	add_animation_library("", library)
	play("idle")


func locomotion(moving: bool, running: bool) -> void:
	var clip := "run" if moving and running else "walk" if moving else "idle"
	if current_animation != clip:
		play(clip, 0.15)
