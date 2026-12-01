extends SceneTree
## Fotos das sombras em horários diferentes (conferência). Precisa de tela (xvfb-run no Linux).
## godot --path godot-teste --rendering-driver opengl3 --resolution 1600x900 --script res://ferramentas/fotos_sombras.gd -- <pasta> --sem-save
var out_dir:="user://fotos-sombras"

func _initialize() -> void:
	_run.call_deferred()

func _frames(n: int) -> void:
	for i in n:
		await process_frame

func _shot(name: String) -> void:
	await _frames(20)
	await RenderingServer.frame_post_draw
	root.get_viewport().get_texture().get_image().save_png(out_dir.path_join(name+".png"))
	print("FOTO ",name)

func _run() -> void:
	for a in OS.get_cmdline_user_args():
		if not a.begins_with("--"):
			out_dir=a
	DirAccess.make_dir_recursive_absolute(out_dir)
	var farm_node:=root.get_node("Fazenda")
	var sim:=root.get_node("MundoSimulacao")
	change_scene_to_file("res://cenas/propriedade.tscn")
	while not bool(farm_node.get("initialized")):
		await process_frame
	var core: Object=sim.get("_core")
	var day:=2
	while bool(core.call("rain_for_day",day)):
		day+=1
	var player: CharacterBody2D=farm_node.get("player")
	for spot in [["casa",Vector2(860,640)],["arvores",Vector2(560,1640)]]:
		player.global_position=spot[1]
		for t in [[480,"08h"],[900,"15h"],[1070,"17h50"]]:
			sim.call("restore_clock",day,float(t[0]))
			await _shot("%s-%s" % [spot[0],t[1]])
	print("FOTOS_SOMBRAS_OK")
	quit()
