shader_type spatial;
render_mode cull_disabled;
void fragment() {
	vec2 p = UV * 26.0;
	float ripples = sin(p.x * 1.6 + p.y * 0.8 + TIME * 0.8) * sin(p.y * 2.0 - TIME * 0.6);
	ALBEDO = mix(vec3(0.12,0.33,0.34),vec3(0.37,0.59,0.52),smoothstep(-0.3,0.9,ripples));
	ROUGHNESS = 0.42;
	SPECULAR = 0.3;
}
