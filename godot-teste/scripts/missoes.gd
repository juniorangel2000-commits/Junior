extends RefCounted
## Missões em capítulos e conquistas (V51: src/data/missions.ts, src/systems/missions.ts e
## src/systems/mission-checks.ts). Textos e ordem em dados/missoes.json; os testes de cada
## missão estão aqui, com o mesmo id "capítulo/missão". Missões que dependem de sistemas que o
## nativo ainda não tem (mina, expedições, festas, obras, cavalo...) ficam em UNAVAILABLE: não
## se cumprem por enquanto e o painel avisa. O registro só cresce, como na V51: missão cumprida
## fica cumprida mesmo que o item seja vendido depois.
const Kitchen=preload("res://scripts/cozinha_estado.gd")
const Tools=preload("res://scripts/ferramentas_estado.gd")
const SPRING:=["turnip","lettuce","carrot","strawberry","daisy"]
const SUMMER:=["tomato","corn","watermelon"]
const AUTUMN:=["pumpkin","sweetPotato","chamomile"]
const WINTER:=["kale","cabbage"]
const ALL_CROPS:=["turnip","lettuce","carrot","bean","tomato","corn","wheat","watermelon","sweetPotato","pumpkin","oat","chamomile","kale","cabbage","strawberry","daisy","sunflower","mint","cotton"]
const NEAR_AREAS:=["forest","openFields","village","cityForest","fishingLake","swamp","coast","orchard"]
const FAR_AREAS:=["highland","ruins","railway","survivorCamp","mine"]
const SOCIAL_NPCS:=["rosa","augusto","helena","bento","tobias","celina","amelia","icaro","damiao","nilo"]

var chapters: Array=[]
var tests: Dictionary={}
## Contexto da avaliação (preenchido em track/views).
var f
var log: Dictionary
var day:=1

func _init() -> void:
	var d: Variant=JSON.parse_string(FileAccess.get_file_as_string("res://dados/missoes.json"))
	chapters=d["chapters"]
	tests=_build_tests()

static func new_log() -> Dictionary:
	return {"areas":[],"seen":[],"excellent":[],"peak":0,"done":[],"achievements":{},"events":[]}

## Registra uma ação que o save não guarda (ex.: "service:inn-rest", "plant").
static func mark(farm,id: String) -> void:
	if farm.missions.is_empty():
		farm.missions=new_log()
	var ev: Array=farm.missions["events"]
	if not id in ev and ev.size()<500:
		ev.append(id)

static func valid(v: Variant) -> bool:
	if not v is Dictionary:
		return false
	if v.is_empty():
		return true
	for k in ["areas","seen","excellent","done","events"]:
		var a: Variant=v.get(k,[])
		if not a is Array or a.size()>2000:
			return false
		for x in a:
			if not x is String or x.length()>80:
				return false
	if not (v.get("peak",0) is int) or int(v.get("peak",0))<0:
		return false
	var ach: Variant=v.get("achievements",{})
	if not ach is Dictionary or ach.size()>200:
		return false
	for k in ach:
		if not k is String or not ach[k] is int or int(ach[k])<1:
			return false
	return true

# ---------- contexto (mesmos nomes da V51) ----------

func has(i: String) -> bool: return int(f.stock.get(i,0))>0
func seen(i: String) -> bool: return i in log["seen"]
func seen_any(items: Array) -> bool:
	for i in items:
		if i in log["seen"]:
			return true
	return false
func excellent(i: String) -> bool: return i in log["excellent"]
func area(a: String) -> bool: return a in log["areas"]
func ev(id: String) -> bool: return id in log["events"]
func ev_prefix(p: String) -> bool:
	for e in log["events"]:
		if str(e).begins_with(p):
			return true
	return false
func count(v: int,g: int) -> Array: return [mini(v,g),g]
func met() -> int:
	var n:=0
	for id in SOCIAL_NPCS:
		if bool(f.social.get(id,{}).get("met",false)):
			n+=1
	return n
func learned(id: String) -> bool: return id in f.recipes
func dishes() -> int: return f.recipes.filter(func(r): return Kitchen.DISHES.has(r)).size()
func dishes_made() -> int: return log["seen"].filter(func(i): return Kitchen.DISHES.has(i)).size()
func species() -> int: return f.fish_records.size()
func _animals_list() -> Array:
	var out: Array=[]
	for tile in f.livestock.sites:
		out.append_array(f.livestock.sites[tile]["animals"])
	return out
func animals() -> int: return _animals_list().filter(func(a): return a["kind"]!="horse").size()
func housed(k: String) -> int: return _animals_list().filter(func(a): return a["kind"]==k).size()
func site(k: String) -> bool:
	for tile in f.livestock.sites:
		if f.livestock.sites[tile]["kind"]==k:
			return true
	return false
func machine(k: String) -> bool:
	for tile in f.buildings:
		if f.buildings[tile].get("kind","")==k:
			return true
	return false
func bonds(m: int) -> int: return _animals_list().filter(func(a): return int(a.get("bond",0))>=m).size()
func friends(m: int) -> int:
	var n:=0
	for id in f.social:
		if int(f.social[id].get("affinity",0))>=m:
			n+=1
	return n
func stories(parts: int) -> int: return f.stories.values().filter(func(p): return int(p)>=parts).size()
func tier(tool: String,m: int) -> bool: return f.tools.has(tool) and int(f.tools[tool].get("tier",0))>=m
func crops() -> int: return f.plots.values().filter(func(p): return not p.is_empty()).size()
func _starter(tile: Vector2i) -> bool: return preload("res://scripts/mapa_fazenda.gd").START_PLOTS.has_point(tile)
func new_beds() -> int: return f.plots.keys().filter(func(t): return not _starter(t)).size()
func planted_on_new_bed() -> bool:
	for t in f.plots:
		if not _starter(t) and not f.plots[t].is_empty():
			return true
	return false

## Missões que o nativo ainda não tem como cumprir.
const UNAVAILABLE:=["oficio/outfit","diario-cheio/fish6","diario-cheio/rare","diario-cheio/task","diario-cheio/rod1","diario-cheio/bait","diario-cheio/rod2","diario-cheio/order","diario-cheio/sell","rede/crab","rede/stew","rede/glass","luz-no-escuro/mine","luz-no-escuro/quest","luz-no-escuro/bento","agua/pump","agua/lamp","agua/pump4","colmeia/flowerHoney","amizades/visit","amizades/outing","amizades/marina","amizades/rui","casinha/base","casinha/roof","casinha/done","primeira-expedicao/square","primeira-expedicao/pet1","primeira-expedicao/attr","primeira-expedicao/petAttr","primeira-expedicao/walk","lar/home1","lar/furniture","lar/home2","lar/home3","lar/style","ferro/quests3","longe/all","ruinas/map","ruinas/clues","ruinas/seal","ruinas/nilo","ruinas/oldMap","sobreviventes/recruit1","sobreviventes/center1","sobreviventes/center3","sobreviventes/recruit4","sobreviventes/recruit8","sobreviventes/plan","hordas/mall","hordas/pet3","hordas/square3","hordas/attr10","hordas/petAttr5","ouro/quests5","escondidas/miner","escondidas/survivor","escondidas/honeyCake","estufa/build","estufa/plant","estufa/full","estufa/expand","estufa/full48","vale/mill","vale/bridge","vale/lighthouse","vale/station","vale/grind","vale/train","vale/night","novos-vizinhos/lucia","novos-vizinhos/jonas","novos-vizinhos/breed","novos-vizinhos/bakery","novos-vizinhos/bread","metal-negro/quests7","veterano/species","veterano/rare","veterano/mall3","veterano/square5","veterano/attr30","veterano/petAttr15","festas/seeds","festas/beach","festas/harvest","festas/lanterns"]

static func _t(d: Dictionary,key: String,fn: Callable) -> void:
	d[key]=fn

## Testes sem ligação com a instância (evita ciclo de referência): recebem o contexto c.
static func _build_tests() -> Dictionary:
	var d:={}
	_t(d,"primeira-colheita/plant",func(c): return c.ev("plant"))
	_t(d,"primeira-colheita/can",func(c): return c.has("wateringCan") or c.seen("wateringCan"))
	_t(d,"primeira-colheita/fill",func(c): return c.f.water_charges>0 or c.ev("fill"))
	_t(d,"primeira-colheita/water",func(c): return c.ev("water"))
	_t(d,"primeira-colheita/harvest",func(c): return c.ev("harvest"))
	_t(d,"maos-a-obra/collect",func(c): return c.seen("branch") and c.seen("fiber") and c.seen("stone"))
	_t(d,"maos-a-obra/tools",func(c): return c.seen("hatchet") and c.seen("pickaxe") and c.seen("hammer"))
	_t(d,"maos-a-obra/cut",func(c): return c.seen_any(["log","wood"]) and c.seen_any(["ironShard","scrap","stone"]))
	_t(d,"maos-a-obra/planks",func(c): return c.seen("plank"))
	_t(d,"maos-a-obra/bench",func(c): return c.machine("workbench"))
	_t(d,"maos-a-obra/saw",func(c): return c.seen("board"))
	_t(d,"maos-a-obra/shelter",func(c): return not c.f.livestock.sites.is_empty())
	_t(d,"terra-nova/hoe",func(c): return c.has("hoe") or c.seen("hoe"))
	_t(d,"terra-nova/prepare",func(c): return c.count(c.new_beds(),1))
	_t(d,"terra-nova/plantNew",func(c): return c.planted_on_new_bed())
	_t(d,"terra-nova/prepare5",func(c): return c.count(c.new_beds(),5))
	_t(d,"terra-nova/water5",func(c): return c.count(c.f.plots.values().filter(func(p): return not p.is_empty() and bool(p.get("watered",false))).size(),5))
	_t(d,"terra-nova/restore",func(c): return c.ev("restore-soil"))
	_t(d,"vizinhos/village",func(c): return c.area("village"))
	_t(d,"vizinhos/meet3",func(c): return c.count(c.met(),3))
	_t(d,"vizinhos/seeds",func(c): return ["lettuceSeeds","carrotSeeds","beanSeeds","tomatoSeeds","cornSeeds","wheatSeeds","strawberrySeeds","daisySeeds"].any(func(i): return c.ev("shop:buy:"+i)))
	_t(d,"vizinhos/coins",func(c): return c.count(int(c.log["peak"]),500))
	_t(d,"vizinhos/meet10",func(c): return c.count(c.met(),10))
	_t(d,"vizinhos/rumor",func(c): return c.ev("service:inn-rumor"))
	_t(d,"raizes/plants15",func(c): return c.count(c.crops(),15))
	_t(d,"raizes/three",func(c): return c.count(["turnip","lettuce","carrot"].filter(func(i): return c.seen(i)).size(),3))
	_t(d,"raizes/fert",func(c): return c.seen("fertilizer") or c.learned("fertilizer"))
	_t(d,"raizes/good",func(c): return ALL_CROPS.any(func(i): return c.excellent(i)))
	_t(d,"raizes/plants30",func(c): return c.count(c.crops(),30))
	_t(d,"primeiro-anzol/rod",func(c): return c.seen("fishingRod"))
	_t(d,"primeiro-anzol/fish1",func(c): return c.count(c.species(),1))
	_t(d,"primeiro-anzol/fish3",func(c): return c.count(c.species(),3))
	_t(d,"primeiro-anzol/lake",func(c): return c.area("fishingLake"))
	_t(d,"primeiro-anzol/roast",func(c): return c.seen("roastedFish"))
	_t(d,"a-corda/cord",func(c): return c.seen("cord"))
	_t(d,"a-corda/first",func(c): return c.count(c.animals(),1))
	_t(d,"a-corda/coop",func(c): return c.site("coop"))
	_t(d,"a-corda/hen",func(c): return c.housed("chicken")+c.housed("duck")>0)
	_t(d,"a-corda/egg",func(c): return c.seen("egg") or c.seen("duckEgg"))
	_t(d,"fogao/learn1",func(c): return c.count(c.dishes(),1))
	_t(d,"fogao/cook1",func(c): return c.count(c.dishes_made(),1))
	_t(d,"fogao/learn5",func(c): return c.count(c.dishes(),5))
	_t(d,"fogao/cook5",func(c): return c.count(c.dishes_made(),5))
	_t(d,"vida-na-vila/gift",func(c): return c.f.social.values().any(func(p): return p.has("giftDay")))
	_t(d,"vida-na-vila/contract",func(c): return c.ev("service:contract-accept"))
	_t(d,"vida-na-vila/deliver",func(c): return c.ev("service:contract-deliver"))
	_t(d,"vida-na-vila/board",func(c): return c.ev_prefix("service:request-"))
	_t(d,"vida-na-vila/inn",func(c): return c.ev("service:inn-rest"))
	_t(d,"vida-na-vila/dish",func(c): return c.ev("service:dish-of-day"))
	_t(d,"vida-na-vila/boards4",func(c): return c.count(["tobias","amelia","helena","bento"].filter(func(n): return c.ev("service:request-"+n)).size(),4))
	_t(d,"curral/barn",func(c): return c.site("barn"))
	_t(d,"curral/cow",func(c): return c.housed("cow")>0)
	_t(d,"curral/milk",func(c): return c.seen("milk"))
	_t(d,"curral/aprisco",func(c): return c.site("aprisco"))
	_t(d,"curral/goat",func(c): return c.housed("goat")>0)
	_t(d,"curral/sheep",func(c): return c.housed("sheep")>0)
	_t(d,"curral/wool",func(c): return c.seen("wool"))
	_t(d,"explorador/forest",func(c): return c.area("forest"))
	_t(d,"explorador/fields",func(c): return c.area("openFields"))
	_t(d,"explorador/swamp",func(c): return c.area("swamp"))
	_t(d,"explorador/coast",func(c): return c.area("coast"))
	_t(d,"explorador/orchard",func(c): return c.area("orchard"))
	_t(d,"explorador/city",func(c): return c.area("cityForest"))
	_t(d,"explorador/all",func(c): return c.count(NEAR_AREAS.filter(func(a): return c.area(a)).size(),NEAR_AREAS.size()))
	_t(d,"coletor/shell",func(c): return c.seen("shell"))
	_t(d,"coletor/iris",func(c): return c.seen("blueIris"))
	_t(d,"coletor/fruit",func(c): return c.seen_any(["apple","pear","orange"]))
	_t(d,"coletor/mushroom",func(c): return c.seen("mushroom"))
	_t(d,"coletor/herb",func(c): return c.seen("rareHerb"))
	_t(d,"coletor/sand",func(c): return c.seen("sand"))
	_t(d,"coletor/fruits3",func(c): return c.count(["apple","pear","orange"].filter(func(i): return c.seen(i)).size(),3))
	_t(d,"coletor/grass",func(c): return c.seen("freshGrass"))
	_t(d,"coletor/hardwood",func(c): return c.seen("hardwood"))
	_t(d,"coletor/tree",func(c): return int(c.f.trees.get("seq",0))>0)
	_t(d,"coletor/campfire",func(c): return c.machine("campfire"))
	_t(d,"cavalo/basket",func(c): return int(c.f.horse.get("trust",0))>0 or bool(c.f.horse.get("tamed",false)))
	_t(d,"cavalo/trust",func(c): return true if bool(c.f.horse.get("tamed",false)) else c.count(int(c.f.horse.get("trust",0)),4))
	_t(d,"cavalo/tame",func(c): return bool(c.f.horse.get("tamed",false)))
	_t(d,"cavalo/ride",func(c): return c.ev("rode"))
	_t(d,"cavalo/stable",func(c): return c.site("stable"))
	_t(d,"estacoes/spring",func(c): return SPRING.any(func(i): return c.seen(i)))
	_t(d,"estacoes/summer",func(c): return SUMMER.any(func(i): return c.seen(i)))
	_t(d,"estacoes/autumn",func(c): return AUTUMN.any(func(i): return c.seen(i)))
	_t(d,"estacoes/winter",func(c): return WINTER.any(func(i): return c.seen(i)))
	_t(d,"estacoes/melon",func(c): return c.seen("watermelon"))
	_t(d,"estacoes/plants50",func(c): return c.count(c.crops(),50))
	_t(d,"bichos-felizes/bond10",func(c): return c.count(c.bonds(10),1))
	_t(d,"bichos-felizes/silo",func(c): return c.site("silo"))
	_t(d,"bichos-felizes/hay",func(c): return c.seen("hay"))
	_t(d,"bichos-felizes/duck",func(c): return c.seen("duckEgg"))
	_t(d,"bichos-felizes/pig",func(c): return c.housed("pig")>0)
	_t(d,"bichos-felizes/manure",func(c): return c.seen("manure"))
	_t(d,"bichos-felizes/bond25",func(c): return c.count(c.bonds(25),1))
	_t(d,"oficina/cheesePress",func(c): return c.machine("cheesePress"))
	_t(d,"oficina/cheese",func(c): return c.seen_any(["cheese","goatCheese"]))
	_t(d,"oficina/churn",func(c): return c.machine("butterChurn"))
	_t(d,"oficina/butter",func(c): return c.seen("butter"))
	_t(d,"oficina/mill",func(c): return c.machine("stoneMill"))
	_t(d,"oficina/flour",func(c): return c.seen_any(["flour","cornmeal","oatFlakes"]))
	_t(d,"oficio/tailor",func(c): return c.ev("service:learn-tailoring") or c.learned("backpack"))
	_t(d,"oficio/outfit",func(c): return false)
	_t(d,"oficio/boots",func(c): return c.seen_any(["boots","backpack"]))
	_t(d,"oficio/medicine",func(c): return c.ev("service:learn-medicine") or c.seen("bandage"))
	_t(d,"oficio/infusion",func(c): return c.seen("fungalInfusion"))
	_t(d,"oficio/scrap",func(c): return c.ev("service:scrap-sort") or not c.f.scrap_job.is_empty())
	_t(d,"oficio/repair",func(c): return c.ev_prefix("service:repair:"))
	_t(d,"oficio/basket",func(c): return c.seen("harvestBasket"))
	_t(d,"diario-cheio/fish6",func(c): return c.count(c.species(),6))
	for k in ["rare","task","rod1","bait","rod2","order","sell"]:
		_t(d,"diario-cheio/"+k,func(c): return false)
	_t(d,"rede/net",func(c): return c.seen("net"))
	_t(d,"rede/crab",func(c): return c.seen("crab"))
	_t(d,"rede/stew",func(c): return c.seen("crabStew"))
	_t(d,"rede/glass",func(c): return c.seen("glass"))
	_t(d,"luz-no-escuro/lantern",func(c): return c.seen("lantern"))
	_t(d,"luz-no-escuro/mine",func(c): return c.area("mine"))
	_t(d,"luz-no-escuro/shard",func(c): return c.seen("ironShard"))
	_t(d,"luz-no-escuro/ingot",func(c): return c.seen("ironIngot"))
	_t(d,"luz-no-escuro/quest",func(c): return c.count(0,1))
	_t(d,"luz-no-escuro/bento",func(c): return c.ev("bento-party"))
	_t(d,"agua/pump",func(c): return c.count(0,1))
	_t(d,"agua/lamp",func(c): return c.count(0,1))
	_t(d,"agua/pump4",func(c): return c.count(0,4))
	_t(d,"agua/forge",func(c): return c.machine("forge") or c.seen("forge"))
	_t(d,"colmeia/hive",func(c): return c.seen_any(["emptyHive","beehive"]))
	_t(d,"colmeia/place",func(c): return not c.f.bees.get("traps",[]).is_empty() or c.seen("beehive"))
	_t(d,"colmeia/swarm",func(c): return c.seen("beehive"))
	_t(d,"colmeia/honey",func(c): return c.seen_any(["honey","daisyHoney","sunflowerHoney"]))
	_t(d,"colmeia/wax",func(c): return c.seen("beeswax"))
	_t(d,"colmeia/candle",func(c): return c.seen("candle"))
	_t(d,"colmeia/flowerHoney",func(c): return c.seen("daisyHoney") and c.seen("sunflowerHoney"))
	_t(d,"amizades/a20",func(c): return c.count(c.friends(20),1))
	_t(d,"amizades/a20x3",func(c): return c.count(c.friends(20),3))
	_t(d,"amizades/story",func(c): return c.count(c.stories(1),1))
	_t(d,"amizades/a50",func(c): return c.count(c.friends(50),1))
	_t(d,"amizades/a20x6",func(c): return c.count(c.friends(20),6))
	for k in ["visit","outing","marina","rui"]:
		_t(d,"amizades/"+k,func(c): return false)
	for k in ["base","roof","done"]:
		_t(d,"casinha/"+k,func(c): return false)
	_t(d,"casinha/wood",func(c): return c.ev("service:shelter-carpentry"))
	_t(d,"casinha/cloth",func(c): return c.ev("service:shelter-textiles"))
	_t(d,"casinha/metal",func(c): return c.ev("service:shelter-fittings"))
	_t(d,"primeira-expedicao/road",func(c): return c.area("cityForest"))
	for k in ["square","pet1","attr","petAttr","walk"]:
		_t(d,"primeira-expedicao/"+k,func(c): return false)
	for k in ["home1","furniture","home2","home3","style"]:
		_t(d,"lar/"+k,func(c): return false)
	_t(d,"ferro/pick",func(c): return c.tier("pickaxe",1))
	_t(d,"ferro/axe",func(c): return c.tier("hatchet",1))
	_t(d,"ferro/hoe",func(c): return c.tier("hoe",1))
	_t(d,"ferro/sickle",func(c): return c.seen("sickle"))
	_t(d,"ferro/gold",func(c): return c.seen("goldShard"))
	_t(d,"ferro/quests3",func(c): return c.count(0,3))
	_t(d,"ferro/shovel",func(c): return c.seen("shovel"))
	_t(d,"artesao/wheel",func(c): return c.machine("spinningWheel"))
	_t(d,"artesao/yarn",func(c): return c.seen("yarn"))
	_t(d,"artesao/loom",func(c): return c.machine("loom"))
	_t(d,"artesao/cloth",func(c): return c.seen("woolCloth"))
	_t(d,"artesao/keg",func(c): return c.machine("preserveKeg"))
	_t(d,"artesao/jam",func(c): return c.seen_any(["strawberryJam","watermelonJam"]))
	_t(d,"artesao/oven",func(c): return c.machine("clayOven"))
	_t(d,"artesao/compost",func(c): return c.machine("composter"))
	_t(d,"receitas/learn10",func(c): return c.count(c.dishes(),10))
	_t(d,"receitas/bread",func(c): return c.seen("homemadeBread"))
	_t(d,"receitas/cook10",func(c): return c.count(c.dishes_made(),10))
	_t(d,"receitas/pie",func(c): return c.seen_any(["strawberryPie","applePie"]))
	_t(d,"receitas/learn18",func(c): return c.count(c.dishes(),18))
	_t(d,"longe/highland",func(c): return c.area("highland"))
	_t(d,"longe/ruins",func(c): return c.area("ruins"))
	_t(d,"longe/railway",func(c): return c.area("railway"))
	_t(d,"longe/camp",func(c): return c.area("survivorCamp"))
	_t(d,"longe/all",func(c): return c.count((NEAR_AREAS+FAR_AREAS).filter(func(a): return c.area(a)).size(),NEAR_AREAS.size()+FAR_AREAS.size()))
	for k in ["map","clues","seal","nilo"]:
		_t(d,"ruinas/"+k,func(c): return false)
	_t(d,"ruinas/oldMap",func(c): return c.seen("oldMap"))
	for k in ["recruit1","center1","center3","recruit4","recruit8","plan"]:
		_t(d,"sobreviventes/"+k,func(c): return false)
	_t(d,"sobreviventes/rumor",func(c): return c.ev("service:inn-rumor"))
	_t(d,"sobreviventes/sword",func(c): return c.seen("sword"))
	for k in ["mall","pet3","square3","attr10","petAttr5"]:
		_t(d,"hordas/"+k,func(c): return false)
	_t(d,"horta-farta/plants100",func(c): return c.count(c.crops(),100))
	_t(d,"horta-farta/flowers",func(c): return c.seen("daisy") and c.seen("sunflower"))
	_t(d,"horta-farta/cotton",func(c): return c.seen("cotton"))
	_t(d,"horta-farta/excellent5",func(c): return c.count(ALL_CROPS.filter(func(i): return c.excellent(i)).size(),5))
	_t(d,"horta-farta/all",func(c): return c.count(ALL_CROPS.filter(func(i): return c.seen(i)).size(),ALL_CROPS.size()))
	_t(d,"ouro/ingot",func(c): return c.seen("goldIngot"))
	_t(d,"ouro/pick",func(c): return c.tier("pickaxe",2))
	_t(d,"ouro/axe",func(c): return c.tier("hatchet",2))
	_t(d,"ouro/hoe",func(c): return c.tier("hoe",2))
	_t(d,"ouro/quests5",func(c): return c.count(0,5))
	_t(d,"escondidas/miner",func(c): return c.learned("minerBroth"))
	_t(d,"escondidas/survivor",func(c): return c.learned("fishStew"))
	_t(d,"escondidas/honeyCake",func(c): return c.learned("honeyCake"))
	_t(d,"escondidas/cook20",func(c): return c.count(c.dishes_made(),20))
	_t(d,"fazenda-cheia/animals10",func(c): return c.count(c.animals(),10))
	_t(d,"fazenda-cheia/kinds",func(c): return c.count(["chicken","duck","cow","goat","sheep","pig"].filter(func(k): return c.housed(k)>0).size(),6))
	_t(d,"fazenda-cheia/bond25x3",func(c): return c.count(c.bonds(25),3))
	_t(d,"fazenda-cheia/animals20",func(c): return c.count(c.animals(),20))
	_t(d,"historias/one",func(c): return c.count(c.stories(3),1))
	_t(d,"historias/three",func(c): return c.count(c.stories(3),3))
	_t(d,"historias/a80",func(c): return c.count(c.friends(80),1))
	_t(d,"historias/six",func(c): return c.count(c.stories(3),6))
	_t(d,"historias/all",func(c): return c.count(c.stories(3),10))
	for k in ["build","plant","full","expand","full48"]:
		_t(d,"estufa/"+k,func(c): return false)
	for k in ["mill","bridge","lighthouse","station","grind","train","night"]:
		_t(d,"vale/"+k,func(c): return false)
	for k in ["lucia","jonas","breed","bakery","bread"]:
		_t(d,"novos-vizinhos/"+k,func(c): return false)
	_t(d,"metal-negro/shard",func(c): return c.seen("blackMetalShard"))
	_t(d,"metal-negro/ingot",func(c): return c.seen("blackMetalIngot"))
	_t(d,"metal-negro/tool",func(c): return ["hatchet","pickaxe","hoe"].any(func(t): return c.tier(t,3)))
	_t(d,"metal-negro/quests7",func(c): return c.count(0,7))
	_t(d,"metal-negro/pick",func(c): return c.tier("pickaxe",3))
	for k in ["species","rare","mall3","square5","attr30","petAttr15"]:
		_t(d,"veterano/"+k,func(c): return false)
	_t(d,"anos/season",func(c): return c.count(c.day,29))
	_t(d,"anos/year1",func(c): return c.count(c.day,113))
	_t(d,"anos/year2",func(c): return c.count(c.day,225))
	_t(d,"anos/year3",func(c): return c.count(c.day,337))
	for k in ["seeds","beach","harvest","lanterns"]:
		_t(d,"festas/"+k,func(c): return false)
	_t(d,"economias/c1k",func(c): return c.count(int(c.log["peak"]),1000))
	_t(d,"economias/c10k",func(c): return c.count(int(c.log["peak"]),10000))
	_t(d,"economias/c50k",func(c): return c.count(int(c.log["peak"]),50000))
	_t(d,"economias/c100k",func(c): return c.count(int(c.log["peak"]),100000))
	_t(d,"vale-renasceu/all",func(c): return c.count(c.chapters.filter(func(ch): return ch["id"]!="vale-renasceu" and c.log["achievements"].has(ch["id"])).size(),c.chapters.size()-1))
	return d

# ---------- avaliação ----------

func unlocked(ch: Dictionary) -> bool:
	for id in ch["after"]:
		if not log["achievements"].has(id):
			return false
	return true

## Estado de um capítulo: missões com done/progress, feitas e total.
func view(ch: Dictionary) -> Dictionary:
	var rows: Array=[]
	var done:=0
	for m in ch["missions"]:
		var key: String=ch["id"]+"/"+m["id"]
		var r: Variant=tests[key].call(self) if tests.has(key) else false
		var ok: bool
		var progress: Array=[]
		if r is Array:
			ok=int(r[0])>=int(r[1])
			progress=r
		else:
			ok=bool(r)
		ok=ok or key in log["done"]
		if ok:
			done+=1
		rows.append({"id":m["id"],"text":m["text"],"done":ok,"progress":progress,"soon":key in UNAVAILABLE and not ok})
	return {"chapter":ch,"missions":rows,"done":done,"total":rows.size()}

func _context(farm,today: int) -> void:
	f=farm
	day=today
	if farm.missions.is_empty():
		farm.missions=new_log()
	log=farm.missions

## Atualiza o registro com o estado atual e devolve os capítulos concluídos agora.
func track(farm,today: int,current_area: String) -> Array:
	_context(farm,today)
	for a in [current_area,"property"]:
		if a!="" and not a in log["areas"]:
			log["areas"].append(a)
	for i in farm.stock:
		if int(farm.stock[i])>0 and not i in log["seen"]:
			log["seen"].append(i)
	for i in farm.item_quality:
		if int(farm.item_quality[i].get("excellent",0))>0 and not i in log["excellent"]:
			log["excellent"].append(i)
	log["peak"]=maxi(int(log["peak"]),int(farm.coins))
	var earned: Array=[]
	var changed:=true
	while changed:
		changed=false
		for ch in chapters:
			var v:=view(ch)
			for row in v["missions"]:
				var key: String=ch["id"]+"/"+row["id"]
				if row["done"] and not key in log["done"]:
					log["done"].append(key)
			if not log["achievements"].has(ch["id"]) and unlocked(ch) and v["done"]==v["total"]:
				log["achievements"][ch["id"]]=maxi(1,today)
				earned.append(ch)
				changed=true
	return earned

## Capítulos abertos e não concluídos, na ordem do jogo.
func views(farm,today: int) -> Array:
	_context(farm,today)
	var out: Array=[]
	for ch in chapters:
		if not log["achievements"].has(ch["id"]) and unlocked(ch):
			out.append(view(ch))
	return out
