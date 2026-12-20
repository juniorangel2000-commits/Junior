shader_type spatial;
render_mode cull_disabled;

void fragment() {
	vec2 p = UV - vec2(0.5);
	float edge = smoothstep(0.30, 0.51, length(p));
	float wave = sin(p.x * 78.0 + sin(p.y * 14.0) * 2.2 - TIME * 0.82);
	float cross_wave = sin(p.y * 111.0 + p.x * 18.0 + TIME * 0.63);
	float shimmer = smoothstep(1.48, 1.94, wave + cross_wave);
	vec3 deep = vec3(0.045, 0.27, 0.30);
	vec3 shallow = vec3(0.23, 0.52, 0.43);
	ALBEDO = mix(deep, shallow, edge * 0.86) + shimmer * vec3(0.15, 0.20, 0.14);
	ROUGHNESS = 0.77;
	SPECULAR = 0.20;
}
