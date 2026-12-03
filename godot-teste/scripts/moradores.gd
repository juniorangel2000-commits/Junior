extends Node2D
## Moradores da Vila (V51): aparência, rotina do dia, conversa, amizade, presentes e histórias.
## Dados exportados do jogo publicado em dados/moradores.json (não editar à mão):
## falas de apresentação, conversas, respostas, gostos, presentes de amizade e histórias.
##
## Rotina (src/systems/merchant-routine.ts e src/data/village-schedule.ts da V51):
##  - trabalho das 8h até o fechamento de cada um, no ponto em frente à loja;
##  - almoço na praça (com chuva, na pousada);
##  - folga semanal (dia da estação % 7): passeia pela praça das 9h às 18h (com chuva, pousada);
##  - depois de fechar: três hóspedes por noite na pousada da Helena até as 21h; o resto em casa.
## Simplificação (sem interiores ainda): "em casa" e "na pousada" = fora da rua, não aparece.
## Amizade (src/systems/npc-gifts.ts): conversa com resposta 1×/dia (+2/+1/−2), presente
## 1×/dia (adora +4, gosta +2, tanto faz +1, não gosta −2), histórias +3; presentes de
## amizade aos 8, 15 e 25.
signal message(text: String)
const Tema=preload("res://scripts/tema_ui.gd")
const DIRS:=["down","left","right","up","down-left","down-right","up-left","up-right"]
const REACH:=58.0
const SPEED:=46.0
const PLAZA:=Vector2(3072+46.5*32,38.5*32)   # VILLAGE_PLAZA da V51, no vale
const COLLISION_LAYER:=2

var data: Dictionary
var farm
var player: Node2D
var vale: Node
var people: Dictionary={}          # id -> {node, sprite, body, target, state, dir, walk, wander}
var day:=1
var minute:=480.0
var rain:=false
var talking:=""
var conversation:=-1
var _layer: CanvasLayer
var _panel: PanelContainer
var _title: Label
var _sub: Label
var _hearts: ProgressBar
var _text: Label
var _buttons: VBoxContainer
var _hint: Label
var _scroll: ScrollContainer
var _shop: VBoxContainer
var _shop_side:="buy"
var _shop_qty: Dictionary={}
## Ícone de um item (a mochila fornece: arte/itens, cultivos, máquinas...).
var icon_for: Callable
const Shop=preload("res://scripts/loja.gd")
const Services=preload("res://scripts/servicos.gd")
var services
static var _teachers: Dictionary={}

## Morador que ensina o projeto de uma máquina ("" = receita livre).
static func teacher(recipe: String) -> String:
	if _teachers.is_empty() and FileAccess.file_exists("res://dados/moradores.json"):
		var d: Variant=JSON.parse_string(FileAccess.get_file_as_string("res://dados/moradores.json"))
		if d is Dictionary:
			for id in d["services_data"]["machines"]:
				_teachers[id]=str(d["npcs"][d["services_data"]["machines"][id]["npc"]]["name"])
	return str(_teachers.get(recipe,""))

func setup(scene: Node2D,p: Node2D,inventory,valley: Node) -> void:
	player=p
	farm=inventory
	vale=valley
	data=JSON.parse_string(FileAccess.get_file_as_string("res://dados/moradores.json"))
	services=Services.new(data)
	y_sort_enabled=true
	scene.get_node("Objetos").add_child(self)
	for id in data["npcs"]:
		_spawn(id)
	_build_ui()

# ---------- estado salvo ----------

static func social(inventory) -> Dictionary:
	if not inventory.social is Dictionary:
		inventory.social={}
	return inventory.social

func rel(id: String) -> Dictionary:
	var s:=social(farm)
	if not s.has(id):
		s[id]={"affinity":0}
	return s[id]

func affinity(id: String) -> int:
	return int(rel(id).get("affinity",0))

func level_label(n: int) -> String:
	if n<=-4:
		return "Um pouco distantes"
	var label:="Conhecendo melhor"
	for l in data["levels"]:
		if n>=int(l["at"]):
			label=str(l["label"])
	return label

func _add_affinity(id: String,delta: int) -> void:
	var r:=rel(id)
	r["affinity"]=clampi(int(r.get("affinity",0))+delta,-100,100)

## Entrega os presentes de amizade dos níveis alcançados (fica pendente com a mochila cheia).
func _claim_rewards(id: String) -> Array[String]:
	var r:=rel(id)
	var lines: Array[String]=[]
	var levels: Array=data["reward_levels"]
	while int(r.get("rewards",0))<levels.size() and affinity(id)>=int(levels[int(r.get("rewards",0))]):
		var reward: Dictionary=data["npcs"][id]["rewards"][int(r.get("rewards",0))]
		var items:=_int_dict(reward["items"])
		if not farm.transact({},items):
			lines.append("Tenho um presente para você, mas sua mochila está cheia. Libere espaço e volte aqui.")
			break
		r["rewards"]=int(r.get("rewards",0))+1
		lines.append("%s (Recebido: %s.)" % [reward["line"],_items_text(items)])
	return lines

# ---------- rotina ----------

static func day_of_season(d: int) -> int:
	return ((d-1)%28)+1

func rest_day(id: String,d: int) -> bool:
	var w:=int(data["npcs"][id]["rest"])
	return w>=0 and day_of_season(d)%7==w

func inn_guest(id: String,d: int) -> bool:
	var guests: Array=data["inn_guests"]
	var n:=guests.size()
	var start:=(maxi(1,d)*int(data["inn_evening"]["guests"]))%n
	for k in int(data["inn_evening"]["guests"]):
		if guests[(start+k)%n]==id:
			return true
	return false

## Onde o morador está: "work", "plaza", "stroll" (aparece) ou "inn"/"home" (fora da rua).
func place(id: String,d: int,t: float,raining: bool) -> String:
	var n: Dictionary=data["npcs"][id]
	var lunch: Dictionary=n["lunch"]
	if id=="helena":
		return "work" if t>=float(data["opening"]) and t<float(n["closing"]) else "home"
	if rest_day(id,d):
		if t>=float(data["stroll"]["start"]) and t<float(data["stroll"]["end"]):
			return "inn" if raining else "stroll"
		return "home"
	if t<float(data["opening"]) or t>=float(n["closing"]):
		if t>=float(n["closing"]) and t<float(data["inn_evening"]["end"]) and inn_guest(id,d):
			return "inn"
		return "home"
	if t>=float(lunch["start"]) and t<float(lunch["end"]):
		return "inn" if raining else "plaza"
	return "work"

# ---------- corpo no mundo ----------

class Person extends Node2D:
	func _draw() -> void:
		draw_set_transform(Vector2.ZERO,0.0,Vector2(1.0,0.36))
		draw_circle(Vector2.ZERO,13.0,Color(0.05,0.09,0.1,0.28))

func _spawn(id: String) -> void:
	var n: Dictionary=data["npcs"][id]
	var node:=Person.new()
	node.name="Morador_"+id
	node.position=Vector2(n["pos"][0],n["pos"][1])
	add_child(node)
	var s:=Sprite2D.new()
	s.texture=load("res://arte/moradores/%s.webp" % id)
	s.hframes=int(n["cols"])
	s.vframes=8
	s.scale=Vector2.ONE*float(n["scale"])
	s.offset=Vector2(0,-(float(n["origin_y"])-0.5)*float(n["frame"]))
	node.add_child(s)
	var body:=StaticBody2D.new()
	body.collision_layer=COLLISION_LAYER
	body.collision_mask=0
	var shape:=CollisionShape2D.new()
	var rect:=RectangleShape2D.new()
	rect.size=Vector2(18,8)
	shape.shape=rect
	body.add_child(shape)
	node.add_child(body)
	node.visible=false
	people[id]={"node":node,"sprite":s,"shape":shape,"state":"","dir":0,"walk":0.0,"target":node.position,"wander":0.0}

func _target(id: String,state: String) -> Vector2:
	var n: Dictionary=data["npcs"][id]
	match state:
		"work": return Vector2(n["pos"][0],n["pos"][1])
		"plaza": return Vector2(n["plaza"][0],n["plaza"][1])
	return PLAZA

func _set_dir(p: Dictionary,v: Vector2) -> void:
	if v.length()<0.01:
		return
	var a:=v.angle()
	var best:=0
	var best_dot:=-2.0
	var vecs:=[Vector2.DOWN,Vector2.LEFT,Vector2.RIGHT,Vector2.UP,Vector2(-1,1).normalized(),Vector2(1,1).normalized(),Vector2(-1,-1).normalized(),Vector2(1,-1).normalized()]
	for i in 8:
		var d: float=vecs[i].dot(Vector2.from_angle(a))
		if d>best_dot:
			best_dot=d
			best=i
	p["dir"]=best

func update(delta: float,clock: Dictionary) -> void:
	day=int(clock["day"])
	minute=float(clock["minute"])
	rain=bool(clock.get("rain",false))
	var village_here: bool=is_instance_valid(vale) and vale.get("loaded").has("village")
	for id in people:
		var p: Dictionary=people[id]
		var node: Node2D=p["node"]
		var state:=place(id,day,minute,rain)
		var shown: bool=village_here and state in ["work","plaza","stroll"]
		if state!=p["state"]:
			# Entrou na rua agora: aparece já no lugar; senão caminha até o novo lugar.
			if not node.visible or p["state"]=="":
				node.position=_target(id,state)
			p["state"]=state
			p["target"]=_target(id,state)
		if state=="stroll":
			p["wander"]=float(p["wander"])-delta
			if float(p["wander"])<=0.0 and node.position.distance_to(p["target"])<2.0:
				p["wander"]=randf_range(3.0,9.0)
				p["target"]=PLAZA+Vector2(randf_range(-150,150),randf_range(-95,95))
		node.visible=shown
		p["shape"].set_deferred("disabled",not shown)
		var sprite: Sprite2D=p["sprite"]
		var cols:=int(sprite.hframes)
		var to: Vector2=p["target"]
		var moving:=false
		if shown and talking!=id and node.position.distance_to(to)>1.5:
			var step: Vector2=(to-node.position).limit_length(SPEED*delta)
			_set_dir(p,step)
			node.position+=step
			p["walk"]=float(p["walk"])+delta
			moving=true
		elif talking==id:
			_set_dir(p,player.global_position-node.position)
		elif p["state"]=="work" or p["state"]=="plaza":
			p["dir"]=0
		var col:=0
		if moving:
			col=1+int(float(p["walk"])*8.0)%maxi(1,cols-1)
		sprite.frame=int(p["dir"])*cols+col
	_update_hint()

func nearest(point: Vector2,from: Vector2) -> String:
	var best:=""
	var dist:=REACH
	for id in people:
		var node: Node2D=people[id]["node"]
		if not node.visible or node.position.distance_to(from)>REACH+14.0:
			continue
		var d:=node.position.distance_to(point)
		if d<dist:
			dist=d
			best=id
	return best

func _update_hint() -> void:
	if not is_instance_valid(_hint):
		return
	var id:=nearest(player.global_position,player.global_position) if talking=="" else ""
	_hint.visible=id!=""
	if id!="":
		_hint.text="E · Conversar com %s" % data["npcs"][id]["name"]
		var cam: Camera2D=player.get_viewport().get_camera_2d()
		var screen: Vector2=player.get_viewport().get_canvas_transform()*(people[id]["node"].position+Vector2(0,-78))
		_hint.position=screen-Vector2(_hint.size.x*0.5,0)

# ---------- conversa ----------

func try_talk(point: Vector2,from: Vector2) -> bool:
	var id:=nearest(point,from)
	if id=="":
		id=nearest(from,from)
	if id=="":
		return false
	open_talk(id)
	return true

func open_talk(id: String) -> void:
	talking=id
	player.set("tool_busy",true)
	var r:=rel(id)
	var n: Dictionary=data["npcs"][id]
	var lines: Array=[]
	if not bool(r.get("met",false)):
		r["met"]=true
		conversation=-1
		lines=n["intro"]
	else:
		var total: int=n["conversations"].size()
		var last:=int(r.get("last",-1))
		conversation=randi()%total
		if total>1 and conversation==last:
			conversation=(conversation+1)%total
		r["last"]=conversation
		lines=n["conversations"][conversation]
	var pending:=_claim_rewards(id)
	_panel.show()
	_show(id,_greeting(id)+"\n\n"+"\n\n".join(lines)+("\n\n"+"\n".join(pending) if not pending.is_empty() else ""))

func close_talk() -> void:
	if talking=="":
		return
	talking=""
	_panel.hide()
	player.set("tool_busy",false)
	message.emit("")

func _greeting(id: String) -> String:
	var a:=affinity(id)
	if a<=-4: return "Olá. Hoje prefiro uma conversa mais curta."
	if a>=25: return "Que alegria! Meu dia melhora quando você aparece."
	if a>=15: return "Olha só quem chegou! Senta, vamos conversar."
	if a>=8: return "Que bom encontrar você! Como tem passado?"
	if a>=3: return "É bom ver você por aqui. Como vai?"
	return "Olá! Como você está?"

func _show(id: String,text: String) -> void:
	_set_shop_mode(false)
	var n: Dictionary=data["npcs"][id]
	var a:=affinity(id)
	_title.text="%s · %s" % [n["name"],n["role"]]
	_sub.text="%s · amizade %d" % [level_label(a),a]
	_hearts.value=clampi(a,0,30)
	_text.text=text
	_rebuild_buttons(id)

func _button(label: String,fn: Callable,enabled: bool=true) -> void:
	var b:=Button.new()
	b.text=label
	b.focus_mode=Control.FOCUS_NONE
	b.alignment=HORIZONTAL_ALIGNMENT_LEFT
	b.disabled=not enabled
	b.pressed.connect(fn)
	_buttons.add_child(b)

func _clear_buttons() -> void:
	for c in _buttons.get_children():
		_buttons.remove_child(c)
		c.queue_free()

func _rebuild_buttons(id: String) -> void:
	_clear_buttons()
	var r:=rel(id)
	var answers: Array=data["npcs"][id]["answers"]
	if conversation>=0 and conversation<answers.size() and int(r.get("responseDay",-1))!=day:
		var list: Array=answers[conversation]
		var shift:=(day+conversation+id.length())%list.size()
		for k in list.size():
			var ans: Dictionary=list[(shift+k)%list.size()]
			_button("“%s”" % ans["text"],func(): _answer(id,ans))
	_button("Dar um presente" if int(r.get("giftDay",-1))!=day else "Presente de hoje já entregue",func(): _gift_menu(id),int(r.get("giftDay",-1))!=day)
	var merchant: String=data["npcs"][id]["merchant"]
	if merchant!="" and data["merchants"].has(merchant):
		var at_work: bool=people[id]["state"]=="work"
		_button("Loja: %s" % data["merchants"][merchant]["shop"] if at_work else "Loja fechada agora (volta ao trabalho)",func(): _open_shop(id,"buy"),at_work)
	if not services.offers(farm,id,day,minute).is_empty():
		_button("Serviços",func(): _open_services(id))
	var st:=story_status(id)
	if not st.is_empty():
		_button(st["label"],func(): _story(id),true)
	_button("Até logo  (Esc)",close_talk)

func _answer(id: String,ans: Dictionary) -> void:
	var r:=rel(id)
	if int(r.get("responseDay",-1))==day:
		return
	r["responseDay"]=day
	var tone: String=ans["tone"]
	_add_affinity(id,int(data["answer_affinity"][tone]))
	var note: String={"good":"♥ Gostou da resposta.","neutral":"","bad":"✗ Não gostou da resposta."}[tone]
	var lines:=_claim_rewards(id)
	_show(id,"Você: “%s”\n\n%s%s%s" % [ans["text"],ans["reply"],("\n\n"+note) if note!="" else "",("\n\n"+"\n".join(lines)) if not lines.is_empty() else ""])
	message.emit("save")

# ---------- presentes ----------

func taste(id: String,item: String) -> String:
	var t: Dictionary=data["npcs"][id]["tastes"]
	if item in t["loved"]: return "loved"
	if item in t["liked"]: return "liked"
	if item in t["disliked"]: return "disliked"
	if preload("res://scripts/cozinha_estado.gd").DISHES.has(item): return "liked"
	return "neutral"

const BADGE:={"loved":"♥♥ adora","liked":"♥ gosta","neutral":"· tanto faz","disliked":"✗ não gosta"}
const NOTE:={"loved":"♥♥ Adorou o presente!","liked":"♥ Gostou do presente.","neutral":"Recebeu o presente.","disliked":"✗ Não gostou do presente."}

func giftable(item: String) -> bool:
	return not item in data["not_giftable"] and item!="hand"

func _gift_menu(id: String) -> void:
	_clear_buttons()
	var known: Array=rel(id).get("known",[])
	var items: Array=[]
	for item in farm.stock:
		if int(farm.stock[item])>0 and giftable(str(item)):
			items.append(str(item))
	items.sort_custom(func(a,b): return item_name(a)<item_name(b))
	_text.text="O que você quer dar para %s?" % data["npcs"][id]["name"] if not items.is_empty() else "Você não tem nada para dar de presente."
	for item in items.slice(0,14):
		var label:="%s ×%d" % [item_name(item),int(farm.stock[item])]
		if item in known:
			label+="   "+BADGE[taste(id,item)]
		_button(label,func(): _give(id,item))
	_button("Voltar",func(): _show(id,_greeting(id)))

func _give(id: String,item: String) -> void:
	var r:=rel(id)
	if int(r.get("giftDay",-1))==day or not farm.transact({item:1},{}):
		return
	var t:=taste(id,item)
	_add_affinity(id,int(data["gift_affinity"][t]))
	r["giftDay"]=day
	var known: Array=r.get("known",[])
	if not item in known and known.size()<400:
		known.append(item)
	r["known"]=known
	var lines:=_claim_rewards(id)
	_show(id,"%s\n\n%s%s" % [data["npcs"][id]["tastes"]["lines"][t],NOTE[t],("\n\n"+"\n".join(lines)) if not lines.is_empty() else ""])
	message.emit("save")

# ---------- histórias ----------

func story_status(id: String) -> Dictionary:
	var story: Variant=data["npcs"][id]["story"]
	if not story is Dictionary:
		return {}
	var done:=int(farm.stories.get(id,0)) if farm.stories is Dictionary else 0
	var parts: Array=story["parts"]
	if done>=parts.size():
		return {}
	var part: Dictionary=parts[done]
	var unlocked:=affinity(id)>=int(part["affinity"])
	var ready:=unlocked
	for item in part["need"]:
		if int(farm.stock.get(item,0))<int(part["need"][item]):
			ready=false
	var label:="História: %s (%d/%d)" % [story["title"],done+1,parts.size()]
	if not unlocked:
		label+=" · amizade %d" % int(part["affinity"])
	return {"story":story,"part":part,"done":done,"unlocked":unlocked,"ready":ready,"label":label}

func _story(id: String) -> void:
	var st:=story_status(id)
	if st.is_empty():
		return
	var part: Dictionary=st["part"]
	_clear_buttons()
	if not st["unlocked"]:
		_text.text="“%s”\n\nFique mais próximo de %s para ouvir esta história (amizade %d)." % [st["story"]["title"],data["npcs"][id]["name"],int(part["affinity"])]
		_button("Voltar",func(): _show(id,_greeting(id)))
		return
	var needs: Array[String]=[]
	for item in part["need"]:
		needs.append("%s: %d/%d" % [item_name(item),mini(int(farm.stock.get(item,0)),int(part["need"][item])),int(part["need"][item])])
	_text.text="%s — %s\n\n%s\n\nPrecisa: %s\nRecompensa: %s" % [st["story"]["title"],part["title"],"\n".join(part["ask"]),", ".join(needs),_reward_text(part["reward"])]
	_button("Entregar" if st["ready"] else "Ainda faltam itens",func(): _deliver(id),st["ready"])
	_button("Voltar",func(): _show(id,_greeting(id)))

func _deliver(id: String) -> void:
	var st:=story_status(id)
	if st.is_empty() or not st["ready"]:
		return
	var part: Dictionary=st["part"]
	var reward: Dictionary=part["reward"]
	if not farm.transact(_int_dict(part["need"]),_int_dict(reward.get("items",{}))):
		_text.text="Libere espaço na mochila para receber a recompensa."
		return
	if reward.has("coins"):
		farm.coins=int(farm.coins)+int(reward["coins"])
	if reward.has("recipe") and not str(reward["recipe"]) in farm.recipes:
		farm.recipes.append(str(reward["recipe"]))
	if not farm.stories is Dictionary:
		farm.stories={}
	farm.stories[id]=int(st["done"])+1
	_add_affinity(id,int(data["story_affinity"]))
	var lines:=_claim_rewards(id)
	var last: bool=int(st["done"])+1==st["story"]["parts"].size()
	_show(id,"%s\n\n%s: %s. Recebido: %s.%s" % ["\n".join(part["thanks"]),"História concluída" if last else "Parte concluída",part["title"],_reward_text(reward),("\n\n"+"\n".join(lines)) if not lines.is_empty() else ""])
	message.emit("save")

func _reward_text(reward: Dictionary) -> String:
	var parts: Array[String]=[]
	if reward.has("items"):
		parts.append(_items_text(_int_dict(reward["items"])))
	if reward.has("coins"):
		parts.append("%d Coroas" % int(reward["coins"]))
	if reward.has("recipe"):
		parts.append("receita: "+item_name(str(reward["recipe"])))
	return ", ".join(parts)

# ---------- loja ----------

func _set_shop_mode(on: bool) -> void:
	_text.visible=not on
	_shop.visible=on
	# Loja: lista mais larga e coluna de botões estreita.
	_scroll.custom_minimum_size.x=640.0 if on else 470.0
	_buttons.custom_minimum_size.x=150.0 if on else 330.0
	_buttons.get_parent().custom_minimum_size.x=160.0 if on else 340.0

func _open_shop(id: String,side: String,note: String="") -> void:
	_shop_side=side
	_set_shop_mode(true)
	var merchant: String=data["npcs"][id]["merchant"]
	var m:=Shop.catalog(data["merchants"],merchant,day)
	for c in _shop.get_children():
		_shop.remove_child(c)
		c.queue_free()
	var head:=Label.new()
	head.text="%s · %s\nSaldo: %d C%s" % [m["shop"],"Comprar" if side=="buy" else "Vender",int(farm.coins),("\n"+note) if note!="" else ""]
	head.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	_shop.add_child(head)
	var prices: Dictionary=m[side]
	var items: Array=prices.keys()
	if side=="sell":
		items=items.filter(func(it): return int(farm.stock.get(it,0))>0 and not it in Shop.NON_COMMERCIAL)
	items.sort_custom(func(a,b): return item_name(a)<item_name(b))
	if items.is_empty():
		var empty:=Label.new()
		empty.text="Nada para vender aqui agora." if side=="sell" else "Nada à venda hoje."
		empty.add_theme_color_override("font_color",Tema.INK_SOFT)
		_shop.add_child(empty)
	for item in items:
		_shop.add_child(_shop_row(id,item,int(prices[item])))
	_clear_buttons()
	_button("Comprar" if side!="buy" else "▸ Comprar",func(): _open_shop(id,"buy"),side!="buy")
	_button("Vender" if side!="sell" else "▸ Vender",func(): _open_shop(id,"sell"),side!="sell")
	_button("Voltar",func(): _show(id,_greeting(id)))

## Serviços (scripts/servicos.gd): lista com descrição e botão de pedir.
func _open_services(id: String,note: String="") -> void:
	_set_shop_mode(true)
	for c in _shop.get_children():
		_shop.remove_child(c)
		c.queue_free()
	var head:=Label.new()
	head.text="Serviços de %s\nSaldo: %d C%s" % [data["npcs"][id]["name"],int(farm.coins),("\n"+note) if note!="" else ""]
	head.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	_shop.add_child(head)
	for offer in services.offers(farm,id,day,minute):
		var row:=HBoxContainer.new()
		row.add_theme_constant_override("separation",8)
		var box:=VBoxContainer.new()
		box.size_flags_horizontal=Control.SIZE_EXPAND_FILL
		box.add_theme_constant_override("separation",0)
		var title:=Label.new()
		title.text=offer[1]
		title.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
		title.add_theme_color_override("font_color",Tema.WOOD)
		box.add_child(title)
		var desc:=Label.new()
		desc.text=offer[2]
		desc.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
		desc.add_theme_font_size_override("font_size",13)
		desc.add_theme_color_override("font_color",Tema.INK_SOFT)
		box.add_child(desc)
		row.add_child(box)
		var b:=Button.new()
		b.text="Pedir"
		b.focus_mode=Control.FOCUS_NONE
		b.custom_minimum_size=Vector2(78,0)
		b.size_flags_vertical=Control.SIZE_SHRINK_CENTER
		var sid: String=offer[0]
		b.disabled=offer[1].ends_with("(feito)") or offer[1].ends_with("(ainda trabalhando)")
		b.pressed.connect(func(): _service(id,sid))
		row.add_child(b)
		_shop.add_child(row)
		_shop.add_child(HSeparator.new())
	_clear_buttons()
	_button("Voltar",func(): _show(id,_greeting(id)))

func service(id: String,sid: String) -> String:
	var sim: Node=get_node_or_null("/root/MundoSimulacao")
	var msg: String=services.run(farm,sid,id,day,minute,sim)
	if msg!="":
		preload("res://scripts/missoes.gd").mark(farm,"service:"+("request-"+id if sid=="request" else sid))
		message.emit("save")
	return msg if msg!="" else "✗ "+services.last_error

func _service(id: String,sid: String) -> void:
	_open_services(id,service(id,sid))

func _shop_row(id: String,item: String,price: int) -> Control:
	var row:=HBoxContainer.new()
	row.add_theme_constant_override("separation",6)
	var icon:=TextureRect.new()
	icon.custom_minimum_size=Vector2(30,30)
	icon.expand_mode=TextureRect.EXPAND_IGNORE_SIZE
	icon.stretch_mode=TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	if icon_for.is_valid():
		icon.texture=icon_for.call(item,1)
	row.add_child(icon)
	var label:=Label.new()
	var have:=int(farm.stock.get(item,0))
	var shown_price:=price
	if _shop_side=="sell" and have>0:
		shown_price=farm.sale_value(item,1,price)
	label.text="%s  ·  %d C%s" % [item_name(item),shown_price,("   (tem %d)" % have) if have>0 else ""]
	label.size_flags_horizontal=Control.SIZE_EXPAND_FILL
	label.clip_text=true
	label.text_overrun_behavior=TextServer.OVERRUN_TRIM_ELLIPSIS
	label.tooltip_text=label.text
	row.add_child(label)
	var key:=_shop_side+":"+item
	var qty:=int(_shop_qty.get(key,1))
	var minus:=Button.new()
	minus.text="−"
	minus.focus_mode=Control.FOCUS_NONE
	minus.pressed.connect(func(): _shop_qty[key]=maxi(1,qty-1); _open_shop(id,_shop_side))
	row.add_child(minus)
	var q:=Label.new()
	q.text=str(qty)
	q.custom_minimum_size=Vector2(26,0)
	q.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER
	row.add_child(q)
	var plus:=Button.new()
	plus.text="+"
	plus.focus_mode=Control.FOCUS_NONE
	var limit:=have if _shop_side=="sell" else Shop.MAX_QUANTITY
	plus.pressed.connect(func(): _shop_qty[key]=mini(maxi(1,limit),qty+1); _open_shop(id,_shop_side))
	row.add_child(plus)
	var act:=Button.new()
	act.text="Comprar" if _shop_side=="buy" else "Vender"
	act.focus_mode=Control.FOCUS_NONE
	act.pressed.connect(func(): _trade(id,item,qty))
	row.add_child(act)
	return row

func _trade(id: String,item: String,qty: int) -> void:
	var merchant: String=data["npcs"][id]["merchant"]
	var r:=Shop.trade(farm,data["merchants"],merchant,_shop_side,item,qty,day,data["item_names"])
	_shop_qty.erase(_shop_side+":"+item)
	_open_shop(id,_shop_side,str(r["message"]))
	if r["ok"]:
		preload("res://scripts/missoes.gd").mark(farm,"shop:%s:%s" % [_shop_side,item])
		message.emit("save")

# ---------- utilidades ----------

func item_name(item: String) -> String:
	var names: Dictionary=data["item_names"]
	return str(names.get(item,item))

func _items_text(items: Dictionary) -> String:
	var parts: Array[String]=[]
	for item in items:
		parts.append("%d × %s" % [int(items[item]),item_name(item)])
	return ", ".join(parts)

static func _int_dict(d: Dictionary) -> Dictionary:
	var out:={}
	for k in d:
		out[str(k)]=int(d[k])
	return out

func _build_ui() -> void:
	_layer=CanvasLayer.new()
	_layer.layer=19
	add_child(_layer)
	_hint=Label.new()
	_hint.add_theme_color_override("font_color",Tema.CREAM)
	_hint.add_theme_color_override("font_outline_color",Color("#2b1c10"))
	_hint.add_theme_constant_override("outline_size",6)
	_hint.add_theme_font_size_override("font_size",15)
	_hint.visible=false
	_layer.add_child(_hint)
	_panel=PanelContainer.new()
	Tema.apply(_panel)
	_layer.add_child(_panel)
	_panel.set_anchors_and_offsets_preset(Control.PRESET_CENTER_BOTTOM)
	_panel.offset_left=-450
	_panel.offset_right=450
	_panel.offset_top=-430
	_panel.offset_bottom=-110
	var col:=VBoxContainer.new()
	col.add_theme_constant_override("separation",6)
	_panel.add_child(col)
	var head:=Tema.heading("")
	_title=head.get_meta("label")
	col.add_child(head)
	var row:=HBoxContainer.new()
	col.add_child(row)
	_sub=Label.new()
	_sub.size_flags_horizontal=Control.SIZE_EXPAND_FILL
	_sub.add_theme_color_override("font_color",Tema.INK_SOFT)
	row.add_child(_sub)
	_hearts=ProgressBar.new()
	_hearts.max_value=30
	_hearts.show_percentage=false
	_hearts.custom_minimum_size=Vector2(200,12)
	row.add_child(_hearts)
	var body:=HBoxContainer.new()
	body.add_theme_constant_override("separation",14)
	body.size_flags_vertical=Control.SIZE_EXPAND_FILL
	col.add_child(body)
	_scroll=ScrollContainer.new()
	_scroll.size_flags_horizontal=Control.SIZE_EXPAND_FILL
	_scroll.custom_minimum_size=Vector2(470,0)
	_scroll.horizontal_scroll_mode=ScrollContainer.SCROLL_MODE_DISABLED
	body.add_child(_scroll)
	var left:=VBoxContainer.new()
	left.size_flags_horizontal=Control.SIZE_EXPAND_FILL
	_scroll.add_child(left)
	_text=Label.new()
	_text.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	_text.size_flags_horizontal=Control.SIZE_EXPAND_FILL
	left.add_child(_text)
	_shop=VBoxContainer.new()
	_shop.add_theme_constant_override("separation",4)
	_shop.size_flags_horizontal=Control.SIZE_EXPAND_FILL
	_shop.visible=false
	left.add_child(_shop)
	var bscroll:=ScrollContainer.new()
	bscroll.custom_minimum_size=Vector2(340,0)
	body.add_child(bscroll)
	_buttons=VBoxContainer.new()
	_buttons.add_theme_constant_override("separation",4)
	_buttons.custom_minimum_size=Vector2(330,0)
	bscroll.add_child(_buttons)
	_panel.hide()
