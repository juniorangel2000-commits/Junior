extends RefCounted
## Geologia da Mina Antiga, cópia exata da V51 (src/data/underground-layout.ts,
## src/systems/underground.ts, underground-geology.ts, underground-light.ts, underground-renewal.ts,
## src/data/mine-room.ts, mine-wall-shape.ts e mine-quest-geometry.ts).
## Coordenadas em px do subsolo (0,0 no canto da grade de 160×192 blocos de 32 px); a sala de entrada
## fica em ENTRY e a passagem norte dela liga direto ao túnel principal.
const WIDTH:=160
const HEIGHT:=192
const TILE:=32
const ENTRY:=Vector2(2176,5632)
const ROOM_SIZE:=Vector2(768,512)
const ROOM_SCALE:=0.5
const MINING_HEIGHT:=175*32
const MINING_ENTRY:=Vector2(79*32+16,171*32+16)
const MINING_EXIT:=Vector2(79*32+16,173*32+16)
const MINING_EXIT_HALF:=42.0
const MINE_ARRIVAL:=Vector2(346,342)
const MINE_EXIT:=Vector2(347,482)
const MINE_EXIT_HALF:=47.0
const HALL_RETURN:=Vector2(362,190)
const TUNNELS:=[{"id":"north","x":362,"y":153,"label":"Túnel ao norte"},{"id":"east","x":639,"y":191,"label":"Túnel a leste"}]
const MINING_REACH:=68.0
const MATERIALS:=["stone","iron","gold","blackMetal"]
const METAL_NAMES:={"iron":"Ferro","gold":"Ouro","blackMetal":"Metal Negro"}
const DEPTH_NAMES:={"surface":"Galerias superficiais","middle":"Galerias intermediárias","deep":"Galerias profundas","extreme":"Galerias extremas"}
const SPINE:=[Vector2(79,176),Vector2(79,165),Vector2(94,148),Vector2(88,128),Vector2(62,110),Vector2(68,88),Vector2(94,65),Vector2(90,44),Vector2(70,22),Vector2(78,10)]
const BRANCHES:=[
	[Vector2(79,165),Vector2(55,165),Vector2(42,151),Vector2(25,151)],
	[Vector2(94,148),Vector2(119,144),Vector2(136,130)],
	[Vector2(88,128),Vector2(112,116),Vector2(130,100)],
	[Vector2(62,110),Vector2(39,106),Vector2(25,88)],
	[Vector2(68,88),Vector2(48,74),Vector2(36,56)],
	[Vector2(94,65),Vector2(120,62),Vector2(137,45)],
	[Vector2(90,44),Vector2(111,34),Vector2(123,18)],
	[Vector2(70,22),Vector2(48,24),Vector2(31,16)],
]
const ROOMS:=[[79,165,7],[94,148,7],[88,128,8],[62,110,7],[68,88,7],[94,65,8],[90,44,7],[70,22,7]]
const DECOR:=[{"id":"cart-west","kind":"cart","x":53,"y":163,"w":2,"h":2},{"id":"crate-middle","kind":"crate","x":94,"y":130,"w":1,"h":1},{"id":"cart-deep","kind":"cart","x":118,"y":60,"w":2,"h":2},{"id":"forgotten-crate","kind":"crate","x":17,"y":87,"w":1,"h":1},{"id":"crate-north","kind":"crate","x":73,"y":23,"w":1,"h":1}]
## Chances de veio por faixa e peso por tipo de galeria (src/data/underground-balance.ts).
const DEPOSITS:={"surface":{"iron":0.20,"gold":0.0,"blackMetal":0.0},"middle":{"iron":0.23,"gold":0.02,"blackMetal":0.0},"deep":{"iron":0.25,"gold":0.035,"blackMetal":0.0008},"extreme":{"iron":0.27,"gold":0.05,"blackMetal":0.0016}}
const GALLERY_WEIGHT:={"permanent":1.0,"renewable":0.85}
const REGEN_DAYS:={"stone":3,"iron":5,"gold":9,"blackMetal":14}
const REGEN_FRACTION:=0.35
const REGEN_MAX:=64
const REGEN_CLEARANCE:=64.0
const REGEN_MIN_DAYS:=3
## Escuridão por faixa (src/data/underground-hazards.ts).
const DARKNESS:={"surface":[0.45,150.0,200.0],"middle":[0.62,105.0,180.0],"deep":[0.95,46.0,158.0],"extreme":[0.985,32.0,138.0]}
## Objetos e visitas das missões da mina: a rocha nunca renasce sobre eles (mineProtectedActors).
const MISSION_SITES:=[Vector2(1872,5296),Vector2(2992,4752),Vector2(2960,4144),Vector2(2544,5296),Vector2(3024,4752),Vector2(1776,5296),Vector2(592,2864),Vector2(2992,4176)]
const WHOLE_CHANCE:={"iron":0.002,"gold":0.0005,"blackMetal":0.0001}
const VEIN_HITS:=5
const WALL_RADIUS:=12.0
const FLOOR_CORNER_MASKS:=[3,6,9,12,7,11,13,14,15]

## Sala de entrada (coordenadas da arte de 1536×1024, mostrada pela metade).
const FLOOR:=[[236,445],[239,417],[265,378],[359,379],[398,391],[428,355],[495,342],[598,337],[636,321],[648,289],[683,276],[771,277],[800,312],[808,337],[932,348],[1064,350],[1137,380],[1198,414],[1240,407],[1244,356],[1311,355],[1320,425],[1320,456],[1304,512],[1284,566],[1270,610],[1254,640],[1248,684],[1226,716],[1180,741],[1114,770],[1030,794],[954,814],[886,844],[836,868],[795,894],[790,1024],[596,1024],[590,941],[553,880],[510,842],[437,804],[373,773],[313,737],[286,690],[264,650],[248,606],[240,563],[230,535],[237,488]]
const SOLIDS:=[
	{"id":"stone","label":"Depósito de pedra","depth":438,"art":true,"footprint":[[245,378],[252,345],[289,308],[328,305],[347,340],[374,345],[391,390],[395,415],[372,432],[327,442],[270,427],[242,407]]},
	{"id":"coal","label":"Depósito de carvão","depth":747,"art":true,"footprint":[[239,686],[263,648],[309,637],[337,651],[350,676],[378,687],[392,724],[374,747],[312,758],[250,739],[230,715]]},
	{"id":"copper-north","label":"Rocha mineralizada","depth":406,"art":true,"footprint":[[1072,350],[1096,315],[1117,280],[1155,277],[1175,308],[1186,348],[1196,378],[1179,408],[1124,416],[1080,398],[1067,376]]},
	{"id":"copper-south","label":"Rocha mineralizada","depth":739,"art":true,"footprint":[[1129,681],[1163,639],[1190,602],[1219,585],[1250,588],[1269,622],[1288,650],[1305,701],[1282,741],[1200,752],[1144,728]]},
	{"id":"cart","label":"Carrinho da mina","depth":588,"art":true,"footprint":[[285,478],[354,449],[435,471],[424,529],[438,546],[425,572],[380,597],[324,577],[276,553],[273,534],[288,517]]},
	{"id":"crate","label":"Caixote","depth":341,"art":true,"footprint":[[822,254],[868,231],[922,252],[924,324],[875,347],[821,327]]},
	{"id":"sack","label":"Saco de minério","depth":337,"footprint":[[918,310],[931,294],[961,293],[981,314],[978,335],[947,344],[922,335]]},
	{"id":"tools","label":"Ferramentas","depth":336,"footprint":[[976,315],[1109,315],[1109,338],[976,338]]},
	{"id":"quartz","label":"Cristais na parede","depth":329,"footprint":[[515,307],[540,293],[584,301],[602,322],[574,336],[528,330]]},
	{"id":"entry-left-post","label":"Pilar da entrada","depth":961,"footprint":[[534,780],[584,780],[585,962],[534,962]]},
	{"id":"entry-right-post","label":"Pilar da entrada","depth":963,"footprint":[[800,780],[855,780],[853,967],[799,967]]},
	{"id":"north-left-post","label":"Pilar do túnel","depth":329,"footprint":[[598,150],[645,150],[646,337],[596,337]]},
	{"id":"north-right-post","label":"Pilar do túnel","depth":323,"footprint":[[791,160],[835,160],[835,329],[791,329]]},
	{"id":"east-left-post","label":"Pilar do túnel","depth":413,"footprint":[[1187,240],[1235,240],[1236,421],[1187,421]]},
	{"id":"east-right-post","label":"Pilar do túnel","depth":452,"footprint":[[1320,282],[1369,282],[1363,460],[1320,460]]},
]
const ENTRY_TIMBER:=[[534,737],[580,736],[580,740],[806,740],[807,736],[851,736],[855,781],[850,959],[804,959],[804,815],[775,789],[613,789],[583,819],[584,956],[535,956]]
const PORTAL_TIMBERS:=[
	[[601,103],[810,62],[834,78],[835,325],[791,329],[791,160],[765,137],[674,153],[645,180],[644,335],[598,337]],
	[[1185,196],[1210,183],[1361,222],[1369,454],[1320,459],[1321,287],[1295,263],[1233,242],[1237,417],[1186,423]],
]

static var _layouts: Dictionary={}
static var _decor_geometry: Array=[]
static var _fixed: Dictionary={}

static func _mul32(a: int,b: int) -> int:
	a&=0xFFFFFFFF
	b&=0xFFFFFFFF
	return ((a&0xFFFF)*b+((((a>>16)*b)&0xFFFF)<<16))&0xFFFFFFFF

## Semente da mina: FNV do nome e do dia em que ela foi aberta (ensureUndergroundWorld).
static func seed_for(name: String,day: int) -> int:
	var s:=2166136261
	for c in (name+":"+str(day)):
		s=_mul32(s^c.unicode_at(0),16777619)
	return s

static func mine_hash(s: int,x: int,y: int) -> float:
	var n:=(s^_mul32(x+17,374761393)^_mul32(y+31,668265263))&0xFFFFFFFF
	n=_mul32(n^(n>>13),1274126177)
	return float((n^(n>>16))&0xFFFFFFFF)/4294967296.0

## Hash de texto da V51 (src/systems/mining.ts).
static func text_hash(text: String) -> float:
	var h:=2166136261
	for c in text:
		h=_mul32(h^c.unicode_at(0),16777619)
	return float(h)/4294967296.0

static func cell_index(x: int,y: int) -> int:
	return y*WIDTH+x

static func cell_point(i: int) -> Vector2i:
	return Vector2i(i%WIDTH,i/WIDTH)

static func depth(y: int) -> String:
	return "surface" if y>=132 else "middle" if y>=88 else "deep" if y>=44 else "extreme"

static func point_in_polygon(x: float,y: float,points: Array) -> bool:
	var inside:=false
	var j:=points.size()-1
	for i in points.size():
		var ax: float=points[i][0]
		var ay: float=points[i][1]
		var bx: float=points[j][0]
		var by: float=points[j][1]
		if (ay>y)!=(by>y) and x<(bx-ax)*(y-ay)/(by-ay)+ax:
			inside=not inside
		j=i
	return inside

# ---------------------------------------------------------------- sala de entrada
static func hall_blocked(x: float,y: float) -> bool:
	var px:=x/ROOM_SCALE
	var py:=y/ROOM_SCALE
	if not is_finite(px) or not is_finite(py) or not point_in_polygon(px,py,FLOOR):
		return true
	for o in SOLIDS:
		if point_in_polygon(px,py,o["footprint"]):
			return true
	return false

static func hall_fits(x: float,y: float) -> bool:
	for d in [[-7,-5],[7,-5],[-7,3],[7,3]]:
		if hall_blocked(x+d[0],y+d[1]):
			return false
	return true

static func in_entrance(x: float,y: float) -> bool:
	return x>=ENTRY.x and x<ENTRY.x+ROOM_SIZE.x and y>=ENTRY.y and y<ENTRY.y+ROOM_SIZE.y

static func in_connector(x: float,y: float) -> bool:
	return x>=ENTRY.x+332 and x<=ENTRY.x+388 and y>=ENTRY.y-48 and y<=ENTRY.y+154

# ---------------------------------------------------------------- traçado das galerias
static func _segment_distance(x: float,y: float,a: Vector2,b: Vector2) -> float:
	var dx:=b.x-a.x
	var dy:=b.y-a.y
	var t:=clampf(((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy),0.0,1.0)
	return Vector2(x-a.x-t*dx,y-a.y-t*dy).length()

static func _path_distance(x: float,y: float,path: Array) -> float:
	var d:=INF
	for i in range(1,path.size()):
		d=minf(d,_segment_distance(x,y,path[i-1],path[i]))
	return d

static func forgotten_floor(x: int,y: int) -> bool:
	return pow((x-18)/4.6,2.0)+pow((y-88)/3.6,2.0)<1.0

static func mission_seal(x: int,y: int) -> bool:
	return x>=22 and x<=24 and y>=87 and y<=89

static func decor_cell(x: int,y: int) -> bool:
	for d in DECOR:
		if x>=d["x"] and x<d["x"]+d["w"] and y>=d["y"] and y<d["y"]+d["h"]:
			return true
	return false

static func decor_geometry(d: Dictionary) -> Dictionary:
	var cart: bool=d["kind"]=="cart"
	var width:=64.0 if cart else 32.0
	var height:=58.0 if cart else 36.0
	var x:=(float(d["x"])+float(d["w"])/2.0)*32.0
	var y:=float(d["y"]+d["h"])*32.0
	var shape: Array=[[-.46,-18],[-.15,-29],[.44,-18],[.46,-7],[.13,-4],[-.44,-8]] if cart else [[-.30,-12],[0,-20],[.30,-12],[.30,-6],[0,-4],[-.30,-6]]
	var footprint: Array=[]
	for p in shape:
		footprint.append([x+float(p[0])*width,y+float(p[1])])
	return {"x":x,"y":y,"width":width,"height":height,"footprint":footprint}

static func decor_blocked(x: float,y: float) -> bool:
	if _decor_geometry.is_empty():
		for d in DECOR:
			_decor_geometry.append(decor_geometry(d))
	for g in _decor_geometry:
		if x>=g["x"]-g["width"]/2.0 and x<=g["x"]+g["width"]/2.0 and y>=g["y"]-30.0 and y<=g["y"] and point_in_polygon(x,y,g["footprint"]):
			return true
	return false

## Rocha imutável e tipo de galeria de cada bloco (0 protegida, 1 permanente, 2 renovável).
static func layout(s: int) -> Dictionary:
	if _layouts.has(s):
		return _layouts[s]
	var size:=WIDTH*HEIGHT
	var rock:=PackedByteArray()
	rock.resize(size)
	var zone:=PackedByteArray()
	zone.resize(size)
	for y in HEIGHT:
		for x in WIDTH:
			var i:=cell_index(x,y)
			var px:=x*32.0+16.0
			var py:=y*32.0+16.0
			if in_entrance(px,py):
				rock[i]=0 if in_connector(px,py) else int(hall_blocked(px-ENTRY.x,py-ENTRY.y))
				continue
			if x<4 or x>=WIDTH-4 or y<4 or y>=176:
				rock[i]=1
				continue
			var main:=_path_distance(x,y,SPINE)
			var branch:=INF
			for p in BRANCHES:
				branch=minf(branch,_path_distance(x,y,p))
			var room:=false
			for r in ROOMS:
				if Vector2((x-r[0])/1.15,y-r[1]).length()<r[2]+(mine_hash(s,x>>2,y>>2)-0.5)*1.1:
					room=true
					break
			var open:=main<2.4 or branch<1.9 or room
			rock[i]=0 if open else 1
			zone[i]=0 if open else (2 if branch<10.0 else 1)
			if forgotten_floor(x,y):
				rock[i]=0
				zone[i]=0
			if mission_seal(x,y):
				rock[i]=1
				zone[i]=1
			if decor_cell(x,y):
				rock[i]=1
				zone[i]=0
	for y in range(174,181):
		for x in range(78,81):
			rock[cell_index(x,y)]=0
			zone[cell_index(x,y)]=0
	var out:={"rock":rock,"zone":zone}
	if _layouts.size()>=4:
		_layouts.erase(_layouts.keys()[0])
	_layouts[s]=out
	return out

static func zone(s: int,x: int,y: int) -> String:
	if x<0 or y<0 or x>=WIDTH or y>=HEIGHT:
		return "protected"
	var n: int=layout(s)["zone"][cell_index(x,y)]
	return "permanent" if n==1 else "renewable" if n==2 else "protected"

# ---------------------------------------------------------------- estado salvo
static func new_state(s: int) -> Dictionary:
	return {"version":1,"seed":s,"changes":{},"revision":0,"geology":1}

static func change(mine: Dictionary,x: int,y: int) -> Dictionary:
	return mine["changes"].get(str(cell_index(x,y)),{})

static func material_at(mine: Dictionary,x: int,y: int) -> String:
	var c:=change(mine,x,y)
	if c.has("mineral"):
		return c["mineral"]
	if mission_seal(x,y):
		return "stone"
	if c.has("hits") or c.has("dug"):
		return "stone"
	var z:=zone(int(mine["seed"]),x,y)
	if z=="protected":
		return "stone"
	var chance: Dictionary=DEPOSITS[depth(y)]
	var weight: float=GALLERY_WEIGHT[z]
	var sample:=mine_hash(int(mine["seed"])^0x65a71bc3,x+int(c.get("cycle",0))*7919,y)
	if sample<chance["blackMetal"]*weight:
		return "blackMetal"
	if sample<(chance["blackMetal"]+chance["gold"])*weight:
		return "gold"
	if sample<(chance["blackMetal"]+chance["gold"]+chance["iron"])*weight:
		return "iron"
	return "stone"

static func rock_at(mine: Dictionary,x: int,y: int) -> bool:
	if x<0 or y<0 or x>=WIDTH or y>=HEIGHT:
		return true
	var px:=x*32.0+16.0
	var py:=y*32.0+16.0
	if in_entrance(px,py):
		return not in_connector(px,py) and hall_blocked(px-ENTRY.x,py-ENTRY.y)
	if in_connector(px,py):
		return false
	if decor_cell(x,y):
		return false
	return layout(int(mine["seed"]))["rock"][cell_index(x,y)]==1 and not change(mine,x,y).get("dug",false)

static func wall_mask(mine: Dictionary,x: int,y: int) -> int:
	var mask:=0
	if rock_at(mine,x,y-1): mask|=1
	if rock_at(mine,x+1,y): mask|=2
	if rock_at(mine,x,y+1): mask|=4
	if rock_at(mine,x-1,y): mask|=8
	return mask

static func inner_wall_mask(mine: Dictionary,x: int,y: int) -> int:
	var mask:=0
	if not rock_at(mine,x,y-2): mask|=1
	if not rock_at(mine,x+2,y): mask|=2
	if not rock_at(mine,x,y+2): mask|=4
	if not rock_at(mine,x-2,y): mask|=8
	return mask

# ---------------------------------------------------------------- contorno orgânico das paredes
static func wall_corners(mask: int) -> Dictionary:
	var n:=mask&1!=0
	var e:=mask&2!=0
	var s:=mask&4!=0
	var w:=mask&8!=0
	return {"nw":WALL_RADIUS if not n and not w else 0.0,"ne":WALL_RADIUS if not n and not e else 0.0,"se":WALL_RADIUS if not s and not e else 0.0,"sw":WALL_RADIUS if not s and not w else 0.0}

static func _edge(along: float,across: float) -> float:
	return maxf(0.2,1.1+0.85*sin(along*TAU/64.0+across*TAU/128.0)+0.45*sin(along*TAU/128.0-across*TAU/64.0))

static func _corner_radius(cx: float,cy: float) -> float:
	return maxf(9.0,minf(15.5,WALL_RADIUS+0.5+2.8*sin((cx+cy)*TAU/128.0)+1.4*sin((cx*2.0-cy)*TAU/256.0)))

static func wall_contains(x: float,y: float,mask: int,tx: int,ty: int) -> bool:
	if mask==15:
		return true
	var wx:=tx*32.0+x
	var wy:=ty*32.0+y
	if mask&1==0 and y<_edge(wx,ty*32.0): return false
	if mask&2==0 and 32.0-x<_edge(wy,(tx+1)*32.0): return false
	if mask&4==0 and 32.0-y<_edge(wx,(ty+1)*32.0): return false
	if mask&8==0 and x<_edge(wy,tx*32.0): return false
	var c:=wall_corners(mask)
	if c["nw"]>0.0:
		var r:=_corner_radius(tx*32.0,ty*32.0)
		if x<r and y<r and Vector2(x-r,y-r).length()>r: return false
	if c["ne"]>0.0:
		var r:=_corner_radius((tx+1)*32.0,ty*32.0)
		if x>32.0-r and y<r and Vector2(x-(32.0-r),y-r).length()>r: return false
	if c["se"]>0.0:
		var r:=_corner_radius((tx+1)*32.0,(ty+1)*32.0)
		if x>32.0-r and y>32.0-r and Vector2(x-(32.0-r),y-(32.0-r)).length()>r: return false
	if c["sw"]>0.0:
		var r:=_corner_radius(tx*32.0,(ty+1)*32.0)
		if x<r and y>32.0-r and Vector2(x-r,y-(32.0-r)).length()>r: return false
	return true

static func floor_corner_rock(x: float,y: float,mask: int,tx: int,ty: int) -> bool:
	if mask&9==9:
		var r:=_corner_radius(tx*32.0,ty*32.0)
		if x<r and y<r and Vector2(x-r,y-r).length()>r: return true
	if mask&3==3:
		var r:=_corner_radius((tx+1)*32.0,ty*32.0)
		if x>32.0-r and y<r and Vector2(x-(32.0-r),y-r).length()>r: return true
	if mask&6==6:
		var r:=_corner_radius((tx+1)*32.0,(ty+1)*32.0)
		if x>32.0-r and y>32.0-r and Vector2(x-(32.0-r),y-(32.0-r)).length()>r: return true
	if mask&12==12:
		var r:=_corner_radius(tx*32.0,(ty+1)*32.0)
		if x<r and y>32.0-r and Vector2(x-r,y-(32.0-r)).length()>r: return true
	return false

static func blocked(mine: Dictionary,x: float,y: float) -> bool:
	if not is_finite(x) or not is_finite(y) or x<0.0 or y<0.0 or x>=WIDTH*32.0 or y>=HEIGHT*32.0:
		return true
	if in_entrance(x,y):
		return not in_connector(x,y) and hall_blocked(x-ENTRY.x,y-ENTRY.y)
	if in_connector(x,y):
		return false
	if decor_blocked(x,y):
		return true
	var tx:=floori(x/32.0)
	var ty:=floori(y/32.0)
	if not rock_at(mine,tx,ty):
		return floor_corner_rock(x-tx*32.0,y-ty*32.0,wall_mask(mine,tx,ty),tx,ty)
	return wall_contains(x-tx*32.0,y-ty*32.0,wall_mask(mine,tx,ty),tx,ty)

static func fits(mine: Dictionary,x: float,y: float) -> bool:
	for d in [[-7,-5],[7,-5],[-7,3],[7,3]]:
		if blocked(mine,x+d[0],y+d[1]):
			return false
	return true

# ---------------------------------------------------------------- escavação
static func target_visible(mine: Dictionary,origin: Vector2,target: Vector2i) -> bool:
	if wall_mask(mine,target.x,target.y)==15:
		return false
	var t:=Vector2(target)*32.0+Vector2(16,16)
	var d:=origin.distance_to(t)
	if d>=MINING_REACH:
		return false
	var steps:=maxi(1,ceili(d/4.0))
	for i in steps:
		var p:=origin+(t-origin)*float(i)/float(steps)
		if floori(p.x/32.0)==target.x and floori(p.y/32.0)==target.y:
			break
		if blocked(mine,p.x,p.y):
			return false
	return true

## Bloco escavável (ou {} se for estrutural/já escavado).
static func block_node(mine: Dictionary,x: int,y: int) -> Dictionary:
	if x<0 or y<0 or x>=WIDTH or y>=HEIGHT:
		return {}
	var s:=int(mine["seed"])
	if zone(s,x,y)=="protected" or layout(s)["rock"][cell_index(x,y)]==0 or change(mine,x,y).get("dug",false):
		return {}
	var cycle:=int(change(mine,x,y).get("cycle",0))
	return {"id":"mine-%d-%d%s" % [s,cell_index(x,y),("-r%d" % cycle) if cycle>0 else ""],"x":x,"y":y,"mineral":material_at(mine,x,y)}

static func nearby_block(mine: Dictionary,origin: Vector2,facing: Vector2) -> Dictionary:
	var tx:=floori(origin.x/32.0)
	var ty:=floori(origin.y/32.0)
	var best: Dictionary={}
	var score:=INF
	for y in range(ty-2,ty+3):
		for x in range(tx-2,tx+3):
			var n:=block_node(mine,x,y)
			if n.is_empty() or not target_visible(mine,origin,Vector2i(x,y)):
				continue
			var dv:=Vector2(x*32+16,y*32+16)-origin
			var d:=dv.length()
			var sc:=d+28.0*(1.0-(dv.x*facing.x+dv.y*facing.y)/maxf(1.0,d))
			if sc<score:
				score=sc
				best=n
	return best

## Minério que sai do veio: quase sempre fragmento; raramente o minério inteiro (metalDrop).
static func metal_drop(metal: String,id: String) -> Dictionary:
	return {(metal+"Ore") if text_hash(id+":whole-ore")<WHOLE_CHANCE[metal] else (metal+"Shard"):1}

static func can_mine(tier: int,metal: String) -> bool:
	return tier>=(0 if metal=="iron" else 1 if metal=="gold" else 2)

# ---------------------------------------------------------------- luz
static func darkness(y: float,lantern: bool) -> Dictionary:
	var near:=240.0 if lantern else 190.0
	if y>=ENTRY.y-80.0:
		return {"alpha":0.0,"radius":near}
	var samples:=[[ENTRY.y-80.0,0.0,near]]
	var rows:=[165,110,65,22]
	var keys:=["surface","middle","deep","extreme"]
	for i in 4:
		var d: Array=DARKNESS[keys[i]]
		samples.append([rows[i]*32.0,d[0],d[2] if lantern else d[1]])
	var alpha: float=samples[-1][1]
	var radius: float=samples[-1][2]
	for i in samples.size()-1:
		var a: Array=samples[i]
		var b: Array=samples[i+1]
		if y<=a[0] and y>=b[0]:
			var t: float=(float(a[0])-y)/(float(a[0])-float(b[0]))
			alpha=a[1]+(b[1]-a[1])*t
			radius=a[2]+(b[2]-a[2])*t
			break
	return {"alpha":alpha,"radius":radius}

## Distância de cada um dos raios (a luz não atravessa a rocha).
static func light_rays(mine: Dictionary,source: Vector2,radius: float,rays:=96) -> PackedFloat32Array:
	var out:=PackedFloat32Array()
	out.resize(rays)
	for i in rays:
		var angle:=float(i)/rays*TAU
		var dir:=Vector2(cos(angle),sin(angle))
		var distance:=radius
		var d:=8.0
		while d<radius:
			var p:=source+dir*d
			if blocked(mine,p.x,p.y):
				distance=minf(radius,d+16.0)
				break
			d+=8.0
		out[i]=distance
	return out

## Lampiões fixos de cada salão (mineFixedLights).
static func fixed_lights(mine: Dictionary) -> Array:
	var s:=int(mine["seed"])
	if _fixed.has(s):
		return _fixed[s]
	var lights: Array=[]
	var rock: PackedByteArray=layout(s)["rock"]
	for r in ROOMS:
		var row: int=r[1]
		var col: int=r[0]-2
		while row>4 and rock[cell_index(col,row)]==0:
			row-=1
		lights.append(Vector2(col*32+16,(row+1)*32+10))
	_fixed[s]=lights
	return lights

# ---------------------------------------------------------------- renovação das galerias
static func _neighbours(i: int) -> Array:
	var x:=i%WIDTH
	var y:=i/WIDTH
	var out: Array=[]
	for d in [[x-1,y],[x+1,y],[x,y-1],[x,y+1]]:
		if d[0]>=0 and d[1]>=0 and d[0]<WIDTH and d[1]<HEIGHT:
			out.append(cell_index(d[0],d[1]))
	return out

static func _removal_keeps_routes(open: PackedByteArray,index: int) -> bool:
	var goals: Array=[]
	for i in _neighbours(index):
		if open[i]==1:
			goals.append(i)
	if goals.size()<=1:
		return true
	var remaining:={}
	for g in goals.slice(1):
		remaining[g]=true
	var seen:={goals[0]:true}
	var queue: Array=[goals[0]]
	var k:=0
	while k<queue.size():
		for i in _neighbours(queue[k]):
			if i!=index and open[i]==1 and not seen.has(i):
				seen[i]=true
				remaining.erase(i)
				if remaining.is_empty():
					return true
				queue.append(i)
		k+=1
	return false

## Rocha volta a crescer nas galerias secundárias escavadas há dias (só ao entrar de novo).
static func renew(mine: Dictionary,day: int,actors: Array) -> int:
	var renewal: Dictionary=mine.get("renewal",{})
	if renewal.has("lastRegeneratedDay") and day-int(renewal["lastRegeneratedDay"])<REGEN_MIN_DAYS:
		return 0
	var s:=int(mine["seed"])
	var eligible: Array=[]
	for key in mine["changes"]:
		var c: Dictionary=mine["changes"][key]
		var i:=int(key)
		var p:=cell_point(i)
		if not c.get("dug",false) or not c.has("dugDay") or day-int(c["dugDay"])<int(REGEN_DAYS[material_at(mine,p.x,p.y)]) or zone(s,p.x,p.y)!="renewable" or int(c.get("cycle",0))>=1000000000:
			continue
		var near:=false
		for a in actors:
			if absf(a.x-(p.x*32+16))<=REGEN_CLEARANCE and absf(a.y-(p.y*32+16))<=REGEN_CLEARANCE:
				near=true
				break
		if not near:
			eligible.append(i)
	var limit:=mini(REGEN_MAX,ceili(eligible.size()*REGEN_FRACTION))
	if limit==0 or int(mine["revision"])>=1000000000:
		return 0
	var salt:=s^int(mine.get("expedition",{}).get("id",0))
	eligible.sort_custom(func(a,b): return mine_hash(salt,a,day)<mine_hash(salt,b,day))
	var open:=PackedByteArray()
	open.resize(WIDTH*HEIGHT)
	for i in open.size():
		var p:=cell_point(i)
		open[i]=0 if rock_at(mine,p.x,p.y) else 1
	var count:=0
	for i in eligible:
		if count>=limit:
			break
		if not _removal_keeps_routes(open,i):
			continue
		var old: Dictionary=mine["changes"][str(i)]
		var p:=cell_point(i)
		var cycle:=int(old.get("cycle",0))+1
		mine["changes"][str(i)]={"cycle":cycle,"renewedDay":day}
		mine["changes"][str(i)]["mineral"]=material_at(mine,p.x,p.y)
		open[i]=0
		count+=1
	if count>0:
		mine["revision"]=int(mine["revision"])+1
	return count

## Nova expedição às galerias (beginMineExpedition).
static func begin_expedition(mine: Dictionary,day: int,actors: Array) -> int:
	var old: Dictionary=mine.get("expedition",{})
	mine["expedition"]={"id":int(old.get("id",0))+1,"inside":true,"enteredDay":day}
	var count:=0
	if not old.is_empty() and not bool(old["inside"]) and old.has("exitedDay") and day>=int(old["exitedDay"]):
		count=renew(mine,day,actors+MISSION_SITES)
	var r: Dictionary=mine.get("renewal",{})
	var nr:={"day":day,"count":count,"sequence":int(r.get("sequence",0))+1}
	if count>0:
		nr["lastRegeneratedDay"]=day
	elif r.has("lastRegeneratedDay"):
		nr["lastRegeneratedDay"]=r["lastRegeneratedDay"]
	mine["renewal"]=nr
	return count

static func finish_expedition(mine: Dictionary,day: int) -> void:
	if mine.has("expedition"):
		mine["expedition"]["inside"]=false
		mine["expedition"]["exitedDay"]=day

# ---------------------------------------------------------------- validação (validUnderground)
static func valid(v: Variant,max_day: int) -> bool:
	if not v is Dictionary:
		return false
	if v.is_empty():
		return true
	for k in v:
		if not k in ["version","seed","changes","revision","geology","expedition","renewal"]:
			return false
	if v.get("version")!=1 or not v.get("seed") is int or v["seed"]<0 or v["seed"]>4294967295 or not v.get("revision") is int or v["revision"]<0 or v["revision"]>1000000000 or not v.get("changes") is Dictionary:
		return false
	if v.has("geology") and v["geology"]!=1:
		return false
	var day_ok:=func(d): return d is int and d>=1 and d<=max_day
	if v.has("expedition"):
		var e=v["expedition"]
		if not e is Dictionary or not e.get("id") is int or e["id"]<1 or e["id"]>1000000000 or not e.get("inside") is bool or not day_ok.call(e.get("enteredDay")):
			return false
		if e.has("exitedDay") and (not day_ok.call(e["exitedDay"]) or e["exitedDay"]<e["enteredDay"]):
			return false
		if not e["inside"] and not e.has("exitedDay"):
			return false
	if v.has("renewal"):
		var r=v["renewal"]
		if not r is Dictionary or not day_ok.call(r.get("day")) or not r.get("count") is int or r["count"]<0 or r["count"]>WIDTH*HEIGHT or not r.get("sequence") is int or r["sequence"]<1 or r["sequence"]>1000000000:
			return false
		if r.has("lastRegeneratedDay") and (not day_ok.call(r["lastRegeneratedDay"]) or r["lastRegeneratedDay"]>r["day"]):
			return false
	var changes: Dictionary=v["changes"]
	if changes.size()>WIDTH*HEIGHT:
		return false
	var rock: PackedByteArray=layout(int(v["seed"]))["rock"]
	for key in changes:
		var c=changes[key]
		if not key is String or not key.is_valid_int() or str(int(key))!=key or not c is Dictionary:
			return false
		for f in c:
			if not f in ["dug","hits","mineral","dugDay","cycle","renewedDay"]:
				return false
		var i:=int(key)
		if i<0 or i>=WIDTH*HEIGHT:
			return false
		var p:=cell_point(i)
		if zone(int(v["seed"]),p.x,p.y)=="protected" or rock[i]==0:
			return false
		if c.has("mineral") and not c["mineral"] in MATERIALS:
			return false
		if c.has("dugDay") and (not day_ok.call(c["dugDay"]) or c.get("dug")!=true):
			return false
		if c.has("cycle") and (not c["cycle"] is int or c["cycle"]<1 or c["cycle"]>1000000000):
			return false
		if c.has("renewedDay") and (not day_ok.call(c["renewedDay"]) or not c.has("cycle") or not c.has("mineral")):
			return false
		if c.has("cycle") and not c.has("renewedDay"):
			return false
		if c.has("dugDay") and c.has("renewedDay") and c["dugDay"]<c["renewedDay"]:
			return false
		if c.get("dug")==true:
			if c.has("hits"):
				return false
		elif c.has("dug"):
			return false
		elif c.has("hits"):
			if not c["hits"] is int or c["hits"]<=0 or c["hits"]>=5:
				return false
		elif not (c.has("cycle") and c.has("renewedDay")):
			return false
	return true
