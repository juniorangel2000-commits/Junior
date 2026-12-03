extends Node2D
## Animais soltos nos cenários do vale e a condução com corda (V51: src/systems/wild-spawns.ts,
## src/systems/animals.ts). Cada cenário sorteia pela manhã quem aparece e onde (o mesmo dia dá
## sempre o mesmo resultado). Com uma corda na mochila, mão + E num animal solto prende a corda:
## ele segue o jogador pelo vale até um abrigo do tipo certo na propriedade, onde é alojado e a
## corda volta para a mochila. Mão + E no animal da corda solta-o (a corda também volta).
const Husbandry=preload("res://scripts/criacao.gd")
const Model=preload("res://scripts/criacao_estado.gd")
const AREA_SEED:={"forest":7919,"openFields":104729,"swamp":15485863,"coast":32452843,"orchard":49979687,"ruins":67867967,"railway":86028121}
const ROPE_LENGTH:=46.0
const SHELTER:={"chicken":"coop","duck":"coop","cow":"barn","goat":"aprisco","sheep":"aprisco","pig":"pigsty","horse":"stable"}
const ARTICLE:={"chicken":"a galinha","duck":"o pato","cow":"a vaca","goat":"a cabra","sheep":"a ovelha","pig":"o porco","horse":"o cavalo"}

signal message(text: String)

var farm
var player: CharacterBody2D
var vale: Node2D
var livestock     # nó da criação (scripts/criacao.gd)
var today:=1
var animals: Dictionary={}      # id -> {"sprite","kind","area","home","goal","wait","direction","distance"}
var rope: Line2D
var _textures: Dictionary={}
var _data: Dictionary={}

func setup(inventory,p: CharacterBody2D,valley: Node2D,husbandry) -> void:
	farm=inventory
	player=p
	vale=valley
	livestock=husbandry
	_data=preload("res://scripts/recursos_mundo.gd").data()
	rope=Line2D.new()
	rope.width=1.6
	rope.default_color=Color(0.55,0.4,0.22)
	rope.z_index=3
	rope.visible=false
	add_child(rope)

static func _lcg(state: Array) -> float:
	state[0]=(int(state[0])*1664525+1013904223)&0xFFFFFFFF
	return float(state[0])/4294967296.0

## Sorteio do dia (cópia de wildSpawns da V51). Posições em px do cenário.
static func spawns(data: Dictionary,area: String,day: int,taken: Array) -> Array:
	if not data["wild_groups"].has(area):
		return []
	var seed_value: int=((maxi(1,day)*2654435761)&0xFFFFFFFF)^int(AREA_SEED[area])
	var state:=[seed_value if seed_value!=0 else 1]
	for i in 3:
		_lcg(state)
	var pools: Dictionary={}
	var out: Array=[]
	for g in data["wild_groups"][area]:
		var free: Array=[]
		for id in g["ids"]:
			if not id in taken:
				free.append(id)
		for i in range(free.size()-1,0,-1):
			var j:=int(floor(_lcg(state)*(i+1)))
			var t=free[i]
			free[i]=free[j]
			free[j]=t
		var n:=mini(free.size(),int(g["min"])+int(floor(_lcg(state)*(int(g["max"])-int(g["min"])+1))))
		var kind: String=g["spots"]
		for id in free.slice(0,n):
			if not pools.has(kind):
				var list: Array=[]
				for p in data["wild_spots"][kind]:
					list.append(p.duplicate())
				for i in range(list.size()-1,0,-1):
					var j:=int(floor(_lcg(state)*(i+1)))
					var t=list[i]
					list[i]=list[j]
					list[j]=t
				pools[kind]=list
			var pool: Array=pools[kind]
			if pool.is_empty():
				break
			var p: Array=pool.pop_front()
			var pos:=Vector2(float(p[0])*32.0+16.0,float(p[1])*32.0+16.0) if kind in data["tile_spots"] else Vector2(float(p[0]),float(p[1]))
			out.append({"id":id,"kind":g["kind"],"x":pos.x,"y":pos.y})
	return out

func taken() -> Array:
	var out: Array=farm.recruited.duplicate()
	if not farm.escort.is_empty():
		out.append(farm.escort["id"])
	return out

func _texture(kind: String) -> Texture2D:
	if not _textures.has(kind):
		_textures[kind]=load("res://arte/animais/%s.png" % kind)
	return _textures[kind]

func _make_sprite(kind: String) -> Sprite2D:
	var art: Array=Husbandry.ART[kind]
	var s:=Sprite2D.new()
	s.texture=_texture(kind)
	s.hframes=maxi(1,int(s.texture.get_width()/float(art[0])))
	s.vframes=maxi(1,int(s.texture.get_height()/float(art[0])))
	s.scale=Vector2.ONE*art[1]
	s.offset=Vector2(0,-art[2])
	return s

## Chamado pelo vale quando um cenário carrega.
func area_loaded(area: String,objs: Node2D) -> void:
	area_unloaded(area)
	for a in spawns(_data,area,today,taken()):
		if not Husbandry.ART.has(a["kind"]):
			continue
		var s:=_make_sprite(a["kind"])
		var home:=Vector2(float(a["x"]),float(a["y"]))
		s.position=home
		objs.add_child(s)
		animals[a["id"]]={"sprite":s,"kind":a["kind"],"area":area,"home":objs.position+home,"origin":objs.position,"goal":home,"wait":randf_range(0.2,2.0),"direction":0,"distance":0.0}

func area_unloaded(area: String) -> void:
	for id in animals.keys():
		if animals[id]["area"]==area:
			if is_instance_valid(animals[id]["sprite"]):
				animals[id]["sprite"].queue_free()
			animals.erase(id)

## Nova manhã: cada cenário aberto sorteia de novo.
func new_day(day: int) -> void:
	today=day
	for area in vale.loaded:
		area_loaded(area,vale.loaded[area]["objects"])

func _escort_sprite() -> Sprite2D:
	if farm.escort.is_empty():
		return null
	var id: String=farm.escort["id"]
	if animals.has(id) and animals[id]["area"]=="rope":
		return animals[id]["sprite"]
	var s:=_make_sprite(farm.escort["kind"])
	player.get_parent().add_child(s)
	s.global_position=player.global_position+Vector2(-30,10)
	animals[id]={"sprite":s,"kind":farm.escort["kind"],"area":"rope","home":Vector2.ZERO,"origin":Vector2.ZERO,"goal":Vector2.ZERO,"wait":0.0,"direction":0,"distance":0.0}
	return s

## Animal solto ou da corda perto do ponto clicado.
func target(point: Vector2) -> String:
	var best:=""
	var dist:=40.0
	for id in animals:
		var s: Sprite2D=animals[id]["sprite"]
		if not is_instance_valid(s) or player.global_position.distance_to(s.global_position)>80.0:
			continue
		var d: float=point.distance_to(s.global_position+Vector2(0,-12))
		if d<dist:
			dist=d
			best=id
	return best

func interact(id: String) -> String:
	var a: Dictionary=animals[id]
	var kind: String=a["kind"]
	if a["area"]=="rope":
		return release()
	if not farm.escort.is_empty():
		return "Você já está conduzindo um animal."
	if id in farm.recruited:
		return "Este animal já é seu."
	if not farm.transact({"cord":1},{}):
		return "Fabrique uma corda vegetal com 3 fibras (C) para conduzir o animal."
	attach(id,kind,a["sprite"])
	return "Corda em %s. Leve até um %s na propriedade." % [ARTICLE[kind],Model.RULES[SHELTER[kind]]["name"].to_lower()]

## Prende a corda (a corda já saiu da mochila): o animal passa a seguir o jogador.
func attach(id: String,kind: String,s: Sprite2D) -> void:
	var pos: Vector2=s.global_position
	s.get_parent().remove_child(s)
	player.get_parent().add_child(s)
	s.global_position=pos
	animals[id]={"sprite":s,"kind":kind,"area":"rope","home":Vector2.ZERO,"origin":Vector2.ZERO,"goal":Vector2.ZERO,"wait":0.0,"direction":0,"distance":0.0}
	farm.escort={"id":id,"kind":kind}

func release() -> String:
	if farm.escort.is_empty():
		return ""
	var id: String=farm.escort["id"]
	var kind: String=farm.escort["kind"]
	farm.escort={}
	farm.transact({},{"cord":1})
	if animals.has(id):
		animals[id]["sprite"].queue_free()
		animals.erase(id)
	rope.visible=false
	return "Você soltou %s. A corda voltou para a mochila." % ARTICLE[kind]

## Na propriedade, perto de um abrigo do tipo certo com espaço, o animal da corda é alojado.
func _try_deliver() -> String:
	if farm.escort.is_empty() or livestock==null or vale.call("area_at",player.global_position)!="property":
		return ""
	var kind: String=farm.escort["kind"]
	for tile in farm.livestock.sites:
		var site: Dictionary=farm.livestock.sites[tile]
		if not kind in Model.RULES[site["kind"]]["kinds"]:
			continue
		if not livestock.site_rect(tile,site["kind"]).grow(48).has_point(player.global_position):
			continue
		if not farm.livestock.admit(tile,kind):
			return "%s está cheio." % Model.RULES[site["kind"]]["name"]
		var id: String=farm.escort["id"]
		farm.recruited.append(id)
		farm.escort={}
		farm.transact({},{"cord":1})
		if animals.has(id):
			animals[id]["sprite"].queue_free()
			animals.erase(id)
		rope.visible=false
		livestock.call("_spawn_animal",tile,site["animals"][-1])
		return "%s agora mora no %s. A corda voltou para a mochila." % [ARTICLE[kind].left(1).to_upper()+ARTICLE[kind].substr(1),Model.RULES[site["kind"]]["name"].to_lower()]
	return ""

var _deliver_timer:=0.0
var _full_warned:=""

func update(delta: float) -> void:
	var lead:=_escort_sprite()
	for id in animals:
		var a: Dictionary=animals[id]
		var s: Sprite2D=a["sprite"]
		if not is_instance_valid(s):
			continue
		var art: Array=Husbandry.ART[a["kind"]]
		var goal: Vector2
		var speed:=22.0
		if a["area"]=="rope":
			var gap: Vector2=s.global_position-player.global_position
			if gap.length()<=ROPE_LENGTH:
				s.frame=int(a["direction"])*int(art[3])
				continue
			goal=player.global_position+gap.normalized()*(ROPE_LENGTH-6.0)
			speed=maxf(60.0,gap.length()*2.2)
		else:
			if a["wait"]>0.0:
				a["wait"]-=delta
				s.frame=int(a["direction"])*int(art[3])
				continue
			goal=a["origin"]+a["goal"]
			if s.global_position.distance_to(goal)<2.0:
				a["goal"]=(a["home"]-a["origin"])+Vector2(randf_range(-56,56),randf_range(-40,40))
				a["wait"]=randf_range(1.0,4.0)
				continue
		var d: Vector2=(goal-s.global_position).normalized()
		var best:=0
		for i in Husbandry.DIRS.size():
			if d.dot(Husbandry.DIRS[i])>d.dot(Husbandry.DIRS[best]):
				best=i
		a["direction"]=best
		var step:=minf(speed*delta,s.global_position.distance_to(goal))
		s.global_position+=d*step
		a["distance"]=float(a["distance"])+step
		var phase:=int(float(a["distance"])/float(art[4])*8.0)%8
		s.frame=best*int(art[3])+1+(int(phase/2.0) if int(art[3])==5 else phase)
	if lead!=null:
		rope.visible=true
		rope.points=PackedVector2Array([player.global_position+Vector2(6,-14),lead.global_position+Vector2(0,-float(Husbandry.ART[farm.escort["kind"]][2])*0.45)])
		_deliver_timer+=delta
		if _deliver_timer>=0.3:
			_deliver_timer=0.0
			var m:=_try_deliver()
			if m!="" and m!=_full_warned:
				if m.ends_with("está cheio."):
					_full_warned=m
				message.emit(m)
	else:
		rope.visible=false
