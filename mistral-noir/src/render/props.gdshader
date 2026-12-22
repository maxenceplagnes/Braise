shader_type spatial;
// Tous les objets du décor : couleur par sommet x teinte d'instance, UV2 = (rugosité, métal)
render_mode cull_back;
#include "common.gdshaderinc"
uniform int kind = 0; // 0 brut 1 teinté 2 volet 3 conteneur 4 tissu 5 écorce 6 rocher
instance uniform float spin : instance_index(12) = 0.0; // jantes
varying vec3 wpos; varying vec3 wn; varying vec4 icol; varying vec4 icus; varying vec3 lp; varying vec3 ln;
void vertex(){
	icol = COLOR; icus = INSTANCE_CUSTOM; lp = VERTEX; ln = NORMAL; vec3 sc = vec3(length(MODEL_MATRIX[0].xyz), length(MODEL_MATRIX[1].xyz), length(MODEL_MATRIX[2].xyz));
	if (spin != 0.0){ float cs = cos(spin), sn = sin(spin); mat3 rx = mat3(vec3(1.0, 0.0, 0.0), vec3(0.0, cs, sn), vec3(0.0, -sn, cs)); VERTEX = rx * VERTEX; NORMAL = rx * NORMAL; }
	if (kind == 2){ float sg = sign(VERTEX.x); float a = (icus.x > 0.5 ? 1.35 : 0.06 + icus.y * 0.22); vec2 q = vec2(abs(VERTEX.x) - 0.51, VERTEX.z / sc.x); float c = cos(a), s = sin(a); if (icus.x > 0.5){ a = 2.9; c = cos(a); s = sin(a);} VERTEX.x = sg * (0.51 + q.x * c - q.y * s); VERTEX.z = (q.x * s + q.y * c) * sc.x + (icus.x > 0.5 ? 0.02 : 0.0); }
	wpos = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; wn = normalize(mat3(MODEL_MATRIX) * (NORMAL / sc)); lp *= sc;
	if (kind == 4){ VERTEX.z += sin(g_time * 2.3 + wpos.x * 3.0) * 0.05 * UV.y; }
}
void fragment(){
	vec3 N = normalize(wn); if (!FRONT_FACING) N = -N; vec3 V = wpos - CAMERA_POSITION_WORLD; float dist = length(V); vec3 alb = icol.rgb; float rough = UV2.x, metal = UV2.y; vec3 n = N; float ao = 1.0;
	float ns = texture(g_noise, (wpos.xz + wpos.y) * 0.21).g;
	if (kind == 2){ float y = lp.y; float sl = fract(y / 0.075); bool pan = abs(ln.z) > 0.5; float lx = abs(lp.x) ; if (pan){ n = normalize(N + vec3(0.0, (sl - 0.5) * 1.3, 0.0)); alb *= 0.45 + 0.6 * smoothstep(0.0, 0.35, sl); ao = 0.55 + 0.45 * sl; } alb *= 0.75 + 0.4 * ns; rough = 0.62; }
	else if (kind == 3){ float c = abs(ln.z) > 0.5 ? lp.x : lp.z; if (abs(ln.y) < 0.5){ float ph = fract(c / 0.28); float tr = smoothstep(0.0, 0.2, ph) - smoothstep(0.5, 0.7, ph); vec3 T = normalize(cross(vec3(0.0, 1.0, 0.0), N)); n = normalize(N + T * ((ph < 0.2 ? -0.8 : 0.0) + (ph > 0.5 && ph < 0.7 ? 0.8 : 0.0))); ao = 0.6 + 0.4 * tr; } vec4 r = texture(g_mat_a, vec3((wpos.xz + wpos.yy) * 0.35 + icus.xy, 10.0)); float rust = smoothstep(0.55, 0.30, r.g); alb = mix(alb * (0.75 + 0.4 * ns), vec3(0.20, 0.10, 0.055), rust * 0.85); rough = mix(0.5, 0.9, rust); metal = 0.2; }
	else if (kind == 5){ vec2 q = vec2(UV.x * 1.0, UV.y * 0.7); vec4 a = texture(g_mat_a, vec3(q, 11.0)); alb *= a.rgb * 1.7; vec3 tn = nrm_unpack(texture(g_mat_n, vec3(q, 11.0)), 1.0); n = normalize(N + cross(vec3(0.0, 1.0, 0.0), N) * tn.x + vec3(0.0, tn.y, 0.0)); rough = 0.93; }
	else if (kind == 6){ vec3 w = abs(N); vec2 q = w.y > max(w.x, w.z) ? wpos.xz : (w.x > w.z ? wpos.zy : wpos.xy); vec4 a = texture(g_mat_a, vec3(q * 0.3, 7.0)); alb *= a.rgb * 1.5; if (wpos.y < -1.4) { alb *= vec3(0.35, 0.40, 0.33); rough = 0.35; } }
	else { alb *= 0.82 + 0.30 * ns; rough = clamp(rough + (ns - 0.5) * 0.18, 0.03, 1.0); }
	wet_apply(alb, rough, n, N, wpos, 0.5, metal > 0.4 ? 0.1 : 0.6);
	ALBEDO = alb; ROUGHNESS = rough; METALLIC = metal; SPECULAR = 0.45; AO = ao; EMISSION = alb * far_lamps(wpos, N, dist) * (1.0 - metal * 0.7); NORMAL = normalize((VIEW_MATRIX * vec4(n, 0.0)).xyz);
	IRRADIANCE = rt_irr(FRAGCOORD.xy); RADIANCE = rt_rad(FRAGCOORD.xy, rough);
}
