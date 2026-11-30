extends SceneTree
## Fotos do Diário do primeiro colono (conferência). Precisa de tela (no Linux: xvfb-run).
## godot --path godot-teste --rendering-driver opengl3 --resolution 1600x900 --script res://ferramentas/fotos_diario.gd -- <pasta> --sem-save
var out_dir:="user://fotos-diario"

func _initialize() -> void:
	_run.call_deferred()

func _frames(n: int) -> void:
	for i in n:
		await process_frame

func _shot(name: String) -> void:
	await _frames(15)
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
	sim.call("restore_clock",day,1020.0)
	var player: CharacterBody2D=farm_node.get("player")
	var diary: Node2D=farm_node.get("diary")
	# Página I, na porta de casa, brilhando no chão.
	player.global_position=Vector2(790,600)
	await _frames(20)
	await _shot("1-pagina-na-porta")
	# Pega com E (mesmo caminho do jogo) e o diário abre na página.
	farm_node.call("_act",Vector2(826,576),false,"hand")
	await _shot("2-diario-pagina-1")
	# Diário com quatro páginas, aberto na VI (ponte norte).
	diary.close()
	diary.call("flag","well")
	diary.call("flag","harvest")
	diary.farm.diary["pages"]=[0,1,2,3]
	diary.call("refresh_markers")
	player.global_position=Vector2(1250,640)
	await _frames(20)
	await _shot("3-pagina-ponte-norte")
	farm_node.call("_act",Vector2(1286,612),false,"hand")
	await _shot("4-diario-pagina-6")
	# Última página: só em dia de chuva, na margem perto da ponte sul.
	diary.close()
	var rain_day:=day+1
	while not bool(core.call("rain_for_day",rain_day)):
		rain_day+=1
	sim.call("restore_clock",rain_day,660.0)
	player.global_position=Vector2(1130,1720)
	await _frames(40)
	await _shot("5-pagina-na-chuva")
	farm_node.call("_act",Vector2(1170,1702),false,"hand")
	await _shot("6-diario-ultima-pagina")
	print("FOTOS_DIARIO_OK")
	quit()
