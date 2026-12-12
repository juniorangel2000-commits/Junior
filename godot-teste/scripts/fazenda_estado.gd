extends RefCounted
const CATALOG := {"turnip":{"name":"Nabo","days":4,"mask":1,"seed":"seeds","harvest":"turnip","yield_count":1,"regrow":0,"seed_return":1},"lettuce":{"name":"Alface","days":4,"mask":1,"seed":"lettuceSeeds","harvest":"lettuce","yield_count":1,"regrow":0,"seed_return":0},"carrot":{"name":"Cenoura","days":6,"mask":1,"seed":"carrotSeeds","harvest":"carrot","yield_count":1,"regrow":0,"seed_return":0},"bean":{"name":"Feijão","days":7,"mask":3,"seed":"beanSeeds","harvest":"bean","yield_count":1,"regrow":4,"seed_return":0},"tomato":{"name":"Tomate","days":7,"mask":2,"seed":"tomatoSeeds","harvest":"tomato","yield_count":1,"regrow":4,"seed_return":0},"corn":{"name":"Milho","days":8,"mask":2,"seed":"cornSeeds","harvest":"corn","yield_count":1,"regrow":4,"seed_return":0},"wheat":{"name":"Trigo","days":6,"mask":6,"seed":"wheatSeeds","harvest":"wheat","yield_count":1,"regrow":0,"seed_return":0},"watermelon":{"name":"Melancia","days":12,"mask":2,"seed":"watermelonSeeds","harvest":"watermelon","yield_count":1,"regrow":0,"seed_return":0},"sweetPotato":{"name":"Batata-doce","days":8,"mask":4,"seed":"sweetPotatoSeeds","harvest":"sweetPotato","yield_count":1,"regrow":0,"seed_return":0},"pumpkin":{"name":"Abóbora","days":10,"mask":4,"seed":"pumpkinSeeds","harvest":"pumpkin","yield_count":1,"regrow":0,"seed_return":0},"oat":{"name":"Aveia","days":6,"mask":12,"seed":"oatSeeds","harvest":"oat","yield_count":1,"regrow":0,"seed_return":0},"chamomile":{"name":"Camomila","days":6,"mask":4,"seed":"chamomileSeeds","harvest":"chamomile","yield_count":1,"regrow":0,"seed_return":0},"kale":{"name":"Couve","days":5,"mask":8,"seed":"kaleSeeds","harvest":"kale","yield_count":1,"regrow":0,"seed_return":0},"cabbage":{"name":"Repolho","days":9,"mask":8,"seed":"cabbageSeeds","harvest":"cabbage","yield_count":1,"regrow":0,"seed_return":0},"strawberry":{"name":"Morango","days":8,"mask":1,"seed":"strawberrySeeds","harvest":"strawberry","yield_count":1,"regrow":4,"seed_return":0},"daisy":{"name":"Margarida","days":5,"mask":1,"seed":"daisySeeds","harvest":"daisy","yield_count":1,"regrow":0,"seed_return":0},"sunflower":{"name":"Girassol","days":8,"mask":6,"seed":"sunflowerSeeds","harvest":"sunflower","yield_count":1,"regrow":0,"seed_return":0},"mint":{"name":"Hortelã","days":5,"mask":3,"seed":"mintSeeds","harvest":"mint","yield_count":1,"regrow":4,"seed_return":0},"cotton":{"name":"Algodão","days":10,"mask":6,"seed":"cottonSeeds","harvest":"cotton","yield_count":1,"regrow":0,"seed_return":0}}
const CAPACITY := 30
const WATER_CAPACITY := 8
var water_charges := 0
var quickbar: Array = ["hand","hoe","seeds","wateringCan","hatchet","pickaxe","","",""]
var stock: Dictionary = {"hoe":1,"wateringCan":1,"seeds":12,"lettuceSeeds":4,"carrotSeeds":4,"beanSeeds":4,"hatchet":1,"pickaxe":1}
var plots: Dictionary = {}
var resource_progress: Dictionary = {}
var buildings: Dictionary = {}
var chest: Dictionary = {}
var item_quality: Dictionary = {}
var fish_records: Dictionary = {}
var orchard: Dictionary = {}
## Diário do primeiro colono (scripts/diario.gd): páginas achadas e marcos que liberam páginas.
var diary: Dictionary = {}
## Moradores (scripts/moradores.gd): amizade por morador, histórias, coroas e receitas aprendidas.
var social: Dictionary = {}
var stories: Dictionary = {}
var coins: int = 100
var recipes: Array = []
## Serviços (scripts/servicos.gd): contrato da Rosa, encomendas do Bento, sucata do Ícaro,
## quadro de pedidos (morador -> ciclo concluído), prato do dia vendido e aulas de pesca.
var contract: Dictionary = {}
## Registro das missões e conquistas (scripts/missoes.gd).
var missions: Dictionary = {}
var orders: Array = []
var order_seq: int = 0
var scrap_job: Dictionary = {}
var requests: Dictionary = {}
var dish_day: int = 0
var fishing_skill: int = 0
## Estoque do Bento já comprado neste ciclo (item -> {cycle, remaining}).
var shop_stock: Dictionary = {}
var tools: Dictionary = {}
var ipes: Dictionary = {}
## Coleta nos cenários do vale: id do ponto ("coast:shell-3") → último dia recolhido.
var forage: Dictionary = {}
## Animais do vale (V0.29): ids já trazidos para a propriedade e o que está na corda agora.
var recruited: Array = []
var escort: Dictionary = {}
## Cavalo dos Campos (V0.30): confiança, cesta no chão, nome e se está montado.
var horse: Dictionary = {}
## Colmeias nos ipês e árvores plantadas (V0.31).
var bees: Dictionary = {}
var trees: Dictionary = {}
## Mina Antiga (V0.32): estado do subsolo da V51 (semente, alterações, expedições).
var mine: Dictionary = {}
const Tools=preload("res://scripts/ferramentas_estado.gd")
var machine_jobs: Dictionary = {}
const Kitchen=preload("res://scripts/cozinha_estado.gd")
var nutrition=Kitchen.new()
const Machines=preload("res://scripts/maquinas_estado.gd")
var livestock=preload("res://scripts/criacao_estado.gd").new()
var core: Object

func _init() -> void:
	if ClassDB.class_exists("AfterRainWorld"):
		core=ClassDB.instantiate("AfterRainWorld")
	var start: Rect2i=preload("res://scripts/mapa_fazenda.gd").START_PLOTS
	for y in range(start.position.y,start.end.y):
		for x in range(start.position.x,start.end.x):
			plots[Vector2i(x,y)]={}

static var _v51_items: Array=[]
static func v51_items() -> Array:
	if _v51_items.is_empty() and FileAccess.file_exists("res://dados/moradores.json"):
		var d: Variant=JSON.parse_string(FileAccess.get_file_as_string("res://dados/moradores.json"))
		if d is Dictionary:
			_v51_items=d["item_names"].keys()
	return _v51_items

func quality_counts(item: String,total: int) -> Dictionary:
	var entry: Dictionary=item_quality.get(item,{})
	var good:=mini(maxi(0,int(entry.get("good",0))),total)
	var excellent:=mini(maxi(0,int(entry.get("excellent",0))),total-good)
	var seen:=maxi(0,int(entry.get("seen",total)))
	var drop:=maxi(0,seen-total)
	var common:=maxi(0,seen-good-excellent)
	drop-=mini(drop,common)
	var remove_good:=mini(drop,good)
	good-=remove_good
	drop-=remove_good
	excellent-=mini(drop,excellent)
	return {"common":maxi(0,total-good-excellent),"good":good,"excellent":excellent}

func _sync_quality(item: String) -> void:
	var total:=int(stock.get(item,0))
	var counts:=quality_counts(item,total)
	if counts["good"]+counts["excellent"]==0:
		item_quality.erase(item)
	else:
		item_quality[item]={"good":counts["good"],"excellent":counts["excellent"],"seen":total}

func quality_gain(item: String,q: int,n: int=1) -> void:
	if n<=0 or q<0 or q>2:
		return
	var total:=int(stock.get(item,0))
	var before:=quality_counts(item,total-n)
	var good:=int(before["good"])+(n if q==1 else 0)
	var excellent:=int(before["excellent"])+(n if q==2 else 0)
	if good+excellent<=0:
		item_quality.erase(item)
	else:
		item_quality[item]={"good":good,"excellent":excellent,"seen":total}

## Regras de qualidade da V51 (src/systems/item-quality.ts): 0 comum, 1 bom, 2 excelente;
## o mesmo fator multiplica preço e vigor. Receitas usam primeiro as melhores unidades e o
## produto sai com a média (para baixo) dos ingredientes que têm qualidade.
const QUALITY_FACTOR:=[1.0,1.25,1.5]
const QUALITY_NAMES:=["comum","bom","excelente"]
## Produtos de animal e de máquina que passam qualidade adiante (ANIMAL_QUALITY_ITEMS da V51,
## mais as colheitas do catálogo). O peixe entra porque o protótipo dá qualidade por tamanho.
const QUALITY_ITEMS:=["egg","duckEgg","milk","goatMilk","wool","cheese","goatCheese","butter","yarn","woolCloth","flour","cornmeal","oatFlakes","strawberryJam","watermelonJam","fish"]

static func passes_quality(item: String) -> bool:
	if item in QUALITY_ITEMS:
		return true
	for def in CATALOG.values():
		if def["harvest"]==item:
			return true
	return false

static func average_quality(qs: Array) -> int:
	if qs.is_empty():
		return 0
	var sum:=0
	for q in qs:
		sum+=int(q)
	return int(floor(float(sum)/float(qs.size())))

## Qualidades das `n` melhores unidades, sem mexer em nada.
func peek_best(item: String,n: int) -> Array[int]:
	var c:=quality_counts(item,int(stock.get(item,0)))
	var out: Array[int]=[]
	for pair in [[2,int(c["excellent"])],[1,int(c["good"])],[0,int(c["common"])]]:
		for i in pair[1]:
			if out.size()>=n:
				return out
			out.append(pair[0])
	return out

## Separa as `n` melhores unidades no registro; o chamador tira as unidades da mochila em seguida.
func take_best(item: String,n: int) -> Array[int]:
	var total:=int(stock.get(item,0))
	var taken:=peek_best(item,n)
	var c:=quality_counts(item,total)
	var good:=int(c["good"])-taken.count(1)
	var excellent:=int(c["excellent"])-taken.count(2)
	if good+excellent<=0:
		item_quality.erase(item)
	else:
		item_quality[item]={"good":good,"excellent":excellent,"seen":maxi(0,total-n)}
	return taken

## Transação que gasta primeiro as melhores unidades; devolve a qualidade média dos ingredientes
## com qualidade (0 se nenhum tem) ou -1 se faltou algo (nada muda nesse caso).
func transact_quality(cost: Dictionary,gain: Dictionary) -> int:
	var backup:=item_quality.duplicate(true)
	var qs: Array=[]
	for item in cost:
		var taken:=take_best(str(item),int(cost[item]))
		if passes_quality(str(item)):
			qs.append_array(taken)
	if not transact(cost,gain):
		item_quality=backup
		return -1
	return average_quality(qs)

## Valor de venda de `n` unidades (as melhores primeiro) com o fator de qualidade da V51.
func sale_value(item: String,n: int,price: int) -> int:
	var total:=0
	for q in peek_best(item,n):
		total+=int(round(float(price)*QUALITY_FACTOR[q]))
	return total

func quality_label(item: String) -> String:
	var c:=quality_counts(item,int(stock.get(item,0)))
	var parts: Array[String]=[]
	if c["excellent"]>0: parts.append("%d excelentes" % c["excellent"])
	if c["good"]>0: parts.append("%d bons" % c["good"])
	if c["common"]>0: parts.append("%d comuns" % c["common"])
	return " · ".join(parts)

func transact(cost: Dictionary,gain: Dictionary) -> bool:
	var next := stock.duplicate()
	for side in range(2):
		var items: Dictionary=cost if side==0 else gain
		for key in items:
			if not key is String or not items[key] is int or items[key]<0:
				return false
			var amount:=int(next.get(key,0))+int(items[key])*(-1 if side==0 else 1)
			if amount<0 or amount>999999:
				return false
			next[key]=amount
	var used:=0
	for value in next.values():
		if value>0:
			used+=1
	if used>CAPACITY:
		return false
	stock=next
	for item in cost.keys()+gain.keys():
		_sync_quality(str(item))
	return true

func prepare(tile: Vector2i,restore: bool=false) -> String:
	if stock.get("hoe",0)<1:
		return "Precisa de enxada."
	if not restore and not plots.has(tile) and int(Tools.state(self,"hoe")["durability"])<=0:
		return Tools.worn_message("hoe")
	if restore:
		if not plots.has(tile) or not plots[tile].is_empty():
			return "Canteiro indisponível."
		plots.erase(tile)
		return "Solo restaurado."
	if plots.has(tile):
		return "Terra já preparada."
	plots[tile]={}
	Tools.use(self,"hoe")
	return "Canteiro preparado."

func plant(tile: Vector2i,id: String,day: int) -> String:
	if not CATALOG.has(id) or not plots.has(tile):
		return "Prepare a terra primeiro."
	if not plots[tile].is_empty():
		return "Já existe uma planta."
	var def: Dictionary=CATALOG[id]
	if (int(def["mask"]) & (1 << (int((day-1)/28.0)%4)))==0:
		return "Cultivo fora de estação."
	if not transact({def["seed"]:1},{}):
		return "Sem sementes."
	plots[tile]={"id":id,"day":day,"days":0,"watered":is_instance_valid(core) and bool(core.call("rain_for_day",day)),"missed":0}
	return "%s plantado." % def["name"]

func water(tile: Vector2i) -> String:
	if stock.get("wateringCan",0)<1:
		return "Precisa de regador."
	var crop: Dictionary=plots.get(tile,{})
	if crop.is_empty():
		return "Plante primeiro."
	if crop["watered"]:
		return "Já está regado."
	if water_charges<=0:
		return "Regador vazio. Abasteça no poço ou rio."
	water_charges-=1
	crop["watered"]=true
	return "Terra regada."

func harvest(tile: Vector2i) -> String:
	var crop: Dictionary=plots.get(tile,{})
	if crop.is_empty():
		return "Não há planta."
	var def: Dictionary=CATALOG[crop["id"]]
	if crop["days"]<def["days"]:
		return "%s: faltam %d dias regados." % [def["name"],def["days"]-crop["days"]]
	var gain: Dictionary={def["harvest"]:int(def["yield_count"])}
	if def["seed_return"]>0:
		gain[def["seed"]]=int(def["seed_return"])
	if not transact({},gain):
		return "Mochila cheia."
	if def["regrow"]>0:
		crop["days"]=def["days"]-def["regrow"]
		crop["missed"]=0
	else:
		plots[tile]={}
	return "Colheita: %s +%d" % [def["name"],def["yield_count"]]

func advance(day: int) -> void:
	if not is_instance_valid(core):
		return
	for tile in plots:
		var crop: Dictionary=plots[tile]
		if crop.is_empty() or crop["day"]>=day:
			continue
		var def: Dictionary=CATALOG[crop["id"]]
		var result: Dictionary=core.call("settle_crop",crop["day"],day,crop["days"],def["days"],def["mask"],crop["watered"])
		if not result["alive"]:
			plots[tile]={}
			continue
		for key in ["day","days","watered"]:
			crop[key]=result[key]
		crop["missed"]=mini(999,int(crop["missed"])+int(result["missed"]))

func stage(crop: Dictionary) -> int:
	var growth:=float(crop["days"])/float(CATALOG[crop["id"]]["days"])
	return 0 if growth<=0.0 else (4 if growth>=1.0 else (3 if growth>=2.0/3.0 else (2 if growth>=1.0/3.0 else 1)))

## Serviços salvos: campo opcional (saves antigos não têm).
static func valid_services(v: Variant,today: int) -> bool:
	if not v is Dictionary:
		return false
	var c: Variant=v.get("contract",{})
	if not c is Dictionary or (not c.is_empty() and (not c.get("day") is int or not c.get("due") is int or not c.get("delivered") is int or not c.get("completed") is bool or int(c["delivered"])<0 or int(c["delivered"])>10)):
		return false
	var o: Variant=v.get("orders",[])
	if not o is Array or o.size()>32:
		return false
	for e in o:
		if not e is Dictionary or not e.get("id") is int or not e.get("kind") in ["smelt","tool"] or not (e.get("ready") is float or e.get("ready") is int):
			return false
		if e["kind"]=="smelt" and (not e.get("metal") in ["iron","gold","blackMetal"] or not e.get("qty") is int):
			return false
		if e["kind"]=="tool" and (not e.get("tool") in ["hatchet","pickaxe","hoe"] or not e.get("tier") is int or int(e["tier"])<1 or int(e["tier"])>3):
			return false
	var sj: Variant=v.get("scrap_job",{})
	if not sj is Dictionary or (not sj.is_empty() and (not sj.get("day") is int or not sj.get("count") is int or int(sj["count"])<1 or int(sj["count"])>10 or int(sj["day"])>today)):
		return false
	var rq: Variant=v.get("requests",{})
	if not rq is Dictionary or rq.size()>16:
		return false
	for k in rq:
		if not k is String or not rq[k] is int:
			return false
	for k in ["order_seq","dish_day","fishing_skill"]:
		if not v.get(k,0) is int or int(v.get(k,0))<0:
			return false
	return int(v.get("fishing_skill",0))<=2

func export_state() -> Dictionary:
	return {"stock":stock.duplicate(true),"plots":plots.duplicate(true),"water_charges":water_charges,"quickbar":quickbar.duplicate(),"resource_progress":resource_progress.duplicate(true),"buildings":buildings.duplicate(true),"chest":chest.duplicate(true),"item_quality":item_quality.duplicate(true),"livestock":livestock.export_state(),"fish_records":fish_records.duplicate(true),"machine_jobs":machine_jobs.duplicate(true),"nutrition":nutrition.export_state(),"orchard":orchard.duplicate(),"tools":tools.duplicate(true),"ipes":ipes.duplicate(),"diary":diary.duplicate(true),"social":social.duplicate(true),"stories":stories.duplicate(),"coins":coins,"recipes":recipes.duplicate(),"shop_stock":shop_stock.duplicate(true),"services":{"contract":contract.duplicate(),"orders":orders.duplicate(true),"order_seq":order_seq,"scrap_job":scrap_job.duplicate(),"requests":requests.duplicate(),"dish_day":dish_day,"fishing_skill":fishing_skill},"missions":missions.duplicate(true),"forage":forage.duplicate(),"wild":{"recruited":recruited.duplicate(),"escort":escort.duplicate()},"horse":horse.duplicate(true),"bees":bees.duplicate(true),"trees":trees.duplicate(true),"mine":mine.duplicate(true)}

func import_state(data: Dictionary,today: int) -> bool:
	var s=data.get("stock")
	var p=data.get("plots")
	if not s is Dictionary or not p is Dictionary or p.size()>6912:
		return false
	var allowed:=["hoe","wateringCan","hatchet","pickaxe","wood","stone","branch","log","plank","scrap","fiber","ironShard","fertilizer","oakSeed","pineSeed","herb","mushroom","cord","flakedStone","handle","peg","hammer","blade","handsaw","board","furniture","doorKit","windowKit","hardwood","hay","egg","duckEgg","milk","goatMilk","wool","manure","feather","milkPail","shears","ironIngot","fishingRod","bait","fish","cloth"]
	for item in ["cheesePress","butterChurn","spinningWheel","loom","clayOven","preserveKeg","waxPress","composter","stoneMill","forge","board","ironIngot","peg","spring","gear","ironShard","cord","hardwood","stone","wood","nails","hinge","metalPart","scrap","strawberry","honey","strawberryJam","watermelon","watermelonJam","beeswax","candle","manure","freshGrass","fertilizer","fiber","milk","cheese","goatMilk","goatCheese","butter","wool","yarn","woolCloth","wheat","flour","corn","cornmeal","oat","oatFlakes","egg","homemadeBread","cornBroa","carrot","carrotCake","duckEgg","strawberryPie","apple","applePie","honeyCake","ironOre","goldShard","goldOre","blackMetalShard","blackMetalOre","lantern"]:
		if not item in allowed:
			allowed.append(item)
	allowed.append("campfire")
	for item in ["beehive","pear","orange","goldIngot","blackMetalIngot"]:
		if not item in allowed:
			allowed.append(item)
	for id in Kitchen.DISHES:
		if not id in allowed:
			allowed.append(id)
		for ingredient in Kitchen.DISHES[id]["ingredients"]:
			if not ingredient in allowed:
				allowed.append(ingredient)
	for def in CATALOG.values():
		allowed.append(def["seed"])
		allowed.append(def["harvest"])
	# Todos os itens da V51 (comprados nas lojas, presentes e histórias dos moradores).
	for item in v51_items():
		if not item in allowed:
			allowed.append(item)
	var used:=0
	for key in s:
		if not key in allowed or not s[key] is int or s[key]<0 or s[key]>999999:
			return false
		if s[key]>0:
			used+=1
	if used>CAPACITY:
		return false
	for tile in p:
		if not tile is Vector2i or tile.x<1 or tile.x>94 or tile.y<1 or tile.y>70 or not p[tile] is Dictionary:
			return false
		var crop: Dictionary=p[tile]
		if crop.is_empty():
			continue
		if not CATALOG.has(crop.get("id","")):
			return false
		for field in ["day","days","missed"]:
			if not crop.get(field) is int:
				return false
		if crop["day"]<1 or crop["day"]>today or crop["days"]<0 or crop["days"]>CATALOG[crop["id"]]["days"] or crop["missed"]<0 or crop["missed"]>999 or not crop.get("watered") is bool:
			return false
	var charges: Variant=data.get("water_charges",0)
	var slots: Variant=data.get("quickbar",["hand","hoe","seeds","wateringCan","hatchet","pickaxe","","",""])
	if not charges is int or charges<0 or charges>WATER_CAPACITY or not slots is Array or slots.size()!=9:
		return false
	for item in slots:
		if not item is String or (item!="" and item!="hand" and not item in allowed):
			return false
	var resources: Variant=data.get("resource_progress",{})
	if not resources is Dictionary or resources.size()>2000:
		return false
	for key in resources:
		if not key is String or key.length()>120 or not resources[key] is Dictionary:
			return false
		var record: Dictionary=resources[key]
		if not record.get("stage") is int or record["stage"]<0 or record["stage"]>2 or not record.get("hits") is int or record["hits"]<0 or record["hits"]>5:
			return false
	var pieces: Variant=data.get("buildings",{})
	if not pieces is Dictionary or pieces.size()>2000:
		return false
	var occupied: Dictionary={}
	for tile in pieces:
		if not tile is Vector2i or tile.x<1 or tile.x>94 or tile.y<1 or tile.y>70 or not pieces[tile] is Dictionary:
			return false
		var piece: Dictionary=pieces[tile]
		if (not piece.get("kind","") in ["fence","gate","workbench","constructionBench","bench","campfire"] and not Machines.MACHINES.has(piece.get("kind",""))) or not piece.get("rotation") is int or piece["rotation"]<0 or piece["rotation"]>3 or not piece.get("open") is bool:
			return false
		var cells: Array=[tile]
		if piece["kind"] in ["workbench","constructionBench"] or (Machines.MACHINES.has(piece["kind"]) and Machines.MACHINES[piece["kind"]]["width"]==2):
			cells.append(tile+(Vector2i.RIGHT if piece["rotation"]%2==0 else Vector2i.DOWN))
		for cell in cells:
			if cell.x>94 or cell.y>70 or occupied.has(cell) or p.has(cell):
				return false
			occupied[cell]=true
	var jobs: Variant=data.get("machine_jobs",{})
	if not Machines.valid_jobs(jobs,pieces,today):
		return false
	var qledger: Variant=data.get("item_quality",{})
	if not qledger is Dictionary or qledger.size()>60:
		return false
	for item in qledger:
		var q: Variant=qledger[item]
		if not item is String or not s.has(item) or not q is Dictionary or not q.has("good") or not q.has("excellent") or not q.has("seen") or not q["good"] is int or not q["excellent"] is int or not q["seen"] is int or q["good"]<0 or q["excellent"]<0 or q["seen"]<0 or q["good"]+q["excellent"]>s[item] or q["seen"]<s[item]:
			return false
	var box: Variant=data.get("chest",{})
	if not box is Dictionary or box.size()>60:
		return false
	for key in box:
		if not key in allowed or not box[key] is int or box[key]<0 or box[key]>999999:
			return false
	# Pomar: id da árvore → último dia colhido (campo opcional; saves antigos não têm).
	var picked: Variant=data.get("orchard",{})
	if not picked is Dictionary or picked.size()>256:
		return false
	for key in picked:
		if not key is String or not picked[key] is int or picked[key]<1 or picked[key]>today:
			return false
	# Ferramentas (nível/desgaste) e ipês derrubados: campos opcionais, saves antigos não têm.
	var tool_states: Variant=data.get("tools",{})
	if not Tools.valid(tool_states):
		return false
	var felled: Variant=data.get("ipes",{})
	if not felled is Dictionary or felled.size()>64:
		return false
	for key in felled:
		if not key is String or not felled[key] is int or felled[key]<1 or felled[key]>today:
			return false
	# Coleta no vale (V0.29): campo opcional, saves antigos não têm.
	var gathered: Variant=data.get("forage",{})
	if not gathered is Dictionary or gathered.size()>4096:
		return false
	for key in gathered:
		if not key is String or key.length()>96 or not ":" in key or not gathered[key] is int or gathered[key]<1 or gathered[key]>today:
			return false
	# Animais do vale (V0.29): campo opcional.
	var wild_data: Variant=data.get("wild",{"recruited":[],"escort":{}})
	if not valid_wild(wild_data):
		return false
	var horse_data: Variant=data.get("horse",{})
	if not load("res://scripts/cavalo.gd").valid(horse_data,today):
		return false
	if horse_data is Dictionary and bool(horse_data.get("riding",false)) and not "field-horse-1" in wild_data["recruited"]:
		return false
	var bees_data: Variant=data.get("bees",{})
	var trees_data: Variant=data.get("trees",{})
	if not load("res://scripts/colmeias_ipe.gd").valid(bees_data,today) or not load("res://scripts/arvores.gd").valid(trees_data):
		return false
	# Mina (V0.32): campo opcional.
	var mine_data: Variant=data.get("mine",{})
	if not load("res://scripts/mina_geologia.gd").valid(mine_data,maxi(today,1)):
		return false
	# Diário: campo opcional (saves antigos não têm).
	var diary_data: Variant=data.get("diary",{})
	if not diary_data is Dictionary:
		return false
	if not diary_data.is_empty():
		var pages: Variant=diary_data.get("pages")
		var flags: Variant=diary_data.get("flags")
		if not pages is Array or not flags is Array or pages.size()>7 or flags.size()>8:
			return false
		for i in pages:
			if not i is int or i<0 or i>6 or pages.count(i)>1:
				return false
		for f in flags:
			if not f in ["well","harvest"]:
				return false
	# Moradores: campos opcionais (saves antigos começam com 100 coroas, como a V51).
	var social_data: Variant=data.get("social",{})
	var stories_data: Variant=data.get("stories",{})
	var coins_data: Variant=data.get("coins",100)
	var recipes_data: Variant=data.get("recipes",[])
	if not social_data is Dictionary or social_data.size()>32 or not stories_data is Dictionary or stories_data.size()>32:
		return false
	for k in social_data:
		var r: Variant=social_data[k]
		if not k is String or not r is Dictionary or not r.get("affinity",0) is int or absi(int(r.get("affinity",0)))>100:
			return false
	for k in stories_data:
		if not k is String or not stories_data[k] is int or stories_data[k]<0 or stories_data[k]>3:
			return false
	if not coins_data is int or coins_data<0 or coins_data>999999999 or not recipes_data is Array or recipes_data.size()>200:
		return false
	var mlog: Variant=data.get("missions",{})
	if not preload("res://scripts/missoes.gd").valid(mlog):
		return false
	var serv: Variant=data.get("services",{})
	if not valid_services(serv,today):
		return false
	var records: Variant=data.get("fish_records",{})
	if not preload("res://scripts/pesca_estado.gd").valid_records(records,today):
		return false
	var new_nutrition=Kitchen.new()
	if not new_nutrition.import_state(data.get("nutrition",{"vigor":100,"effect":{}})):
		return false
	var animals: Variant=data.get("livestock",{"day":today})
	if not animals is Dictionary or not livestock.import_state(animals,today):
		return false
	nutrition=new_nutrition
	machine_jobs=jobs.duplicate(true)
	fish_records=records.duplicate(true)
	chest=box.duplicate(true)
	item_quality=qledger.duplicate(true)
	buildings=pieces.duplicate(true)
	orchard=picked.duplicate()
	tools=tool_states.duplicate(true)
	ipes=felled.duplicate()
	forage=gathered.duplicate()
	recruited=wild_data["recruited"].duplicate()
	escort=wild_data["escort"].duplicate()
	horse=horse_data.duplicate(true)
	bees=bees_data.duplicate(true)
	trees=trees_data.duplicate(true)
	mine=mine_data.duplicate(true)
	diary=diary_data.duplicate(true)
	social=social_data.duplicate(true)
	stories=stories_data.duplicate()
	coins=coins_data
	recipes=recipes_data.duplicate()
	missions=mlog.duplicate(true)
	contract=serv.get("contract",{}).duplicate()
	orders=serv.get("orders",[]).duplicate(true)
	order_seq=int(serv.get("order_seq",0))
	scrap_job=serv.get("scrap_job",{}).duplicate()
	requests=serv.get("requests",{}).duplicate()
	dish_day=int(serv.get("dish_day",0))
	fishing_skill=int(serv.get("fishing_skill",0))
	var stock_data: Variant=data.get("shop_stock",{})
	shop_stock=stock_data.duplicate(true) if stock_data is Dictionary and stock_data.size()<=8 else {}
	resource_progress=resources.duplicate(true)
	water_charges=charges
	quickbar=slots.duplicate()
	stock=s.duplicate(true)
	plots=p.duplicate(true)
	advance(today)
	return true

func refill() -> String:
	if stock.get("wateringCan",0)<1:
		return "Precisa de regador."
	water_charges=WATER_CAPACITY
	return "Regador cheio: 8 cargas."

func assign_slot(index: int,item: String) -> bool:
	if index<0 or index>=9 or (item!="" and item!="hand" and stock.get(item,0)<=0):
		return false
	quickbar[index]=item
	return true

func crop_for_seed(item: String) -> String:
	for id in CATALOG:
		if CATALOG[id]["seed"]==item:
			return str(id)
	return ""

func transfer_chest(item: String,to_chest: bool,amount: int) -> bool:
	if amount<1 or amount>999999 or item=="wateringCan":
		return false
	if to_chest:
		var current:=int(chest.get(item,0))
		if current+amount>999999 or (current==0 and chest.size()>=60):
			return false
		if not transact({item:amount},{}):
			return false
		chest[item]=current+amount
		return true
	if chest.get(item,0)<amount or not transact({},{item:amount}):
		return false
	chest[item]-=amount
	if chest[item]==0:
		chest.erase(item)
	return true

const WILD_KINDS:=["chicken","duck","cow","goat","sheep","pig","horse"]
static func valid_wild(v: Variant) -> bool:
	if not v is Dictionary or v.size()!=2 or not v.get("recruited") is Array or not v.get("escort") is Dictionary:
		return false
	var ids: Array=v["recruited"]
	if ids.size()>256:
		return false
	for id in ids:
		if not id is String or id.length()>48 or ids.count(id)>1:
			return false
	var e: Dictionary=v["escort"]
	if e.is_empty():
		return true
	return e.size()==2 and e.get("id") is String and e["id"].length()<=48 and not e["id"] in ids and e.get("kind") in WILD_KINDS
