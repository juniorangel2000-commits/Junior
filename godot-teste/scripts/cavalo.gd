extends Node2D
## Cavalo selvagem dos Campos (V51: src/systems/horse-taming.ts, horse-riding.ts, horse-mount.ts).
## Use a cesta de colheita nos Campos: ela fica no chão e o cavalo vem comer quando você se
## afasta (nos dois primeiros dias, bem longe; depois, cada vez mais perto). Um avanço por dia;
## sete dias seguidos e ele confia em você. Um dia inteiro sem cesta zera a confiança. Domado,
## ele recebe um nome; com corda e um estábulo pronto, você o leva até a propriedade. Com o
## cavalo no estábulo, V monta e desmonta (1,9× mais rápido).
const Husbandry=preload("res://scripts/criacao.gd")
const HORSE_ID:="field-horse-1"
const TAMING_DAYS:=7
const NAME_MAX:=16
const MOUNT_SPEED:=1.9
## Ordem das poses do cavaleiro na V51 (down, up, left, right, ...) a partir das direções da criação.
const RIDER_FRAME:=[0,2,3,1,4,5,6,7]

signal message(text: String)

var farm
var player: CharacterBody2D
var vale: Node2D
var wild: Node2D
var husbandry: Node2D
var today:=1
var home:=Vector2(1904,1392)       # px nos Campos
var horse: Sprite2D                 # cavalo nos Campos
var basket: Sprite2D
var _fields: Node2D
var _goal:=Vector2.ZERO
var _wait:=0.0
var _dir:=0
var _dist:=0.0
var _lift: Array=[]
# Montaria
var mount: Sprite2D
var rider: Sprite2D
var _last_pos:=Vector2.ZERO
var _ride_dir:=0
var _ride_dist:=0.0
# Diálogo do nome
var _dialog: CanvasLayer
var _name_edit: LineEdit
var _name_error: Label

func setup(inventory,p: CharacterBody2D,valley: Node2D,wild_animals: Node2D) -> void:
	farm=inventory
	player=p
	vale=valley
	wild=wild_animals
	for a in preload("res://scripts/recursos_mundo.gd").data()["fields_animals"]:
		if a["id"]==HORSE_ID:
			home=Vector2(float(a["x"]),float(a["y"]))
	_lift=JSON.parse_string(FileAccess.get_file_as_string("res://dados/cavalo.json"))["lift"]

static func fresh() -> Dictionary:
	return {"trust":0,"last_fed":0,"tamed":false,"name":"","basket":{},"riding":false}

func state() -> Dictionary:
	if farm.horse.is_empty():
		farm.horse=fresh()
	return farm.horse

func owned() -> bool:
	return HORSE_ID in farm.recruited

func left_fields() -> bool:
	return owned() or (not farm.escort.is_empty() and farm.escort["id"]==HORSE_ID)

## Comportamento pelo dia de alimentação (1–7): distância que o jogador precisa manter da
## cesta e raio em que o cavalo foge (tamingPhase da V51).
static func phase(feeding_day: int) -> Dictionary:
	if feeding_day<=2:
		return {"label":"observa de longe e só come com você afastado","clearance":300.0,"flee":196.0}
	if feeding_day<=4:
		return {"label":"reconhece você e tolera menos distância","clearance":170.0,"flee":120.0}
	return {"label":"se aproxima da cesta mesmo com você por perto","clearance":56.0,"flee":56.0}

static func _lost(t: Dictionary,day: int) -> bool:
	return not t["tamed"] and int(t["trust"])>0 and int(t["last_fed"])>0 and day>int(t["last_fed"])+1

func feeding_day(day: int) -> int:
	var t:=state()
	return 1 if _lost(t,day) else mini(TAMING_DAYS,int(t["trust"])+1)

## Zera a confiança se passou um dia inteiro sem cesta.
func apply_loss(day: int) -> bool:
	var t:=state()
	if not _lost(t,day):
		return false
	t["trust"]=0
	t["last_fed"]=0
	return true

func feed(day: int) -> String:
	var t:=state()
	if t["tamed"]:
		return "O cavalo já confia em você."
	if int(t["last_fed"])>0 and day<=int(t["last_fed"]):
		return "O cavalo já comeu hoje. Volte amanhã com outra cesta."
	var reset:=apply_loss(day)
	t["trust"]=mini(TAMING_DAYS,int(t["trust"])+1)
	t["last_fed"]=day
	t["basket"]={}
	_update_basket()
	if int(t["trust"])>=TAMING_DAYS:
		t["tamed"]=true
		return "O cavalo terminou a cesta e veio até você. Ele confia em você agora: aproxime-se e dê um nome a ele."
	return "O cavalo comeu a cesta. Confiança %d/%d.%s Use outra cesta amanhã." % [int(t["trust"]),TAMING_DAYS," Como faltou cesta em um dia, a confiança tinha voltado a zero." if reset else ""]

## Usar a cesta: fica no chão dos Campos e sai da mochila.
func place_basket(point: Vector2) -> String:
	var t:=state()
	if vale.call("area_at",point)!="openFields":
		return "Use a cesta nos Campos Abertos, onde vive o cavalo selvagem."
	if left_fields() or t["tamed"]:
		return "O cavalo já confia em você. Guarde a cesta."
	if not t["basket"].is_empty():
		return "Já há uma cesta no chão esperando o cavalo."
	if int(t["last_fed"])==today:
		return "O cavalo já comeu hoje. Use outra cesta amanhã."
	if not farm.transact({"harvestBasket":1},{}):
		return "Você não tem uma cesta de colheita."
	var local: Vector2=point-vale.layout()["openFields"].position
	t["basket"]={"x":roundi(local.x),"y":roundi(local.y),"day":today}
	_update_basket()
	return "Cesta no chão. Afaste-se bastante: o cavalo só vem com você longe." if int(t["trust"])<2 else "Cesta no chão. Dê espaço para o cavalo se aproximar."

func pick_up_basket() -> String:
	var t:=state()
	if t["basket"].is_empty():
		return ""
	if not farm.transact({},{"harvestBasket":1}):
		return "Libere espaço na mochila para recolher a cesta."
	t["basket"]={}
	_update_basket()
	return "Cesta recolhida."

## Fora dos Campos, o cavalo come a cesta do dia (settleHorseTaming da V51).
func settle(day: int,in_fields: bool) -> Array:
	var out: Array=[]
	var t:=state()
	if not t["basket"].is_empty() and not t["tamed"] and not left_fields():
		var d:=maxi(int(t["basket"]["day"]),int(t["last_fed"])+1)
		if d<day or (d==day and not in_fields):
			out.append(feed(d))
	apply_loss(day)
	return out

static func name_problem(text: String) -> String:
	var n:=" ".join(text.strip_edges().split(" ",false))
	if n=="":
		return "Escolha um nome para o cavalo."
	if n.length()>NAME_MAX:
		return "Use até %d letras." % NAME_MAX
	var re:=RegEx.create_from_string("^\\p{L}[\\p{L}\\p{M} '-]*$")
	if re.search(n)==null:
		return "Use apenas letras, espaços, hífen e apóstrofo."
	return ""

func give_name(text: String) -> String:
	var t:=state()
	if not t["tamed"]:
		return "O cavalo ainda não confia em você."
	var problem:=name_problem(text)
	if problem!="":
		return problem
	t["name"]=" ".join(text.strip_edges().split(" ",false))
	return "%s agora tem nome. Com uma corda, você pode levá-lo ao estábulo." % t["name"]

func stable_ready() -> bool:
	for tile in farm.livestock.sites:
		if farm.livestock.sites[tile]["kind"]=="stable":
			return true
	return false

func horse_name() -> String:
	var n: String=state()["name"]
	return n if n!="" else "o cavalo"

# ---------- cena dos Campos ----------
func area_loaded(area: String,objs: Node2D) -> void:
	if area!="openFields":
		return
	area_unloaded(area)
	_fields=objs
	settle(today,true)
	if not left_fields():
		horse=_horse_sprite()
		horse.position=home
		objs.add_child(horse)
		_goal=home
	_update_basket()

func area_unloaded(area: String) -> void:
	if area!="openFields":
		return
	if is_instance_valid(horse) and horse.get_parent()==_fields:
		horse.queue_free()
	horse=null
	if is_instance_valid(basket):
		basket.queue_free()
	basket=null
	_fields=null

func _horse_sprite() -> Sprite2D:
	var art: Array=Husbandry.ART["horse"]
	var s:=Sprite2D.new()
	s.texture=load("res://arte/animais/horse.png")
	s.hframes=maxi(1,int(s.texture.get_width()/float(art[0])))
	s.vframes=maxi(1,int(s.texture.get_height()/float(art[0])))
	s.scale=Vector2.ONE*art[1]
	s.offset=Vector2(0,-art[2])
	return s

func _update_basket() -> void:
	var b: Dictionary=state()["basket"]
	if b.is_empty() or _fields==null:
		if is_instance_valid(basket):
			basket.queue_free()
		basket=null
		return
	if not is_instance_valid(basket):
		basket=Sprite2D.new()
		basket.texture=load("res://arte/itens/harvestBasket.png")
		basket.scale=Vector2.ONE*(24.0/basket.texture.get_width())
		basket.offset=Vector2(0,-basket.texture.get_height()*0.4)
		_fields.add_child(basket)
	basket.position=Vector2(float(b["x"]),float(b["y"]))

func new_day(day: int) -> void:
	today=day
	var in_fields: bool=vale.call("area_at",player.global_position)=="openFields"
	for m in settle(day,in_fields):
		message.emit(m)

func near_horse(point: Vector2) -> bool:
	return is_instance_valid(horse) and horse.global_position.distance_to(player.global_position)<=96.0 and point.distance_to(horse.global_position+Vector2(0,-20))<=60.0

func near_basket(point: Vector2) -> bool:
	return is_instance_valid(basket) and basket.global_position.distance_to(player.global_position)<=48.0 and point.distance_to(basket.global_position)<=40.0

## Mão + E no cavalo dos Campos ou na cesta.
func interact(point: Vector2) -> String:
	if near_horse(point):
		var t:=state()
		if not t["tamed"]:
			var ph:=phase(feeding_day(today))
			return "Cavalo selvagem · confiança %d/%d · %s." % [int(t["trust"]),TAMING_DAYS,ph["label"]]
		if t["name"]=="":
			open_name_dialog()
			return ""
		if not farm.escort.is_empty():
			return "Você já está conduzindo um animal."
		if not stable_ready():
			return "Construa um estábulo na Propriedade antes de levar %s." % t["name"]
		if not farm.transact({"cord":1},{}):
			return "Leve uma corda para conduzir o cavalo."
		var s:=horse
		horse=null
		wild.call("attach",HORSE_ID,"horse",s)
		return "Corda colocada. Leve %s até a Propriedade e depois ao estábulo." % t["name"]
	if near_basket(point):
		return pick_up_basket()
	return ""

func update(delta: float) -> void:
	_update_ride(delta)
	if not is_instance_valid(horse) and _fields!=null and not left_fields():
		# A corda foi solta: o cavalo volta para o seu canto dos Campos.
		horse=_horse_sprite()
		horse.position=home
		_fields.add_child(horse)
	if not is_instance_valid(horse):
		return
	var t:=state()
	var art: Array=Husbandry.ART["horse"]
	var pos: Vector2=horse.position
	var player_local: Vector2=player.global_position-_fields.position
	var goal:=_goal
	var speed:=34.0
	var b: Dictionary=t["basket"]
	if not t["tamed"] and not b.is_empty() and int(t["last_fed"])!=today:
		var ph:=phase(feeding_day(today))
		var spot:=Vector2(float(b["x"]),float(b["y"]))
		if player_local.distance_to(spot)>=float(ph["clearance"]):
			goal=spot+Vector2(0,-6)
			speed=46.0
			if pos.distance_to(goal)<6.0:
				var m:=feed(today)
				message.emit(m)
				return
		elif player_local.distance_to(pos)<float(ph["flee"]):
			goal=pos+(pos-player_local).normalized()*80.0
			speed=90.0
	elif not t["tamed"] and player_local.distance_to(pos)<phase(feeding_day(today))["flee"]:
		goal=pos+(pos-player_local).normalized()*80.0
		speed=90.0
	else:
		if _wait>0.0:
			_wait-=delta
			horse.frame=_dir*int(art[3])
			return
		if pos.distance_to(_goal)<3.0:
			_goal=home+Vector2(randf_range(-140,140),randf_range(-90,90))
			_wait=randf_range(1.5,4.0)
			return
	if goal.distance_to(home)>420.0:
		goal=home+(goal-home).normalized()*420.0
	if pos.distance_to(goal)<2.0:
		horse.frame=_dir*int(art[3])
		return
	var d: Vector2=(goal-pos).normalized()
	_dir=_best_dir(d)
	var step:=minf(speed*delta,pos.distance_to(goal))
	horse.position+=d*step
	_dist+=step
	var ph_step:=int(_dist/float(art[4])*8.0)%8
	horse.frame=_dir*int(art[3])+1+ph_step

static func _best_dir(d: Vector2) -> int:
	var best:=0
	for i in Husbandry.DIRS.size():
		if d.dot(Husbandry.DIRS[i])>d.dot(Husbandry.DIRS[best]):
			best=i
	return best

# ---------- montaria ----------
func _stable_horse() -> Sprite2D:
	if husbandry==null:
		return null
	for tile in farm.livestock.sites:
		for a in farm.livestock.sites[tile]["animals"]:
			if a["kind"]=="horse" and husbandry.sprites.has(a["id"]):
				return husbandry.sprites[a["id"]]
	return null

## Perto do cavalo ou do estábulo onde ele mora (a frente do estábulo tem trave).
func _near_stable() -> bool:
	var s:=_stable_horse()
	if s==null:
		return false
	if s.global_position.distance_to(player.global_position)<=90.0:
		return true
	for tile in farm.livestock.sites:
		var site: Dictionary=farm.livestock.sites[tile]
		if site["kind"]=="stable" and not site["animals"].is_empty() and husbandry.site_rect(tile,"stable").grow(40).has_point(player.global_position):
			return true
	return false

func toggle_ride() -> String:
	var t:=state()
	if t["riding"]:
		dismount()
		return "Você desceu de %s. Ele voltou para o estábulo." % horse_name()
	if not (owned() and t["tamed"]):
		return "Você ainda não tem um cavalo domado na Propriedade."
	if not farm.escort.is_empty():
		return "Solte a corda antes de montar."
	if not _near_stable():
		return "Chegue perto de %s para montar." % horse_name()
	t["riding"]=true
	_mount()
	return "Montado em %s · V para descer." % horse_name()

func _mount() -> void:
	if is_instance_valid(mount):
		return
	var art: Array=Husbandry.ART["horse"]
	mount=_horse_sprite()
	rider=Sprite2D.new()
	rider.texture=load("res://arte/animais/rider-female.png")
	rider.hframes=8
	rider.scale=Vector2.ONE*art[1]
	player.add_child(mount)
	player.add_child(rider)
	player.get("corpo").visible=false
	player.set("mount_speed",MOUNT_SPEED)
	var s:=_stable_horse()
	if s!=null:
		s.visible=false
	_last_pos=player.global_position
	_ride_dir=_best_dir(player.call("facing_vector"))

func dismount() -> void:
	state()["riding"]=false
	if is_instance_valid(mount):
		mount.queue_free()
		rider.queue_free()
	mount=null
	rider=null
	player.get("corpo").visible=true
	player.set("mount_speed",1.0)
	var s:=_stable_horse()
	if s!=null:
		s.visible=true

## Depois de carregar o save: volta montado se estava.
func restore() -> void:
	if bool(state().get("riding",false)) and owned():
		_mount()

func _update_ride(_delta: float) -> void:
	if not is_instance_valid(mount):
		return
	var art: Array=Husbandry.ART["horse"]
	var moved: Vector2=player.global_position-_last_pos
	_last_pos=player.global_position
	var moving:=moved.length()>0.05
	if moving:
		_ride_dir=_best_dir(moved.normalized())
		_ride_dist+=moved.length()
	var frame:=_ride_dir*int(art[3])+((1+int(_ride_dist/float(art[4])*8.0)%8) if moving else 0)
	mount.frame=frame
	var lift:=clampf(float(_lift[frame]) if frame<_lift.size() else 0.0,-6.0,6.0)
	# Cavaleiro na mesma célula do cavalo (192 px, pés na mesma linha), subindo e descendo com o lombo.
	rider.frame=RIDER_FRAME[_ride_dir]
	rider.offset=Vector2(0,-art[2])
	rider.position=Vector2(0,-lift*float(art[1]))

# ---------- nome ----------
func open_name_dialog() -> void:
	if is_instance_valid(_dialog):
		_dialog.show()
		_name_edit.grab_focus()
		return
	_dialog=CanvasLayer.new()
	_dialog.layer=20
	add_child(_dialog)
	var panel:=PanelContainer.new()
	panel.set_anchors_preset(Control.PRESET_CENTER)
	panel.position=Vector2(-180,-90)
	panel.custom_minimum_size=Vector2(360,0)
	var theme_script=preload("res://scripts/tema_ui.gd")
	panel.theme=theme_script.theme()
	panel.add_theme_stylebox_override("panel",theme_script.frame("paper",14))
	_dialog.add_child(panel)
	var box:=VBoxContainer.new()
	panel.add_child(box)
	var eyebrow:=Label.new()
	eyebrow.text="UM NOVO COMPANHEIRO"
	box.add_child(eyebrow)
	var title:=Label.new()
	title.text="Como vai se chamar?"
	title.add_theme_font_size_override("font_size",22)
	box.add_child(title)
	var text:=Label.new()
	text.text="O cavalo confia em você. Escolha um nome para ele."
	text.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	box.add_child(text)
	_name_edit=LineEdit.new()
	_name_edit.max_length=NAME_MAX
	_name_edit.placeholder_text="Nome do cavalo"
	_name_edit.text_submitted.connect(func(_t): _confirm_name())
	box.add_child(_name_edit)
	_name_error=Label.new()
	_name_error.modulate=Color(0.75,0.25,0.2)
	box.add_child(_name_error)
	var row:=HBoxContainer.new()
	box.add_child(row)
	var ok:=Button.new()
	ok.text="Dar o nome"
	ok.pressed.connect(_confirm_name)
	row.add_child(ok)
	var cancel:=Button.new()
	cancel.text="Depois"
	cancel.pressed.connect(func(): _dialog.hide())
	row.add_child(cancel)
	_name_edit.grab_focus()

func dialog_open() -> bool:
	return is_instance_valid(_dialog) and _dialog.visible

func _confirm_name() -> void:
	var problem:=name_problem(_name_edit.text)
	if problem!="":
		_name_error.text=problem
		return
	_dialog.hide()
	message.emit(give_name(_name_edit.text))

static func valid(v: Variant,day: int) -> bool:
	if not v is Dictionary:
		return false
	if v.is_empty():
		return true
	if v.size()!=6 or not v.get("trust") is int or v["trust"]<0 or v["trust"]>TAMING_DAYS or not v.get("tamed") is bool or v["tamed"]!=(v["trust"]==TAMING_DAYS):
		return false
	if not v.get("last_fed") is int or v["last_fed"]<0 or v["last_fed"]>day or (v["trust"]>0 and v["last_fed"]==0):
		return false
	if not v.get("name") is String or (v["name"]!="" and (not v["tamed"] or name_problem(v["name"])!="" or v["name"]!=v["name"].strip_edges())):
		return false
	if not v.get("riding") is bool or not v.get("basket") is Dictionary:
		return false
	var b: Dictionary=v["basket"]
	if b.is_empty():
		return true
	return not v["tamed"] and b.size()==3 and b.get("x") is int and b.get("y") is int and b.get("day") is int and b["x"]>=32 and b["x"]<=3040 and b["y"]>=32 and b["y"]<=2272 and b["day"]>=1 and b["day"]<=day
