shader_type spatial;
render_mode cull_disabled;
uniform sampler2D water_pixels : source_color, filter_nearest_mipmap, repeat_enable;
void fragment() {
	vec2 p = UV * vec2(3.0, 2.0);
	vec2 drift = vec2(TIME * 0.018, TIME * 0.008);
	vec3 tex = texture(water_pixels, p + drift).rgb;
	float ripple = sin(p.x * 28.0 + p.y * 17.0 - TIME * 1.35);
	float edge = smoothstep(0.77, 1.0, length((UV - 0.5) * 2.0));
	ALBEDO = mix(tex * vec3(0.76, 0.91, 0.88), tex * vec3(1.12, 1.13, 0.92), edge) + max(ripple - 0.88, 0.0) * 0.07;
	ROUGHNESS = 0.78;
	SPECULAR = 0.12;
}
