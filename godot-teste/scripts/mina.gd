extends Node2D
## Mina Antiga (V51: src/scenes/MineScene.ts, src/underground-view.ts, src/mine-room-view.ts e
## src/underground-lighting.ts). A entrada fica no Platô da Nascente: mão + E diante da boca da mina
## leva à sala de entrada (a arte aprovada de 768×512). O túnel ao norte abre o aviso das galerias;
## lá dentro, a grade de 160×175 blocos é escavada com a picareta: pedra dá 4 pedras e os veios dão
## fragmentos de ferro, ouro ou metal negro (ouro pede picareta de ferro; metal negro, de ouro).
## Quanto mais fundo, mais escuro: a lanterna na mochila aumenta o alcance da luz. Ao entrar de novo
## nas galerias, parte das galerias secundárias escavadas volta a ter rocha (com minério novo).
## A mina fica longe do vale (ORIGIN): o jogador anda nela no modo "interior", como na casa.
const Geo=preload("res://scripts/mina_geologia.gd")
const Tools=preload("res://scripts/ferramentas_estado.gd")
const ORIGIN:=Vector2(-40000,-12000)
const PLAYER_NAME:="Celina"
const CHUNK:=16
const HIGHLAND_APPROACH:=Vector2(1278,140.4)   # px do Platô (highlandMineApproach)
const TERRAIN_ATLAS:="res://arte/mina/mine-front-wall-tiles.webp"
const ORE_ATLAS:="res://arte/mina/mine-encrusted-%s.webp"
const HALL_ART:="res://arte/mina/first-gallery.webp"
const PROPS_ART:="res://arte/mina/gallery-props.webp"
const PROPS:={"cart":[0,0,132,29,449,333],"crate":[512,0,134,46,384,318],"lantern":[0,341,216,13,356,309]}
const SOLID_ROCK_TILE:=2720
const INNER_WALL_TILE:=1696
const DARK_SHADER:="""shader_type canvas_item;
uniform sampler2D rays : filter_nearest;
uniform vec4 lights[9];
uniform vec2 centers[9];
uniform int count = 0;
uniform float darkness = 0.0;
varying vec2 world;
void vertex() {
	world = (MODEL_MATRIX * vec4(VERTEX, 0.0, 1.0)).xy;
}
void fragment() {
	float a = darkness;
	for (int i = 0; i < 9; i++) {
		if (i >= count) break;
		vec4 l = lights[i];
		vec2 v = world - l.xy;
		float ang = atan(v.y, v.x);
		if (ang < 0.0) ang += 6.28318530718;
		float f = ang / 6.28318530718 * 96.0;
		int i0 = int(floor(f)) % 96;
		float t = fract(f);
		float d0 = texelFetch(rays, ivec2(i0, i), 0).r;
		float d1 = texelFetch(rays, ivec2((i0 + 1) % 96, i), 0).r;
		if (length(v) <= mix(d0, d1, t)) {
			float g = 1.0 - length(world - centers[i]) / l.z;
			if (g > 0.0) a *= 1.0 - l.w * g;
		}
	}
	COLOR = vec4(5.0 / 255.0, 6.0 / 255.0, 12.0 / 255.0, a);
}
"""

signal message(text: String)

var farm
var player: CharacterBody2D
var scene: Node2D
var objects: Node2D
var inside:=false
var mining:=false
var today:=1
var exterior_position:=Vector2.ZERO
var location:=""
var _old_limits: Array=[]
var _old_zoom:=Vector2.ONE
var _view: Node2D
var _props: Array=[]
var _timbers: Array=[]
var _chunks: Dictionary={}
var _terrain: Texture2D
var _ores: Dictionary={}
var _dark: Node2D
var _dark_material: ShaderMaterial
var _rays_image: Image
var _rays_texture: ImageTexture
var _light_key:=""
var _fixed_rays: Dictionary={}
var _fixed_revision:=-1
var _last_pos:=Vector2.ZERO
var _dialog: CanvasLayer
var _chips: Array=[]

func setup(world: Node2D,p: CharacterBody2D,inventory) -> void:
	scene=world
	player=p
	farm=inventory
	objects=scene.get_node("Objetos")
	position=ORIGIN
	z_index=-4

static func highland_approach(vale_layout: Dictionary) -> Vector2:
	return vale_layout["highland"].position+HIGHLAND_APPROACH

func state() -> Dictionary:
	if farm.mine.is_empty():
		farm.mine=Geo.new_state(Geo.seed_for(PLAYER_NAME,today))
	return farm.mine

## Perto da boca da mina no Platô (a 70 px do ponto de chegada, como a V51).
func near_entrance(point: Vector2,vale_layout: Dictionary) -> bool:
	var a:=highland_approach(vale_layout)
	return player.global_position.distance_to(a)<70.0 and point.distance_to(a)<=90.0

# ------------------------------------------------------------------ entrar e sair
func _enter_common(local: Vector2) -> void:
	if not inside:
		exterior_position=player.global_position
		var cam: Camera2D=player.get_node("Camera")
		_old_limits=[cam.limit_left,cam.limit_top,cam.limit_right,cam.limit_bottom]
		_old_zoom=cam.zoom
		scene.get_tree().root.get_node("MundoSimulacao").call("set_inside",true)
	inside=true
	player.set("home_mode",true)
	player.set("home_controller",self)
	player.global_position=ORIGIN+local
	_last_pos=local
	_set_camera()

func _set_camera() -> void:
	var cam: Camera2D=player.get_node("Camera")
	cam.zoom=Vector2.ONE*2.0
	var room:=Rect2(ORIGIN+Vector2(0,0),Vector2(Geo.WIDTH*32,Geo.MINING_HEIGHT)) if mining else Rect2(ORIGIN+Geo.ENTRY,Geo.ROOM_SIZE)
	var view: Vector2=player.get_viewport_rect().size/cam.zoom
	var pad:=Vector2(maxf(0.0,(view.x-room.size.x)*0.5),maxf(0.0,(view.y-room.size.y)*0.5))
	cam.limit_left=int(room.position.x-pad.x)
	cam.limit_top=int(room.position.y-pad.y)
	cam.limit_right=int(room.end.x+pad.x)
	cam.limit_bottom=int(room.end.y+pad.y)
	cam.reset_smoothing()

## Do Platô para a sala de entrada (enterMineHall: não começa expedição).
func enter_hall(day: int,saved:=Vector2.INF) -> String:
	today=day
	Geo.finish_expedition(state(),day)
	mining=false
	_build_hall()
	var local:=saved if saved!=Vector2.INF and _fits(saved) else Geo.ENTRY+Geo.MINE_ARRIVAL
	_enter_common(local)
	location="Mina Antiga"
	return "Mina Antiga"

## Túnel norte: começa uma expedição (a rocha pode ter voltado a crescer).
func enter_mining(day: int,saved:=Vector2.INF) -> String:
	today=day
	var mine:=state()
	var count:=0
	if saved==Vector2.INF:
		count=Geo.begin_expedition(mine,day,[Geo.ENTRY+Geo.MINE_ARRIVAL,Geo.MINING_ENTRY])
	elif not mine.has("expedition"):
		mine["expedition"]={"id":1,"inside":true,"enteredDay":day}
	mining=true
	_build_galleries()
	var local:=saved if saved!=Vector2.INF and saved.y<Geo.MINING_HEIGHT and Geo.fits(mine,saved.x,saved.y) else Geo.MINING_ENTRY
	_enter_common(local)
	_update_location()
	if count>0:
		return "Algumas galerias secundárias ganharam novas formações de rocha."
	return "Galerias da Mina"

func return_hall() -> String:
	Geo.finish_expedition(state(),today)
	mining=false
	_build_hall()
	_enter_common(Geo.ENTRY+Geo.HALL_RETURN)
	location="Mina Antiga"
	return "Mina Antiga"

func leave(vale_layout: Dictionary) -> String:
	if not inside:
		return ""
	Geo.finish_expedition(state(),today)
	_clear_view()
	inside=false
	mining=false
	player.set("home_mode",false)
	player.set("home_controller",null)
	player.global_position=highland_approach(vale_layout)+Vector2(0,36)
	var cam: Camera2D=player.get_node("Camera")
	cam.limit_left=_old_limits[0]
	cam.limit_top=_old_limits[1]
	cam.limit_right=_old_limits[2]
	cam.limit_bottom=_old_limits[3]
	cam.zoom=_old_zoom
	cam.reset_smoothing()
	scene.get_tree().root.get_node("MundoSimulacao").call("set_inside",false)
	return "Platô da Nascente"

## Posição salva (px do subsolo) e se está nas galerias.
func saved_position() -> Variant:
	if not inside:
		return null
	return {"x":player.global_position.x-ORIGIN.x,"y":player.global_position.y-ORIGIN.y,"mining":mining}

func restore(v: Variant,day: int,vale_layout: Dictionary) -> void:
	if not v is Dictionary or not v.get("x") is float or not v.get("y") is float or not v.get("mining") is bool:
		return
	var p:=Vector2(v["x"],v["y"])
	exterior_position=highland_approach(vale_layout)+Vector2(0,36)
	if v["mining"]:
		enter_mining(day,p)
	else:
		enter_hall(day,p)

# ------------------------------------------------------------------ movimento
func _blocked(local: Vector2) -> bool:
	if mining:
		return local.y>=Geo.MINING_HEIGHT or Geo.blocked(state(),local.x,local.y)
	return not Geo.in_entrance(local.x,local.y) or local.y<Geo.ENTRY.y+158.0 or Geo.blocked(state(),local.x,local.y)

func _fits(local: Vector2) -> bool:
	for d in [[-7,-5],[7,-5],[-7,3],[7,3]]:
		if _blocked(local+Vector2(d[0],d[1])):
			return false
	return true

func move_allowed(point: Vector2) -> bool:
	return _fits(point-ORIGIN)

func local_player() -> Vector2:
	return player.global_position-ORIGIN

# ------------------------------------------------------------------ interação
func _near_exit() -> bool:
	var p:=local_player()
	if mining:
		return absf(p.x-Geo.MINING_EXIT.x)<Geo.MINING_EXIT_HALF and p.y>Geo.MINING_EXIT.y-48.0
	var h:=p-Geo.ENTRY
	return absf(h.x-Geo.MINE_EXIT.x)<Geo.MINE_EXIT_HALF and h.y>430.0

func _near_tunnel() -> Dictionary:
	if mining:
		return {}
	var h:=local_player()-Geo.ENTRY
	for t in Geo.TUNNELS:
		if h.distance_to(Vector2(t["x"],t["y"]))<43.0:
			return t
	return {}

func _near_deposit() -> Dictionary:
	var h:=local_player()-Geo.ENTRY
	for o in Geo.SOLIDS.slice(0,4):
		var sx:=0.0
		for p in o["footprint"]:
			sx+=float(p[0])
		var c:=Vector2(sx/o["footprint"].size()*Geo.ROOM_SCALE,float(o["depth"])*Geo.ROOM_SCALE)
		if h.distance_to(c)<49.0:
			return o
	return {}

## Mão + E dentro da mina. Devolve "leave", "hall", "entry" (aviso das galerias) ou um texto.
func interact() -> String:
	if _near_exit():
		return "hall" if mining else "leave"
	var t:=_near_tunnel()
	if t.get("id")=="north":
		return "entry"
	if not t.is_empty():
		return "Uma passagem estreita segue para outra galeria."
	if not mining:
		var d:=_near_deposit()
		if not d.is_empty():
			return "%s · os minerais estão presos à rocha." % d["label"]
	return ""

## Bloco sob o ponto clicado ou, se não houver, o mais próximo à frente do jogador.
func block_at(point: Vector2,facing: Vector2) -> Dictionary:
	if not mining:
		return {}
	var mine:=state()
	var local:=point-ORIGIN
	var n:=Geo.block_node(mine,floori(local.x/32.0),floori(local.y/32.0))
	if not n.is_empty() and Geo.target_visible(mine,local_player(),Vector2i(n["x"],n["y"])):
		return n
	return Geo.nearby_block(mine,local_player(),facing)

## Golpe de picareta (excavateMineBlock + Resources.hit da V51).
func strike(node: Dictionary) -> String:
	var mine:=state()
	var origin:=local_player()
	if not Geo.fits(mine,origin.x,origin.y):
		return "Fique em um ponto livre para escavar."
	var x: int=node["x"]
	var y: int=node["y"]
	var fresh:=Geo.block_node(mine,x,y)
	if fresh.is_empty() or fresh["id"]!=node["id"]:
		return "Esta rocha é estrutural ou já foi escavada."
	if not Geo.target_visible(mine,origin,Vector2i(x,y)):
		return "Aproxime-se da rocha por um caminho livre."
	if int(mine["revision"])>=1000000000:
		return "O limite de alterações desta mina foi atingido."
	if int(farm.stock.get("pickaxe",0))<1:
		return "Você ainda não possui: Picareta."
	var mineral: String=fresh["mineral"]
	var tool: Dictionary=Tools.state(farm,"pickaxe")
	if mineral!="stone" and not Geo.can_mine(int(tool["tier"]),mineral):
		return "Você precisa de uma picareta melhor para extrair este minério."
	if int(tool["durability"])<=0:
		return "Ferramenta sem durabilidade. Repare-a na ferraria."
	var key:=str(Geo.cell_index(x,y))
	var old: Dictionary=mine["changes"].get(key,{})
	var hits:=int(old.get("hits",0))
	# O golpe final e os materiais são uma operação só: mochila cheia não perde a rocha.
	var damage:=int(floor(Tools.EFFICIENCY[int(tool["tier"])]+float(tool["work"])))
	var label:="Rocha minerável"
	if hits+damage<Geo.VEIN_HITS:
		Tools.use(farm,"pickaxe")
		var c:={}
		if old.has("cycle"):
			c["cycle"]=old["cycle"]
			c["renewedDay"]=old["renewedDay"]
		c["mineral"]=mineral
		c["hits"]=hits+damage
		mine["changes"][key]=c
		mine["revision"]=int(mine["revision"])+1
		_refresh_cells([Vector2i(x,y)])
		_impact(Vector2i(x,y))
		return "%s: %d de %d golpes." % [label,hits+damage,Geo.VEIN_HITS]
	var drops: Dictionary=Geo.metal_drop(mineral,fresh["id"]) if mineral!="stone" else {"stone":4}
	if not farm.transact({},drops):
		return "A mochila está cheia. Libere espaço antes de recolher este recurso."
	Tools.use(farm,"pickaxe")
	var done:={"mineral":mineral,"dug":true,"dugDay":today}
	if old.has("cycle"):
		done["cycle"]=old["cycle"]
		done["renewedDay"]=old["renewedDay"]
	mine["changes"][key]=done
	mine["revision"]=int(mine["revision"])+1
	_refresh_cells([Vector2i(x,y),Vector2i(x-1,y),Vector2i(x+1,y),Vector2i(x,y-1),Vector2i(x,y+1)])
	_impact(Vector2i(x,y))
	if mineral!="stone":
		return "Veio de %s: minério na mochila." % Geo.METAL_NAMES[mineral]
	return "%s: materiais guardados na mochila." % label

func hint() -> String:
	if not inside:
		return ""
	if _near_exit():
		return "E · voltar à sala de entrada" if mining else "E · sair para o Platô"
	if _near_tunnel().get("id")=="north":
		return "E · Galerias da Mina"
	return ""

# ------------------------------------------------------------------ desenho
func _clear_view() -> void:
	if is_instance_valid(_view):
		_view.queue_free()
	_view=null
	for p in _props:
		if is_instance_valid(p):
			p.queue_free()
	_props.clear()
	_timbers.clear()
	_chunks.clear()
	_dark=null
	_light_key=""

func _polygon(points: Array,scale_factor: float) -> PackedVector2Array:
	var out:=PackedVector2Array()
	for p in points:
		out.append(Vector2(float(p[0]),float(p[1]))*scale_factor)
	return out

func _build_hall() -> void:
	_clear_view()
	_view=Node2D.new()
	_view.name="SalaDaMina"
	add_child(_view)
	var tex: Texture2D=load(HALL_ART)
	var ground:=Sprite2D.new()
	ground.texture=tex
	ground.centered=false
	ground.position=Geo.ENTRY
	ground.scale=Vector2.ONE*Geo.ROOM_SCALE
	ground.texture_filter=CanvasItem.TEXTURE_FILTER_NEAREST
	_view.add_child(ground)
	# Recortes da própria arte: o jogador passa atrás dos depósitos, do carrinho e do caixote.
	for o in Geo.SOLIDS:
		if not o.get("art",false):
			continue
		var depth_y: float=float(o["depth"])*Geo.ROOM_SCALE
		var poly:=Polygon2D.new()
		poly.texture=tex
		poly.texture_filter=CanvasItem.TEXTURE_FILTER_NEAREST
		poly.polygon=_polygon(o["footprint"],Geo.ROOM_SCALE)
		for i in poly.polygon.size():
			poly.polygon[i].y-=depth_y
		poly.uv=_polygon(o["footprint"],1.0)
		poly.position=ORIGIN+Geo.ENTRY+Vector2(0,depth_y)
		objects.add_child(poly)
		_props.append(poly)
	# Vigas das passagens: ficam na frente e clareiam quando o jogador passa por trás.
	for points in [Geo.ENTRY_TIMBER]+Geo.PORTAL_TIMBERS:
		var t:=Polygon2D.new()
		t.texture=tex
		t.texture_filter=CanvasItem.TEXTURE_FILTER_NEAREST
		t.polygon=_polygon(points,Geo.ROOM_SCALE)
		t.uv=_polygon(points,1.0)
		t.position=Geo.ENTRY
		t.z_index=12
		t.set_meta("points",points)
		_view.add_child(t)
		_timbers.append(t)

func _build_galleries() -> void:
	_clear_view()
	Geo.layout(int(state()["seed"]))
	_terrain=load(TERRAIN_ATLAS)
	for m in ["iron","gold","blackMetal"]:
		_ores[m]=load(ORE_ATLAS % m)
	_view=Node2D.new()
	_view.name="GaleriasDaMina"
	add_child(_view)
	var tracks:=Tracks.new()
	tracks.z_index=1
	_view.add_child(tracks)
	var props_tex: Texture2D=load(PROPS_ART)
	for d in Geo.DECOR:
		var g:=Geo.decor_geometry(d)
		tracks.shadows.append([Vector2(g["x"],g["y"]-5.0),g["width"]*0.86])
		_props.append(_prop(props_tex,d["kind"],Vector2(g["x"],g["y"]),Vector2(g["width"],g["height"])))
	for p in Geo.fixed_lights(state()):
		_props.append(_prop(props_tex,"lantern",p,Vector2(16,30)))
	_dark=Node2D.new()
	_dark.name="Escuridao"
	_dark.z_index=60
	_dark_material=ShaderMaterial.new()
	var shader:=Shader.new()
	shader.code=DARK_SHADER
	_dark_material.shader=shader
	_dark.material=_dark_material
	_dark.draw.connect(_draw_dark)
	_view.add_child(_dark)
	_rays_image=Image.create(96,9,false,Image.FORMAT_RF)
	_rays_texture=ImageTexture.create_from_image(_rays_image)
	_dark_material.set_shader_parameter("rays",_rays_texture)
	_fixed_rays.clear()
	_fixed_revision=-1

func _prop(tex: Texture2D,kind: String,pos: Vector2,size: Vector2) -> Sprite2D:
	var f: Array=PROPS[kind]
	var at:=AtlasTexture.new()
	at.atlas=tex
	at.region=Rect2(f[0]+f[2],f[1]+f[3],f[4]-f[2],f[5]-f[3])
	var s:=Sprite2D.new()
	s.texture=at
	s.texture_filter=CanvasItem.TEXTURE_FILTER_NEAREST
	s.scale=size/at.region.size
	s.offset=Vector2(0,-at.region.size.y*0.5)
	s.position=ORIGIN+pos
	objects.add_child(s)
	return s

## Cria os pedaços da grade perto da câmera (cada um com 16×16 blocos).
func _ensure_chunks(view_rect: Rect2) -> void:
	var r:=view_rect.grow(256.0)
	var x0:=maxi(0,floori(r.position.x/(CHUNK*32.0)))
	var y0:=maxi(0,floori(r.position.y/(CHUNK*32.0)))
	var x1:=mini(Geo.WIDTH/CHUNK-1,floori(r.end.x/(CHUNK*32.0)))
	var y1:=mini(Geo.HEIGHT/CHUNK-1,floori(r.end.y/(CHUNK*32.0)))
	for cy in range(y0,y1+1):
		for cx in range(x0,x1+1):
			var k:=Vector2i(cx,cy)
			if _chunks.has(k):
				continue
			var c:=Chunk.new()
			c.mine=self
			c.origin=k*CHUNK
			c.position=Vector2(k*CHUNK*32)
			_view.add_child(c)
			_view.move_child(c,0)
			c.rebuild()
			_chunks[k]=c

## Desenho de um bloco (drawCell da V51): número do quadro no atlas do terreno e do minério.
func cell_tiles(x: int,y: int) -> Array:
	var mine:=state()
	var px:=x*32+16
	var py:=y*32+16
	if Geo.in_entrance(px,py) and not (px>=Geo.ENTRY.x+332 and px<=Geo.ENTRY.x+388 and py<Geo.ENTRY.y+154):
		return [-1,-1,""]
	var mask:=Geo.wall_mask(mine,x,y)
	var rock:=Geo.rock_at(mine,x,y)
	var pattern:=(y%8)*8+x%8
	var ore:=-1
	var metal:=""
	if rock and mask!=15:
		var material:=Geo.material_at(mine,x,y)
		if material!="stone":
			ore=mask*64+pattern
			metal=material
	if not rock:
		var kind:=Geo.FLOOR_CORNER_MASKS.find(mask)
		return [pattern if kind<0 else 1088+kind*64+pattern,-1,""]
	if mask==15:
		var inner:=Geo.inner_wall_mask(mine,x,y)
		return [INNER_WALL_TILE+inner*64+pattern if inner>0 else SOLID_ROCK_TILE+pattern,-1,""]
	return [64+mask*64+pattern,ore,metal]

func _refresh_cells(cells: Array) -> void:
	var seen:={}
	for c in cells:
		for d in [Vector2i.ZERO,Vector2i(1,0),Vector2i(-1,0),Vector2i(0,1),Vector2i(0,-1)]:
			var k: Vector2i=(c+d)/CHUNK
			if seen.has(k) or not _chunks.has(k):
				continue
			seen[k]=true
			_chunks[k].rebuild()
	_light_key=""

func _impact(cell: Vector2i) -> void:
	for i in 6:
		var chip:=ColorRect.new()
		chip.color=Color("#c78a58")
		chip.size=Vector2(2+i%2,2)
		chip.position=Vector2(cell*32)+Vector2(16,12)
		chip.z_index=20
		_view.add_child(chip)
		var tw:=chip.create_tween()
		tw.set_parallel(true)
		tw.tween_property(chip,"position",chip.position+Vector2((i-2.5)*7.0,10.0+(i%3)*5.0),0.26)
		tw.tween_property(chip,"modulate:a",0.0,0.26)
		tw.chain().tween_callback(chip.queue_free)

func _update_location() -> void:
	var p:=local_player()
	var cx:=floori(p.x/32.0)
	var cy:=floori(p.y/32.0)
	if Geo.in_entrance(p.x,p.y):
		location="Mina Antiga"
	elif mining and Geo.forgotten_floor(cx,cy):
		location="Galeria esquecida"
	else:
		location=Geo.DEPTH_NAMES[Geo.depth(cy)]

func update(delta: float) -> String:
	if not inside or not is_instance_valid(_view):
		return ""
	var p:=local_player()
	var moved:=p.y-_last_pos.y
	_last_pos=p
	var out:=""
	# Passagens: descer pela saída leva para fora (ou de volta à sala de entrada).
	if mining:
		if moved>0.0 and absf(p.x-Geo.MINING_EXIT.x)<Geo.MINING_EXIT_HALF and p.y>=Geo.MINING_EXIT.y:
			out="hall"
	else:
		var h:=p-Geo.ENTRY
		if moved>0.0 and absf(h.x-Geo.MINE_EXIT.x)<Geo.MINE_EXIT_HALF and h.y>=Geo.MINE_EXIT.y:
			out="leave"
		for t in _timbers:
			var overlaps:=false
			for yy in range(-64,1,8):
				for xx in range(-18,19,6):
					if Geo.point_in_polygon((h.x+xx)/Geo.ROOM_SCALE,(h.y+yy)/Geo.ROOM_SCALE,t.get_meta("points")):
						overlaps=true
						break
				if overlaps:
					break
			t.modulate.a+=((0.18 if overlaps else 1.0)-t.modulate.a)*0.35
	if mining:
		var vp:=get_viewport()
		var view_rect:=vp.get_canvas_transform().affine_inverse()*vp.get_visible_rect()
		view_rect.position-=ORIGIN
		_ensure_chunks(view_rect)
		var before:=location
		_update_location()
		if before!=location and out=="":
			out="@"+location
		_update_light(view_rect)
	return out

func _update_light(view_rect: Rect2) -> void:
	if not is_instance_valid(_dark):
		return
	var mine:=state()
	var p:=local_player()
	var lantern:=int(farm.stock.get("lantern",0))>0
	var d:=Geo.darkness(p.y,lantern)
	_dark.visible=d["alpha"]>0.0
	_dark.set_meta("rect",view_rect.grow(48.0))
	_dark.queue_redraw()
	if not _dark.visible:
		return
	var key:="%d,%d,%s,%d" % [roundi(p.x),roundi(p.y),lantern,int(mine["revision"])]
	if key==_light_key:
		return
	_light_key=key
	if _fixed_revision!=int(mine["revision"]):
		_fixed_revision=int(mine["revision"])
		_fixed_rays.clear()
	var radius: float=d["radius"]
	var lights: Array=[]
	var centers: Array=[]
	var rows: Array=[Geo.light_rays(mine,p,radius+12.0)]
	lights.append(Vector4(ORIGIN.x+p.x,ORIGIN.y+p.y,radius,0.95 if lantern else 0.9))
	centers.append(ORIGIN+p+Vector2(0,-12))
	var near: Array=[]
	for f in Geo.fixed_lights(mine):
		if view_rect.grow(80.0).has_point(f):
			near.append(f)
	for f in near.slice(0,8):
		if not _fixed_rays.has(f):
			_fixed_rays[f]=Geo.light_rays(mine,f,80.0)
		rows.append(_fixed_rays[f])
		lights.append(Vector4(ORIGIN.x+f.x,ORIGIN.y+f.y,80.0,0.9))
		centers.append(ORIGIN+f)
	for r in rows.size():
		var row: PackedFloat32Array=rows[r]
		for i in 96:
			_rays_image.set_pixel(i,r,Color(row[i],0,0))
	_rays_texture.update(_rays_image)
	while lights.size()<9:
		lights.append(Vector4.ZERO)
		centers.append(Vector2.ZERO)
	_dark_material.set_shader_parameter("lights",lights)
	_dark_material.set_shader_parameter("centers",centers)
	_dark_material.set_shader_parameter("count",rows.size())
	_dark_material.set_shader_parameter("darkness",minf(0.99,float(d["alpha"])))

func _draw_dark() -> void:
	if is_instance_valid(_dark) and _dark.has_meta("rect"):
		_dark.draw_rect(_dark.get_meta("rect"),Color.WHITE)

# ------------------------------------------------------------------ aviso das galerias
func open_entry_dialog(on_enter: Callable) -> void:
	if is_instance_valid(_dialog):
		_dialog.queue_free()
	_dialog=CanvasLayer.new()
	_dialog.layer=20
	add_child(_dialog)
	var theme_script=preload("res://scripts/tema_ui.gd")
	var panel:=PanelContainer.new()
	panel.set_anchors_preset(Control.PRESET_CENTER)
	panel.position=Vector2(-210,-120)
	panel.custom_minimum_size=Vector2(420,0)
	panel.theme=theme_script.theme()
	panel.add_theme_stylebox_override("panel",theme_script.frame("paper",14))
	_dialog.add_child(panel)
	var box:=VBoxContainer.new()
	box.add_theme_constant_override("separation",8)
	panel.add_child(box)
	var eyebrow:=Label.new()
	eyebrow.text="MINA ANTIGA"
	box.add_child(eyebrow)
	var title:=Label.new()
	title.text="Galerias da Mina"
	title.add_theme_font_size_override("font_size",22)
	box.add_child(title)
	var text:=Label.new()
	text.text="Além desta passagem ficam as galerias de mineração. Explore os túneis e use sua picareta para extrair os minérios presos à rocha."
	text.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	box.add_child(text)
	var tool: Dictionary=Tools.state(farm,"pickaxe")
	var prep:=Label.new()
	prep.text="Prepare sua mochila: %s %s" % [("Picareta disponível." if int(tool["durability"])>0 else "Sua picareta precisa de reparos.") if int(farm.stock.get("pickaxe",0))>0 else "Traga uma picareta para escavar.","Você está levando uma lanterna." if int(farm.stock.get("lantern",0))>0 else "Uma lanterna ajuda nas galerias mais escuras."]
	prep.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	box.add_child(prep)
	var small:=Label.new()
	small.text="Quanto mais fundo, mais escuro. Você pode voltar por esta mesma passagem."
	small.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	small.modulate=Color(1,1,1,0.75)
	box.add_child(small)
	var row:=HBoxContainer.new()
	row.alignment=BoxContainer.ALIGNMENT_END
	box.add_child(row)
	var back:=Button.new()
	back.text="Voltar"
	back.pressed.connect(close_dialog)
	row.add_child(back)
	var go:=Button.new()
	go.text="Entrar na mina"
	go.pressed.connect(func():
		close_dialog()
		on_enter.call())
	row.add_child(go)
	go.grab_focus()

func dialog_open() -> bool:
	return is_instance_valid(_dialog) and _dialog.visible

func close_dialog() -> void:
	if is_instance_valid(_dialog):
		_dialog.queue_free()
	_dialog=null

# ------------------------------------------------------------------ peças de desenho
class Chunk extends Node2D:
	var mine
	var origin:=Vector2i.ZERO
	var tiles: Array=[]
	func rebuild() -> void:
		tiles.clear()
		for y in range(origin.y,mini(origin.y+16,192)):
			for x in range(origin.x,mini(origin.x+16,160)):
				var t: Array=mine.cell_tiles(x,y)
				var hits:=int(mine.state()["changes"].get(str(y*160+x),{}).get("hits",0))
				tiles.append([x-origin.x,y-origin.y,t[0],t[1],t[2],hits])
		queue_redraw()
	func _draw() -> void:
		var atlas: Texture2D=mine._terrain
		for t in tiles:
			var dst:=Rect2(t[0]*32,t[1]*32,32,32)
			if t[2]>=0:
				draw_texture_rect_region(atlas,dst,Rect2(t[2]%32*32,t[2]/32*32,32,32))
			if t[3]>=0:
				draw_texture_rect_region(mine._ores[t[4]],dst,Rect2(t[3]%32*32,t[3]/32*32,32,32))
			var hits: int=t[5]
			if hits>0:
				var o:=dst.position
				var c:=Color8(0x21,0x16,0x11,242)
				draw_polyline(PackedVector2Array([o+Vector2(16,2),o+Vector2(11,9),o+Vector2(18,16),o+Vector2(12,25),o+Vector2(16,31)]),c,1.3)
				if hits>=2:
					draw_polyline(PackedVector2Array([o+Vector2(18,16),o+Vector2(25,10),o+Vector2(31,14)]),c,1.3)
				if hits>=3:
					draw_polyline(PackedVector2Array([o+Vector2(12,25),o+Vector2(4,21),o+Vector2(1,25)]),c,1.3)
				if hits>=4:
					draw_polyline(PackedVector2Array([o+Vector2(11,9),o+Vector2(4,5),o+Vector2(1,9)]),c,1.3)

## Trilhos do túnel principal (curva suave pelos salões) e sombras dos carrinhos e caixotes.
class Tracks extends Node2D:
	var shadows: Array=[]
	func _catmull(p0: Vector2,p1: Vector2,p2: Vector2,p3: Vector2,t: float) -> Vector2:
		var t2:=t*t
		var t3:=t2*t
		return 0.5*((2.0*p1)+(-p0+p2)*t+(2.0*p0-5.0*p1+4.0*p2-p3)*t2+(-p0+3.0*p1-3.0*p2+p3)*t3)
	func _points() -> Array:
		var ctrl: Array=[]
		for p in preload("res://scripts/mina_geologia.gd").SPINE:
			ctrl.append(p*32.0+Vector2(16,16))
		var dense: Array=[]
		for i in ctrl.size()-1:
			var p0: Vector2=ctrl[maxi(0,i-1)]
			var p3: Vector2=ctrl[mini(ctrl.size()-1,i+2)]
			for k in 60:
				dense.append(_catmull(p0,ctrl[i],ctrl[i+1],p3,k/60.0))
		dense.append(ctrl[-1])
		# Pontos igualmente espaçados (~6 px), como getSpacedPoints.
		var out: Array=[dense[0]]
		var carry:=0.0
		for i in range(1,dense.size()):
			var a: Vector2=dense[i-1]
			var b: Vector2=dense[i]
			var seg:=a.distance_to(b)
			var d:=6.0-carry
			while d<=seg:
				out.append(a.lerp(b,d/seg))
				d+=6.0
			carry=seg-(d-6.0)
		return out
	func _draw() -> void:
		for s in shadows:
			draw_set_transform(s[0],0.0,Vector2(s[1]/12.0,1.0))
			draw_circle(Vector2.ZERO,6.0,Color8(0x17,0x11,0x14,82))
		draw_set_transform(Vector2.ZERO,0.0,Vector2.ONE)
		var pts:=_points()
		var normal:=func(i: int) -> Vector2:
			var a: Vector2=pts[maxi(0,i-1)]
			var b: Vector2=pts[mini(pts.size()-1,i+1)]
			var d:=maxf(1.0,a.distance_to(b))
			return Vector2(-(b.y-a.y)/d,(b.x-a.x)/d)
		for i in range(0,pts.size(),4):
			var p: Vector2=pts[i]
			var n: Vector2=normal.call(i)
			draw_line(p-n*15.0,p+n*15.0,Color8(0x37,0x24,0x1e,242),5.0)
			draw_line(p-n*14.0,p+n*14.0,Color8(0x80,0x53,0x33,230),2.0)
		for side in [-1.0,1.0]:
			for style in [[3.0,Color8(0x2e,0x24,0x24,242)],[1.2,Color8(0x9a,0x8c,0x6c,242)]]:
				var line:=PackedVector2Array()
				for i in pts.size():
					line.append(pts[i]+normal.call(i)*side*9.0)
				draw_polyline(line,style[1],style[0])
