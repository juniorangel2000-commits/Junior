// Máscara das sombras (desenhada num SubViewport, uma vez para todas as silhuetas).
// R = cobertura da silhueta projetada; G = R × distância ao pé (0 no pé, 1 na ponta);
// B = sombra de contato (elipse macia sob cada objeto). Mistura aditiva: a composição
// limita R e B a 1, então duas sombras cruzadas não ficam mais escuras que uma só.
// A cor do vértice traz os parâmetros: r = linha do pé na textura (0–1); g > 0,5 = contato.
shader_type canvas_item;
render_mode blend_add, unshaded;
varying vec4 parametros;
void vertex() {
	parametros = COLOR;
}
void fragment() {
	if (parametros.g > 0.5) {
		float d = length((UV - 0.5) * 2.0);
		float a = (1.0 - smoothstep(0.05, 1.0, d)) * parametros.a;
		COLOR = vec4(0.0, 0.0, a, 1.0);
	} else {
		float a = smoothstep(0.20, 0.78, texture(TEXTURE, UV).a);
		float pe = max(parametros.r, 0.01);
		float dist = clamp((pe - UV.y) / pe, 0.0, 1.0);
		COLOR = vec4(a, dist * a, 0.0, 1.0);
	}
}
