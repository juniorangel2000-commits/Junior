extends SceneTree
## Fotos do painel de missões e do efeito de conquista. Precisa de tela (xvfb-run no Linux).
## godot --path godot-teste --rendering-driver opengl3 --resolution 1600x900 --script res://ferramentas/fotos_missoes.gd -- <pasta> --sem-save
var out_dir:="user://fotos-missoes"

func _initialize() -> void:
	_run.call_deferred()

func _frames(n: int) -> void:
	for i in n:
		await process_frame

func _shot(name: String) -> void:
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
	sim.call("restore_clock",2,600.0)
	await _frames(40)
	var ui=farm_node.get("missions_ui")
	await _shot("1-missoes-inicio")
	var Missions=load("res://scripts/missoes.gd")
	for e in ["plant","fill","water"]:
		Missions.mark(farm_node.farm,e)
	await _frames(40)
	await _shot("2-missoes-progresso")
	Missions.mark(farm_node.farm,"harvest")
	farm_node.call("_track_missions")
	await _frames(22)
	await _shot("3-conquista")
	await _frames(40)
	await _shot("4-proximo-capitulo")
	ui.call("_set_tab","achievements")
	await _frames(10)
	await _shot("5-conquistas")
	print("FOTOS_MISSOES_OK")
	quit()
