shader_type spatial;
render_mode cull_disabled;
#include "common.gdshaderinc"
uniform int kind = 0; // 0 lampe 1 enseigne 2 fenêtre 3 écran 4 balise 5 feu 6 phare 7 toile 8 bassin
uniform sampler2D tex : source_color, filter_linear_mipmap_anisotropic;
varying vec4 vc; varying vec4 ic; varying vec3 wpos; varying vec3 lp;
void vertex(){ vc = COLOR; ic = INSTANCE_CUSTOM; lp = VERTEX * vec3(length(MODEL_MATRIX[0].xyz), 1.0, 1.0); wpos = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; }
void fragment(){
	vec3 a = vc.rgb * 0.5; vec3 e = vec3(0.0); float r = 0.4; float d = length(wpos - CAMERA_POSITION_WORLD); float al = 1.0;
	if (kind == 0) { e = vc.rgb * g_night * 9.0; a = vec3(0.6); r = 0.2; }
	else if (kind == 1) { float id = ic.x; vec2 uv = (vec2(mod(id, 4.0), floor(id / 4.0)) + UV) / vec2(4.0, 12.0); vec4 t = texture(tex, uv); bool neon = mod(id, 3.0) < 0.5; float fl = neon && ic.y > 0.93 ? step(0.3, fract(sin(floor(g_time * 14.0) * 12.9) * 437.5)) : 1.0; a = t.rgb * 0.8; e = t.rgb * t.a * (neon ? 4.2 * mix(0.35, 1.0, g_night) : 1.5 * g_night) * fl; r = 0.35; }
	else if (kind == 2) { e = vc.rgb * g_night * 1.8; a = vec3(0.03); r = 0.08; }
	else if (kind == 3) { e = vc.rgb * 0.8; a = vec3(0.02); r = 0.1; }
	else if (kind == 4) { e = vc.rgb * g_night * 14.0 * step(0.5, fract(g_time * 0.5)); }
	else if (kind == 6) { e = vc.rgb * 24.0 * g_night; }
	else if (kind == 7) { float s = step(0.5, fract(lp.x * 2.2)); a = ic.x > 0.5 ? mix(vc.rgb, vec3(0.85, 0.82, 0.75), s) : vc.rgb; r = 0.9; vec3 n0 = normalize((INV_VIEW_MATRIX * vec4(NORMAL, 0.0)).xyz); e = a * far_lamps(wpos, n0, d); BACKLIGHT = a * 0.5; }
	else if (kind == 8) { a = vec3(0.03, 0.07, 0.08); r = 0.03; vec3 nn = texture(g_water_n, wpos.xz * 0.6 + g_time * 0.05).xzy * 2.0 - 1.0; NORMAL = normalize((VIEW_MATRIX * vec4(normalize(vec3(nn.x * 0.12, 1.0, nn.z * 0.12)), 0.0)).xyz); }
	ALBEDO = a; EMISSION = e; ROUGHNESS = r; IRRADIANCE = rt_irr(FRAGCOORD.xy); RADIANCE = rt_rad(FRAGCOORD.xy, r);
}
