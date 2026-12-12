extends SceneTree
func _initialize() -> void:
	call_deferred("_run")

func _run() -> void:
	if not ClassDB.class_exists("AfterRainMovement"):
		push_error("GDExtension não carregada.")
		quit(1)
		return
	var movement: Object = ClassDB.instantiate("AfterRainMovement")
	if movement == null:
		quit(1)
		return
	var samples := [Vector2.ZERO, Vector2.RIGHT, Vector2.LEFT, Vector2.UP, Vector2.DOWN, Vector2(1, 1), Vector2(-1, 1), Vector2(0.2, -0.8)]
	for sample: Vector2 in samples:
		var actual: Vector2 = movement.call("calculate_velocity", sample, 110.0)
		if not actual.is_equal_approx(sample.normalized() * 110.0):
			push_error("Velocidade divergente: %s" % sample)
			quit(1)
			return
	if movement.call("calculate_velocity", Vector2.RIGHT, -1.0) != Vector2.ZERO:
		push_error("Velocidade negativa não rejeitada.")
		quit(1)
		return
	if not ClassDB.class_exists("AfterRainWorld"):
		push_error("Missing native world")
		quit(1)
		return
	var world: Object = ClassDB.instantiate("AfterRainWorld")
	var state: Dictionary = world.call("snapshot")
	if state["day"] != 1 or state["minute"] != 480.0 or state["rain"]:
		push_error("Wrong initial calendar")
		quit(1)
		return
	var expected_weather := {1:false,2:false,3:true,28:false,29:true,56:false,57:false,84:false,85:false,112:false,113:true,999999:false}
	for day in expected_weather:
		if world.call("rain_for_day",day) != expected_weather[day]:
			push_error("Weather mismatch: %s" % day)
			quit(1)
			return
	world.call("set_clock",28,1439.5)
	if world.call("advance",1.0) != 1:
		push_error("Midnight rollover failed")
		quit(1)
		return
	state = world.call("snapshot")
	if state["day"] != 29 or state["season"] != 1 or state["day_of_season"] != 1 or not is_equal_approx(state["minute"],0.5):
		push_error("Season rollover failed")
		quit(1)
		return
	world.call("set_clock",112,1439.0)
	world.call("advance",1.0)
	state = world.call("snapshot")
	if state["year"] != 2 or state["season"] != 0 or state["day_of_season"] != 1:
		push_error("Year rollover failed")
		quit(1)
		return
	world.call("set_clock",1,720.0)
	state = world.call("snapshot")
	var noon: Color = state["ambient"]
	if noon.r < 0.99 or state["shadow_opacity"] <= 0:
		push_error("Noon lighting wrong")
		quit(1)
		return
	world.call("set_clock",1,0.0)
	state = world.call("snapshot")
	var midnight: Color = state["ambient"]
	if midnight.r > 0.3 or state["shadow_opacity"] != 0.0:
		push_error("Night lighting wrong")
		quit(1)
		return
	world.call("set_clock",999999,1439.0)
	world.call("advance",1.0e12)
	state = world.call("snapshot")
	if state["day"] != 999999 or state["minute"] >= 1440.0:
		push_error("Calendar limit failed")
		quit(1)
		return
	# Verifica direção, comprimento e opacidade da nova projeção.
	world.call("set_clock",1,390.0)
	var morning: Dictionary = world.call("snapshot")
	world.call("set_clock",1,750.0)
	var midday: Dictionary = world.call("snapshot")
	world.call("set_clock",1,1110.0)
	var sunset: Dictionary = world.call("snapshot")
	var morning_dir: Vector2 = morning["shadow_offset"]
	var midday_dir: Vector2 = midday["shadow_offset"]
	var sunset_dir: Vector2 = sunset["shadow_offset"]
	if morning_dir.x <= 0.0 or sunset_dir.x >= 0.0 or morning_dir.length() <= midday_dir.length() or sunset_dir.length() <= midday_dir.length():
		push_error("Solar projection direction or length wrong")
		quit(1)
		return
	var sunset_color: Color = sunset["ambient"]
	if sunset_color.r <= sunset_color.b:
		push_error("Sunset grading missing")
		quit(1)
		return
	world.call("set_clock",1,1170.0)
	var twilight: Dictionary = world.call("snapshot")
	var twilight_color: Color = twilight["ambient"]
	if twilight_color.b <= twilight_color.r or twilight["shadow_opacity"] != 0.0:
		push_error("Twilight grading wrong")
		quit(1)
		return
	world.call("set_clock",3,750.0)
	var rain_state: Dictionary = world.call("snapshot")
	if rain_state["shadow_opacity"] >= midday["shadow_opacity"]:
		push_error("Rain shadows not diffuse")
		quit(1)
		return
	var farm=load("res://scripts/fazenda_estado.gd").new()
	var tile:=Vector2i(14,12)
	if farm.plant(tile,"turnip",1)!="Nabo plantado.":
		push_error("Plant failed")
		quit(1)
		return
	farm.refill()
	for day in range(1,5):
		farm.water(tile)
		farm.advance(day+1)
	if farm.stage(farm.plots[tile])!=4 or farm.harvest(tile)!="Colheita: Nabo +1":
		push_error("Harvest failed")
		quit(1)
		return
	var restored=load("res://scripts/fazenda_estado.gd").new()
	if not restored.import_state(farm.export_state(),5) or restored.stock!=farm.stock:
		push_error("Farm state roundtrip failed")
		quit(1)
		return
	var wet: Dictionary=world.call("settle_crop",3,4,0,4,1,false)
	var wilt: Dictionary=world.call("settle_crop",28,29,0,4,1,true)
	if wet["days"]!=1 or wilt["alive"]:
		push_error("Farm climate failed")
		quit(1)
		return
	var test_farm=load("res://scripts/fazenda_estado.gd").new()
	var other:=Vector2i(15,12)
	test_farm.plant(other,"turnip",1)
	if test_farm.water(other)=="Terra regada." or test_farm.water_charges!=0:
		push_error("Empty watering can failed")
		quit(1)
		return
	test_farm.refill()
	test_farm.water(other)
	test_farm.water(other)
	if test_farm.water_charges!=7 or not test_farm.assign_slot(8,"seeds") or test_farm.assign_slot(9,"seeds"):
		push_error("Water or quickbar invariant failed")
		quit(1)
		return
	var clone=load("res://scripts/fazenda_estado.gd").new()
	if not clone.import_state(test_farm.export_state(),1) or clone.water_charges!=7 or clone.quickbar[8]!="seeds":
		push_error("Inventory persistence failed")
		quit(1)
		return
	var res=load("res://scripts/recursos_mundo.gd").new()
	res.farm=test_farm
	var fake:=Sprite2D.new()
	res.entries["tree-test"]={"kind":"tree","sprite":fake,"position":Vector2.ZERO,"shape_id":0}
	if world.call("resource_hit",3,4)!=4 or world.call("resource_hit",4,4)!=-1 or res.hit("tree-test","hand")!="Use a machadinha.":
		push_error("Resource tool rule failed")
		fake.free()
		quit(1)
		return
	for i in 4:
		res.hit("tree-test","hatchet")
	if test_farm.stock.get("log",0)!=2 or test_farm.resource_progress["tree-test"]["stage"]!=1:
		push_error("Resource depletion failed")
		fake.free()
		quit(1)
		return
	fake.free()
	var crafting=load("res://scripts/construcao.gd")
	if not test_farm.transact({},{"fiber":3,"stone":2,"branch":1}) or crafting.craft_state(test_farm,"cord",true)!="Corda vegetal: fabricação concluída.":
		push_error("Crafting transaction failed")
		quit(1)
		return
	if test_farm.stock.get("cord",0)!=1 or test_farm.stock.get("fiber",0)!=0 or crafting.craft_state(test_farm,"blade",false)!="Aproxime-se da bancada correta.":
		push_error("Crafting invariant failed")
		quit(1)
		return
	var cell:=Vector2i(5,5)
	if crafting.footprint(cell,"workbench",1)!=[cell,cell+Vector2i.DOWN]:
		push_error("Building footprint failed")
		quit(1)
		return
	test_farm.buildings[cell]={"kind":"fence","rotation":0,"open":false}
	if not clone.import_state(test_farm.export_state(),1) or not clone.buildings.has(cell):
		push_error("Building persistence failed")
		quit(1)
		return
	var house=load("res://scripts/casa.gd")
	if not house.walkable(Vector2(176,272)) or house.walkable(Vector2(96,96)) or house.sleep_plan(1,720.0)["ok"] or house.sleep_plan(1,1140.0)["day"]!=2 or house.sleep_plan(2,120.0)["day"]!=2:
		push_error("Home geometry or sleep rule failed")
		quit(1)
		return
	if not test_farm.transfer_chest("seeds",true,2) or test_farm.chest.get("seeds",0)!=2 or not test_farm.transfer_chest("seeds",false,1) or test_farm.chest.get("seeds",0)!=1:
		push_error("Chest transfer failed")
		quit(1)
		return
	if not clone.import_state(test_farm.export_state(),1) or clone.chest.get("seeds",0)!=1:
		push_error("Chest save failed")
		quit(1)
		return
	var stockyard=load("res://scripts/criacao_estado.gd").new()
	var lot:=Vector2i(40,40)
	if not stockyard.add_site(lot,"coop") or not stockyard.admit(lot,"chicken") or not stockyard.admit(lot,"duck") or stockyard.admit(lot,"cow"):
		push_error("Livestock admission failed")
		quit(1)
		return
	stockyard.sites[lot]["trough"]=4
	stockyard.sites[lot]["animals"][0]["bond"]=24
	stockyard.sites[lot]["animals"][1]["bond"]=9
	stockyard.tick(2)
	stockyard.tick(2)
	stockyard.tick(3)
	if stockyard.sites[lot]["eggs"]!=2 or stockyard.sites[lot]["duckEggs"]!=1 or stockyard.sites[lot]["trough"]!=0:
		push_error("Livestock production failed")
		quit(1)
		return
	var quality_farm=load("res://scripts/fazenda_estado.gd").new()
	if stockyard.sites[lot]["egg_quality"]!=[2,2] or stockyard.sites[lot]["duck_quality"]!=[1]:
		push_error("Animal bond-to-quality thresholds failed")
		quit(1)
		return
	if stockyard.collect(lot,quality_farm)!="Produção recolhida." or quality_farm.quality_counts("egg",2)["excellent"]!=2 or quality_farm.quality_counts("duckEgg",1)["good"]!=1:
		push_error("Livestock product quality collection failed")
		quit(1)
		return
	var quality_clone=load("res://scripts/fazenda_estado.gd").new()
	if not quality_clone.import_state(quality_farm.export_state(),3) or quality_clone.quality_counts("egg",2)["excellent"]!=2:
		push_error("Animal product quality save/load failed")
		quit(1)
		return
	var livestock_restored=load("res://scripts/criacao_estado.gd").new()
	if not livestock_restored.import_state(stockyard.export_state(),3) or livestock_restored.sites[lot]["eggs"]!=0 or livestock_restored.sites[lot]["duckCollected"]!=1:
		push_error("Livestock persistence failed")
		quit(1)
		return
	var fishing_model=load("res://scripts/pesca_estado.gd")
	if fishing_model.fish_quality("lambari",6.0)!=0 or fishing_model.fish_quality("lambari",13.0)!=1 or fishing_model.fish_quality("lambari",15.0)!=2 or fishing_model.fish_quality("unknown",15.0)!=0:
		push_error("Fish size quality thresholds failed")
		quit(1)
		return
	var fishing_state=load("res://scripts/pesca_estado.gd").new()
	var fishing_farm=load("res://scripts/fazenda_estado.gd").new()
	fishing_state.rng.seed=42
	if fishing_state.begin(fishing_farm,{"day":1,"minute":480.0,"rain":false})=="":
		push_error("Fishing accepted missing equipment")
		quit(1)
		return
	fishing_farm.transact({},{"fishingRod":1,"bait":2})
	if fishing_state.begin(fishing_farm,{"day":1,"minute":480.0,"rain":false})!="" or fishing_farm.stock.get("bait",0)!=1:
		push_error("Fishing bait transaction failed")
		quit(1)
		return
	fishing_state.step(2.0)
	fishing_state.step(fishing_state.wait_seconds)
	if not fishing_state.hook() or fishing_state.phase!="fighting":
		push_error("Fishing hook failed")
		quit(1)
		return
	fishing_state.reward={"kind":"fish","name":"Lambari","species":"lambari","item":"fish","length":12.0,"grams":30,"quality":2}
	fishing_state.phase="caught"
	fishing_state.collect(fishing_farm)
	if fishing_farm.stock.get("fish",0)!=1 or fishing_state.phase!="idle" or fishing_farm.fish_records["lambari"]["count"]!=1 or fishing_farm.quality_counts("fish",1)["excellent"]!=1:
		push_error("Fishing collection failed")
		quit(1)
		return
	var fishing_clone=load("res://scripts/fazenda_estado.gd").new()
	if not fishing_clone.import_state(fishing_farm.export_state(),1) or fishing_clone.fish_records!=fishing_farm.fish_records:
		push_error("Fishing records persistence failed")
		quit(1)
		return
	fishing_state.begin(fishing_farm,{"day":1,"minute":480.0,"rain":false})
	fishing_state.step(2.0)
	fishing_state.step(fishing_state.wait_seconds+3.1)
	if fishing_state.phase!="escaped":
		push_error("Fishing missed hook failed")
		quit(1)
		return
	var machine_model=load("res://scripts/maquinas_estado.gd")
	var mill_farm=load("res://scripts/fazenda_estado.gd").new()
	var mill_tile:=Vector2i(40,50)
	mill_farm.buildings[mill_tile]={"kind":"stoneMill","rotation":0,"open":false}
	mill_farm.transact({},{"wheat":2})
	if machine_model.start(mill_farm,mill_tile,"flour",480.0)!="Produção iniciada." or mill_farm.stock.get("wheat",0)!=1:
		push_error("Machine charge failed")
		quit(1)
		return
	if machine_model.collect(mill_farm,mill_tile,1199.0)!="Ainda está trabalhando." or machine_model.start(mill_farm,mill_tile,"flour",600.0)!="Recolha a produção anterior primeiro.":
		push_error("Machine timing failed")
		quit(1)
		return
	var mill_clone=load("res://scripts/fazenda_estado.gd").new()
	if not mill_clone.import_state(mill_farm.export_state(),1) or mill_clone.machine_jobs!=mill_farm.machine_jobs:
		push_error("Machine persistence failed")
		quit(1)
		return
	machine_model.collect(mill_clone,mill_tile,1200.0)
	if mill_clone.stock.get("flour",0)!=1 or mill_clone.machine_jobs.has(mill_tile):
		push_error("Machine collection failed")
		quit(1)
		return
	# Qualidade não se perde durante o processamento em máquinas; save mantém a qualidade do job.
	var quality_machine_farm=load("res://scripts/fazenda_estado.gd").new()
	var cheese_tile:=Vector2i(42,50)
	quality_machine_farm.buildings[cheese_tile]={"kind":"cheesePress","rotation":0,"open":false}
	quality_machine_farm.transact({},{ "milk":1 })
	quality_machine_farm.quality_gain("milk",1,1)
	if machine_model.start(quality_machine_farm,cheese_tile,"cheese",0.0)!="Produção iniciada.":
		push_error("Quality machine start failed")
		quit(1)
		return
	var quality_job_clone=load("res://scripts/fazenda_estado.gd").new()
	if not quality_job_clone.import_state(quality_machine_farm.export_state(),1) or int(quality_job_clone.machine_jobs[cheese_tile].get("quality",-1))!=1:
		push_error("Machine quality job persistence failed")
		quit(1)
		return
	if machine_model.collect(quality_job_clone,cheese_tile,1440.0)!="Queijo ×1 recolhido." or quality_job_clone.quality_counts("cheese",1)["good"]!=1:
		push_error("Machine quality transfer failed")
		quit(1)
		return
	if quality_job_clone.import_state(quality_job_clone.export_state(),1)==false:
		push_error("Processed quality save failed")
		quit(1)
		return
	var kitchen_model=load("res://scripts/cozinha_estado.gd")
	var food_farm=load("res://scripts/fazenda_estado.gd").new()
	food_farm.transact({},{"fish":1,"wood":1})
	food_farm.quality_gain("fish",1,1)
	food_farm.nutrition.spend(60,480.0)
	if kitchen_model.DISHES.size()!=25 or kitchen_model.cook(food_farm,"roastedFish","stove")!="Receita incompatível com esta estação." or kitchen_model.cook(food_farm,"roastedFish","campfire")!="Peixe assado pronto!":
		push_error("Kitchen station rule failed")
		quit(1)
		return
	# Verifica qualidade antes do consumo: eat() remove corretamente o item e seu ledger.
	if food_farm.stock.get("fish",0)!=0 or food_farm.stock.get("wood",0)!=0 or food_farm.quality_counts("roastedFish",1)["good"]!=1:
		push_error("Cooked item quality or ingredient transaction failed")
		quit(1)
		return
	var food_clone=load("res://scripts/fazenda_estado.gd").new()
	if not food_clone.import_state(food_farm.export_state(),1) or food_clone.quality_counts("roastedFish",1)["good"]!=1:
		push_error("Cooked quality save round-trip failed")
		quit(1)
		return
	# V51: o prato bom rende 30 × 1,25 = 38 de vigor (40 + 38 = 78).
	food_farm.nutrition.eat(food_farm,"roastedFish",480.0)
	if food_farm.nutrition.vigor!=78 or not is_equal_approx(food_farm.nutrition.fishing_bonus(481.0),0.07) or food_farm.stock.get("roastedFish",0)!=0:
		push_error("Food effect or consumption transaction failed")
		quit(1)
		return
	# A cópia de cima foi feita antes de comer; o vigor e o efeito precisam de uma cópia nova.
	var nutrition_clone=load("res://scripts/fazenda_estado.gd").new()
	if not nutrition_clone.import_state(food_farm.export_state(),1) or nutrition_clone.nutrition.vigor!=78 or nutrition_clone.nutrition.active(500.0)!="roastedFish" or nutrition_clone.nutrition.active(840.0)!="" or nutrition_clone.stock.get("roastedFish",0)!=0:
		push_error("Nutrition persistence or expiration failed")
		quit(1)
		return
	nutrition_clone.nutrition.spend(100,841.0)
	if not is_equal_approx(nutrition_clone.nutrition.speed(841.0),0.7):
		push_error("Exhaustion failed")
		quit(1)
		return
	nutrition_clone.nutrition.restore()
	if nutrition_clone.nutrition.vigor!=100:
		push_error("Sleep vigor recovery failed")
		quit(1)
		return
	# V51: média das melhores unidades, arredondada para baixo. 2 ovos excelentes + couve comum
	# = (2+2+0)/3 → bom; os ovos comuns que sobram continuam comuns.
	var mix_farm=load("res://scripts/fazenda_estado.gd").new()
	mix_farm.transact({},{"egg":3,"kale":1,"wood":1})
	mix_farm.quality_gain("egg",2,2)
	if kitchen_model.recipe_quality(mix_farm,"kaleOmelette")!=1 or kitchen_model.cook(mix_farm,"kaleOmelette","stove")!="Omelete de couve pronto!" or mix_farm.quality_counts("kaleOmelette",1)["good"]!=1 or mix_farm.quality_counts("egg",1)["common"]!=1:
		push_error("Average dish quality failed")
		quit(1)
		return
	if mix_farm.sale_value("kaleOmelette",1,90)!=113 or kitchen_model.dish_vigor("kaleOmelette",2)!=60:
		push_error("Quality price or vigor factor failed")
		quit(1)
		return
	print("NATIVE_QUALITY_COOKING_SMOKE_OK")
	# Colmeia (V51): mel em 4 dias, cera na 3ª coleta, recomeça sozinha e para no Inverno.
	var hive_farm=load("res://scripts/fazenda_estado.gd").new()
	var hive_tile:=Vector2i(40,40)
	hive_farm.buildings[hive_tile]={"kind":"beehive","rotation":0,"open":false}
	var hive_model=load("res://scripts/maquinas_estado.gd")
	var t: float=hive_model.clock(1,600.0)
	if hive_model.start(hive_farm,hive_tile,"hive-honey",t)!="Produção iniciada." or hive_model.collect(hive_farm,hive_tile,t+100.0)!="Ainda está trabalhando.":
		push_error("Beehive start failed")
		quit(1)
		return
	for i in 3:
		t+=5760.0
		hive_model.collect(hive_farm,hive_tile,t)
	if hive_farm.stock.get("honey",0)!=3 or hive_farm.stock.get("beeswax",0)!=1 or not hive_farm.machine_jobs.has(hive_tile):
		push_error("Beehive honey/wax cycle failed")
		quit(1)
		return
	if hive_model.start(load("res://scripts/fazenda_estado.gd").new(),hive_tile,"hive-honey",hive_model.clock(85,600.0))!="Máquina ou receita inexistente." or not hive_model.winter(hive_model.clock(85,600.0)) or hive_model.winter(hive_model.clock(84,600.0)):
		push_error("Beehive winter rule failed")
		quit(1)
		return
	var hive_clone=load("res://scripts/fazenda_estado.gd").new()
	if not hive_clone.import_state(hive_farm.export_state(),int(t/1440.0)+2) or int(hive_clone.buildings[hive_tile].get("harvests",0))!=3:
		push_error("Beehive save failed")
		quit(1)
		return
	# Pomar: maçã só no Outono, volta em 3 dias; o registro vai no save.
	var orchard_res=load("res://scripts/recursos_mundo.gd").new()
	var orchard_farm=load("res://scripts/fazenda_estado.gd").new()
	orchard_res.farm=orchard_farm
	orchard_res.entries["a"]={"kind":"fruit","fruit":"apple"}
	orchard_res.today=10
	var off_season: String=orchard_res.pick_fruit("a")
	orchard_res.today=60
	var picked: String=orchard_res.pick_fruit("a")
	orchard_res.today=61
	var early: String=orchard_res.pick_fruit("a")
	if off_season!="Maçã: fora da estação." or picked!="Maçã ×2 colhida." or not early.begins_with("Maçã: volta") or orchard_farm.stock.get("apple",0)!=2:
		push_error("Orchard rules failed: %s / %s / %s" % [off_season,picked,early])
		quit(1)
		return
	var orchard_clone=load("res://scripts/fazenda_estado.gd").new()
	if not orchard_clone.import_state(orchard_farm.export_state(),61) or orchard_clone.orchard.get("a",0)!=60 or orchard_clone.import_state(orchard_farm.export_state(),59):
		push_error("Orchard save failed")
		quit(1)
		return
	print("NATIVE_HIVE_ORCHARD_SMOKE_OK")
	# Ferramentas (V51): ferro 1,5 → golpes 1,2,1,2; 1 de durabilidade por golpe; C++ = GDScript.
	var Tools=load("res://scripts/ferramentas_estado.gd")
	var tool_farm=load("res://scripts/fazenda_estado.gd").new()
	if not is_instance_valid(tool_farm.core):
		push_error("Tool test needs the C++ core")
		quit(1)
		return
	tool_farm.transact({},{"ironIngot":4,"wood":2})
	if Tools.upgrade(tool_farm,"hatchet")!="Machadinha de ferro pronta!" or tool_farm.stock.get("ironIngot",0)!=0 or tool_farm.tools["hatchet"]["durability"]!=250:
		push_error("Tool upgrade failed")
		quit(1)
		return
	var dmg: Array=[]
	for i in 4:
		dmg.append(Tools.use(tool_farm,"hatchet"))
	if dmg!=[1,2,1,2] or tool_farm.tools["hatchet"]["durability"]!=246:
		push_error("Tool efficiency/wear failed: %s" % str(dmg))
		quit(1)
		return
	for tier in 4:
		var work:=0.0
		var dur: int=Tools.DURABILITY[tier]
		for i in 7:
			var r: Dictionary=tool_farm.core.call("tool_strike",tier,dur,work)
			var total: float=Tools.EFFICIENCY[tier]+work
			if int(r["damage"])!=int(floor(total)) or int(r["durability"])!=dur-1 or not is_equal_approx(float(r["work"]),fmod(total,1.0)):
				push_error("C++ tool_strike parity failed at tier %d" % tier)
				quit(1)
				return
			work=float(r["work"])
			dur=int(r["durability"])
	if int(tool_farm.core.call("tool_strike",0,0,0.0)["damage"])!=0 or tool_farm.core.call("resource_strike",4,6,2)!=6 or tool_farm.core.call("resource_strike",6,6,1)!=-1:
		push_error("C++ worn tool or resource strike failed")
		quit(1)
		return
	tool_farm.tools["hatchet"]["durability"]=0
	if Tools.use(tool_farm,"hatchet")!=0 or Tools.repair(tool_farm,"hatchet")!="Faltam materiais para o reparo.":
		push_error("Worn tool rule failed")
		quit(1)
		return
	tool_farm.transact({},{"ironIngot":1})
	if Tools.repair(tool_farm,"hatchet")!="Machadinha reparada." or tool_farm.tools["hatchet"]["durability"]!=250:
		push_error("Tool repair failed")
		quit(1)
		return
	# Ipê: machadinha de pedra não corta; de ferro dá 1 madeira nobre e o ipê rebrota em 7 dias.
	var ipe_res=load("res://scripts/recursos_mundo.gd").new()
	var ipe_farm=load("res://scripts/fazenda_estado.gd").new()
	ipe_res.farm=ipe_farm
	var ipe_sprite:=Sprite2D.new()
	ipe_res.entries["ipe"]={"kind":"ipe","sprite":ipe_sprite,"position":Vector2.ZERO,"shape_id":0,"texture":null,"scale":Vector2.ONE,"offset":Vector2.ZERO}
	ipe_res.today=5
	var stone_try: String=ipe_res.hit("ipe","hatchet")
	ipe_farm.tools["hatchet"]={"tier":1,"durability":250,"work":0.0}
	var last:=""
	for i in 4:
		last=ipe_res.hit("ipe","hatchet")
	if not stone_try.begins_with("Este ipê é duro demais") or not last.begins_with("Ipê derrubado: 1 madeira nobre") or ipe_farm.stock.get("hardwood",0)!=1 or ipe_res.hit("ipe","hatchet")!="Este ipê está rebrotando. Volte em alguns dias.":
		push_error("Ipe rules failed: %s / %s" % [stone_try,last])
		ipe_sprite.free()
		quit(1)
		return
	ipe_res.regrow_ipes(11)
	var still: bool=ipe_farm.ipes.has("ipe")
	ipe_res.regrow_ipes(12)
	if not still or ipe_farm.ipes.has("ipe"):
		push_error("Ipe regrow failed")
		ipe_sprite.free()
		quit(1)
		return
	ipe_sprite.free()
	var tools_clone=load("res://scripts/fazenda_estado.gd").new()
	if not tools_clone.import_state(tool_farm.export_state(),5) or tools_clone.tools["hatchet"]["tier"]!=1:
		push_error("Tools save failed")
		quit(1)
		return
	print("NATIVE_TOOLS_HARDWOOD_SMOKE_OK")
	# Vale: posição de cada cenário (VALLEY_LAYOUT da V51) e integridade dos cenários importados.
	var ValeScript=load("res://scripts/vale.gd")
	var rects: Dictionary=ValeScript.layout()
	if rects.size()!=13 or ValeScript.area_at(Vector2(10,10))!="property" or ValeScript.area_at(Vector2(-10,1690))!="forest" or ValeScript.area_at(Vector2(3100,100))!="village" or ValeScript.area_at(Vector2(100,2400))!="openFields" or ValeScript.area_at(Vector2(100,-10))!="fishingLake":
		push_error("Valley layout failed")
		quit(1)
		return
	var imported:=0
	for area in rects:
		var path:="res://cenarios/%s/cenario.json" % area
		if not FileAccess.file_exists(path):
			continue
		var data: Variant=JSON.parse_string(FileAccess.get_file_as_string(path))
		var grid: Dictionary=data["grid"] if data is Dictionary else {}
		var r: Rect2=rects[area]
		if grid.is_empty() or int(grid["cols"])*16!=int(r.size.x) or int(grid["rows"])*16!=int(r.size.y) or str(grid["solid"]).length()!=int(grid["cols"])*int(grid["rows"]) or str(grid["water"]).length()!=str(grid["solid"]).length():
			push_error("Valley area data invalid: "+area)
			quit(1)
			return
		for chunk in data["ground"]:
			if not ResourceLoader.exists("res://cenarios/%s/%s" % [area,chunk["file"]]):
				push_error("Valley ground missing: %s/%s" % [area,chunk["file"]])
				quit(1)
				return
		for o in data["objs"]:
			if not ResourceLoader.exists("res://cenarios/%s/arte/%s" % [area,o["arte"]]):
				push_error("Valley art missing: %s/%s" % [area,o["arte"]])
				quit(1)
				return
		imported+=1
	if imported<1:
		push_error("No valley areas imported")
		quit(1)
		return
	print("NATIVE_VALE_SMOKE_OK %d" % imported)
	# Diário do primeiro colono: páginas liberadas por condição, gravadas no save.
	var diary_farm=load("res://scripts/fazenda_estado.gd").new()
	var diary=load("res://scripts/diario.gd").new()
	diary.farm=diary_farm
	var ok_start: bool=diary.available(0) and diary.available(1) and not diary.available(2) and not diary.available(3) and not diary.available(5) and not diary.available(6)
	diary.flag("well")
	diary.flag("harvest")
	diary.raining=true
	var ok_flags: bool=diary.available(2) and diary.available(3) and diary.available(6)
	diary_farm.diary["pages"]=[0,1,2,3]
	var ok_four: bool=diary.available(5) and not diary.available(0)
	var diary_clone=load("res://scripts/fazenda_estado.gd").new()
	var saved: Dictionary=diary_farm.export_state()
	var ok_save: bool=diary_clone.import_state(saved,1) and diary_clone.diary["pages"]==[0,1,2,3] and "well" in diary_clone.diary["flags"]
	saved["diary"]={"pages":[9],"flags":[]}
	var ok_reject: bool=not load("res://scripts/fazenda_estado.gd").new().import_state(saved,1)
	diary.free()
	if not (ok_start and ok_flags and ok_four and ok_save and ok_reject):
		push_error("Diary rules failed: %s %s %s %s %s" % [ok_start,ok_flags,ok_four,ok_save,ok_reject])
		quit(1)
		return
	print("NATIVE_DIARY_SMOKE_OK")
	# Moradores (V51): rotina, presentes e amizade, gravados no save.
	var people_farm=load("res://scripts/fazenda_estado.gd").new()
	var people=load("res://scripts/moradores.gd").new()
	people.data=JSON.parse_string(FileAccess.get_file_as_string("res://dados/moradores.json"))
	people.farm=people_farm
	# Rosa: folga no dia da estação %7==0 (dia 7); almoço 12:40–13:30; fecha às 18h.
	var pp_routine: bool=people.place("rosa",2,600.0,false)=="work" and people.place("rosa",2,770.0,false)=="plaza" and people.place("rosa",2,770.0,true)=="inn" and people.place("rosa",2,1200.0,false) in ["home","inn"] and people.place("rosa",7,600.0,false)=="stroll" and people.place("helena",7,1300.0,false)=="work"
	people.day=3
	people_farm.transact({},{"sunflower":1,"manure":1})
	var pp_rel: Dictionary=people.rel("rosa")
	pp_rel["giftDay"]=-1
	var t_loved: String=people.taste("rosa","sunflower")
	people_farm.transact({"sunflower":1},{})
	people._add_affinity("rosa",int(people.data["gift_affinity"][t_loved]))
	var pp_gift: bool=t_loved=="loved" and people.affinity("rosa")==4 and people.level_label(4)=="À vontade"
	people._add_affinity("rosa",5)
	var pp_rewards: Array=people._claim_rewards("rosa")
	var pp_reward: bool=pp_rewards.size()==1 and int(people.rel("rosa")["rewards"])==1
	var social_clone=load("res://scripts/fazenda_estado.gd").new()
	var pp_save: bool=social_clone.import_state(people_farm.export_state(),3) and int(social_clone.social["rosa"]["affinity"])==9 and social_clone.coins==100
	people.free()
	if not (pp_routine and pp_gift and pp_reward and pp_save):
		push_error("Village people rules failed: %s %s %s %s" % [pp_routine,pp_gift,pp_reward,pp_save])
		quit(1)
		return
	print("NATIVE_PEOPLE_SMOKE_OK")
	# Lojas (V51): preço com qualidade na venda, compra com saldo, regras do Bento e do Augusto.
	var Shop=load("res://scripts/loja.gd")
	var shop_data: Dictionary=JSON.parse_string(FileAccess.get_file_as_string("res://dados/moradores.json"))
	var merchants: Dictionary=shop_data["merchants"]
	var names: Dictionary=shop_data["item_names"]
	var shop_farm=load("res://scripts/fazenda_estado.gd").new()
	shop_farm.transact({},{"turnip":5})
	shop_farm.quality_gain("turnip",2,2)
	var sold: Dictionary=Shop.trade(shop_farm,merchants,"seeds","sell","turnip",5,2,names)
	var bought: Dictionary=Shop.trade(shop_farm,merchants,"seeds","buy","carrotSeeds",3,2,names)
	var broke: Dictionary=Shop.trade(shop_farm,merchants,"seeds","buy","strawberrySeeds",99,2,names)
	var early_iron: Dictionary=Shop.trade(shop_farm,merchants,"blacksmith","buy","ironIngot",1,10,names)
	var no_stone: Dictionary=Shop.trade(shop_farm,merchants,"general","sell","stone",1,2,names)
	var shop_ok: bool=sold["ok"] and shop_farm.coins==100+48-36 and bought["ok"] and shop_farm.stock.get("carrotSeeds",0)==7 and not broke["ok"] and not early_iron["ok"] and not no_stone["ok"] and Shop.catalog(merchants,"general",5)["buy"].size()==4 and Shop.catalog(merchants,"blacksmith",10)["buy"].keys()==["sickle","shovel"]
	var shop_clone=load("res://scripts/fazenda_estado.gd").new()
	shop_ok=shop_ok and shop_clone.import_state(shop_farm.export_state(),2) and shop_clone.coins==112
	if not shop_ok:
		push_error("Shop rules failed: %s / %s / %d" % [sold,bought,shop_farm.coins])
		quit(1)
		return
	print("NATIVE_SHOP_SMOKE_OK")
	# Serviços (V51): aprender projeto, contrato da Rosa, sucata do Ícaro (mesmo sorteio da V51),
	# encomenda de lingote e de melhoria ao Bento, quadro de pedidos e save compatível.
	var Services=load("res://scripts/servicos.gd")
	var sv=Services.new(shop_data)
	var sv_farm=load("res://scripts/fazenda_estado.gd").new()
	sv_farm.coins=1000
	var sv_learn: bool=sv.run(sv_farm,"learn-machine:cheesePress","bento",2,600.0)!="" and "cheesePress" in sv_farm.recipes and sv_farm.coins==940
	sv_farm.transact({},{"turnip":6})
	sv.run(sv_farm,"contract-accept","rosa",2,600.0)
	sv.run(sv_farm,"contract-deliver","rosa",2,600.0)
	var sv_partial: bool=int(sv_farm.contract["delivered"])==6 and sv_farm.coins==940
	sv_farm.transact({},{"turnip":4})
	sv.run(sv_farm,"contract-deliver","rosa",3,600.0)
	var sv_contract: bool=sv_partial and bool(sv_farm.contract["completed"]) and sv_farm.coins==1160
	var sv_scrap: bool=Services.sort_scrap(3,10)=={"nails":5,"gear":2,"hinge":1,"spring":1} and Services.sort_scrap(120,10)=={"spring":1,"gear":4,"nails":3,"hinge":1}
	sv_farm.transact({},{"scrap":12})
	sv.run(sv_farm,"scrap-sort","icaro",3,600.0)
	var sv_wait: bool=sv.run(sv_farm,"scrap-sort","icaro",3,700.0)=="" and int(sv_farm.stock.get("scrap",0))==2 and sv_farm.coins==1110
	sv.run(sv_farm,"scrap-sort","icaro",4,480.0)
	sv_scrap=sv_scrap and sv_wait and int(sv_farm.stock.get("nails",0))==5 and int(sv_farm.stock.get("gear",0))==2 and sv_farm.scrap_job.is_empty()
	sv_farm.transact({},{"ironShard":9,"ironIngot":4,"wood":2})
	sv.run(sv_farm,"smelt:iron","bento",4,500.0)
	var sv_smelt_early: bool=sv.run(sv_farm,"collect:1","bento",4,520.0)==""
	var sv_smelt: bool=sv_smelt_early and sv.run(sv_farm,"collect:1","bento",4,530.0)!="" and int(sv_farm.stock.get("ironIngot",0))==5 and sv_farm.coins==1085
	var Tools2=load("res://scripts/ferramentas_estado.gd")
	sv.run(sv_farm,"upgrade:hatchet","bento",4,600.0)
	var sv_order: bool=sv_farm.orders.size()==1 and sv_farm.coins==1005 and int(sv_farm.stock.get("ironIngot",0))==1 and not Tools2.learned(sv_farm,"hatchet")
	var sv_clone=load("res://scripts/fazenda_estado.gd").new()
	var sv_save: bool=sv_clone.import_state(sv_farm.export_state(),5) and sv_clone.orders.size()==1 and bool(sv_clone.contract["completed"]) and "cheesePress" in sv_clone.recipes
	sv.run(sv_farm,"collect:2","bento",5,600.0)
	var sv_tool: bool=int(Tools2.state(sv_farm,"hatchet")["tier"])==1 and "upgrade:hatchet:1" in sv_farm.recipes and sv_farm.orders.is_empty()
	sv_farm.transact({},{"wood":20})
	var sv_request: bool=sv.run(sv_farm,"request","tobias",5,600.0)!="" and sv_farm.coins==1095 and sv.run(sv_farm,"request","tobias",6,600.0)=="" and sv.run(sv_farm,"request","tobias",7,600.0)==""
	var old_save: Dictionary=sv_farm.export_state()
	old_save.erase("services")
	var sv_old: bool=sv_clone.import_state(old_save,7) and sv_clone.orders.is_empty() and sv_clone.contract.is_empty()
	if not (sv_learn and sv_contract and sv_scrap and sv_smelt and sv_order and sv_save and sv_tool and sv_request and sv_old):
		push_error("Village services failed: %s %s %s %s %s %s %s %s %s / %s" % [sv_learn,sv_contract,sv_scrap,sv_smelt,sv_order,sv_save,sv_tool,sv_request,sv_old,sv.last_error])
		quit(1)
		return
	print("NATIVE_SERVICES_SMOKE_OK")
	# Missões (V51): todos os testes existem, primeira colheita dá conquista e abre o próximo
	# capítulo e o paralelo "Anos no vale", registro só cresce e vai no save.
	var Missions=load("res://scripts/missoes.gd")
	var ms=Missions.new()
	var ms_all:=true
	var ms_count:=0
	for ch in ms.chapters:
		for m in ch["missions"]:
			ms_count+=1
			if not ms.tests.has(ch["id"]+"/"+m["id"]):
				ms_all=false
				push_error("Missão sem teste: %s/%s" % [ch["id"],m["id"]])
	var ms_farm=load("res://scripts/fazenda_estado.gd").new()
	var ms_none: bool=ms.track(ms_farm,1,"property").is_empty()
	for e in ["plant","fill","water","harvest"]:
		Missions.mark(ms_farm,e)
	var ms_earned: Array=ms.track(ms_farm,3,"village")
	var ms_views: Array=ms.views(ms_farm,3)
	var ms_first: bool=ms_earned.size()==1 and ms_earned[0]["id"]=="primeira-colheita" and int(ms_farm.missions["achievements"]["primeira-colheita"])==3
	var ms_open: bool=ms_views.size()==2 and ms_views[0]["chapter"]["id"]=="maos-a-obra" and ms_views[1]["chapter"]["id"]=="anos" and ms_views[1]["missions"][0]["progress"]==[3,29]
	ms_farm.transact({},{"branch":1,"fiber":1,"stone":1})
	ms.track(ms_farm,3,"property")
	ms_farm.transact({"branch":1,"fiber":1,"stone":1},{})
	var ms_kept: bool="maos-a-obra/collect" in ms_farm.missions["done"] and "village" in ms_farm.missions["areas"]
	var ms_clone=load("res://scripts/fazenda_estado.gd").new()
	var ms_save: bool=ms_clone.import_state(ms_farm.export_state(),3) and ms_clone.missions["achievements"].has("primeira-colheita")
	var ms_old: Dictionary=ms_farm.export_state()
	ms_old.erase("missions")
	ms_save=ms_save and ms_clone.import_state(ms_old,3) and ms_clone.missions.is_empty()
	if not (ms_all and ms_count==269 and ms_none and ms_first and ms_open and ms_kept and ms_save):
		push_error("Missions failed: %s %d %s %s %s %s %s" % [ms_all,ms_count,ms_none,ms_first,ms_open,ms_kept,ms_save])
		quit(1)
		return
	print("NATIVE_MISSIONS_SMOKE_OK")
	# Coleta nos cenários do vale (V51: forage.ts, orchard.ts, open-fields.ts).
	var fg_farm=load("res://scripts/fazenda_estado.gd").new()
	var fg=load("res://scripts/recursos_mundo.gd").new()
	fg.farm=fg_farm
	fg.today=40
	var fg_layout: Dictionary=ValeScript.layout()
	var fg_roots: Array=[]
	for fg_area in ["coast","orchard","openFields"]:
		var fg_objs:=Node2D.new()
		fg_objs.position=fg_layout[fg_area].position
		fg_roots.append(fg_objs)
		if fg_area=="openFields":
			for fg_ipe in fg.data()["ipes"]:
				var fg_s:=Sprite2D.new()
				fg_s.texture=load("res://arte/itens/pear.png")
				fg_s.set_meta("tex","fields-ipe")
				fg_s.position=Vector2(float(fg_ipe["x"]),float(fg_ipe["y"]))
				fg_objs.add_child(fg_s)
		fg.register_area(fg_area,fg_objs)
	var fg_sand: Dictionary=fg.entries["coast:sand-0"]
	var fg_m1: String=fg.hit("coast:sand-0","hand")
	var fg_m2: String=fg.hit("coast:sand-0","hand")
	var fg_shore: bool=int(fg_farm.stock.get("sand",0))==2 and fg_m2.begins_with("Já foi") and not fg_sand["sprite"].visible
	fg.today=41
	fg.refresh_all()
	var fg_back: bool=fg_sand["sprite"].visible and fg.hit("coast:sand-0","hand").ends_with("mochila.")
	# Pomar: dia 41 é Verão → peras dão, maçãs não; 1 fruta por colheita.
	var fg_pear:=""
	var fg_apple:=""
	for fg_id in fg.areas["orchard"]:
		if fg.entries[fg_id]["fruit"]=="pear" and fg_pear=="":
			fg_pear=fg_id
		if fg.entries[fg_id]["fruit"]=="apple" and fg_apple=="":
			fg_apple=fg_id
	var fg_fruit: bool=fg.hit(fg_pear,"hand")=="Pera na mochila." and int(fg_farm.stock.get("pear",0))==1 and fg.hit(fg_apple,"hand").ends_with("fora da estação.") and not fg.entries[fg_pear]["sprite"].visible
	# Capim dos Campos: precisa de foice; dá 2 capim fresco e volta a crescer em 3 dias.
	var fg_grass:=""
	var fg_herb:=""
	for fg_id in fg.areas["openFields"]:
		var fg_e: Dictionary=fg.entries[fg_id]
		if fg_e["kind"]=="meadow" and fg_e["patch"]=="grass" and fg_grass=="":
			fg_grass=fg_id
		if fg_e["kind"]=="meadow" and fg_e["patch"]=="herb" and fg_herb=="":
			fg_herb=fg_id
	var fg_no_sickle: bool=fg.hit(fg_grass,"hand").begins_with("Leve uma foice")
	fg_farm.transact({},{"sickle":1})
	var fg_cut: bool=fg.hit(fg_grass,"sickle").begins_with("Capim cortado") and int(fg_farm.stock.get("freshGrass",0))==2 and int(fg_load_tool(fg_farm))==249
	var fg_herb_ok: bool=fg.hit(fg_herb,"hand")=="Erva na mochila."
	fg.today=42
	var fg_growing: bool=fg.meadow_growth(fg_grass,3)<1.0 and fg.hit(fg_grass,"sickle").begins_with("Aproxime")
	# Ipê dos Campos: o registro sobrevive com o cenário fechado.
	var fg_ipe_count:=0
	for fg_id in fg.areas["openFields"]:
		if fg.entries[fg_id]["kind"]=="ipe":
			fg_ipe_count+=1
	fg_farm.ipes["openFields:ipe-0"]=42
	fg.unregister_area("openFields")
	fg.regrow_ipes(43)
	var fg_ipe_kept: bool=fg_farm.ipes.has("openFields:ipe-0") and not fg.entries.has(fg_grass)
	var fg_clone=load("res://scripts/fazenda_estado.gd").new()
	var fg_save: bool=fg_clone.import_state(fg_farm.export_state(),43) and int(fg_clone.forage.get("coast:sand-0",0))==41
	var fg_old: Dictionary=fg_farm.export_state()
	fg_old.erase("forage")
	fg_save=fg_save and fg_clone.import_state(fg_old,43) and fg_clone.forage.is_empty()
	var fg_bad: Dictionary=fg_farm.export_state()
	fg_bad["forage"]={"coast:sand-0":99}
	fg_save=fg_save and not fg_clone.import_state(fg_bad,43)
	for fg_objs in fg_roots:
		fg_objs.free()
	if not (fg_shore and fg_back and fg_fruit and fg_no_sickle and fg_cut and fg_herb_ok and fg_growing and fg_ipe_count==6 and fg_ipe_kept and fg_save and fg.areas["coast"].size()==21):
		push_error("Forage failed: %s %s %s %s %s %s %s %d %s %s %d" % [fg_shore,fg_back,fg_fruit,fg_no_sickle,fg_cut,fg_herb_ok,fg_growing,fg_ipe_count,fg_ipe_kept,fg_save,fg.areas["coast"].size()])
		quit(1)
		return
	print("NATIVE_FORAGE_SMOKE_OK")
	# Animais soltos do vale (V51 wildSpawns): mesmo sorteio do jogo publicado, corda e save.
	var WildScript=load("res://scripts/animais_vale.gd")
	var wd: Dictionary=load("res://scripts/recursos_mundo.gd").data()
	var wild_expected:={
		"forest:3":'[{"id":"wild-chicken-6","kind":"chicken","x":1680,"y":1456},{"id":"forest-goat-1","kind":"goat","x":1616,"y":1776},{"id":"farm-pig-3","kind":"pig","x":1520,"y":1072}]',
		"openFields:41":'[{"id":"wild-cow-6","kind":"cow","x":200,"y":1124},{"id":"forest-sheep-1","kind":"sheep","x":1256,"y":1220}]',
		"coast:7":'[{"id":"wild-goat-8","kind":"goat","x":2672,"y":560},{"id":"wild-chicken-10","kind":"chicken","x":2896,"y":848},{"id":"wild-chicken-9","kind":"chicken","x":1200,"y":1552}]',
		"swamp:120":'[{"id":"wild-duck-10","kind":"duck","x":2800,"y":1456},{"id":"wild-pig-9","kind":"pig","x":2000,"y":1136}]'}
	var wild_same:=true
	for key in wild_expected:
		var parts: PackedStringArray=key.split(":")
		var got: Array=WildScript.spawns(wd,parts[0],int(parts[1]),["forest-chicken-1"])
		var want: Array=JSON.parse_string(wild_expected[key])
		if got.size()!=want.size():
			wild_same=false
			continue
		for i in got.size():
			if got[i]["id"]!=want[i]["id"] or got[i]["kind"]!=want[i]["kind"] or not is_equal_approx(float(got[i]["x"]),float(want[i]["x"])) or not is_equal_approx(float(got[i]["y"]),float(want[i]["y"])):
				wild_same=false
				push_error("Sorteio diferente em %s: %s" % [key,got])
	var wf=load("res://scripts/fazenda_estado.gd").new()
	wf.recruited=["wild-cow-6"]
	wf.escort={"id":"wild-goat-8","kind":"goat"}
	var wild_taken: bool=WildScript.spawns(wd,"openFields",41,wf.recruited+["wild-goat-8"]).all(func(a): return a["id"]!="wild-cow-6")
	var wc=load("res://scripts/fazenda_estado.gd").new()
	var wild_save: bool=wc.import_state(wf.export_state(),41) and wc.recruited==["wild-cow-6"] and wc.escort["kind"]=="goat"
	var wold: Dictionary=wf.export_state()
	wold.erase("wild")
	wild_save=wild_save and wc.import_state(wold,41) and wc.recruited.is_empty() and wc.escort.is_empty()
	wold["wild"]={"recruited":["a","a"],"escort":{}}
	wild_save=wild_save and not wc.import_state(wold,41)
	if not (wild_same and wild_taken and wild_save):
		push_error("Wild animals failed: %s %s %s" % [wild_same,wild_taken,wild_save])
		quit(1)
		return
	print("NATIVE_WILD_SMOKE_OK")
	# Cavalo dos Campos (V51 horse-taming.ts): 7 dias seguidos de cesta, perda por dia sem cesta,
	# fora dos Campos ele come sozinho, nome validado, save.
	var HorseScript=load("res://scripts/cavalo.gd")
	var hf=load("res://scripts/fazenda_estado.gd").new()
	var hc=HorseScript.new()
	hc.farm=hf
	var h_first: bool=hc.feed(5).begins_with("O cavalo comeu a cesta. Confiança 1/7") and hc.feed(5).begins_with("O cavalo já comeu hoje")
	hc.feed(6)
	var h_lost: bool=hc.feeding_day(8)==1 and hc.feed(8).contains("tinha voltado a zero") and int(hf.horse["trust"])==1
	for hd in range(9,15):
		hc.feed(hd)
	var h_tamed: bool=bool(hf.horse["tamed"]) and int(hf.horse["trust"])==7
	var h_phase: bool=HorseScript.phase(1)["clearance"]==300.0 and HorseScript.phase(3)["clearance"]==170.0 and HorseScript.phase(5)["flee"]==56.0
	var h_names: bool=HorseScript.name_problem("")!="" and HorseScript.name_problem("Relâmpago d'Ouro")=="" and HorseScript.name_problem("R2")!="" and HorseScript.name_problem("Um nome grande demais")!=""
	var h_named: bool=hc.give_name("  Trovão  ").begins_with("Trovão agora tem nome") and hf.horse["name"]=="Trovão"
	var hf2=load("res://scripts/fazenda_estado.gd").new()
	var hc2=HorseScript.new()
	hc2.farm=hf2
	hc2.state()["basket"]={"x":900,"y":900,"day":20}
	var h_settle: bool=hc2.settle(20,true).is_empty() and hc2.settle(20,false).size()==1 and int(hf2.horse["trust"])==1 and hf2.horse["basket"].is_empty()
	var hclone=load("res://scripts/fazenda_estado.gd").new()
	var h_save: bool=hclone.import_state(hf.export_state(),20) and hclone.horse["name"]=="Trovão"
	var h_old: Dictionary=hf.export_state()
	h_old.erase("horse")
	h_save=h_save and hclone.import_state(h_old,20) and hclone.horse.is_empty()
	h_old["horse"]={"trust":7,"last_fed":14,"tamed":false,"name":"","basket":{},"riding":false}
	h_save=h_save and not hclone.import_state(h_old,20)
	h_old["horse"]={"trust":7,"last_fed":14,"tamed":true,"name":"Trovão","basket":{},"riding":true}
	h_save=h_save and not hclone.import_state(h_old,20)
	hc.free()
	hc2.free()
	var h_missions=load("res://scripts/missoes.gd").new()
	h_missions.f=hf
	h_missions.log=load("res://scripts/missoes.gd").new_log()
	var h_mission_ok: bool=h_missions.tests["cavalo/tame"].call(h_missions) and h_missions.tests["cavalo/basket"].call(h_missions)
	if not (h_first and h_lost and h_tamed and h_phase and h_names and h_named and h_settle and h_save and h_mission_ok):
		push_error("Horse failed: %s %s %s %s %s %s %s %s %s" % [h_first,h_lost,h_tamed,h_phase,h_names,h_named,h_settle,h_save,h_mission_ok])
		quit(1)
		return
	print("NATIVE_HORSE_SMOKE_OK")
	# Colmeias nos ipês (V51 beekeeping.ts: mesmo sorteio de enxame) e árvores plantadas (tree-growth.ts).
	var HivesScript=load("res://scripts/colmeias_ipe.gd")
	var bee_same: bool=HivesScript.swarm_day({"id":1,"ipe":"ipe-0","x":1240,"y":470,"day":3},200)==13 and HivesScript.swarm_day({"id":2,"ipe":"ipe-1","x":1700,"y":745,"day":10},200)==15 and HivesScript.swarm_day({"id":7,"ipe":"ipe-3","x":790,"y":1400,"day":41},200)==51 and HivesScript.swarm_day({"id":1,"ipe":"ipe-0","x":1240,"y":470,"day":3},12)==0
	var TreesScript=load("res://scripts/arvores.gd")
	var tree_row:={"id":"growth-1","x":20,"y":30,"species":"oak","planted":1440.0,"phase":"growing","hits":0}
	var tree_stages: bool=TreesScript.stage(tree_row,1440.0)==0 and TreesScript.stage(tree_row,2880.0)==1 and TreesScript.stage(tree_row,1440.0*4)==2 and TreesScript.stage(tree_row,1440.0*8)==3
	var bt=load("res://scripts/fazenda_estado.gd").new()
	bt.bees={"next_id":2,"traps":[{"id":1,"ipe":"ipe-0","x":1240,"y":470,"day":3}]}
	bt.trees={"seq":1,"list":[tree_row]}
	var btc=load("res://scripts/fazenda_estado.gd").new()
	var bt_save: bool=btc.import_state(bt.export_state(),20) and btc.bees["traps"].size()==1 and btc.trees["list"][0]["species"]=="oak"
	var bt_old: Dictionary=bt.export_state()
	bt_old.erase("bees")
	bt_old.erase("trees")
	bt_save=bt_save and btc.import_state(bt_old,20) and btc.bees.is_empty() and btc.trees.is_empty()
	bt_old["bees"]={"next_id":3,"traps":[{"id":1,"ipe":"ipe-0","x":1,"y":1,"day":3},{"id":2,"ipe":"ipe-0","x":1,"y":1,"day":3}]}
	bt_save=bt_save and not btc.import_state(bt_old,20)
	bt_old.erase("bees")
	bt_old["trees"]={"seq":1,"list":[tree_row,tree_row]}
	bt_save=bt_save and not btc.import_state(bt_old,20)
	var bt_missions=load("res://scripts/missoes.gd").new()
	bt_missions.f=bt
	bt_missions.log=load("res://scripts/missoes.gd").new_log()
	var bt_mission: bool=bt_missions.tests["coletor/tree"].call(bt_missions) and bt_missions.tests["colmeia/place"].call(bt_missions)
	if not (bee_same and tree_stages and bt_save and bt_mission):
		push_error("Hives/trees failed: %s %s %s %s" % [bee_same,tree_stages,bt_save,bt_mission])
		quit(1)
		return
	print("NATIVE_HIVES_TREES_SMOKE_OK")
	# Mina Antiga (V51 underground-layout/geology/renewal): mesmos blocos, minérios, colisão, escuridão
	# e a mesma rocha renascendo nas galerias secundárias.
	var Geo=load("res://scripts/mina_geologia.gd")
	var mseed: int=Geo.seed_for("Celina",3)
	var ml: Dictionary=Geo.layout(mseed)
	var mrock:=0
	var mz1:=0
	var mz2:=0
	var mchk:=0
	for i in ml["rock"].size():
		mrock+=ml["rock"][i]
		if ml["zone"][i]==1: mz1+=1
		if ml["zone"][i]==2: mz2+=1
		if ml["rock"][i]==1: mchk=(mchk*31+i)%1000000007
	var mstate: Dictionary=Geo.new_state(mseed)
	var mcounts:={"stone":0,"iron":0,"gold":0,"blackMetal":0}
	for y in Geo.HEIGHT:
		for x in Geo.WIDTH:
			if ml["rock"][Geo.cell_index(x,y)]==1:
				mcounts[Geo.material_at(mstate,x,y)]+=1
	var mmasks:=0
	for y in range(100,140):
		for x in range(60,100):
			mmasks=(mmasks*17+Geo.wall_mask(mstate,x,y))%1000003
	var mblocked:=0
	for y in range(5400,5600,7):
		for x in range(2400,2700,5):
			if Geo.blocked(mstate,x,y): mblocked+=1
	var mhall:=0
	for y in range(150,512,6):
		for x in range(0,768,6):
			if Geo.hall_blocked(x,y): mhall+=1
	var md1: Dictionary=Geo.darkness(3000,false)
	var md2: Dictionary=Geo.darkness(800,true)
	var mine_geo: bool=mseed==145910960 and mrock==27376 and mz1==15778 and mz2==7134 and mchk==805019676 and mcounts=={"stone":21693,"iron":5117,"gold":556,"blackMetal":10} and absf(Geo.mine_hash(mseed,5,9)-0.8064009470399469)<1e-12 and mmasks==619957 and mblocked==410 and mhall==4729 and absf(md1["alpha"]-0.7391666666666666)<1e-9 and absf(md1["radius"]-83.69444444444444)<1e-9 and absf(md2["alpha"]-0.9825581395348837)<1e-9 and absf(md2["radius"]-139.3953488372093)<1e-9
	var renew_cells:=[16022,16023,16024,16025,16026,16027,16028,16029,16030,16031,16037,16038,16039,16040,16041,16042,16043,16044,16045,16046,16047,16048,16049,16050,16051,16052,16053,16054,16055,16056,16057,16058,16059,16060,16061,16062,16115,16116,16117,16118]
	var rmine: Dictionary=Geo.new_state(mseed)
	for i in renew_cells:
		var cp: Vector2i=Geo.cell_point(i)
		rmine["changes"][str(i)]={"mineral":Geo.material_at(rmine,cp.x,cp.y),"dug":true,"dugDay":3}
	rmine["revision"]=40
	rmine["expedition"]={"id":1,"inside":false,"enteredDay":3,"exitedDay":3}
	var rcount: int=Geo.begin_expedition(rmine,10,[Geo.ENTRY+Geo.MINE_ARRIVAL,Geo.MINING_ENTRY])
	var renewed: Array=[]
	for k in rmine["changes"]:
		if rmine["changes"][k].has("cycle"):
			renewed.append([int(k),rmine["changes"][k]["mineral"]])
	renewed.sort()
	var mine_renew: bool=rcount==14 and renewed==[[16022,"iron"],[16023,"iron"],[16024,"stone"],[16025,"iron"],[16037,"stone"],[16038,"stone"],[16039,"stone"],[16040,"stone"],[16041,"stone"],[16042,"iron"],[16115,"stone"],[16116,"stone"],[16117,"stone"],[16118,"stone"]] and rmine["renewal"]=={"day":10,"count":14,"sequence":1,"lastRegeneratedDay":10} and rmine["expedition"]=={"id":2,"inside":true,"enteredDay":10}
	var mine_drop: bool=Geo.metal_drop("iron","mine-145910960-12345")=={"ironShard":1} and Geo.metal_drop("gold","x")=={"goldShard":1} and Geo.can_mine(0,"iron") and not Geo.can_mine(0,"gold") and Geo.can_mine(1,"gold") and not Geo.can_mine(1,"blackMetal")
	var mf=load("res://scripts/fazenda_estado.gd").new()
	mf.mine=rmine
	var mc=load("res://scripts/fazenda_estado.gd").new()
	var mine_save: bool=mc.import_state(mf.export_state(),10) and mc.mine["renewal"]["count"]==14
	var mold: Dictionary=mf.export_state()
	mold.erase("mine")
	mine_save=mine_save and mc.import_state(mold,10) and mc.mine.is_empty()
	mold["mine"]={"version":1,"seed":mseed,"changes":{"0":{"dug":true}},"revision":1}
	mine_save=mine_save and not mc.import_state(mold,10)
	mold["mine"]={"version":1,"seed":mseed,"changes":{"16022":{"hits":7}},"revision":1}
	mine_save=mine_save and not mc.import_state(mold,10)
	var mm=load("res://scripts/missoes.gd").new()
	mm.f=mf
	mm.log=load("res://scripts/missoes.gd").new_log()
	mm.log["areas"].append("mine")
	var mine_mission: bool=mm.tests["luz-no-escuro/mine"].call(mm) and not "luz-no-escuro/mine" in load("res://scripts/missoes.gd").UNAVAILABLE
	if not (mine_geo and mine_renew and mine_drop and mine_save and mine_mission):
		push_error("Mine failed: %s %s %s %s %s" % [mine_geo,mine_renew,mine_drop,mine_save,mine_mission])
		quit(1)
		return
	print("NATIVE_MINE_SMOKE_OK")
	print("NATIVE_KITCHEN_SMOKE_OK")
	print("NATIVE_MACHINES_SMOKE_OK")
	print("NATIVE_FISHING_SMOKE_OK")
	print("NATIVE_ANIMALS_SMOKE_OK")
	print("NATIVE_HOME_SMOKE_OK")
	print("NATIVE_BUILD_SMOKE_OK")
	print("NATIVE_RESOURCE_SMOKE_OK")
	print("NATIVE_INVENTORY_SMOKE_OK")
	print("NATIVE_FARM_SMOKE_OK")
	print("NATIVE_LIGHT_SMOKE_OK")
	print("NATIVE_WORLD_SMOKE_OK")
	print("NATIVE_SMOKE_OK")
	quit(0)

static func fg_load_tool(farm) -> int:
	return int(load("res://scripts/ferramentas_estado.gd").state(farm,"sickle")["durability"])
