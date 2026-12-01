// Composição das sombras sobre o chão (multiplica a cor do que está embaixo).
// - Penumbra que cresce com a distância ao pé: nítida junto ao objeto, macia na ponta.
// - Frestas de luz que se mexem devagar nas sombras das copas.
// - Cor que acompanha o sol (azulada de dia, arroxeada no fim da tarde).
// - Sombra de contato sempre presente sob árvores, construções e pessoas.
shader_type canvas_item;
render_mode blend_mul, unshaded;
uniform float strength = 0.4;
uniform float ao_strength = 0.3;
uniform vec3 tint = vec3(0.32, 0.40, 0.55);
uniform float zoom = 2.0;
uniform vec2 view_origin = vec2(0.0);
uniform vec2 view_size = vec2(1280.0, 720.0);

const vec2 DISCO[12] = vec2[12](
	vec2(-0.326, -0.406), vec2(-0.840, -0.074), vec2(-0.696, 0.457), vec2(-0.203, 0.621),
	vec2(0.962, -0.195), vec2(0.473, -0.480), vec2(0.519, 0.767), vec2(0.185, -0.893),
	vec2(0.507, 0.064), vec2(0.896, 0.412), vec2(-0.322, -0.933), vec2(-0.792, -0.598));
const vec2 ANEL[8] = vec2[8](vec2(1.0, 0.0), vec2(-1.0, 0.0), vec2(0.0, 1.0), vec2(0.0, -1.0),
	vec2(0.707, 0.707), vec2(-0.707, 0.707), vec2(0.707, -0.707), vec2(-0.707, -0.707));

float sorteio(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float ruido(vec2 p) {
	vec2 i = floor(p);
	vec2 f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	return mix(mix(sorteio(i), sorteio(i + vec2(1.0, 0.0)), f.x), mix(sorteio(i + vec2(0.0, 1.0)), sorteio(i + vec2(1.0, 1.0)), f.x), f.y);
}

void fragment() {
	vec2 px = TEXTURE_PIXEL_SIZE;
	vec4 m = texture(TEXTURE, UV);
	// Distância ao pé da sombra mais próxima (média ponderada num anel).
	float sr = min(m.r, 1.0);
	float sg = m.g;
	for (int k = 0; k < 8; k++) {
		vec4 q = texture(TEXTURE, UV + ANEL[k] * 4.0 * zoom * px);
		sr += min(q.r, 1.0);
		sg += q.g;
	}
	float d = sr > 0.001 ? clamp(sg / sr, 0.0, 1.0) : 0.0;
	// Penumbra: ~1 px de mundo no pé, ~7 px na ponta.
	float raio = mix(1.0, 7.0, d) * zoom;
	float sombra = min(m.r, 1.0);
	for (int k = 0; k < 12; k++) {
		sombra += min(texture(TEXTURE, UV + DISCO[k] * raio * px).r, 1.0);
	}
	sombra /= 13.0;
	// Contato: borrado curto.
	float contato = min(m.b, 1.0);
	for (int k = 0; k < 8; k++) {
		contato += min(texture(TEXTURE, UV + ANEL[k] * 2.0 * zoom * px).b, 1.0);
	}
	contato /= 9.0;
	// Frestas de luz nas copas (parte longe do pé), com vento lento.
	vec2 mundo = view_origin + UV * view_size;
	float folhas = ruido(mundo / 18.0 + vec2(TIME * 0.18, TIME * 0.07)) * 0.6 + ruido(mundo / 7.0 - vec2(TIME * 0.11, 0.0)) * 0.4;
	float frestas = smoothstep(0.30, 0.75, d) * (folhas - 0.5) * 0.55;
	float s = clamp(sombra * strength * 1.55 * (1.0 - frestas), 0.0, 1.0);
	float c = contato * ao_strength * (1.0 - s * 0.7);
	float total = clamp(s + c, 0.0, 0.82);
	COLOR = vec4(mix(vec3(1.0), tint, total), 1.0);
}
