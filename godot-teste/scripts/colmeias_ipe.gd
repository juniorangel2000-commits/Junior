extends Node2D
## Colmeias vazias junto aos ipês dos Campos (V51: src/systems/beekeeping.ts). A colmeia vazia é
## comprada com o Augusto e colocada a até 2 passos do tronco de um ipê em pé (uma por ipê, até
## 6). A cada 5 dias há 40% de chance de um enxame ocupá-la; o sorteio vem da colmeia e do
## calendário (recarregar não sorteia de novo). Mão + E recolhe: povoada vira "colmeia povoada"
## para instalar na propriedade; vazia volta para a mochila.
const SWARM_EVERY_DAYS:=5
const SWARM_CHANCE:=0.4
const TRAP_REACH:=64.0
const MAX_TRAPS:=6

var farm
var player: CharacterBody2D
var vale: Node2D
var today:=1
var _fields: Node2D
var _sprites: Dictionary={}   # id -> Node2D
var _time:=0.0

func setup(inventory,p: CharacterBody2D,valley: Node2D) -> void:
	farm=inventory
	player=p
	vale=valley

static func _mul32(a: int,b: int) -> int:
	a&=0xFFFFFFFF
	b&=0xFFFFFFFF
	return ((a&0xFFFF)*b+((((a>>16)*b)&0xFFFF)<<16))&0xFFFFFFFF

static func _roll(t: Dictionary,k: int) -> float:
	var h:=_mul32(int(t["id"]),374761393)^_mul32(k,668265263)^_mul32(roundi(float(t["x"])),2246822519)^_mul32(roundi(float(t["y"])),3266489917)
	h&=0xFFFFFFFF
	h=_mul32(h^(h>>15),2246822519)
	h=_mul32(h^(h>>13),3266489917)
	return float((h^(h>>16))&0xFFFFFFFF)/4294967296.0

## Dia em que o enxame chegou (0 se ainda não chegou).
static func swarm_day(t: Dictionary,day: int) -> int:
	var k:=1
	while int(t["day"])+k*SWARM_EVERY_DAYS<=day and k<=2000:
		if _roll(t,k)<SWARM_CHANCE:
			return int(t["day"])+k*SWARM_EVERY_DAYS
		k+=1
	return 0

func state() -> Dictionary:
	if farm.bees.is_empty():
		farm.bees={"next_id":1,"traps":[]}
	return farm.bees

func _ipes() -> Array:
	return preload("res://scripts/recursos_mundo.gd").data()["ipes"]

## Coloca a colmeia vazia junto ao ipê em pé mais próximo (point em px do mundo).
func place(point: Vector2) -> String:
	if vale.call("area_at",point)!="openFields":
		return "Coloque a colmeia vazia nos Campos Abertos, perto de um ipê."
	var local: Vector2=point-vale.layout()["openFields"].position
	var best: Dictionary={}
	var dist:=TRAP_REACH
	for ipe in _ipes():
		if farm.ipes.has("openFields:"+str(ipe["id"])):
			continue
		var d:=local.distance_to(Vector2(float(ipe["x"]),float(ipe["y"])))
		if d<=dist:
			dist=d
			best=ipe
	if best.is_empty():
		return "Fique a até 2 passos do tronco de um ipê florido."
	var s:=state()
	for t in s["traps"]:
		if t["ipe"]==best["id"]:
			return "Este ipê já tem uma colmeia esperando."
	if s["traps"].size()>=MAX_TRAPS:
		return "Já há colmeias demais esperando nos ipês."
	if not farm.transact({"emptyHive":1},{}):
		return "Você não tem uma colmeia vazia."
	s["traps"].append({"id":int(s["next_id"]),"ipe":best["id"],"x":roundi(local.x),"y":roundi(local.y),"day":today})
	s["next_id"]=int(s["next_id"])+1
	_refresh()
	return "Colmeia colocada junto ao ipê. A cada 5 dias um enxame pode ocupá-la."

func near(point: Vector2) -> Dictionary:
	if _fields==null:
		return {}
	for t in state()["traps"]:
		var p: Vector2=_fields.position+Vector2(float(t["x"]),float(t["y"]))
		if p.distance_to(player.global_position)<=56.0 and p.distance_to(point)<=40.0:
			return t
	return {}

func hint(t: Dictionary) -> String:
	if swarm_day(t,today)>0:
		return "Colmeia com enxame · E recolher"
	var since:=today-int(t["day"])
	return "Colmeia vazia · enxame possível a cada 5 dias (%s)" % ("hoje não veio" if since>0 and since%SWARM_EVERY_DAYS==0 else "próximo sorteio em %d dia(s)" % (SWARM_EVERY_DAYS-since%SWARM_EVERY_DAYS))

func collect(t: Dictionary) -> String:
	var swarmed:=swarm_day(t,today)>0
	if not farm.transact({},{"beehive":1} if swarmed else {"emptyHive":1}):
		return "Libere espaço na mochila para recolher a colmeia."
	state()["traps"].erase(t)
	_refresh()
	return "Um enxame ocupou a colmeia! Instale a colmeia povoada na Propriedade para colher mel." if swarmed else "Ainda sem enxame. A colmeia vazia voltou para a mochila."

## Mão + E: recolhe a colmeia ao alcance ou mostra como ela está.
func interact(point: Vector2) -> String:
	var t:=near(point)
	if t.is_empty():
		return ""
	return collect(t)

func area_loaded(area: String,objs: Node2D) -> void:
	if area!="openFields":
		return
	_fields=objs
	_refresh()

func area_unloaded(area: String) -> void:
	if area!="openFields":
		return
	for id in _sprites:
		if is_instance_valid(_sprites[id]):
			_sprites[id].queue_free()
	_sprites.clear()
	_fields=null

func new_day(day: int) -> void:
	today=day
	_refresh()

func _refresh() -> void:
	if _fields==null:
		return
	var ids: Array=[]
	for t in state()["traps"]:
		var id:=int(t["id"])
		ids.append(id)
		var node: Node2D=_sprites.get(id)
		if not is_instance_valid(node):
			node=Node2D.new()
			var s:=Sprite2D.new()
			s.texture=load("res://arte/itens/emptyHive.png")
			s.scale=Vector2.ONE*(26.0/s.texture.get_width())
			s.offset=Vector2(0,-s.texture.get_height()*0.42)
			node.add_child(s)
			var bees:=Bees.new()
			bees.name="Abelhas"
			node.add_child(bees)
			_fields.add_child(node)
			_sprites[id]=node
		node.position=Vector2(float(t["x"]),float(t["y"]))
		node.get_node("Abelhas").visible=swarm_day(t,today)>0
	for id in _sprites.keys():
		if not id in ids:
			if is_instance_valid(_sprites[id]):
				_sprites[id].queue_free()
			_sprites.erase(id)

static func valid(v: Variant,day: int) -> bool:
	if not v is Dictionary:
		return false
	if v.is_empty():
		return true
	if v.size()!=2 or not v.get("next_id") is int or v["next_id"]<1 or v["next_id"]>1000000000 or not v.get("traps") is Array or v["traps"].size()>MAX_TRAPS:
		return false
	var ids: Array=[]
	var ipes: Array=[]
	var known: Array=[]
	for ipe in preload("res://scripts/recursos_mundo.gd").data()["ipes"]:
		known.append(ipe["id"])
	for t in v["traps"]:
		if not t is Dictionary or t.size()!=5 or not t.get("id") is int or t["id"]<1 or t["id"]>=v["next_id"] or t["id"] in ids:
			return false
		if not t.get("ipe") is String or not t["ipe"] in known or t["ipe"] in ipes:
			return false
		if not t.get("x") is int or not t.get("y") is int or not t.get("day") is int or t["day"]<1 or t["day"]>day:
			return false
		ids.append(t["id"])
		ipes.append(t["ipe"])
	return true

## Abelhas voando em volta da colmeia povoada.
class Bees extends Node2D:
	var t:=0.0
	func _process(delta: float) -> void:
		if visible:
			t+=delta
			queue_redraw()
	func _draw() -> void:
		for i in 6:
			var a:=t*(2.2+i*0.37)+i*1.7
			var p:=Vector2(cos(a)*(9.0+i*1.6),-14.0+sin(a*1.3)*(6.0+i))
			draw_circle(p,1.4,Color(0.98,0.8,0.18))
			draw_circle(p+Vector2(0.9,0),0.7,Color(0.15,0.12,0.08))
