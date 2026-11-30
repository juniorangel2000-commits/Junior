extends Node2D
## Diário do primeiro colono: a história da Propriedade contada em páginas escondidas pela
## fazenda. A Propriedade foi a primeira fazenda do vale; o dono abriu a estrada até o Posto de
## Descanso (as Ruínas), ergueu a primeira ponte e combinou o sino das cheias. A Grande Chuva
## levou tudo. Cada página aparece num lugar da fazenda quando a condição dela é cumprida e é
## lida com E (ou clique). J abre o diário.
## Estado no save: farm.diary = {"pages":[índices achados], "flags":["harvest","well"]}.
signal found(message: String)
const Tema=preload("res://scripts/tema_ui.gd")
const REACH:=60.0
const PICK:=44.0
const AUTHOR:="Aurélio Matos, primeiro colono do vale"

## cond: "" (sempre), "well" (encher o regador no poço), "harvest" (primeira colheita),
## "trees" (3 árvores derrubadas), "pages4" (4 páginas achadas), "rain" (só em dia de chuva).
const PAGES:=[
	{"title":"I · A primeira noite","where":"Junto à porta de casa","pos":Vector2(826,576),"cond":"",
	 "text":"Ano um do vale. Cheguei com uma mula, um saco de sementes e muita teimosia. Deste lado do rio não morava ninguém.\n\nDormi debaixo da carroça e acordei com o barulho da cachoeira, lá no norte. Água boa, terra preta, sol de manhã. Decidi ali mesmo: é aqui."},
	{"title":"II · Faísca","where":"Na casinha do cachorro","pos":Vector2(996,370),"cond":"",
	 "text":"A Faísca não sabe pastorear, mas sabe cavar. Passou a tarde fuçando perto da casa e voltou com o focinho molhado.\n\nFui ver: a terra estava úmida a dois palmos. Foi ela quem achou o lugar do poço. Prometi a ela a melhor casinha do vale. Ainda devo o telhado."},
	{"title":"III · O poço","where":"Na borda do poço","pos":Vector2(1056,534),"cond":"well",
	 "text":"Cavei doze palmos até a água subir sozinha. É água da Nascente, que desce do Platô por baixo da terra.\n\nEnquanto a Nascente correr, esta fazenda não passa sede. Gravei um M na terceira pedra da boca do poço, para quem vier depois saber que alguém cuidou dele."},
	{"title":"IV · Nabos tortos","where":"Junto à cerca da horta","pos":Vector2(652,446),"cond":"harvest",
	 "text":"Primeira colheita: nabos tortos, pequenos, metade comida pelos bichos.\n\nLevei o resto pela estrada velha até o Posto de Descanso e troquei por pregos e uma panela. Os viajantes riram dos meus nabos e comeram todos. Voltei rindo também."},
	{"title":"V · Madeira que aguenta","where":"No toco velho, perto da saída oeste","pos":Vector2(282,1806),"cond":"trees",
	 "text":"A primeira ponte que fiz era de pinho. A cheia de outono levou em uma noite.\n\nA segunda é de cerne de ipê-amarelo, dos campos ao sul. Ipê não apodrece e não teme correnteza. Corda primeiro, prego depois: corda segura o que o prego não alcança."},
	{"title":"VI · O sino","where":"Na cabeceira da ponte norte","pos":Vector2(1286,612),"cond":"pages4",
	 "text":"Em ano de cheia o rio sobe de noite, sem fazer barulho. Combinei com o pessoal do Posto de Descanso: quando a água passar da segunda estaca, tocam o sino, e quem estiver na estrada espera.\n\n\"Na cheia, aguarde o sino antes de seguir.\" Escrevi isso no marco da estrada. Que ninguém mais se perca no vau."},
	{"title":"VII · A Grande Chuva","where":"Na trilha perto da ponte sul (só aparece em dia de chuva)","pos":Vector2(1170,1702),"cond":"rain",
	 "text":"Quadragésimo dia de chuva. O sino do Posto tocou ontem e não parou mais.\n\nLevei os bichos para o Platô e voltei para buscar as sementes. O rio já passou da terceira estaca. Deixo estas páginas onde a água não costuma chegar.\n\nSe alguém achar isto: a terra lembra de quem cuidou dela. Plante. O resto volta."},
]

var farm
var player: Node2D
var markers: Array=[]
var ui: CanvasLayer
var panel: PanelContainer
var list: VBoxContainer
var page_title: Label
var page_text: Label
var page_where: Label
var counter: Label
var open:=false
var today:=1
var raining:=false
var _t:=0.0

func setup(scene: Node2D,p: Node2D,inventory) -> void:
	farm=inventory
	player=p
	# Ordena as páginas com árvores e construções pela altura (y), como tudo no chão.
	y_sort_enabled=true
	scene.get_node("Objetos").add_child(self)
	for i in PAGES.size():
		var m:=PageMarker.new()
		m.position=PAGES[i]["pos"]
		m.visible=false
		add_child(m)
		markers.append(m)
	_build_ui()
	refresh_markers()

static func state(inventory) -> Dictionary:
	if not inventory.diary is Dictionary or inventory.diary.is_empty():
		inventory.diary={"pages":[],"flags":[]}
	return inventory.diary

func has_page(i: int) -> bool:
	return i in state(farm)["pages"]

func flag(name: String) -> void:
	var s:=state(farm)
	if not name in s["flags"]:
		s["flags"].append(name)
		refresh_markers()

func _trees_down() -> int:
	var n:=0
	for id in farm.resource_progress:
		var r: Dictionary=farm.resource_progress[id]
		if int(r.get("stage",0))>=1 and (str(id).contains("tree") or str(id).contains("pine")):
			n+=1
	return n

func available(i: int) -> bool:
	if has_page(i):
		return false
	var s:=state(farm)
	match str(PAGES[i]["cond"]):
		"well": return "well" in s["flags"]
		"harvest": return "harvest" in s["flags"]
		"trees": return _trees_down()>=3
		"pages4": return s["pages"].size()>=4
		"rain": return raining
	return true

func refresh_markers() -> void:
	for i in markers.size():
		markers[i].visible=available(i)
	if open:
		_refresh_ui()

## Pega a página perto do ponto (E ou clique). Devolve a mensagem ou "" se não havia página.
func try_pick(point: Vector2,from: Vector2) -> String:
	for i in markers.size():
		var m: Node2D=markers[i]
		if not m.visible or m.position.distance_to(point)>PICK or m.position.distance_to(from)>REACH:
			continue
		state(farm)["pages"].append(i)
		refresh_markers()
		var total: int=state(farm)["pages"].size()
		var msg:="Página do diário: %s (%d/%d)" % [PAGES[i]["title"],total,PAGES.size()]
		if total==PAGES.size():
			msg="Você reuniu o diário inteiro do primeiro colono."
		show_diary(i)
		found.emit(msg)
		return msg
	return ""

func update(delta: float,day: int,rain: bool) -> void:
	_t+=delta
	if day!=today or rain!=raining:
		today=day
		raining=rain
		refresh_markers()
	elif _t>=1.0:
		_t=0.0
		# Árvores derrubadas mudam a qualquer golpe; confere uma vez por segundo.
		var tree_page: Node2D=markers[4]
		if not tree_page.visible and available(4):
			refresh_markers()

# --- janela do diário (J) ---

func _build_ui() -> void:
	ui=CanvasLayer.new()
	ui.layer=18
	add_child(ui)
	panel=PanelContainer.new()
	Tema.apply(panel)
	ui.add_child(panel)
	panel.set_anchors_and_offsets_preset(Control.PRESET_CENTER)
	panel.offset_left=-420
	panel.offset_right=420
	panel.offset_top=-270
	panel.offset_bottom=270
	var col:=VBoxContainer.new()
	col.add_theme_constant_override("separation",8)
	panel.add_child(col)
	col.add_child(Tema.heading("Diário do primeiro colono"))
	var row:=HBoxContainer.new()
	row.add_theme_constant_override("separation",14)
	row.size_flags_vertical=Control.SIZE_EXPAND_FILL
	col.add_child(row)
	list=VBoxContainer.new()
	list.custom_minimum_size=Vector2(250,0)
	list.add_theme_constant_override("separation",4)
	row.add_child(list)
	var page:=VBoxContainer.new()
	page.size_flags_horizontal=Control.SIZE_EXPAND_FILL
	page.add_theme_constant_override("separation",6)
	row.add_child(page)
	page_title=Label.new()
	page_title.add_theme_font_size_override("font_size",20)
	page_title.add_theme_color_override("font_color",Tema.WOOD)
	page.add_child(page_title)
	page_text=Label.new()
	page_text.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	page_text.custom_minimum_size=Vector2(480,0)
	page_text.add_theme_font_size_override("font_size",16)
	page.add_child(page_text)
	page_where=Label.new()
	page_where.add_theme_font_size_override("font_size",13)
	page_where.add_theme_color_override("font_color",Tema.INK_SOFT)
	page.add_child(page_where)
	counter=Label.new()
	counter.add_theme_font_size_override("font_size",13)
	counter.add_theme_color_override("font_color",Tema.INK_SOFT)
	col.add_child(counter)
	panel.hide()

func toggle() -> void:
	if open:
		close()
	else:
		show_diary(-1)

func close() -> void:
	open=false
	panel.hide()

func show_diary(selected: int) -> void:
	open=true
	panel.show()
	var pages: Array=state(farm)["pages"]
	if selected<0 and not pages.is_empty():
		selected=int(pages[-1])
	_refresh_ui(selected)

func _refresh_ui(selected: int=-1) -> void:
	for c in list.get_children():
		list.remove_child(c)
		c.queue_free()
	var pages: Array=state(farm)["pages"]
	for i in PAGES.size():
		var b:=Button.new()
		b.focus_mode=Control.FOCUS_NONE
		b.alignment=HORIZONTAL_ALIGNMENT_LEFT
		if i in pages:
			b.text=PAGES[i]["title"]
			b.pressed.connect(func(): _refresh_ui(i))
		else:
			b.text="%s · ???" % PAGES[i]["title"].get_slice(" ",0)
			b.disabled=true
		list.add_child(b)
	if selected>=0 and selected in pages:
		page_title.text=PAGES[selected]["title"]
		page_text.text=PAGES[selected]["text"]+"\n\n— "+AUTHOR
		page_where.text="Achada: "+str(PAGES[selected]["where"]).to_lower()
	elif pages.is_empty():
		page_title.text="Páginas perdidas"
		page_text.text="O dono desta fazenda deixou um diário. A chuva espalhou as páginas pela propriedade.\n\nProcure papéis brilhando no chão e use E para pegar."
		page_where.text=""
	var pista:=""
	for i in PAGES.size():
		if not i in pages and not available(i):
			pista=" · Algumas páginas só aparecem depois de cuidar da fazenda (e uma, só na chuva)."
			break
	counter.text="%d de %d páginas · J fecha%s" % [pages.size(),PAGES.size(),pista]

## Folha de papel no chão, com brilho pulsando para chamar a atenção.
class PageMarker extends Node2D:
	var t:=0.0
	func _process(delta: float) -> void:
		t+=delta
		queue_redraw()
	func _draw() -> void:
		var bob:=sin(t*2.4)*1.5
		draw_colored_polygon(PackedVector2Array([Vector2(-9,-2+bob),Vector2(8,-5+bob),Vector2(10,6+bob),Vector2(-7,9+bob)]),Color("#efe1bd"))
		draw_polyline(PackedVector2Array([Vector2(-9,-2+bob),Vector2(8,-5+bob),Vector2(10,6+bob),Vector2(-7,9+bob),Vector2(-9,-2+bob)]),Color("#8a6a42"),1.0)
		for k in 3:
			draw_line(Vector2(-6,1+k*2.5+bob),Vector2(6,-1+k*2.5+bob),Color(0.35,0.25,0.15,0.6),1.0)
		var glow:=0.5+0.5*sin(t*3.0)
		draw_circle(Vector2(6,-9+bob),2.0+glow*1.5,Color(1.0,0.95,0.7,0.35+glow*0.45))
		draw_line(Vector2(6,-14+bob),Vector2(6,-4+bob),Color(1,0.97,0.8,0.5*glow),1.0)
		draw_line(Vector2(1,-9+bob),Vector2(11,-9+bob),Color(1,0.97,0.8,0.5*glow),1.0)
