extends SceneTree
## Fotos do cavalo dos Campos: cesta, cavalo comendo, nome, estábulo e montaria.
## godot --path godot-teste --rendering-driver opengl3 --resolution 1600x900 --script res://ferramentas/fotos_cavalo.gd -- <pasta> --sem-save
var out_dir:="user://fotos-cavalo"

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
	var hc=farm_node.get("horse_ctl")
	var start: Vector2=player.global_position
	# Campos: cesta no chão e o cavalo vindo comer (quinto dia de confiança: tolera você perto).
	var fields: Vector2=vale.layout()["openFields"].position
	player.global_position=fields+hc.home+Vector2(-150,40)
	vale.call("ensure_loaded",player.global_position)
	await _frames(40)
	hc.state()["trust"]=4
	hc.state()["last_fed"]=day-1
	farm.transact({},{"harvestBasket":2})
	farm_node.set("message",hc.place_basket(player.global_position+Vector2(70,-10)))
	farm_node.call("_refresh")
	await _frames(70)
	await _shot("1-cesta-cavalo")
	# Domado: o cavalo pede um nome.
	hc.state()["trust"]=7
	hc.state()["tamed"]=true
	hc.state()["basket"]={}
	await _frames(5)
	player.global_position=hc.horse.global_position+Vector2(-60,10)
	await _frames(20)
	hc.interact(hc.horse.global_position+Vector2(0,-20))
	hc.get("_name_edit").text="Trovão"
	await _frames(5)
	await _shot("2-nome")
	hc.call("_confirm_name")
	# Estábulo na propriedade e montaria.
	player.global_position=start
	vale.call("ensure_loaded",player.global_position)
	await _frames(20)
	var hb=farm_node.get("husbandry")
	var placed:=Vector2i(-1,-1)
	for r in range(2,9):
		for dy in range(-r,r+1):
			for dx in range(-r,r+1):
				var t: Vector2i=hb.tile_at(start)+Vector2i(dx,dy)
				if placed.x<0 and hb.can_place(t,"stable"):
					placed=t
	print("estabulo ",placed)
	if placed.x>=0:
		farm.livestock.add_site(placed,"stable")
		hb.call("_spawn_site",placed)
		farm.livestock.admit(placed,"horse")
		hb.call("_spawn_animal",placed,farm.livestock.sites[placed]["animals"][-1])
		farm.recruited.append("field-horse-1")
		await _frames(30)
		var hs: Sprite2D=hc.call("_stable_horse")
		player.global_position=hs.global_position+Vector2(-40,30)
		await _frames(30)
		await _shot("3-estabulo")
		farm_node.set("message",hc.toggle_ride())
		farm_node.call("_refresh")
		for i in 25:
			player.global_position+=Vector2(-2.0,1.4)
			await process_frame
		await _frames(4)
		await _shot("4-montado")
		for i in 24:
			player.global_position+=Vector2(2.2,0.4)
			await process_frame
		await _shot("5-montado-direita")
	print("FOTOS_CAVALO_OK")
	quit()
