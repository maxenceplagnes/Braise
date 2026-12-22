shader_type spatial;
render_mode cull_back;
#include "common.gdshaderinc"
#include "facade_common.gdshaderinc"
global uniform sampler2D g_rooms : source_color, filter_linear_mipmap, repeat_disable;
varying vec3 wpos; varying vec3 wn; varying flat vec4 cus; varying flat vec4 tint; varying flat vec2 dims;
void vertex(){ wpos = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; wn = normalize(mat3(MODEL_MATRIX) * NORMAL); cus = CUSTOM0; tint = COLOR; dims = UV2; }
// intérieur pré-rendu : atlas 4x4, caméra à 0.8 largeur de la vitre
vec3 room(vec2 p, vec3 rd, float tile, float flip){
	vec3 o = vec3(p, 0.0); vec3 d = vec3(rd.x, rd.y, max(rd.z, 1e-3)); const float DP = 1.15;
	vec3 t3 = vec3(d.x > 0.0 ? (1.0 - o.x) / d.x : -o.x / min(d.x, -1e-4), d.y > 0.0 ? (1.0 - o.y) / d.y : -o.y / min(d.y, -1e-4), DP / d.z);
	float t = min(t3.x, min(t3.y, t3.z)); vec3 h = o + d * t; float s = 0.8 / (0.8 + h.z); vec2 uv = 0.5 + (h.xy - 0.5) * s; if (flip > 0.5) uv.x = 1.0 - uv.x;
	uv = clamp(uv, 0.012, 0.988); vec2 tl = vec2(mod(tile, 4.0), floor(tile / 4.0)); return textureLod(g_rooms, (tl + vec2(uv.x, 1.0 - uv.y)) * 0.25, 1.0).rgb;
}
void fragment(){
	int st = int(tint.a * 16.0 + 0.5); vec3 N = normalize(wn); vec3 T = normalize(cross(vec3(0.0, 1.0, 0.0), N)); vec3 B = vec3(0.0, 1.0, 0.0);
	if (abs(N.y) > 0.5){ T = vec3(1.0, 0.0, 0.0); B = normalize(cross(N, T)); if (st == 14){ T = normalize(cross(vec3(0.0, 1.0, 0.0), N)); B = cross(N, T); } }
	vec3 V = wpos - CAMERA_POSITION_WORLD; float dist = length(V); V /= dist;
	float u = UV.x, v = UV.y; vec3 alb = tint.rgb; float rough = 0.9, spec = 0.35, ao = 1.0, metal = 0.0; vec3 emi = vec3(0.0); vec3 n = N; float seed = cus.x;
	float layer = 2.0, tsc = 0.33, nstr = 1.0; bool glass = false; bool wallm = true;
	if (st == 0) layer = 3.0; else if (st == 1 || st == 3) layer = 4.0; else if (st == 4) layer = 10.0; else if (st == 13){ layer = 9.0; } else if (st == 14){ layer = 6.0; tsc = 0.42; } else if (st == 15) layer = 2.0;
	vec2 muv = vec2(u, -v) * tsc + vec2(seed * 7.1, seed * 3.7);
	if (st < 13 && abs(N.y) < 0.5){
		float fh, gh, ww, wh, sill; style_dims(st, fh, gh, ww, wh, sill); float nb = cus.y; int flags = int(cus.z + 0.5); float floors = cus.w; float bw = dims.x / nb;
		vec3 rd = vec3(dot(V, T), V.y, -dot(V, N)); rd.z = max(rd.z, 0.02); float bay = floor(u / bw); float fx = u - (bay + 0.5) * bw; float f = v < gh ? 0.0 : floor((v - gh) / fh) + 1.0; float fy = v < gh ? v : v - gh - (f - 1.0) * fh;
		float H = v < gh ? gh : fh; float wx = ww * 0.5, y0 = sill, y1 = sill + wh; bool win = (flags & 1) != 0 && f >= 1.0 && f < floors; float rec = st == 2 ? 0.05 : 0.24; bool shop = false; bool door = false;
		if (f < 0.5){
			if ((flags & 2) != 0){ float sb = dims.x / max(1.0, floor(dims.x / 2.7)); bay = floor(u / sb); fx = u - (bay + 0.5) * sb; bw = sb; wx = sb * 0.5 - 0.09; y0 = 0.42; y1 = 3.0; win = v < 3.2; shop = true; rec = 0.16; }
			else if (st == 2 || st == 3){ wx = bw * 0.5 - 0.05; y0 = 0.1; y1 = gh - 0.7; win = true; rec = 0.12; }
			else if (st == 4){ wx = 2.2; y0 = 0.0; y1 = 4.6; door = mod(bay, 3.0) < 0.5; win = door; rec = 0.18; }
			else { door = (flags & 4) != 0 && abs(bay - floor(nb * 0.5)) < 0.5; wx = door ? 0.62 : 0.5; y0 = door ? 0.0 : 1.2; y1 = door ? 2.75 : 2.6; win = (flags & 1) != 0; rec = 0.28; }
		}
		// usure du mur
		float grime = texture(g_noise, vec2(u * 0.11 + seed * 9.0, v * 0.025)).g; float streak = texture(g_noise, vec2(u * 0.6 + seed, v * 0.02)).r;
		alb *= mix(1.0, 0.72 + 0.40 * grime, 0.7); alb = mix(alb, alb * vec3(0.52, 0.49, 0.45), smoothstep(0.55, 0.85, streak) * 0.55 * smoothstep(0.0, 6.0, dims.y - v + 2.0)); alb = mix(alb * vec3(0.50, 0.47, 0.43), alb, smoothstep(0.0, 1.3 + grime, v));
		if (st == 5 && f < 0.5) alb *= 0.86;
		if (st == 1){ float jt = smoothstep(0.03, 0.0, abs(fy)) + smoothstep(0.02, 0.0, abs(abs(fx) - bw * 0.5)); alb *= 1.0 - 0.35 * min(jt, 1.0); }
		if (st == 2){ // mur-rideau : allèges vitrées sombres
			alb = tint.rgb * 0.5; rough = 0.12; spec = 0.6; wallm = false; }
		if (st == 4 && f < 0.5 && !win){ float cr = sin(u * 22.0); n = normalize(N + T * cos(u * 22.0) * 0.45); alb *= 0.88 + 0.12 * cr; metal = 0.25; rough = 0.55; nstr = 0.4; }
		if (win && abs(fx) < wx && fy > y0 && fy < y1){
			// embrasure : intersection exacte du rayon avec les tableaux
			vec2 p = vec2(fx, fy); float td = rec / rd.z; vec2 q = p + rd.xy * td; float tx = rd.x > 0.0 ? (wx - p.x) / rd.x : (-wx - p.x) / min(rd.x, -1e-4); float ty = rd.y > 0.0 ? (y1 - p.y) / rd.y : (y0 - p.y) / min(rd.y, -1e-4);
			if (min(tx, ty) < td && dist < 140.0){ // tableau
				float k = min(tx, ty); ao = mix(0.95, 0.45, clamp(k * rd.z / rec, 0.0, 1.0)); vec3 rn = tx < ty ? T * -sign(rd.x) : B * -sign(rd.y); n = normalize(rn + N * 0.35); alb = mix(tint.rgb, vec3(0.8), 0.2) * 0.85; if (shop) alb = vec3(0.05, 0.05, 0.055); rough = 0.8;
			} else {
				if (dist > 140.0) q = p; vec2 e = vec2(wx - abs(q.x), min(q.y - y0, y1 - q.y)); float rr = fhash(vec3(bay, f, floor(seed * 997.0))); float rr2 = fhash(vec3(f, bay + 17.0, floor(seed * 613.0)));
				float frame = st == 2 ? 0.035 : (shop ? 0.05 : 0.065); bool fr = min(e.x, e.y) < frame || (!shop && st != 2 && st != 3 && abs(q.x) < 0.045) || (!shop && (st == 0 || st == 5) && abs(q.y - y1 + 0.55) < 0.025) || (st == 3 && abs(mod(q.x + wx, wx) - wx * 0.5) < 0.03) || (st == 4 && f >= 1.0 && fract(q.x * 1.2) < 0.06);
				if (door && f < 0.5){ if (st == 4){ alb = vec3(0.32, 0.36, 0.38) * (0.8 + 0.2 * sin(q.y * 40.0)); n = normalize(N + B * cos(q.y * 40.0) * 0.4); metal = 0.4; rough = 0.45; } else { vec3 dc = rr < 0.3 ? vec3(0.05, 0.13, 0.12) : (rr < 0.6 ? vec3(0.22, 0.09, 0.05) : vec3(0.08, 0.12, 0.22)); vec2 pn = abs(fract(vec2(q.x / wx * 1.0, q.y / 0.9)) - 0.5); alb = dc * (max(pn.x, pn.y) > 0.40 ? 0.65 : 1.0) * (abs(q.x) < 0.012 ? 0.3 : 1.0); rough = 0.38; } wallm = false; }
				else if (fr){ alb = st == 2 || st == 3 || shop ? vec3(0.07, 0.075, 0.08) : (rr2 < 0.75 ? vec3(0.78, 0.77, 0.73) : vec3(0.26, 0.17, 0.11)); rough = 0.45; wallm = false; ao = 0.9; }
				else {
					glass = true; wallm = false; alb = vec3(0.015, 0.018, 0.02); if (st == 2) alb = tint.rgb * 0.14; rough = 0.045; spec = 0.62;
					// léger gauchissement de chaque vitre : reflets brisés sur les tours
					vec2 wob = (h22(vec2(bay + seed * 91.0, f)) - 0.5) * (st == 2 ? 0.014 : 0.03); wob += (textureLod(g_noise, vec2(u, v) * 0.13, 5.0).rg - 0.5) * 0.016; n = normalize(N + T * wob.x + B * wob.y);
					vec2 rp = vec2((q.x + bw * 0.5) / bw, fy < 0.0 ? 0.0 : clamp((q.y) / H, 0.0, 1.0)); vec3 rrd = vec3(rd.x / bw, rd.y / H, rd.z / bw); float tile = shop ? 8.0 + floor(rr * 4.0) : ((st == 2 || st == 3) ? 12.0 + floor(rr * 4.0) : floor(rr * 8.0));
					float lit = step(rr2, lit_prob(st)); if (shop) lit = step(rr2, 0.62); if (f < 0.5 && !shop) lit = st == 2 || st == 3 ? 1.0 : lit * 0.6; vec3 rc = room(rp, rrd, tile, step(0.5, fract(rr * 7.0)));
					float curt = (shop || st == 2 || st == 3) ? 0.0 : step(0.62, fract(rr * 13.0)); float cl = fract(rr2 * 5.0); float inC = curt * step(abs(q.x) / wx, 1.0) * step(cl * 0.7, abs(q.x) / wx);
					vec3 lc = lit_color(fract(rr * 3.0), st); vec3 cc = mix(vec3(0.55, 0.50, 0.42), vec3(0.42, 0.20, 0.16), step(0.8, cl)) * (0.75 + 0.25 * sin(q.x * 70.0));
					vec3 night_e = mix(rc * lc * 1.25, cc * lc * 0.42, inC) * lit * (shop ? 0.95 : 0.95); vec3 day_e = mix(rc * (shop ? 0.24 : 0.10), cc * 0.16, inC);
					float fres = pow(1.0 - clamp(rd.z, 0.0, 1.0), 4.0); emi = mix(day_e, night_e, g_night) * (1.0 - fres * 0.8) * (st == 2 ? 0.75 : 1.0);
					if (st == 1 && dist > 400.0) emi *= 0.8;
				}
			}
		}
		if (shop && f < 0.5 && v > 3.05 && v < 3.95){ alb = vec3(0.06, 0.06, 0.065) + 0.05 * step(0.5, fract(seed * 5.0 + floor(u / 5.4) * 0.37)); rough = 0.5; wallm = false; }
	}
	float height = 0.5;
	if (wallm){ vec4 a = texture(g_mat_a, vec3(muv, layer)); vec4 m = texture(g_mat_n, vec3(muv, layer)); if (st == 13) alb = a.rgb * vec3(0.75, 0.75, 0.78); else if (st == 14) alb = a.rgb * (0.75 + 0.5 * h11(seed * 77.0)); else alb *= a.rgb * 1.18; rough = max(rough * a.a * 1.05, 0.3); vec3 tn = nrm_unpack(m, nstr); n = normalize(T * tn.x + B * tn.y + n * tn.z); ao *= m.z; height = m.a; }
	vec3 up = N; if (!glass) wet_apply(alb, rough, n, up, wpos, height, 0.6);
	emi += alb * far_lamps(wpos, N, dist);
	ALBEDO = alb; ROUGHNESS = rough; METALLIC = metal; SPECULAR = spec; EMISSION = emi; AO = ao; AO_LIGHT_AFFECT = 0.35; NORMAL = normalize((VIEW_MATRIX * vec4(n, 0.0)).xyz);
	IRRADIANCE = rt_irr(FRAGCOORD.xy); RADIANCE = rt_rad(FRAGCOORD.xy, rough);
}
