extends Node2D
## Árvores plantadas (V51: src/systems/tree-growth.ts e tree-growth-art.ts). Bolota ou semente de
## pinheiro na Propriedade ou no Bosque: broto no dia, muda com 1 dia, jovem com 3 e adulta com 7.
## Muda ainda nova sai com 1 golpe da machadinha e devolve a semente; adulta é cortada como as
## outras (4 golpes: 2 toras, 3 galhos e 1 semente) e vira toco (3 golpes), que ao sair libera o lugar.
const GROWTH_DAYS:=[0,1,3,7]
const TREE_LIMIT:=512
const SPACING:=2       # blocos entre árvores
const ART:={0:["sprout",32,42],1:["seedling",48,65],2:["young",98,135]}
const Resources=preload("res://scripts/recursos_mundo.gd")
const Tools=preload("res://scripts/ferramentas_estado.gd")

var farm
var player: CharacterBody2D
var vale: Node2D
var world: Node2D
var terrain: Node
var objects: Node2D
var _sprites: Dictionary={}
var _timer:=0.0
var now:=0.0                   # minutos absolutos do relógio

func setup(inventory,p: CharacterBody2D,valley: Node2D,collision: Node2D,ground: Node,objs: Node2D) -> void:
	farm=inventory
	player=p
	vale=valley
	world=collision
	terrain=ground
	objects=objs

func state() -> Dictionary:
	if farm.trees.is_empty():
		farm.trees={"seq":0,"list":[]}
	return farm.trees

static func stage(tree: Dictionary,minutes: float) -> int:
	var days:=maxf(0.0,minutes-float(tree["planted"]))/1440.0
	return 3 if days>=GROWTH_DAYS[3] else 2 if days>=GROWTH_DAYS[2] else 1 if days>=GROWTH_DAYS[1] else 0

func plant(item: String,point: Vector2) -> String:
	if not item in ["oakSeed","pineSeed"]:
		return ""
	var area: String=vale.call("area_at",point)
	if not area in ["property","forest"]:
		return "Plante na propriedade ou na floresta."
	var tile:=Vector2i(floori(point.x/32.0),floori(point.y/32.0))
	var center:=Vector2(tile)*32.0+Vector2(16,16)
	if farm.plots.has(tile) or world.call("ocupado",Rect2(center-Vector2(12,10),Vector2(24,20))) or not world.call("terreno_livre",center,terrain):
		return "Escolha terra livre, longe da água e das construções."
	var s:=state()
	if int(s["seq"])>=1000000000 or s["list"].size()>=TREE_LIMIT:
		return "Deixe espaço entre as árvores ou recolha os tocos existentes."
	for t in s["list"]:
		if Vector2(float(t["x"]),float(t["y"])).distance_to(Vector2(tile))<SPACING:
			return "Deixe espaço entre as árvores ou recolha os tocos existentes."
	if not farm.transact({item:1},{}):
		return "Você não possui esta semente."
	s["seq"]=int(s["seq"])+1
	s["list"].append({"id":"growth-%d" % int(s["seq"]),"x":tile.x,"y":tile.y,"species":"pine" if item=="pineSeed" else "oak","planted":now,"phase":"growing","hits":0})
	refresh()
	return "Semente plantada. A árvore ficará adulta em sete dias do jogo."

func _texture(tree: Dictionary,st: int) -> Array:
	var species: String=tree["species"]
	if tree["phase"]=="stump":
		var size:=48.0 if species=="pine" else 56.0
		return ["res://arte/arvores/%s-stump.png" % species,size,size,252.0/256.0]
	if st==3:
		return ["res://arte/objetos/asset-%s-0.png" % ("pine" if species=="pine" else "tree"),166.0,211.0,256.0/264.0]
	var a: Array=ART[st]
	return ["res://arte/arvores/%s-%s.png" % [species,a[0]],float(a[1]),float(a[2]),252.0/256.0]

## Atualiza os desenhos (estágio de cada árvore) e os obstáculos das adultas.
func refresh() -> void:
	var ids: Array=[]
	for t in state()["list"]:
		var id: String=t["id"]
		ids.append(id)
		var st:=stage(t,now)
		var art:=_texture(t,st)
		var s: Sprite2D=_sprites.get(id)
		if not is_instance_valid(s):
			s=Sprite2D.new()
			objects.add_child(s)
			_sprites[id]=s
			s.set_meta("art","")
		var pos:=Vector2(float(t["x"])*32.0+16.0,float(t["y"])*32.0+28.0)
		s.position=pos
		if s.get_meta("art")!=art[0]:
			s.set_meta("art",art[0])
			var tex: Texture2D=load(art[0])
			s.texture=tex
			s.scale=Vector2(float(art[1])/tex.get_width(),float(art[2])/tex.get_height())
			s.offset=Vector2(0,(0.5-float(art[3]))*tex.get_height())
			world.call("remover_obstaculo",s.get_instance_id())
			if st==3 or t["phase"]=="stump":
				world.call("adicionar_obstaculo",pos+Vector2(0,-4),Vector2(22,12),s.get_instance_id())
	for id in _sprites.keys():
		if not id in ids:
			if is_instance_valid(_sprites[id]):
				world.call("remover_obstaculo",_sprites[id].get_instance_id())
				_sprites[id].queue_free()
			_sprites.erase(id)

func update(delta: float,minutes: float) -> void:
	now=minutes
	_timer+=delta
	if _timer>=1.0:
		_timer=0.0
		refresh()

func target(point: Vector2) -> Dictionary:
	for t in state()["list"]:
		var pos:=Vector2(float(t["x"])*32.0+16.0,float(t["y"])*32.0+20.0)
		if pos.distance_to(player.global_position)<=70.0 and pos.distance_to(point)<=40.0:
			return t
	return {}

func hit(t: Dictionary,tool: String) -> String:
	var st:=stage(t,now)
	var species: String=t["species"]
	var seed:="pineSeed" if species=="pine" else "oakSeed"
	if tool!="hatchet":
		return "Use a machadinha."
	if int(farm.stock.get("hatchet",0))<1:
		return "Ferramenta indisponível."
	if t["phase"]=="growing" and st<3:
		if not farm.transact({},{seed:1}):
			return "Mochila cheia."
		state()["list"].erase(t)
		refresh()
		return "Muda arrancada. A semente voltou para a mochila."
	var rule: Dictionary=Resources.RULES["stump" if t["phase"]=="stump" else ("pine" if species=="pine" else "tree")]
	var damage:=Tools.use(farm,"hatchet")
	if damage<=0:
		return Tools.worn_message("hatchet")
	t["hits"]=int(t["hits"])+damage
	if int(t["hits"])<int(rule["hits"]):
		return "%s: %d/%d golpes" % [rule["name"],int(t["hits"]),int(rule["hits"])]
	if not farm.transact({},rule["drops"]):
		t["hits"]=int(rule["hits"])-1
		return "Mochila cheia. O recurso foi preservado."
	if t["phase"]=="stump":
		state()["list"].erase(t)
	else:
		t["phase"]="stump"
		t["hits"]=0
	refresh()
	return "%s: materiais na mochila." % rule["name"]

static func valid(v: Variant) -> bool:
	if not v is Dictionary:
		return false
	if v.is_empty():
		return true
	if v.size()!=2 or not v.get("seq") is int or v["seq"]<0 or v["seq"]>1000000000 or not v.get("list") is Array or v["list"].size()>TREE_LIMIT:
		return false
	var ids: Array=[]
	var tiles: Array=[]
	for t in v["list"]:
		if not t is Dictionary or t.size()!=7 or not t.get("id") is String or not t["id"].begins_with("growth-") or t["id"] in ids:
			return false
		var n:=int(t["id"].substr(7))
		if str(n)!=t["id"].substr(7) or n<1 or n>v["seq"]:
			return false
		if not t.get("species") in ["oak","pine"] or not t.get("phase") in ["growing","stump"] or not t.get("x") is int or not t.get("y") is int:
			return false
		if not (t.get("planted") is float or t.get("planted") is int) or float(t["planted"])<0.0 or float(t["planted"])>1440.0*1000000.0 or not t.get("hits") is int or t["hits"]<0 or t["hits"]>10:
			return false
		var key:=Vector2i(t["x"],t["y"])
		if key in tiles:
			return false
		ids.append(t["id"])
		tiles.append(key)
	return true
