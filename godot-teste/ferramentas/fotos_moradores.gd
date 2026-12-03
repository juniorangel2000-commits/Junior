extends SceneTree
## Fotos dos moradores da Vila (conferência). Precisa de tela (xvfb-run no Linux).
## godot --path godot-teste --rendering-driver opengl3 --resolution 1600x900 --script res://ferramentas/fotos_moradores.gd -- <pasta> --sem-save
var out_dir:="user://fotos-moradores"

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
	var vale: Node2D=farm_node.get("vale")
	var people: Node2D=farm_node.get("people")
	var data: Dictionary=people.get("data")
	sim.call("restore_clock",day,600.0)
	var rosa: Array=data["npcs"]["rosa"]["pos"]
	player.global_position=Vector2(rosa[0]+50,rosa[1]+30)
	vale.call("ensure_loaded",player.global_position)
	await _frames(60)
	await _shot("1-vila-manha")
	# Conversa com a Rosa, presente e história.
	farm_node.farm.transact({},{"turnip":20,"sunflower":2})
	people.call("open_talk","rosa")
	await _shot("2-conversa-rosa")
	people.call("_gift_menu","rosa")
	await _shot("3-presente")
	people.call("_give","rosa","sunflower")
	await _shot("4-presente-entregue")
	people.call("close_talk")
	# Loja da Rosa: vender nabos (2 excelentes) e comprar sementes.
	farm_node.farm.quality_gain("turnip",2,2)
	people.call("open_talk","rosa")
	people.call("_open_shop","rosa","sell")
	people.call("_trade","rosa","turnip",5)
	await _shot("6-loja-vender")
	people.call("_open_shop","rosa","buy")
	people.call("_trade","rosa","carrotSeeds",3)
	await _shot("7-loja-comprar")
	people.call("close_talk")
	# Serviços: Bento (fundição e melhoria de ferramenta) e Helena (pousada e receitas).
	farm_node.farm.coins=600
	farm_node.farm.transact({},{"ironShard":9,"ironIngot":4,"wood":4,"scrap":6})
	var bento: Array=data["npcs"]["bento"]["pos"]
	player.global_position=Vector2(bento[0]+40,bento[1]+40)
	vale.call("ensure_loaded",player.global_position)
	await _frames(30)
	people.call("open_talk","bento")
	people.call("_open_services","bento")
	await _shot("8-servicos-bento")
	people.call("_service","bento","smelt:iron")
	await _shot("9-bento-encomenda")
	people.call("close_talk")
	people.call("open_talk","helena")
	people.call("_open_services","helena")
	await _shot("10-servicos-helena")
	people.call("close_talk")
	people.call("open_talk","icaro")
	people.call("_service","icaro","scrap-sort")
	await _shot("11-icaro-sucata")
	people.call("close_talk")
	# Almoço: moradores na praça.
	sim.call("restore_clock",day,12*60+45)
	player.global_position=Vector2(3072+46.5*32,40.5*32)
	await _frames(200)
	await _shot("5-praca-almoco")
	print("FOTOS_MORADORES_OK")
	quit()
