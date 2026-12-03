extends SceneTree
## Fotos da colmeia no ipê (com enxame) e das árvores plantadas em cada estágio.
## godot --path godot-teste --rendering-driver opengl3 --resolution 1600x900 --script res://ferramentas/fotos_colmeia_arvores.gd -- <pasta> --sem-save
var out_dir:="user://fotos-colmeia-arvores"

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
	var core: Object=sim.get("_core")
	var day:=30
	while bool(core.call("rain_for_day",day)):
		day+=1
	sim.call("restore_clock",day,600.0)
	farm_node.call("_day_changed",day,false)
	var farm=farm_node.farm
	var mui=farm_node.get("missions_ui")
	if mui.call("is_open"):
		mui.call("toggle")
	var player: CharacterBody2D=farm_node.get("player")
	var vale: Node2D=farm_node.get("vale")
	var start: Vector2=player.global_position
	# Árvores plantadas há 0, 1, 3 e 7 dias, ao lado do jogador.
	var trees=farm_node.get("trees")
	var now: float=float(day-1)*1440.0+600.0
	var tile:=Vector2i(floori(start.x/32.0),floori(start.y/32.0))
	var ages:=[0.0,1.0,3.0,7.5]
	var n:=0
	for dx in [2,5,8,11]:
		trees.state()["seq"]=int(trees.state()["seq"])+1
		trees.state()["list"].append({"id":"growth-%d" % int(trees.state()["seq"]),"x":tile.x+dx-6,"y":tile.y+3,"species":"pine" if n==1 else "oak","planted":now-ages[n]*1440.0,"phase":"growing","hits":0})
		n+=1
	trees.now=now
	trees.refresh()
	player.global_position=start+Vector2(0,40)
	await _frames(40)
	await _shot("1-arvores-crescendo")
	# Colmeia junto ao ipê-0 dos Campos, com enxame.
	var fields: Vector2=vale.layout()["openFields"].position
	var ipe: Dictionary=load("res://scripts/recursos_mundo.gd").data()["ipes"][1]
	player.global_position=fields+Vector2(float(ipe["x"])-30,float(ipe["y"])+60)
	vale.call("ensure_loaded",player.global_position)
	await _frames(30)
	var hives=farm_node.get("hives")
	farm.transact({},{"emptyHive":1})
	hives.today=day-20
	print(hives.place(fields+Vector2(float(ipe["x"])+34,float(ipe["y"])+16)))
	hives.new_day(day)
	farm_node.set("message",hives.hint(hives.state()["traps"][0]))
	farm_node.call("_refresh")
	await _frames(40)
	await _shot("2-colmeia-enxame")
	print("FOTOS_COLMEIA_OK")
	quit()
