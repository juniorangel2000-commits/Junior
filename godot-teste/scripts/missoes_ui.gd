extends CanvasLayer
## Painel de missões (V51: src/mission-journal.ts e o diário .journal do HUD), no canto superior
## esquerdo: aba Missões com o capítulo atual completo e os paralelos resumidos; aba Conquistas
## com todas as medalhas. N abre e fecha. Ao ganhar uma conquista: aviso dourado, fanfarra
## visual saindo do personagem (anel, estrelinhas e medalha que sobe), como achievement-fx.ts.
const Tema=preload("res://scripts/tema_ui.gd")
const MEDAL_GOLD:=Color("#f2c14e")
const MEDAL_DEEP:=Color("#c98a1e")
const MEDAL_RED:=Color("#b4453a")

var model
var farm
var player: Node2D
var tab:="missions"
var _panel: PanelContainer
var _body: VBoxContainer
var _scroll: ScrollContainer
var _tabs: Array[Button]=[]
var _key:=""
var _day:=1
var _toast: PanelContainer
var _toast_title: Label
var _toast_text: Label
var _toast_time:=0.0

func setup(missions,inventory,p: Node2D) -> void:
	model=missions
	farm=inventory
	player=p
	layer=11
	var root:=Control.new()
	root.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	root.mouse_filter=Control.MOUSE_FILTER_IGNORE
	add_child(root)
	Tema.apply(root)
	_panel=PanelContainer.new()
	_panel.add_theme_stylebox_override("panel",Tema.frame("paper",0))
	_panel.position=Vector2(12,48)
	_panel.custom_minimum_size=Vector2(300,0)
	root.add_child(_panel)
	var box:=VBoxContainer.new()
	box.add_theme_constant_override("separation",6)
	_panel.add_child(box)
	var eyebrow:=Label.new()
	eyebrow.text="AOS POUCOS, UM LAR"
	eyebrow.add_theme_font_size_override("font_size",11)
	eyebrow.add_theme_color_override("font_color",Tema.INK_SOFT)
	box.add_child(eyebrow)
	var tabs:=HBoxContainer.new()
	tabs.add_theme_constant_override("separation",4)
	box.add_child(tabs)
	for t in [["missions","Missões"],["achievements","Conquistas"]]:
		var b:=Button.new()
		b.text=t[1]
		b.focus_mode=Control.FOCUS_NONE
		b.toggle_mode=true
		b.size_flags_horizontal=Control.SIZE_EXPAND_FILL
		var id: String=t[0]
		b.pressed.connect(func(): _set_tab(id))
		tabs.add_child(b)
		_tabs.append(b)
	_scroll=ScrollContainer.new()
	_scroll.horizontal_scroll_mode=ScrollContainer.SCROLL_MODE_DISABLED
	_scroll.custom_minimum_size=Vector2(300,330)
	box.add_child(_scroll)
	_body=VBoxContainer.new()
	_body.size_flags_horizontal=Control.SIZE_EXPAND_FILL
	_body.add_theme_constant_override("separation",4)
	_scroll.add_child(_body)
	var foot:=Label.new()
	foot.text="N fecha · Seu tempo. Seu caminho."
	foot.add_theme_font_size_override("font_size",12)
	foot.add_theme_color_override("font_color",Tema.INK_SOFT)
	box.add_child(foot)
	# Aviso de conquista (no alto, centralizado).
	_toast=PanelContainer.new()
	_toast.add_theme_stylebox_override("panel",Tema.frame("paper",4))
	_toast.mouse_filter=Control.MOUSE_FILTER_IGNORE
	root.add_child(_toast)
	var trow:=HBoxContainer.new()
	trow.add_theme_constant_override("separation",10)
	_toast.add_child(trow)
	var medal:=MedalIcon.new()
	medal.custom_minimum_size=Vector2(34,40)
	trow.add_child(medal)
	var tcol:=VBoxContainer.new()
	tcol.add_theme_constant_override("separation",0)
	trow.add_child(tcol)
	_toast_title=Label.new()
	_toast_title.add_theme_color_override("font_color",Tema.WOOD)
	_toast_title.add_theme_font_size_override("font_size",17)
	tcol.add_child(_toast_title)
	_toast_text=Label.new()
	_toast_text.add_theme_font_size_override("font_size",13)
	_toast_text.add_theme_color_override("font_color",Tema.INK_SOFT)
	tcol.add_child(_toast_text)
	_toast.modulate.a=0.0
	_set_tab("missions")

func toggle() -> void:
	_panel.visible=not _panel.visible
	_key=""
	refresh(_day)

func is_open() -> bool:
	return _panel.visible

func _set_tab(id: String) -> void:
	tab=id
	_tabs[0].button_pressed=id=="missions"
	_tabs[1].button_pressed=id=="achievements"
	_key=""
	refresh(_day)

## Redesenha só quando algo muda (como missionJournalKey da V51).
func refresh(day: int) -> void:
	_day=day
	if not _panel.visible or model==null:
		return
	var views: Array=model.views(farm,day)
	var earned: int=model.log["achievements"].size()
	_tabs[1].text="Conquistas %d/%d" % [earned,model.chapters.size()]
	var parts: Array[String]=[tab,str(earned)]
	for v in views:
		var s: Array[String]=[]
		for m in v["missions"]:
			s.append("1" if m["done"] else (str(m["progress"][0]) if not m["progress"].is_empty() else "0"))
		parts.append(v["chapter"]["id"]+":"+".".join(s))
	var key:="|".join(parts)
	if key==_key:
		return
	_key=key
	for c in _body.get_children():
		_body.remove_child(c)
		c.queue_free()
	if tab=="achievements":
		_achievements()
	else:
		_missions(views)

func _label(text: String,size: int,color: Color) -> Label:
	var l:=Label.new()
	l.text=text
	l.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	l.custom_minimum_size.x=270
	l.add_theme_font_size_override("font_size",size)
	l.add_theme_color_override("font_color",color)
	return l

func _bar(done: int,total: int) -> ProgressBar:
	var bar:=ProgressBar.new()
	bar.max_value=total
	bar.value=done
	bar.show_percentage=false
	bar.custom_minimum_size=Vector2(0,8)
	return bar

func _missions(views: Array) -> void:
	var main: Array=views.filter(func(v): return not v["chapter"]["side"])
	var side: Array=views.filter(func(v): return v["chapter"]["side"])
	if main.is_empty():
		_body.add_child(_label("Você terminou a trilha do vale!",15,Tema.LEAF.darkened(0.2)))
	for v in main:
		_chapter(v,true)
	if not side.is_empty():
		_body.add_child(HSeparator.new())
		_body.add_child(_label("TAMBÉM EM ANDAMENTO",11,Tema.INK_SOFT))
		for v in side:
			_chapter(v,false)

func _chapter(v: Dictionary,full: bool) -> void:
	var ch: Dictionary=v["chapter"]
	var head:=HBoxContainer.new()
	var t:=_label(("CAPÍTULO · " if not ch["side"] else "")+str(ch["title"]),16 if full else 14,Tema.INK)
	t.custom_minimum_size.x=220
	t.size_flags_horizontal=Control.SIZE_EXPAND_FILL
	head.add_child(t)
	var n:=Label.new()
	n.text="%d/%d" % [v["done"],v["total"]]
	n.add_theme_color_override("font_color",Tema.INK_SOFT)
	head.add_child(n)
	_body.add_child(head)
	_body.add_child(_bar(v["done"],v["total"]))
	if not full:
		return
	for m in v["missions"]:
		var row:=HBoxContainer.new()
		row.add_theme_constant_override("separation",7)
		var dot:=QuestDot.new()
		dot.done=m["done"]
		dot.custom_minimum_size=Vector2(12,18)
		row.add_child(dot)
		var text: String=m["text"]
		if not m["done"] and not m["progress"].is_empty():
			text+="  %d/%d" % [int(m["progress"][0]),int(m["progress"][1])]
		if m["soon"]:
			text+="  · em breve no nativo"
		var l:=_label(text,13,Tema.LEAF.darkened(0.35) if m["done"] else (Tema.INK_SOFT.lightened(0.25) if m["soon"] else Tema.INK))
		l.custom_minimum_size.x=255
		row.add_child(l)
		_body.add_child(row)
	var prize:=_label("Prêmio: "+str(ch["achievement"]),13,Tema.WOOD)
	_body.add_child(prize)

func _achievements() -> void:
	var log: Dictionary=model.log
	var earned: int=log["achievements"].size()
	_body.add_child(_label("Medalhas: %d de %d" % [earned,model.chapters.size()],14,Tema.INK))
	_body.add_child(_bar(earned,model.chapters.size()))
	for ch in model.chapters:
		var got: bool=log["achievements"].has(ch["id"])
		var open: bool=model.unlocked(ch)
		var row:=HBoxContainer.new()
		row.add_theme_constant_override("separation",8)
		var medal:=MedalIcon.new()
		medal.earned=got
		medal.custom_minimum_size=Vector2(22,26)
		row.add_child(medal)
		var col:=VBoxContainer.new()
		col.add_theme_constant_override("separation",0)
		var name_label:=_label(str(ch["achievement"]) if got or open else "???",14,Tema.INK if got else Tema.INK_SOFT)
		name_label.custom_minimum_size.x=240
		col.add_child(name_label)
		var sub: String=("%s · dia %d" % [ch["description"],int(log["achievements"][ch["id"]])]) if got else ("Em andamento: "+str(ch["title"]) if open else "Ainda bloqueada")
		var s:=_label(sub,12,Tema.INK_SOFT)
		s.custom_minimum_size.x=240
		col.add_child(s)
		row.add_child(col)
		_body.add_child(row)

## Conquista: aviso e efeito no personagem.
func celebrate(ch: Dictionary) -> void:
	_toast_title.text="Conquista: "+str(ch["achievement"])
	_toast_text.text=str(ch["description"])
	_toast.reset_size()
	_toast_time=5.2
	_key=""
	if is_instance_valid(player):
		var fx:=AchievementFx.new()
		fx.position=player.global_position
		player.get_parent().add_child(fx)

func _process(delta: float) -> void:
	if _toast_time>0.0:
		_toast_time-=delta
		_toast.modulate.a=clampf(_toast_time/0.3,0.0,1.0)
		var view:=get_viewport().get_visible_rect().size
		_toast.position=Vector2((view.x-_toast.size.x)*0.5,96.0)

## Bolinha da missão (vazia ou preenchida em verde).
class QuestDot extends Control:
	var done:=false
	func _draw() -> void:
		var c:=Vector2(6,size.y*0.5)
		if done:
			draw_circle(c,5.5,Color("#8da06f"))
			draw_circle(c,3.0,Color("#eee9d7"))
			draw_circle(c,2.0,Color("#8da06f"))
		else:
			draw_arc(c,5.0,0,TAU,20,Color("#a6af8e"),1.2,true)

## Medalha da V51 (fita vermelha, moeda dourada e estrela).
class MedalIcon extends Control:
	var earned:=true
	func _draw() -> void:
		var k:=minf(size.x/16.0,size.y/16.0)
		var o:=(size-Vector2(16,16)*k)*0.5
		var gold:=Color("#f2c14e") if earned else Color("#cfc6b0")
		var deep:=Color("#c98a1e") if earned else Color("#a79f8b")
		var red:=Color("#b4453a") if earned else Color("#b8ad97")
		draw_colored_polygon(PackedVector2Array([o+Vector2(4.5,1)*k,o+Vector2(7.5,1)*k,o+Vector2(8.5,5.5)*k,o+Vector2(5.5,5.5)*k]),red)
		draw_colored_polygon(PackedVector2Array([o+Vector2(8.5,1)*k,o+Vector2(11.5,1)*k,o+Vector2(10.5,5.5)*k,o+Vector2(7.5,5.5)*k]),red.darkened(0.15))
		draw_circle(o+Vector2(8,10.5)*k,4.6*k,deep)
		draw_circle(o+Vector2(8,10.5)*k,3.9*k,gold)
		var star:=PackedVector2Array()
		for i in 10:
			var r:=(2.4 if i%2==0 else 1.1)*k
			var a:=-PI/2+i*PI/5
			star.append(o+Vector2(8,10.6)*k+Vector2(cos(a),sin(a))*r)
		draw_colored_polygon(star,Color("#fff4c9") if earned else Color("#e6dfcd"))

## Efeito de conquista (achievement-fx.ts): anel que se abre, luz, estrelas e medalha subindo.
class AchievementFx extends Node2D:
	var t:=0.0
	var stars: Array=[]
	func _ready() -> void:
		z_index=50
		for i in 22:
			var a:=float(i)/22.0*TAU+randf()*0.3
			stars.append({"a":a,"d":34.0+randf()*40.0,"s":3.0+randf()*3.0,"c":Color("#f2c14e") if i%3 else Color("#fff4c9"),"life":1.1+randf()*0.6})
	func _process(delta: float) -> void:
		t+=delta
		queue_redraw()
		if t>2.4:
			queue_free()
	func _draw() -> void:
		var ring:=clampf(t/1.0,0.0,1.0)
		var ease_out:=1.0-pow(1.0-ring,3.0)
		if ring<1.0:
			draw_arc(Vector2(0,-14),46.0*(0.13+1.13*ease_out),0,TAU,48,Color(0.95,0.76,0.31,1.0-ring),3.0,true)
		var glow:=clampf(t/1.4,0.0,1.0)
		if glow<1.0:
			var w:=26.0*(1.0-0.8*glow)
			draw_rect(Rect2(-w*0.5,-75,w,70),Color(1.0,0.96,0.79,0.35*(1.0-glow)))
		for s in stars:
			var p:=clampf(t/float(s["life"]),0.0,1.0)
			if p>=1.0:
				continue
			var e:=1.0-pow(1.0-p,3.0)
			var pos:=Vector2(cos(s["a"])*s["d"]*e,-20+sin(s["a"])*s["d"]*0.75*e-10*e)
			var r: float=float(s["s"])*(1.0-0.6*p)
			var pts:=PackedVector2Array()
			for i in 8:
				var a:=t*3.0+i*PI/4
				pts.append(pos+Vector2(cos(a),sin(a))*(r if i%2==0 else r*0.45))
			var c: Color=s["c"]
			c.a=1.0-p
			draw_colored_polygon(pts,c)
		# Medalha: cresce, sobe por cima da cabeça e some.
		var m:=clampf(t/2.2,0.0,1.0)
		var scale_value:=minf(1.0,t/0.35)*1.4
		var y:=-30.0-60.0*(1.0-pow(1.0-m,2.0))
		var alpha:=1.0 if m<0.7 else 1.0-(m-0.7)/0.3
		var center:=Vector2(0,y)
		draw_colored_polygon(PackedVector2Array([center+Vector2(-7,-14)*scale_value,center+Vector2(-1,-14)*scale_value,center+Vector2(-4,-3)*scale_value]),Color(0.71,0.27,0.23,alpha))
		draw_colored_polygon(PackedVector2Array([center+Vector2(7,-14)*scale_value,center+Vector2(1,-14)*scale_value,center+Vector2(4,-3)*scale_value]),Color(0.71,0.27,0.23,alpha))
		draw_circle(center+Vector2(0,2)*scale_value,9.0*scale_value,Color(0.79,0.54,0.12,alpha))
		draw_circle(center+Vector2(0,2)*scale_value,7.5*scale_value,Color(0.95,0.76,0.31,alpha))
		var star:=PackedVector2Array()
		for i in 10:
			var r:=(5.0 if i%2==0 else 2.4)*scale_value
			var a:=-PI/2+i*PI/5
			star.append(center+Vector2(0,2)*scale_value+Vector2(cos(a),sin(a))*r)
		draw_colored_polygon(star,Color(1.0,0.96,0.79,alpha))
