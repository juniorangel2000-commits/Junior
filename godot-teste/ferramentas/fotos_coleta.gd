extends SceneTree
## Fotos da coleta nos cenários do vale. Precisa de tela (xvfb-run no Linux).
## godot --path godot-teste --rendering-driver opengl3 --resolution 1600x900 --script res://ferramentas/fotos_coleta.gd -- <pasta> --sem-save
var out_dir:="user://fotos-coleta"

func _initialize() -> void:
	_run.call_deferred()

func _frames(n: int) -> void:
	for i in n:
		await process_frame

func _shot(name: String) -> void:
	await RenderingServer.frame_post_draw
	root.get_viewport().get_texture().get_image().save_png(out_dir.path_join(name+".png"))
	print("FOTO ",name)

func _go(farm_node,area: String,local: Vector2) -> void:
	var player: CharacterBody2D=farm_node.get("player")
	var vale: Node2D=farm_node.get("vale")
	player.global_position=vale.layout()[area].position+local
	vale.call("ensure_loaded",player.global_position)
	await _frames(50)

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
	var day:=30
	while bool(core.call("rain_for_day",day)):
		day+=1
	sim.call("restore_clock",day,600.0)
	farm_node.call("_day_changed",day,false)
	var res=farm_node.get("resources")
	var farm=farm_node.farm
	farm.transact({},{"sickle":1})
	var mui=farm_node.get("missions_ui")
	if mui.call("is_open"):
		mui.call("toggle")
	# Costa: conchas e areia na beira do mar.
	await _go(farm_node,"coast",Vector2(540,1810))
	await _shot("1-costa-conchas")
	res.today=day
	print(res.hit("coast:shell-1","hand"))
	farm_node.set("message",res.hit("coast:shell-1","hand"))
	farm_node.call("_refresh")
	await _frames(5)
	await _shot("2-costa-recolhida")
	# Pomar no Verão: peras maduras.
	await _go(farm_node,"orchard",Vector2(1092,1240))
	await _shot("3-pomar-peras")
	# Campos: capim alto balançando e o ipê.
	await _go(farm_node,"openFields",Vector2(600,1000))
	await _shot("4-campos-capim")
	var cut:=0
	for id in res.areas["openFields"]:
		var e: Dictionary=res.entries[id]
		if e["kind"]=="meadow" and e["position"].distance_to(farm_node.get("player").global_position)<120.0 and cut<30:
			print("corte ",id," ",res.hit(id,"sickle")," ",e["sprite"].visible," ",e["sprite"].global_position," ",e["sprite"].is_inside_tree()," pl ",farm_node.get("player").global_position," cam ",farm_node.get("player").get_viewport().get_camera_2d().zoom)
			cut+=1
	farm_node.set("message","Capim cortado. Leve ao silo para secar.")
	farm_node.call("_refresh")
	await _frames(5)
	await _shot("5-campos-cortado")
	# Animais soltos do dia nos Campos e a corda.
	var wild=farm_node.get("wild")
	var player: CharacterBody2D=farm_node.get("player")
	var pick:=""
	for id in wild.animals:
		if wild.animals[id]["area"]=="openFields":
			pick=id
			break
	if pick!="":
		var spot: Vector2=wild.animals[pick]["sprite"].global_position
		player.global_position=spot+Vector2(-70,20)
		await _frames(40)
		await _shot("6-campos-animal-solto")
		farm.transact({},{"cord":1})
		farm_node.set("message",wild.interact(pick))
		farm_node.call("_refresh")
		for i in 40:
			player.global_position+=Vector2(-2.5,0.6)
			await process_frame
		await _frames(10)
		await _shot("7-corda")
	print("FOTOS_COLETA_OK")
	quit()
