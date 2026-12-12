extends SceneTree
## Fotos da Mina Antiga: boca da mina no Platô, sala de entrada, galerias rasas e fundas (com e sem
## lanterna) e um veio sendo escavado.
## godot --path godot-teste --rendering-driver opengl3 --resolution 1600x900 --script res://ferramentas/fotos_mina.gd -- <pasta> --sem-save
var out_dir:="user://fotos-mina"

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
	var mine=farm_node.get("mine")
	var Geo=load("res://scripts/mina_geologia.gd")
	farm.stock["pickaxe"]=1
	farm.tools["pickaxe"]={"tier":2,"durability":200,"work":0.0}
	# 1. Boca da mina no Platô.
	var approach: Vector2=mine.highland_approach(vale.layout())
	player.global_position=approach+Vector2(0,60)
	vale.call("ensure_loaded",player.global_position)
	await _frames(40)
	await _shot("1-entrada-plato")
	# 2. Sala de entrada.
	farm_node.call("_enter_mine")
	await _frames(30)
	await _shot("2-sala-de-entrada")
	# 3. Galerias rasas, logo depois do túnel norte.
	mine.enter_mining(day)
	await _frames(30)
	for i in 3:
		player.global_position=mine.ORIGIN+Geo.MINING_ENTRY+Vector2(0,-200)
		await _frames(10)
	await _frames(20)
	await _shot("3-galerias-rasas")
	# 4. Um veio de ferro sendo escavado (rachaduras de 2 golpes).
	var mstate: Dictionary=mine.state()
	var best:=Vector2.ZERO
	for y in range(160,170):
		for x in range(60,100):
			if best==Vector2.ZERO and Geo.block_node(mstate,x,y).get("mineral","")=="iron" and Geo.wall_mask(mstate,x,y)!=15:
				for d in [Vector2(0,1),Vector2(1,0),Vector2(-1,0),Vector2(0,-1)]:
					var p: Vector2=Vector2(x,y)*32.0+Vector2(16,16)+d*36.0
					if best==Vector2.ZERO and Geo.fits(mstate,p.x,p.y) and Geo.target_visible(mstate,p,Vector2i(x,y)):
						best=p
						player.global_position=mine.ORIGIN+p
						var node: Dictionary=Geo.block_node(mstate,x,y)
						print(mine.strike(node))
						print(mine.strike(node))
	await _frames(30)
	await _shot("4-veio-de-ferro")
	# 5. Galerias profundas sem lanterna e 6. com lanterna.
	var deep:=Vector2(90*32+16,44*32+16)
	player.global_position=mine.ORIGIN+deep
	farm.stock.erase("lantern")
	await _frames(40)
	await _shot("5-galerias-fundas-sem-lanterna")
	farm.stock["lantern"]=1
	await _frames(30)
	await _shot("6-galerias-fundas-com-lanterna")
	print("FOTOS_MINA_OK")
	quit()
