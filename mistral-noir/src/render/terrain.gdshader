shader_type spatial;
#include "common.gdshaderinc"
varying vec3 wpos; varying vec3 wn;
void vertex(){ wpos = VERTEX; wn = NORMAL; }
vec4 tri(sampler2DArray s, vec3 p, vec3 w, float l, float k){ return texture(s, vec3(p.zy * k, l)) * w.x + texture(s, vec3(p.xz * k, l)) * w.y + texture(s, vec3(p.xy * k, l)) * w.z; }
void fragment(){
	vec3 N = normalize(wn); vec3 V = wpos - CAMERA_POSITION_WORLD; float dist = length(V); vec3 w = pow(abs(N), vec3(5.0)); w /= w.x + w.y + w.z;
	float n0 = texture(g_noise, wpos.xz * 0.0031).r, n1 = texture(g_noise, wpos.xz * 0.027).g; float k = mix(0.16, 0.045, smoothstep(60.0, 260.0, dist));
	vec3 rock = tri(g_mat_a, wpos, w, 7.0, k).rgb; rock *= mix(vec3(0.86, 0.80, 0.70), vec3(1.16, 1.12, 1.04), n0); float str = texture(g_noise, vec2(wpos.y * 0.035 + n1 * 0.25, n0)).g; rock *= 0.80 + 0.36 * str;
	vec3 scrub = texture(g_mat_a, vec3(wpos.xz * 0.21, 8.0)).rgb * (0.7 + 0.7 * n1); float slope = smoothstep(0.93, 0.76, N.y + (n1 - 0.5) * 0.22); vec3 veg = mix(vec3(0.085, 0.105, 0.045), vec3(0.16, 0.16, 0.075), n1); scrub = mix(scrub, veg, smoothstep(80.0, 350.0, dist) * 0.7);
	vec3 alb = mix(scrub, rock, slope); float rough = 0.93; vec3 rn = normalize(vec3(0.0)); vec4 mt = tri(g_mat_n, wpos, w, 7.0, k); vec3 tn = nrm_unpack(mt, 1.0); vec3 n = normalize(N + vec3(tn.x, 0.0, -tn.y) * 0.8 * mix(0.4, 1.0, slope));
	float shore = smoothstep(2.0, -1.0, wpos.y + n1 * 1.5); alb = mix(alb, texture(g_mat_a, vec3(wpos.xz * 0.3, 9.0)).rgb * 0.9, shore * (1.0 - slope)); float wl = smoothstep(-1.3, -2.0, wpos.y); alb = mix(alb, alb * vec3(0.36, 0.38, 0.34), wl); rough = mix(rough, 0.3, wl * 0.8);
	wet_apply(alb, rough, n, N, wpos, mt.a, 1.0);
	ALBEDO = alb; ROUGHNESS = rough; SPECULAR = 0.3; AO = mix(0.75, 1.0, mt.z); NORMAL = normalize((VIEW_MATRIX * vec4(n, 0.0)).xyz); EMISSION = alb * far_lamps(wpos, N, dist);
	IRRADIANCE = rt_irr(FRAGCOORD.xy); RADIANCE = rt_rad(FRAGCOORD.xy, rough);
}
