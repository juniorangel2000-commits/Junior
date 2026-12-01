extends Node2D
## Sombras do sol: projeção ortográfica da silhueta real de cada sprite (não altera as artes).
## Todas as silhuetas e as sombras de contato são desenhadas numa máscara só (SubViewport,
## shaders/sombra_mascara.gdshader) e depois aplicadas de uma vez sobre o chão
## (shaders/sombra_composicao.gdshader): sombras cruzadas não escurecem em dobro, a borda fica
## mais macia longe do pé, as copas têm frestas de luz e a cor acompanha a hora do dia.
const MASK_SHADER = preload("res://shaders/sombra_mascara.gdshader")
const COMPOSE_SHADER = preload("res://shaders/sombra_composicao.gdshader")
const TINT_DAY := Vector3(0.30, 0.39, 0.55)
const TINT_LOW_SUN := Vector3(0.44, 0.32, 0.52)
var _viewport: SubViewport
var _mask_camera: Camera2D
var _drawer: MaskDrawer
var _white: Texture2D
var _casters: Array[Dictionary] = []
var _foot_cache: Dictionary = {}
var _player: AnimatedSprite2D
var _offset := Vector2(0.55,0.25)
var _opacity := 0.0
var _material: ShaderMaterial
var _enabled := true
var _timer := 0.0

func build(scene: Node2D) -> void:
	texture_filter = CanvasItem.TEXTURE_FILTER_LINEAR
	_material = ShaderMaterial.new()
	_material.shader = COMPOSE_SHADER
	material = _material
	var img := Image.create(8,8,false,Image.FORMAT_RGBA8)
	img.fill(Color.WHITE)
	_white = ImageTexture.create_from_image(img)
	_viewport = SubViewport.new()
	_viewport.transparent_bg = true
	_viewport.disable_3d = true
	_viewport.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	_viewport.canvas_item_default_texture_filter = Viewport.DEFAULT_CANVAS_ITEM_TEXTURE_FILTER_LINEAR
	add_child(_viewport)
	_mask_camera = Camera2D.new()
	_mask_camera.position_smoothing_enabled = false
	_viewport.add_child(_mask_camera)
	_drawer = MaskDrawer.new()
	_drawer.owner_shadows = self
	var mask_material := ShaderMaterial.new()
	mask_material.shader = MASK_SHADER
	_drawer.material = mask_material
	_viewport.add_child(_drawer)
	for layer_name in ["Objetos","Decoracao do chao","Acima"]:
		var layer := scene.get_node_or_null(layer_name)
		if layer == null:
			continue
		for node in layer.get_children():
			if not node is Sprite2D:
				continue
			var sprite := node as Sprite2D
			if sprite.texture == null:
				continue
			var art := sprite.texture.resource_path.get_file()
			var tall := art.begins_with("asset-tree-") or art.begins_with("asset-pine-") or art.begins_with("orchard-") or art == "ipe-yellow.png"
			var solid := art.begins_with("lake-rock-") or art.begins_with("detailed-ore-") or art == "asset-house.png" or art == "property-well-idle.png" or art.begins_with("pet-shelter-") or art.begins_with("fence-new-") or art.begins_with("gate-") or art.begins_with("forest-detail-stump") or art.begins_with("forest-detail-log")
			if not tall and not solid:
				continue
			var texture := sprite.texture
			var rect := sprite.get_rect()
			var foot := _foot(texture)
			_casters.append({"sprite":sprite,"texture":texture,"rect":rect,"foot":foot,"height_factor":1.0 if tall else 0.85})
	_player = scene.get_node_or_null("Objetos/Jogador/Corpo") as AnimatedSprite2D
	_set_uniforms()
	queue_redraw()

## Mede a última linha significativa de alpha uma única vez por textura.
## Assim a projeção sai da base desenhada, não da margem transparente.
func _foot(texture: Texture2D) -> float:
	var key := texture.get_instance_id()
	if _foot_cache.has(key):
		return float(_foot_cache[key])
	var foot := 1.0
	var image := texture.get_image()
	if image != null and not image.is_empty():
		if image.is_compressed():
			image.decompress()
		if not image.is_compressed():
			var width := image.get_width()
			var height := image.get_height()
			for y in range(height-1,-1,-1):
				var count := 0
				for x in width:
					if image.get_pixel(x,y).a >= 0.58:
						count += 1
						if count >= 2:
							break
				if count >= 2:
					foot = float(y+1)/float(height)
					break
	_foot_cache[key] = foot
	return foot

func caster_count() -> int:
	return _casters.size()

func update_sun(offset: Vector2, opacity: float) -> void:
	_offset = offset
	_opacity = opacity
	_set_uniforms()
	queue_redraw()

func _set_uniforms() -> void:
	if _material != null:
		_material.set_shader_parameter("strength",_opacity)
		# Sol baixo (sombra longa) puxa o tom para o roxo do fim de tarde.
		var low := smoothstep(0.75,1.6,_offset.length())
		_material.set_shader_parameter("tint",TINT_DAY.lerp(TINT_LOW_SUN,low))
		# Contato um pouco mais forte com sol alto; à noite continua, mais leve.
		_material.set_shader_parameter("ao_strength",0.22+0.14*clampf(_opacity/0.4,0.0,1.0))

func toggle_shadows() -> void:
	_enabled = not _enabled
	visible = _enabled
	queue_redraw()

## Área da tela no mundo (a máscara cobre só o que a câmera vê).
func _view() -> Rect2:
	var camera := get_viewport().get_camera_2d()
	if camera == null:
		return Rect2(0,0,1280,720)
	var extent := get_viewport_rect().size / camera.zoom
	return Rect2(camera.get_screen_center_position()-extent*0.5,extent)

func _process(delta: float) -> void:
	if not is_instance_valid(_viewport):
		return
	# A máscara acompanha a câmera a cada quadro (sem atraso ao andar).
	var camera := get_viewport().get_camera_2d()
	var size := Vector2i(get_viewport_rect().size)
	if _viewport.size != size:
		_viewport.size = size
	if camera != null:
		_mask_camera.zoom = camera.zoom
		_mask_camera.global_position = camera.get_screen_center_position()
		if not _mask_camera.is_current():
			_mask_camera.make_current()
		_material.set_shader_parameter("zoom",camera.zoom.x)
	var view := _view()
	_material.set_shader_parameter("view_origin",view.position)
	_material.set_shader_parameter("view_size",view.size)
	_drawer.queue_redraw()
	queue_redraw()

func _project(target: CanvasItem, texture: Texture2D, rect: Rect2, foot: float, anchor: Vector2, scale_value: Vector2, flipped: bool, height_factor: float) -> void:
	# O eixo X preserva a largura. O eixo Y deita a silhueta no chão,
	# apontando para o lado oposto ao sol. O pé não se desloca.
	var direction := _offset * height_factor
	var basis_x := Vector2(scale_value.x * (-1.0 if flipped else 1.0),0.0)
	var basis_y := -direction * scale_value.y
	var origin := rect.position.x
	if flipped:
		origin = -rect.end.x
	var local_rect := Rect2(Vector2(origin,-rect.size.y*foot),rect.size)
	target.draw_set_transform_matrix(Transform2D(basis_x,basis_y,anchor))
	# A cor leva a linha do pé para o shader da máscara (distância ao pé = penumbra).
	target.draw_texture_rect(texture,local_rect,false,Color(foot,0.0,0.0,1.0))

## Sombra de contato: elipse macia no pé (largura em px do mundo).
func _contact(target: CanvasItem, foot_point: Vector2, width: float, strength: float) -> void:
	target.draw_set_transform_matrix(Transform2D.IDENTITY)
	var h := maxf(4.0,width*0.32)
	target.draw_texture_rect(_white,Rect2(foot_point-Vector2(width*0.5,h*0.62),Vector2(width,h)),false,Color(0.0,1.0,0.0,strength))

## Composição: a máscara (SubViewport) esticada sobre a área que a câmera vê.
func _draw() -> void:
	if not _enabled or not is_instance_valid(_viewport):
		return
	var view := _view()
	draw_texture_rect(_viewport.get_texture(),Rect2(to_local(view.position),view.size),false)

## Desenha a máscara (chamado pelo MaskDrawer, dentro do SubViewport).
func draw_mask(target: CanvasItem) -> void:
	if not _enabled:
		return
	var view := _view().grow(520)
	var projecting := _opacity > 0.002
	for data in _casters:
		# Objetos de cenários do vale já descarregados: pula antes de usar como Sprite2D.
		if not is_instance_valid(data["sprite"]):
			continue
		var sprite: Sprite2D = data["sprite"]
		if not sprite.is_visible_in_tree():
			continue
		var point := sprite.global_position
		if not view.has_point(point):
			continue
		if data["texture"] != sprite.texture:
			data["texture"]=sprite.texture
			data["rect"]=sprite.get_rect()
			data["foot"]=_foot(sprite.texture)
			data["height_factor"]=0.55
		var rect: Rect2 = data["rect"]
		var foot: float = data["foot"]
		var sprite_scale := sprite.global_scale.abs()
		var anchor := point + Vector2(0.0,(rect.position.y+rect.size.y*foot)*sprite_scale.y)
		if projecting:
			_project(target,data["texture"],rect,foot,anchor,sprite_scale,sprite.flip_h,data["height_factor"])
		# Árvores: só o tronco encosta no chão; construções e pedras: quase a largura toda.
		var tall: bool = data["height_factor"] >= 0.99
		_contact(target,anchor,rect.size.x*sprite_scale.x*(0.30 if tall else 0.62),0.9 if tall else 0.75)
	if is_instance_valid(_player) and _player.sprite_frames != null:
		var tex := _player.sprite_frames.get_frame_texture(_player.animation,_player.frame)
		if tex != null:
			var size := tex.get_size()
			var rect := Rect2(_player.offset-size*0.5 if _player.centered else _player.offset,size)
			var foot := _foot(tex)
			var sprite_scale := _player.global_scale.abs()
			var anchor := _player.global_position + Vector2(0.0,(rect.position.y+size.y*foot)*sprite_scale.y)
			if projecting:
				_project(target,tex,rect,foot,anchor,sprite_scale,_player.flip_h,0.9)
			_contact(target,anchor,22.0,1.0)
	target.draw_set_transform_matrix(Transform2D.IDENTITY)

func register_sprite(sprite: Sprite2D) -> void:
	if sprite.texture==null:
		return
	# Cenários do vale entram e saem: descarta as sombras de objetos já liberados.
	_casters=_casters.filter(func(d): return is_instance_valid(d["sprite"]))
	queue_redraw()
	_casters.append({"sprite":sprite,"texture":sprite.texture,"rect":sprite.get_rect(),"foot":_foot(sprite.texture),"height_factor":0.75})
	queue_redraw()

## Nó que desenha a máscara dentro do SubViewport (coordenadas do mundo).
class MaskDrawer extends Node2D:
	var owner_shadows: Node
	func _draw() -> void:
		if is_instance_valid(owner_shadows):
			owner_shadows.draw_mask(self)
