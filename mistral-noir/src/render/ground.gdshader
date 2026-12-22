shader_type spatial;
#include "common.gdshaderinc"
varying vec3 wpos; varying vec3 wn; varying flat vec4 cus; varying flat float stf; varying flat vec2 dims;
void vertex(){ wpos = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; wn = normalize(mat3(MODEL_MATRIX) * NORMAL); cus = CUSTOM0; stf = COLOR.a; dims = UV2; }
float line(float x, float c, float hw, float fw){ return smoothstep(hw + fw, hw - fw * 0.3, abs(x - c)); }
void fragment(){
	int st = int(stf * 16.0 + 0.5); vec3 N = normalize(wn); vec3 V = wpos - CAMERA_POSITION_WORLD; float dist = length(V); float u = UV.x, v = UV.y;
	float layer = 0.0, tsc = 0.36; vec2 muv = wpos.xz; vec3 T = vec3(1.0, 0.0, 0.0), B = vec3(0.0, 0.0, 1.0);
	if (st == 2 || st == 6){ layer = 1.0; tsc = 0.40; } else if (st == 3){ layer = 4.0; } else if (st == 4) { layer = 4.0; tsc = 0.2; } else if (st == 5){ layer = 3.0; tsc = 0.25; }
	if (abs(N.y) < 0.5){ T = normalize(cross(vec3(0.0, 1.0, 0.0), N)); B = vec3(0.0, -1.0, 0.0); muv = vec2(dot(wpos, T), -wpos.y); }
	muv *= tsc; vec4 a = texture(g_mat_a, vec3(muv, layer)); vec4 m = texture(g_mat_n, vec3(muv, layer)); vec4 a2 = texture(g_mat_a, vec3(muv.yx * 0.37 + 0.31, layer)); vec3 alb = mix(a.rgb, a2.rgb, 0.35); float rough = a.a; float ao = m.z; float spec = 0.45;
	vec3 tn = nrm_unpack(m, 1.0); vec3 n = normalize(T * tn.x - B * tn.y + N * tn.z); float ns = texture(g_noise, wpos.xz * 0.013).r; float n2 = texture(g_noise, wpos.xz * 0.09).g; float height = m.a;
	alb *= 0.80 + 0.42 * ns;
	if (st == 0 || st == 1){
		float fw = clamp(fwidth(u) + fwidth(v), 0.004, 0.25); float hw = dims.x * 0.5; float L = dims.y; float paint = 0.0; int lanes = int(cus.x + 0.5); int cw = int(cus.y + 0.5); bool mount = cus.w > 0.5;
		alb *= vec3(1.12, 1.10, 1.06);
		// rapiéçages et fissures
		vec2 pc = floor(wpos.xz / vec2(5.3, 7.7)); vec2 pf = fract(wpos.xz / vec2(5.3, 7.7)); vec2 pr = h22(pc); if (pr.x < 0.16 && pf.x > 0.2 && pf.x < 0.75 && pf.y > 0.15 && pf.y < 0.2 + pr.y * 0.7){ alb *= 0.62; rough *= 0.92; }
		float ck = abs(texture(g_noise, wpos.xz * 0.045).g - 0.5); float ck2 = texture(g_noise, wpos.xz * 0.02 + 0.5).b; float crack = smoothstep(0.006, 0.0, ck) * smoothstep(0.55, 0.75, ck2) * smoothstep(60.0, 20.0, dist); alb *= 1.0 - 0.7 * crack; 
		if (st == 0){
			float lw = lanes == 4 ? hw * 0.5 : (dims.x >= 12.0 ? (hw - 2.25) : hw); float au = abs(u); float lc = lanes == 4 ? mod(au, lw) - lw * 0.5 : au - lw * 0.5; float trk = smoothstep(0.55, 0.0, abs(abs(lc) - 0.78)); if (mount) trk *= step(au, hw - 0.3); alb *= 1.0 + 0.13 * trk * n2 * 2.0; rough -= 0.10 * trk; alb *= 1.0 - 0.22 * smoothstep(0.5, 0.0, abs(lc)) * n2;
			float s0 = (cw & 1) != 0 ? 7.0 : 0.5, s1 = (cw & 2) != 0 ? 7.0 : 0.5; float mid = step(s0, v) * step(v, L - s1);
			if (lanes == 4) paint = max(max(line(au, 0.14, 0.06, fw), line(au, lw, 0.06, fw) * step(fract(v / 6.0), 0.5)) * mid, line(au, hw - 0.35, 0.05, fw) * mid);
			else { paint = line(u, 0.0, 0.055, fw) * (mount ? step(0.0, sin(v * 0.05) + 0.4) + step(fract(v / 4.33), 0.70) : step(fract(v / 4.33), 0.69)) * mid; if (mount) paint = max(paint, line(au, hw - 0.3, 0.06, fw)); else if (dims.x >= 12.0) paint = max(paint, line(au, hw - 2.2, 0.05, fw) * step(fract(v / 1.1), 0.5) * mid); }
			for (int e = 0; e < 2; e++){ float d = e == 0 ? v : L - v; if ((cw & (e + 1)) != 0){ float zb = step(1.4, d) * step(d, 4.6) * smoothstep(0.25 + fw, 0.25 - fw * 0.3, abs(fract(u) - 0.5)) * step(au, hw - 0.5); paint = max(paint, zb); float side = e == 0 ? -u : u; paint = max(paint, line(d, 5.6, 0.22, fw) * step(0.2, side) * step(au, hw - 0.4)); } }
			float gut = smoothstep(hw - 0.5, hw, au); if (!mount) alb = mix(alb, alb * vec3(0.55, 0.52, 0.48), gut);
			vec2 mh = vec2(u - (cus.z > 0.5 ? 1.7 : -1.7), mod(v + cus.z * 37.0, 41.0) - 20.0); float mr = length(mh); if (mr < 0.36 && !mount){ vec2 g = abs(fract(mh * 9.0) - 0.5); alb = vec3(0.10, 0.095, 0.09) * (max(g.x, g.y) > 0.34 ? 0.6 : 1.25); rough = 0.42; if (mr > 0.33) alb *= 0.4; }
		}
		float wear = smoothstep(0.30, 0.62, n2 * 0.6 + ns * 0.25 + height * 0.25); paint *= 0.62 + 0.38 * wear; alb = mix(alb, vec3(0.62, 0.61, 0.57) * (0.75 + 0.3 * n2), paint * 0.92); rough = mix(rough, 0.55, paint);
	}
	if (st == 2 || st == 6){ // trottoir : taches, chewing-gums
		float gm = h21(floor(wpos.xz * 6.0)); vec2 gf = fract(wpos.xz * 6.0) - 0.5; alb *= 1.0 - 0.45 * step(0.985, gm) * smoothstep(0.22, 0.12, length(gf)); alb *= 0.86 + 0.25 * n2; if (st == 6) alb = alb * vec3(1.16, 1.08, 0.96); }
	if (st == 3) alb = alb * 0.98 + 0.02;
	if (st == 4){ vec2 j = abs(fract(wpos.xz / 6.0) - 0.5); alb *= max(j.x, j.y) > 0.495 ? 0.5 : 1.0; alb *= 0.65 + 0.5 * n2; }
	if (st == 5) alb = mix(alb * vec3(0.32, 0.36, 0.28), alb * vec3(0.85, 0.80, 0.70), smoothstep(-1.9, -0.6, wpos.y + ns * 0.5));
	wet_apply(alb, rough, n, N, wpos, height, st < 2 ? 0.75 : 0.9);
	ALBEDO = alb; ROUGHNESS = rough; SPECULAR = spec; AO = ao; AO_LIGHT_AFFECT = 0.2; EMISSION = alb * far_lamps(wpos, N, dist); NORMAL = normalize((VIEW_MATRIX * vec4(n, 0.0)).xyz);
	IRRADIANCE = rt_irr(FRAGCOORD.xy); RADIANCE = rt_rad(FRAGCOORD.xy, rough);
}
