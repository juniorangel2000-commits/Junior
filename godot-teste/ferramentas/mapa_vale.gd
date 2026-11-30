extends SceneTree
## Mapa do vale inteiro (todos os cenários carregados), em blocos que depois são juntados.
## godot --path godot-teste --rendering-driver opengl3 --resolution 1600x900 --script res://ferramentas/mapa_vale.gd -- <pasta> --sem-save
## Grava <pasta>/bloco-<i>-<j>.png e <pasta>/mapa.json (área de cada bloco e posição dos cenários).
## Com --so-propriedade: só a Propriedade, mais de perto (zoom 0,5), com as páginas do diário à mostra.
const Vale=preload("res://scripts/vale.gd")
var ZOOM:=0.25

func _initialize() -> void:
	_run.call_deferred()

func _frames(n: int) -> void:
	for i in n:
		await process_frame

func _run() -> void:
	var out_dir:="user://mapa-vale"
	var only_farm:="--so-propriedade" in OS.get_cmdline_user_args()
	if only_farm:
		ZOOM=0.5
	for a in OS.get_cmdline_user_args():
		if not a.begins_with("--"):
			out_dir=a
	DirAccess.make_dir_recursive_absolute(out_dir)
	var farm_node:=root.get_node("Fazenda")
	var sim:=root.get_node("MundoSimulacao")
	change_scene_to_file("res://cenas/propriedade.tscn")
	while not bool(farm_node.get("initialized")):
		await process_frame
	var core: Object=sim.get("_core")
	var day:=2
	while bool(core.call("rain_for_day",day)):
		day+=1
	sim.call("restore_clock",day,720.0)
	var player: CharacterBody2D=farm_node.get("player")
	var vale: Node2D=farm_node.get("vale")
	# Carrega tudo e impede que o vale descarregue os cenários distantes.
	vale.set_process(false)
	var bounds:=Rect2(0,0,3072,2304)
	if only_farm:
		var diary: Node2D=farm_node.get("diary")
		for m in diary.get("markers"):
			m.visible=true
	for area in ([] if only_farm else vale.get("available").keys()):
		var r: Rect2=Vale.layout()[area]
		vale.call("_load",area)
		bounds=bounds.merge(r)
	# Sem interface nem jogador.
	for n in [sim,farm_node]:
		for c in n.get_children():
			if c is CanvasLayer and c.layer>=11:
				c.visible=false
	player.get_node("Corpo").visible=false
	var cam: Camera2D=player.get_node("Camera")
	cam.position_smoothing_enabled=false
	cam.limit_left=-100000
	cam.limit_top=-100000
	cam.limit_right=100000
	cam.limit_bottom=100000
	cam.zoom=Vector2.ONE*ZOOM
	player.set_physics_process(false)
	var view: Vector2=root.get_visible_rect().size/ZOOM
	var cols:=int(ceil(bounds.size.x/view.x))
	var rows:=int(ceil(bounds.size.y/view.y))
	var tiles: Array=[]
	for j in rows:
		for i in cols:
			var center:=bounds.position+view*Vector2(i+0.5,j+0.5)
			player.global_position=center
			cam.reset_smoothing()
			await _frames(25)
			await RenderingServer.frame_post_draw
			var name:="bloco-%d-%d.png" % [i,j]
			root.get_viewport().get_texture().get_image().save_png(out_dir.path_join(name))
			tiles.append({"file":name,"x":center.x-view.x*0.5,"y":center.y-view.y*0.5})
			print("BLOCO ",name)
	var areas:={}
	for area in Vale.layout():
		var r: Rect2=Vale.layout()[area]
		areas[area]={"name":Vale.NAMES[area],"x":r.position.x,"y":r.position.y,"w":r.size.x,"h":r.size.y,"loaded":area=="property" or vale.get("loaded").has(area)}
	var f:=FileAccess.open(out_dir.path_join("mapa.json"),FileAccess.WRITE)
	f.store_string(JSON.stringify({"bounds":[bounds.position.x,bounds.position.y,bounds.size.x,bounds.size.y],"view":[view.x,view.y],"zoom":ZOOM,"tiles":tiles,"areas":areas}))
	f.close()
	print("MAPA_VALE_OK")
	quit()
