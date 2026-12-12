extends Node
const Farm=preload("res://scripts/fazenda_estado.gd")
const SAVE: String="user://propriedade-v1.save"
var farm=Farm.new()
var player: CharacterBody2D
var scene: Node2D
var ground: Node2D
var crops: Node2D
const Hud=preload("res://scripts/hud.gd")
const Vale=preload("res://scripts/vale.gd")
const Diary=preload("res://scripts/diario.gd")
const People=preload("res://scripts/moradores.gd")
const Missions=preload("res://scripts/missoes.gd")
const MissionsUI=preload("res://scripts/missoes_ui.gd")
var missions
var missions_ui
var people: Node2D
var diary: Node2D
var vale: Node2D
var hud: CanvasLayer
var selected:=0
var seed_index:=0
var ids: Array=Farm.CATALOG.keys()
var message: String=""
var elapsed:=0.0
var initialized:=false
var show_stock:=false
const InventoryUI=preload("res://scripts/mochila_ui.gd")
var inventory_ui: CanvasLayer
var pending: Dictionary={}
var action_elapsed:=0.0
var action_sprite: Sprite2D
var water_frames: Array[Texture2D]=[]
const Resources=preload("res://scripts/recursos_mundo.gd")
var resources=Resources.new()
const Build=preload("res://scripts/construcao.gd")
const BuildUI=preload("res://scripts/construcao_ui.gd")
var builder=Build.new()
var build_ui: CanvasLayer
var menu_open:=false
var craft_job: Dictionary={}
var craft_time:=0.0
const Home=preload("res://scripts/casa.gd")
var home=Home.new()
var chest_ui: CanvasLayer
var chest_open:=false
var loaded_home: Variant=null
const Husbandry=preload("res://scripts/criacao.gd")
var husbandry: Node2D
const Wild=preload("res://scripts/animais_vale.gd")
var wild: Node2D
const Horse=preload("res://scripts/cavalo.gd")
var horse_ctl: Node2D
const Hives=preload("res://scripts/colmeias_ipe.gd")
var hives: Node2D
const Trees=preload("res://scripts/arvores.gd")
var trees: Node2D
const Mine=preload("res://scripts/mina.gd")
var mine: Node2D
var loaded_mine: Variant=null
var mine_target: Dictionary={}
const Fishing=preload("res://scripts/pesca.gd")
var fishing: Node2D
const MachinesUI=preload("res://scripts/maquinas.gd")
var machine_ui: CanvasLayer
const KitchenUI=preload("res://scripts/cozinha.gd")
const Nutrition=preload("res://scripts/cozinha_estado.gd")
var kitchen_ui: CanvasLayer
var last_food_update: float=0.0
const TOOL_ART={"hoe":"res://arte/ferramentas/enxada.png","hatchet":"res://arte/ferramentas/machado.png","pickaxe":"res://arte/ferramentas/picareta.png","sickle":"res://arte/itens/sickle.png"}
const SWING=[-40,-55,-35,15,75,70,45,20,0]

class SoilLayer extends Node2D:
	## Canteiros com a arte da V51 (farming-art.ts): o formato depende dos vizinhos preparados
	## (cima 1, direita 2, baixo 4, esquerda 8), a variação vem da posição e o molhado escurece.
	var farm
	var terrain: Node
	var atlas: Texture2D=preload("res://arte/cultivos/canteiros.png")
	static func _imul(a: int,b: int) -> int:
		var r:=(a*b)&0xFFFFFFFF
		return r-0x100000000 if r>=0x80000000 else r
	func _draw() -> void:
		if farm==null:
			return
		for tile in farm.plots:
			var crop: Dictionary=farm.plots[tile]
			var wet: bool=not crop.is_empty() and bool(crop["watered"])
			var mask:=0
			for k in 4:
				if farm.plots.has(tile+[Vector2i(0,-1),Vector2i(1,0),Vector2i(0,1),Vector2i(-1,0)][k]):
					mask|=1<<k
			var variant:=absi(_imul(tile.x,73856093)^_imul(tile.y,19349663))%4
			var src:=Rect2((mask)*32,((4 if wet else 0)+variant)*32,32,32)
			draw_texture_rect_region(atlas,Rect2(Vector2(tile)*32.0,Vector2(32,32)),src)

func _ready() -> void:
	get_node("/root/MundoSimulacao").connect("novo_dia",_day_changed)
	hud=Hud.new()
	add_child(hud)
	inventory_ui=InventoryUI.new()
	add_child(inventory_ui)
	inventory_ui.connect("slot_selected",_select_slot)
	inventory_ui.connect("assign_requested",_assign)
	inventory_ui.connect("clear_requested",func(): _assign(""))
	inventory_ui.connect("closed",_toggle_inventory)
	for i in 9:
		water_frames.append(load("res://arte/ferramentas/regador/frame_%03d.png" % i) as Texture2D)
	build_ui=BuildUI.new()
	add_child(build_ui)
	build_ui.connect("recipe",_craft_request)
	build_ui.connect("piece",_build_select)
	build_ui.connect("close_requested",_toggle_craft)
	chest_ui=preload("res://scripts/bau_ui.gd").new()
	add_child(chest_ui)
	chest_ui.set("names",Callable(inventory_ui,"item_name"))
	chest_ui.connect("transfer",_transfer_chest)
	chest_ui.connect("close_requested",_close_chest)
	_refresh()

func _process(delta: float) -> void:
	if not initialized:
		player=get_tree().get_first_node_in_group("native_player") as CharacterBody2D
		if not is_instance_valid(player) or not is_instance_valid(player.call("mundo_colisoes")):
			return
		scene=get_tree().current_scene as Node2D
		ground=SoilLayer.new()
		ground.set("farm",farm)
		ground.set("terrain",scene.get_node("Terreno"))
		ground.z_index=-6
		scene.add_child(ground)
		crops=Node2D.new()
		crops.z_index=-3
		scene.add_child(crops)
		action_sprite=Sprite2D.new()
		action_sprite.visible=false
		action_sprite.z_index=2
		player.add_child(action_sprite)
		resources.build(scene,farm,player.call("mundo_colisoes"))
		diary=Diary.new()
		diary.setup(scene,player,farm)
		vale=Vale.new()
		vale.name="Vale"
		wild=Wild.new()
		wild.name="AnimaisVale"
		scene.add_child(wild)
		wild.connect("message",func(m):
			message=m
			_refresh())
		hives=Hives.new()
		scene.add_child(hives)
		trees=Trees.new()
		scene.add_child(trees)
		horse_ctl=Horse.new()
		horse_ctl.name="Cavalo"
		scene.add_child(horse_ctl)
		horse_ctl.connect("message",func(m):
			message=m
			_refresh())
		vale.connect("area_loaded",func(area,objs):
			resources.register_area(area,objs)
			wild.area_loaded(area,objs)
			horse_ctl.area_loaded(area,objs)
			hives.area_loaded(area,objs))
		vale.connect("area_unloaded",func(area):
			resources.unregister_area(area)
			wild.area_unloaded(area)
			horse_ctl.area_unloaded(area)
			hives.area_unloaded(area))
		wild.setup(farm,player,vale,null)
		horse_ctl.setup(farm,player,vale,wild)
		hives.setup(farm,player,vale)
		trees.setup(farm,player,vale,player.call("mundo_colisoes"),scene.get_node("Terreno"),scene.get_node("Objetos"))
		scene.add_child(vale)
		vale.setup(scene,player)
		player.call("mundo_colisoes").set("vale",vale)
		vale.connect("area_changed",func(_area,area_name): hud.call("toast",area_name))
		people=People.new()
		people.setup(scene,player,farm,vale)
		people.icon_for=Callable(inventory_ui,"icon_for")
		people.connect("message",func(m): if m=="save": _save())
		missions=Missions.new()
		missions_ui=MissionsUI.new()
		add_child(missions_ui)
		missions_ui.setup(missions,farm,player)
		initialized=true
		if _saves_enabled():
			_load()
		resources.today=int(_clock()["day"])
		resources.regrow_ipes(resources.today)
		resources.reregister(vale)
		wild.new_day(resources.today)
		horse_ctl.today=resources.today
		if is_instance_valid(vale) and vale.loaded.has("openFields"):
			horse_ctl.area_loaded("openFields",vale.loaded["openFields"]["objects"])
		horse_ctl.restore()
		hives.new_day(resources.today)
		var clock0: Dictionary=_clock()
		trees.now=float(int(clock0["day"])-1)*1440.0+float(clock0["minute"])
		trees.refresh()
		diary.refresh_markers()
		resources.restore()
		builder.setup(scene,player,farm)
		home.setup(scene,player)
		mine=Mine.new()
		mine.name="MinaAntiga"
		scene.add_child(mine)
		mine.setup(scene,player,farm)
		husbandry=Husbandry.new()
		husbandry.setup(scene,player,farm,builder)
		wild.livestock=husbandry
		horse_ctl.husbandry=husbandry
		fishing=Fishing.new()
		fishing.setup(scene,player,farm)
		fishing.connect("result",_fishing_message)
		fishing.connect("save_requested",_save)
		machine_ui=MachinesUI.new()
		add_child(machine_ui)
		machine_ui.setup(player,farm,builder)
		machine_ui.connect("changed",_machine_message)
		kitchen_ui=KitchenUI.new()
		add_child(kitchen_ui)
		kitchen_ui.setup(player,farm)
		kitchen_ui.connect("changed",_machine_message)
		if loaded_home is Vector2:
			home.enter(loaded_home)
		elif loaded_mine!=null:
			mine.restore(loaded_mine,int(_clock()["day"]),Vale.layout())
		_rebuild()
	_advance_action(delta)
	var vp:=get_viewport()
	resources.animate(delta,vp.get_canvas_transform().affine_inverse()*vp.get_visible_rect())
	if is_instance_valid(people):
		people.update(delta,_clock())
	if is_instance_valid(diary):
		var clock:=_clock()
		diary.update(delta,int(clock["day"]),bool(clock.get("rain",false)))
	husbandry.update(delta,_clock())
	wild.update(delta)
	horse_ctl.update(delta)
	var tclock: Dictionary=_clock()
	trees.update(delta,float(int(tclock["day"])-1)*1440.0+float(tclock["minute"]))
	if mine.inside:
		_mine_update(delta)
	if (home.inside or mine.inside) and bool(farm.horse.get("riding",false)):
		horse_ctl.dismount()
		message="Você desceu para entrar. O cavalo voltou para o estábulo."
		_refresh()
	fishing.update(delta)
	machine_ui.update(delta,_clock())
	kitchen_ui.update(delta,_clock())
	player.set("food_speed",farm.nutrition.speed(Nutrition.absolute(_clock())))
	last_food_update+=delta
	if last_food_update>=0.5:
		last_food_update=0.0
		_track_missions()
		_refresh()
	if not home.inside and builder.selected!="":
		builder.update_preview(player.get_global_mouse_position())
	if not craft_job.is_empty():
		craft_time-=delta
		if craft_time<=0.0:
			message=builder.craft(craft_job["id"])
			craft_job.clear()
			_refresh()
	elapsed+=delta
	if elapsed>=30.0:
		elapsed=0.0
		_save()

## Missões (como a V51, reavaliadas no máximo duas vezes por segundo).
func _track_missions() -> void:
	if missions==null:
		return
	var day: int=int(_clock()["day"])
	var earned: Array=missions.track(farm,day,"property" if home.inside else "mine" if mine.inside else vale.current)
	missions_ui.refresh(day)
	for ch in earned:
		missions_ui.celebrate(ch)

func _clock() -> Dictionary:
	return get_node("/root/MundoSimulacao").call("snapshot")

func _day_changed(day: int,_rain: bool) -> void:
	if is_instance_valid(mine):
		mine.today=day
	farm.advance(day)
	resources.today=day
	resources.regrow_ipes(day)
	resources.refresh_all()
	wild.new_day(day)
	horse_ctl.new_day(day)
	hives.new_day(day)
	if initialized:
		_rebuild()
		_save()

func _unhandled_input(event: InputEvent) -> void:
	if not initialized:
		return
	if is_instance_valid(horse_ctl) and horse_ctl.dialog_open():
		return
	if is_instance_valid(mine) and mine.dialog_open():
		if event is InputEventKey and event.pressed and not event.echo and event.keycode==KEY_ESCAPE:
			mine.close_dialog()
		return
	if is_instance_valid(people) and people.talking!="":
		if event is InputEventKey and event.pressed and not event.echo and event.keycode==KEY_ESCAPE:
			people.close_talk()
		return
	if kitchen_ui.open:
		if event is InputEventKey and event.pressed and not event.echo and event.keycode==KEY_ESCAPE:
			kitchen_ui.close_menu()
		return
	if machine_ui.open:
		if event is InputEventKey and event.pressed and not event.echo and event.keycode==KEY_ESCAPE:
			machine_ui.close_menu()
		return
	if fishing.active:
		if event is InputEventKey and event.pressed and not event.echo:
			if event.keycode==KEY_ESCAPE:
				fishing.cancel()
			elif event.keycode in [KEY_E,KEY_SPACE]:
				fishing.press()
		elif event is InputEventMouseButton and event.pressed and event.button_index==MOUSE_BUTTON_LEFT:
			fishing.press()
		return
	if event is InputEventKey and event.pressed and not event.echo:
		match event.keycode:
			KEY_1,KEY_2,KEY_3,KEY_4,KEY_5,KEY_6,KEY_7,KEY_8,KEY_9:
				_select_slot(int(event.keycode-KEY_1))
			KEY_Q:
				for offset in range(1,ids.size()+1):
					var next: int=(seed_index+offset)%ids.size()
					if farm.stock.get(Farm.CATALOG[ids[next]]["seed"],0)>0:
						seed_index=next
						farm.assign_slot(selected,Farm.CATALOG[ids[next]]["seed"])
						break
			KEY_G:
				if not chest_open and not husbandry.menu_open and not menu_open and not show_stock and pending.is_empty():
					message=farm.nutrition.eat(farm,farm.quickbar[selected],Nutrition.absolute(_clock()))
					_save()
			KEY_I:
				_toggle_inventory()
			KEY_J:
				if is_instance_valid(diary):
					diary.toggle()
			KEY_N:
				if missions_ui!=null:
					missions_ui.toggle()
			KEY_V:
				if not home.inside and not mine.inside and pending.is_empty():
					message=horse_ctl.toggle_ride()
					if bool(farm.horse.get("riding",false)):
						Missions.mark(farm,"rode")
					_refresh()
			KEY_B:
				if not home.inside and not show_stock and not menu_open:
					if husbandry.menu_open:
						husbandry.close_menu()
					else:
						husbandry.open_menu(husbandry.target(player.global_position))
			KEY_C:
				if not home.inside and not chest_open and not husbandry.menu_open:
					_toggle_craft()
			KEY_R:
				builder.rotation=(builder.rotation+1)%4
			KEY_ESCAPE:
				if is_instance_valid(diary) and diary.open:
					diary.close()
				husbandry.cancel()
				if chest_open:
					_close_chest()
				builder.select("")
				if menu_open:
					_toggle_craft()
			KEY_F5:
				message="Progresso salvo." if _save() else "Falha ao salvar."
			KEY_E:
				if not show_stock and not menu_open and not chest_open and not husbandry.menu_open:
					var direction: Vector2=player.call("facing_vector")
					if is_instance_valid(people) and people.try_talk(player.global_position+direction*32.0,player.global_position):
						return
					_start_action(player.global_position+direction*32.0,event.shift_pressed)
			_:
				return
		_refresh()
	elif event is InputEventMouseButton and event.button_index==MOUSE_BUTTON_LEFT and event.pressed:
		if not show_stock and not menu_open and not chest_open and not husbandry.menu_open:
			_start_action(player.get_global_mouse_position(),event.shift_pressed)

func _act(point: Vector2,restore: bool,item: String) -> void:
	if not mine_target.is_empty():
		var node: Dictionary=mine_target
		mine_target={}
		if mine.inside:
			message=mine.strike(node)
			_refresh()
		return
	if is_instance_valid(people) and builder.selected=="" and people.try_talk(point,player.global_position):
		return
	if is_instance_valid(diary) and builder.selected=="":
		var page: String=diary.try_pick(point,player.global_position)
		if page!="":
			message=page
			_save()
			_refresh()
			return
	if builder.selected!="":
		message=builder.place(builder.tile_at(point))
		_refresh()
		return
	if item in ["oakSeed","pineSeed"]:
		message=trees.plant(item,point)
		_refresh()
		return
	if item=="emptyHive":
		hives.today=int(_clock()["day"])
		message=hives.place(point)
		_refresh()
		return
	if item=="hatchet":
		var grown: Dictionary=trees.target(point)
		if not grown.is_empty():
			message=trees.hit(grown,item)
			_refresh()
			return
	if item=="harvestBasket":
		resources.today=int(_clock()["day"])
		horse_ctl.today=resources.today
		message=horse_ctl.place_basket(point)
		_refresh()
		return
	if item=="hand":
		var hive_message: String=hives.interact(point)
		if hive_message!="":
			message=hive_message
			_refresh()
			return
		var horse_message: String=horse_ctl.interact(point)
		if horse_message!="" or horse_ctl.dialog_open():
			message=horse_message
			_refresh()
			return
		var animal: String=wild.target(point)
		if animal!="":
			message=wild.interact(animal)
			_refresh()
			return
		var interaction: String=builder.interact(point,restore)
		if interaction!="":
			message=interaction
			_refresh()
			return
	if item in ["hand","hatchet","pickaxe","sickle"]:
		resources.today=int(_clock()["day"])
		var id: String=resources.target(point,player.global_position)
		if id!="":
			message=resources.hit(id,item)
			_refresh()
			return
		if item!="hand":
			message="Nenhum recurso ao alcance."
			_refresh()
			return
	var tile:=Vector2i(floori(point.x/32.0),floori(point.y/32.0))
	var center:=Vector2(tile)*32.0+Vector2(16,16)
	if player.global_position.distance_to(center)>64.0:
		message="Aproxime-se do canteiro."
	elif tile.x<1 or tile.y<1 or tile.x>94 or tile.y>70:
		message="Fora da propriedade."
	elif item=="hoe":
		var material_name: String=scene.get_node("Terreno").call("material_em",center)
		var world: Node2D=player.call("mundo_colisoes")
		if not restore and not farm.plots.has(tile) and (farm.livestock.reserved(tile) or builder.piece_at(tile).x>=0 or not material_name in ["grass","forest","meadow","soil","moss"] or world.call("ocupado",Rect2(center-Vector2(14,14),Vector2(28,28)))):
			message="Solo indisponível."
		else:
			message=farm.prepare(tile,restore)
			if message=="Solo restaurado.":
				Missions.mark(farm,"restore-soil")
	elif farm.crop_for_seed(item)!="":
		message=farm.plant(tile,farm.crop_for_seed(item),int(_clock()["day"]))
		if message.ends_with(" plantado."):
			Missions.mark(farm,"plant")
	elif item=="wateringCan":
		if _water_source(point):
			message=farm.refill()
			if message.begins_with("Regador"):
				Missions.mark(farm,"fill")
				if is_instance_valid(diary):
					diary.flag("well")
		else:
			message=farm.water(tile)
			if message=="Terra regada.":
				Missions.mark(farm,"water")
	elif item=="hand":
		message=farm.harvest(tile)
		if message.begins_with("Colheita"):
			Missions.mark(farm,"harvest")
			if is_instance_valid(diary):
				diary.flag("harvest")
	else:
		message="Ferramenta sem interação nesta etapa."
	_rebuild()

func _rebuild() -> void:
	ground.queue_redraw()
	for child in crops.get_children():
		crops.remove_child(child)
		child.queue_free()
	for tile in farm.plots:
		var crop: Dictionary=farm.plots[tile]
		if crop.is_empty():
			continue
		var stage: int=farm.stage(crop)
		var path: String="res://arte/cultivos/planted-seed.png" if stage==0 else "res://arte/cultivos/%s/stage-%d.png" % [crop["id"],stage-1]
		var tex:=load(path) as Texture2D
		if tex==null:
			continue
		var sprite:=Sprite2D.new()
		sprite.texture=tex
		var size:=tex.get_size()
		sprite.scale=Vector2.ONE*(30.0/maxf(size.x,size.y))
		sprite.position=Vector2(tile)*32.0+Vector2(16,28)
		sprite.offset=Vector2(0,-size.y*0.5)
		crops.add_child(sprite)
	_refresh()

func _select_slot(index: int) -> void:
	if index>=0 and index<9:
		selected=index
		_refresh()

func _assign(item: String) -> void:
	if farm.assign_slot(selected,item):
		message="Barra rápida atualizada."
	_refresh()

func _toggle_inventory() -> void:
	if (is_instance_valid(fishing) and fishing.active) or (is_instance_valid(machine_ui) and machine_ui.open) or (is_instance_valid(kitchen_ui) and kitchen_ui.open):
		return
	show_stock=not show_stock
	inventory_ui.call("toggle",show_stock)
	_refresh()

func _water_source(point: Vector2) -> bool:
	if player.global_position.distance_to(point)>64.0:
		return false
	if scene.get_node("Terreno").call("material_em",point)=="water":
		return true
	return point.distance_to(preload("res://scripts/mapa_fazenda.gd").WELL)<=46.0

func _start_action(point: Vector2,restore: bool) -> void:
	if not pending.is_empty():
		return
	if husbandry.menu_open:
		return
	if mine.inside:
		_mine_action(point)
		return
	if vale.current=="highland" and not home.inside and mine.near_entrance(point,Vale.layout()):
		_enter_mine()
		return
	if not home.inside:
		if husbandry.selected!="":
			message=husbandry.place(point)
			_refresh()
			return
		var site: Vector2i=husbandry.target(point)
		if site.x>=0:
			husbandry.open_menu(site)
			return
	var target: String=home.target(point)
	if home.inside or target=="enter":
		_home_interact(target)
		return
	var item: String=farm.quickbar[selected]
	if builder.selected!="":
		_act(point,restore,item)
		return
	if MachinesUI.Model.MACHINES.has(item) or item=="campfire":
		builder.select(item)
		message=builder.place(builder.tile_at(point))
		builder.select("")
		_refresh()
		return
	var camp_cell: Vector2i=builder.piece_at(builder.tile_at(point))
	if camp_cell.x>=0 and farm.buildings[camp_cell]["kind"]=="campfire" and player.global_position.distance_to(point)<=64.0:
		if restore:
			message=builder.interact(point,true)
			_refresh()
		else:
			kitchen_ui.show_station("campfire")
		return
	var machine_cell: Vector2i=machine_ui.find(point)
	if machine_cell.x>=0:
		machine_ui.show_machine(machine_cell)
		return
	if item=="fishingRod":
		fishing.start(point,_clock())
		return
	if item in ["wateringCan","hatchet","pickaxe","hoe","sickle"]:
		if player.global_position.distance_to(point)>64.0:
			message="Aproxime-se do alvo."
			_refresh()
			return
		farm.nutrition.spend(1,Nutrition.absolute(_clock()))
		pending={"point":point,"restore":restore,"item":item,"impacted":false}
		action_elapsed=0.0
		player.set("tool_busy",true)
		action_sprite.visible=true
		return
	_act(point,restore,item)

func _advance_action(delta: float) -> void:
	if pending.is_empty():
		return
	action_elapsed+=delta
	var point: Vector2=pending["point"]
	var direction: Vector2=(point-player.global_position).normalized()
	if direction.is_zero_approx():
		direction=Vector2.DOWN
	action_sprite.position=direction*18.0+Vector2(0,-12)
	action_sprite.flip_h=direction.x<0.0
	var frame:=mini(8,int(action_elapsed*18.0))
	var item: String=pending["item"]
	var tex: Texture2D=water_frames[frame] if item=="wateringCan" else load(TOOL_ART[item]) as Texture2D
	action_sprite.rotation=0.0 if item=="wateringCan" else deg_to_rad(float(SWING[frame])*( -1.0 if direction.x<0.0 else 1.0))
	if tex!=null:
		action_sprite.texture=tex
		action_sprite.scale=Vector2.ONE*(32.0/maxf(tex.get_width(),tex.get_height()))
	if not pending["impacted"] and action_elapsed>=4.0/18.0:
		pending["impacted"]=true
		_act(point,pending["restore"],pending["item"])
	if action_elapsed>=9.0/18.0:
		pending.clear()
		player.set("tool_busy",false)
		action_sprite.hide()

func _refresh() -> void:
	if hud==null or inventory_ui==null:
		return
	# O aviso aparece uma vez e some; o mesmo texto pode voltar na próxima ação.
	if message!="":
		hud.call("toast",message)
		message=""
	var item: String=farm.quickbar[selected]
	var held: String=str(inventory_ui.call("item_name",item))
	if item=="wateringCan":
		held+=" · %d/%d cargas" % [farm.water_charges,Farm.WATER_CAPACITY]
	elif item in ["hatchet","pickaxe","hoe"]:
		held=preload("res://scripts/ferramentas_estado.gd").label(farm,item)
	elif item!="" and item!="hand":
		held+=" · %d" % int(farm.stock.get(item,0))
		var counts: Dictionary=farm.quality_counts(item,int(farm.stock.get(item,0)))
		if int(counts["good"])+int(counts["excellent"])>0:
			held+=" · "+farm.quality_label(item)
	var effect_text:=""
	var extra:=0
	if initialized:
		var now: float=Nutrition.absolute(_clock())
		var effect_id: String=farm.nutrition.active(now)
		extra=farm.nutrition.extra(now)
		if effect_id!="":
			var left: int=int(ceil((float(farm.nutrition.effect["until"])-now)/60.0))
			effect_text="%s · %dh" % [Nutrition.EFFECTS[effect_id]["name"],maxi(1,left)]
	hud.call("sync",held,farm.nutrition.vigor,extra,effect_text,int(farm.coins))
	hud.call("set_visible_in_world",not show_stock)
	inventory_ui.call("sync",farm.stock,farm.quickbar,selected,farm.water_charges)

# Smoke do executável e fotos de conferência rodam sem ler nem gravar o progresso.
static func _saves_enabled() -> bool:
	var args:=OS.get_cmdline_user_args()
	return not "--native-export-smoke" in args and not "--sem-save" in args

func _save() -> bool:
	if not initialized or not _saves_enabled():
		return false
	var clock:=_clock()
	var f:=FileAccess.open(SAVE+".tmp",FileAccess.WRITE)
	if f==null:
		return false
	f.store_var({"schema":1,"day":int(clock["day"]),"minute":float(clock["minute"]),"position":home.exterior_position if home.inside else mine.exterior_position if mine.inside else player.global_position,"mine_position":mine.saved_position(),"home_position":player.global_position-Home.ORIGIN if home.inside else null,"farm":farm.export_state()},false)
	f.flush()
	f.close()
	if FileAccess.file_exists(SAVE) and DirAccess.copy_absolute(SAVE,SAVE+".bak")!=OK:
		return false
	return DirAccess.rename_absolute(SAVE+".tmp",SAVE)==OK

func _load() -> void:
	for path in [SAVE,SAVE+".bak"]:
		if not FileAccess.file_exists(path):
			continue
		var f:=FileAccess.open(path,FileAccess.READ)
		if f==null or f.get_length()>4000000:
			continue
		var data=f.get_var(false)
		if not data is Dictionary or data.get("schema")!=1:
			continue
		if not data.get("day") is int or data["day"]<1 or data["day"]>999999 or not data.get("minute") is float or not is_finite(data["minute"]) or data["minute"]<0.0 or data["minute"]>=1440.0:
			continue
		if not data.get("position") is Vector2 or not data["position"].is_finite() or not data.get("farm") is Dictionary:
			continue
		if not farm.import_state(data["farm"],data["day"]):
			continue
		get_node("/root/MundoSimulacao").call("restore_clock",data["day"],data["minute"])
		resources.restore()
		var world: Node2D=player.call("mundo_colisoes")
		if is_instance_valid(vale):
			vale.call("ensure_loaded",data["position"])
		if world.call("terreno_livre",data["position"],scene.get_node("Terreno")) and not world.call("ocupado",Rect2(data["position"]-Vector2(7,4),Vector2(14,8))):
			player.global_position=data["position"]
		var room_pos: Variant=data.get("home_position")
		if room_pos is Vector2 and room_pos.is_finite() and Home.walkable(room_pos):
			loaded_home=room_pos
		loaded_mine=data.get("mine_position")
		message="Progresso recuperado."
		return

func _notification(what: int) -> void:
	if what==NOTIFICATION_WM_CLOSE_REQUEST:
		_save()

func ready_for_test() -> bool:
	return initialized and is_instance_valid(farm.core)

func resource_count() -> int:
	return resources.entries.size()

func _toggle_craft() -> void:
	menu_open=not menu_open
	if menu_open:
		build_ui.call("refresh_tools",farm)
	build_ui.call("show_menu",menu_open)

func _build_select(kind: String) -> void:
	builder.select(kind)
	if menu_open:
		_toggle_craft()
	message="Posicione no chão · R gira · Esc cancela."
	_refresh()

func _craft_request(id: String) -> void:
	if not craft_job.is_empty():
		message="Já existe uma fabricação em andamento."
	elif id.begins_with("upgrade:") or id.begins_with("repair:"):
		var Tools=preload("res://scripts/ferramentas_estado.gd")
		var tool: String=id.get_slice(":",1)
		if not builder.near_station("workbench"):
			message="Aproxime-se da bancada de trabalho."
		elif id.begins_with("upgrade:") and not Tools.learned(farm,tool):
			message="Encomende esta melhoria ao Bento, na Vila. Depois você também sabe fazer aqui."
		else:
			message=Tools.upgrade(farm,tool) if id.begins_with("upgrade:") else Tools.repair(farm,tool)
			build_ui.call("refresh_tools",farm)
	elif Build.RECIPES.has(id):
		var rule: Dictionary=Build.RECIPES[id]
		var teacher: String=People.teacher(id)
		if teacher!="" and not id in farm.recipes:
			message="Aprenda o projeto com %s, na Vila." % teacher
		elif not builder.near_station(rule.get("station","")):
			message="Aproxime-se da bancada correta."
		elif rule.get("seconds",0.0)>0.0:
			craft_job={"id":id}
			craft_time=rule["seconds"]
			message="Fabricando %s..." % rule["name"]
		else:
			message=builder.craft(id)
	_refresh()

func _home_interact(target: String) -> void:
	match target:
		"enter":
			builder.select("")
			home.enter()
			message="Casa · E na cama, baú ou saída."
		"exit":
			_close_chest()
			home.leave()
			message="Propriedade."
		"bed":
			message=get_node("/root/MundoSimulacao").call("sleep_until_morning")
			if message.begins_with("Você acordou"):
				farm.nutrition.restore()
			_save()
		"chest":
			chest_open=true
			player.set("tool_busy",true)
			chest_ui.call("update_items",farm.stock,farm.chest)
			chest_ui.call("show_menu",true)
		"woodStove":
			kitchen_ui.show_station("stove")
		_:
			message="Aproxime-se da cama, baú ou saída."
	_refresh()

func _close_chest() -> void:
	if not chest_open:
		return
	chest_open=false
	chest_ui.call("show_menu",false)
	player.set("tool_busy",false)

func _transfer_chest(item: String,to_chest: bool,amount: int) -> void:
	if not chest_open or not home.inside:
		return
	message="Transferência concluída." if farm.transfer_chest(item,to_chest,amount) else "Quantidade ou espaço insuficiente."
	chest_ui.call("update_items",farm.stock,farm.chest)
	_refresh()

func home_ready() -> bool:
	return is_instance_valid(home.root)

func animals_ready() -> bool:
	return is_instance_valid(husbandry) and is_instance_valid(husbandry.panel)

func _fishing_message(value: String) -> void:
	message=value
	_refresh()

func fishing_ready() -> bool:
	return is_instance_valid(fishing) and is_instance_valid(fishing.rod) and fishing.rod.texture!=null

func _machine_message(value: String) -> void:
	message=value
	_refresh()
	_save()

func machines_ready() -> bool:
	return is_instance_valid(machine_ui) and is_instance_valid(machine_ui.panel)

func kitchen_ready() -> bool:
	return is_instance_valid(kitchen_ui) and is_instance_valid(kitchen_ui.panel)

# ---------------------------------------------------------------- Mina Antiga (V0.32)
func _enter_mine() -> void:
	if bool(farm.horse.get("riding",false)):
		horse_ctl.dismount()
	var day:=int(_clock()["day"])
	hud.call("toast",mine.enter_hall(day))
	_save()

func _mine_action(point: Vector2) -> void:
	var item: String=farm.quickbar[selected]
	var where: String=mine.interact()
	var facing: Vector2=player.call("facing_vector")
	if where=="" and item=="pickaxe":
		var node: Dictionary=mine.block_at(point,facing)
		if node.is_empty():
			message="Nenhuma rocha ao alcance."
			_refresh()
			return
		farm.nutrition.spend(1,Nutrition.absolute(_clock()))
		mine_target=node
		pending={"point":Vector2(node["x"]*32+16,node["y"]*32+16)+Mine.ORIGIN,"restore":false,"item":"pickaxe","impacted":false}
		action_elapsed=0.0
		player.set("tool_busy",true)
		action_sprite.visible=true
		return
	if where=="" and mine.mining and not mine.block_at(point,facing).is_empty():
		message="Equipe sua picareta para escavar."
		_refresh()
		return
	_mine_go(where)

func _mine_go(where: String) -> void:
	var day:=int(_clock()["day"])
	match where:
		"":
			return
		"leave":
			hud.call("toast",mine.leave(Vale.layout()))
			_save()
		"hall":
			hud.call("toast",mine.return_hall())
			_save()
		"entry":
			mine.open_entry_dialog(func():
				hud.call("toast",mine.enter_mining(day))
				_save())
		_:
			message=where
			_refresh()

func _mine_update(delta: float) -> void:
	var r: String=mine.update(delta)
	if r.begins_with("@"):
		hud.call("toast",r.substr(1))
	elif r!="" and pending.is_empty():
		_mine_go(r)

func mine_ready() -> bool:
	return is_instance_valid(mine)

## Teste do executável: entra na mina, escava um bloco nas galerias e volta ao Platô.
func mine_selftest() -> String:
	if not ResourceLoader.exists(Mine.TERRAIN_ATLAS) or not ResourceLoader.exists(Mine.HALL_ART):
		return "art missing"
	var back: Vector2=player.global_position
	var old_mine: Dictionary=farm.mine.duplicate(true)
	var old_pick:=int(farm.stock.get("pickaxe",0))
	var old_stone:=int(farm.stock.get("stone",0))
	farm.stock["pickaxe"]=maxi(1,old_pick)
	var day:=int(_clock()["day"])
	mine.enter_hall(day)
	if not mine.inside or not mine.move_allowed(player.global_position):
		return "hall"
	mine.update(0.016)
	if mine.interact()!="" and mine.interact()!="leave":
		return "hall interact"
	mine.enter_mining(day)
	mine.update(0.016)
	if not mine.mining or not mine.move_allowed(player.global_position) or mine._chunks.is_empty():
		return "galleries"
	var node: Dictionary={}
	for y in range(171,150,-1):
		for x in range(70,90):
			var p:=Vector2(x*32+16,y*32+16)
			if node.is_empty() and Mine.Geo.fits(mine.state(),p.x,p.y):
				var n: Dictionary=Mine.Geo.nearby_block(mine.state(),p,Vector2.LEFT)
				if not n.is_empty() and n["mineral"]=="stone":
					player.global_position=Mine.ORIGIN+p
					node=n
	if node.is_empty():
		return "no rock"
	var dug:=false
	for i in 12:
		mine.strike(node)
		if mine.state()["changes"].get(str(Mine.Geo.cell_index(node["x"],node["y"])),{}).get("dug",false):
			dug=true
			break
	if not dug or Mine.Geo.rock_at(mine.state(),node["x"],node["y"]):
		return "strike"
	mine.return_hall()
	mine.leave(Vale.layout())
	if mine.inside or player.global_position.distance_to(Mine.highland_approach(Vale.layout()))>60.0:
		return "leave"
	player.global_position=back
	farm.mine=old_mine
	farm.stock["pickaxe"]=old_pick
	farm.stock["stone"]=old_stone
	return ""
