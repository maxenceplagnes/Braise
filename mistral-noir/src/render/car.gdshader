shader_type spatial;
// Peinture automobile : atlas de masques, vernis, saleté, phares, déformations
#include "common.gdshaderinc"
uniform sampler2D mask : filter_linear_mipmap_anisotropic; uniform sampler2D detail : source_color, filter_linear_mipmap_anisotropic; uniform sampler2D plates : source_color, filter_linear_mipmap_anisotropic; uniform bool multi = false; uniform int part = 0; // 0 caisse 1 pièce peinte 2 gyrophare 3 enseigne taxi 4 pneu 5 plaque
instance uniform vec4 paint : source_color = vec4(0.5, 0.5, 0.5, 0.0);  // a : métallisé
instance uniform vec4 lights = vec4(0.0);   // phares, stop, clignotant gauche, clignotant droit
instance uniform vec4 misc = vec4(0.0, 0.0, 0.0, 0.0); // plaque, saleté, livrée (1 police, 2 taxi), gyrophare
instance uniform vec4 hit0 = vec4(0.0); instance uniform vec4 hit1 = vec4(0.0); instance uniform vec4 hit2 = vec4(0.0); instance uniform vec4 hit3 = vec4(0.0); instance uniform vec4 hit4 = vec4(0.0);
instance uniform float spin : instance_index(12) = 0.0; // roues
varying vec3 lp; varying vec3 wpos; varying vec3 wn; varying flat vec4 pc; varying flat vec4 li; varying flat vec4 mi; varying float dam; varying vec4 vcol;
void dent(vec4 h, inout vec3 v, inout float dm){ if (h.w <= 0.0) return; vec3 d = v - h.xyz; float r = length(d); float k = smoothstep(0.85, 0.0, r) * h.w; float n = sin(v.x * 17.0 + v.y * 23.0) * sin(v.z * 19.0 + v.y * 11.0); v += normalize(vec3(-h.x * 0.8, 0.1, -h.z * 0.45)) * k * (0.20 + 0.09 * n); dm += k; }
void vertex(){
	lp = VERTEX; dam = 0.0; vcol = COLOR; if (multi){ pc = COLOR; vcol = vec4(1.0); mi = vec4(INSTANCE_CUSTOM.x, INSTANCE_CUSTOM.y, 0.0, 0.0); li = vec4(0.0); pc.a = INSTANCE_CUSTOM.z; } else { pc = paint; mi = misc; li = lights; if (part < 2){ vec3 q = VERTEX; float dm = 0.0; dent(hit0, q, dm); dent(hit1, q, dm); dent(hit2, q, dm); dent(hit3, q, dm); dent(hit4, q, dm); VERTEX = q; dam = dm; } }
	if (spin != 0.0){ float cs = cos(spin), sn = sin(spin); mat3 rx = mat3(vec3(1.0, 0.0, 0.0), vec3(0.0, cs, sn), vec3(0.0, -sn, cs)); VERTEX = rx * VERTEX; NORMAL = rx * NORMAL; } 
	wpos = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; wn = normalize(mat3(MODEL_MATRIX) * NORMAL);
}
void fragment(){
	vec3 N = normalize(wn); vec3 V = wpos - CAMERA_POSITION_WORLD; float dist = length(V); V /= dist; vec3 alb = pc.rgb; float rough = 0.07, metal = 0.0, spec = 0.62; vec3 emi = vec3(0.0); vec3 n = N; float ao = 1.0;
	float d1 = texture(g_noise, lp.zy * 0.31 + lp.x * 0.1).g, d2 = texture(g_noise, lp.xz * 0.9 + lp.y).r; float blink = step(0.5, fract(g_time * 1.45));
	if (part == 0 || part == 1){
		float cov = 0.0; vec4 m = vec4(0.0, 0.06, 0.0, 1.0); vec4 c = vec4(0.0); if (part == 0){ m = texture(mask, UV); c = texture(detail, UV); cov = smoothstep(0.25, 0.75, m.r); }
		if (mi.z > 0.5 && mi.z < 1.5){ float bz = smoothstep(0.012, 0.0, abs(lp.y - 0.70 - lp.z * 0.02) - 0.09); bool side = abs(N.x) > 0.6; alb = vec3(0.80, 0.81, 0.82); if (side){ float ch = step(0.5, fract((lp.z + (lp.y - 0.6) * 1.0) * 1.35)); alb = mix(alb, mix(vec3(0.02, 0.07, 0.32), vec3(0.62, 0.02, 0.03), step(0.5, fract(lp.z * 0.68))), bz * ch); } else if (N.y > 0.7 && lp.z < -1.2) alb = mix(alb, vec3(0.02, 0.07, 0.32), step(abs(abs(lp.x) - 0.35), 0.10)); }
		// paillettes métalliques
		float fl = h21(floor(lp.xz * 900.0) + floor(lp.y * 900.0)); float ndv = clamp(dot(N, -V), 0.0, 1.0); vec3 met = alb * mix(0.55, 1.25, pow(ndv, 1.5)) * (1.0 + (fl - 0.5) * 0.35 * smoothstep(14.0, 3.0, dist)); alb = mix(alb, met, pc.a);
		float dirt = mi.y * clamp(smoothstep(0.75, 0.15, lp.y + (d1 - 0.5) * 0.55) + smoothstep(0.55, 0.85, d1) * 0.35, 0.0, 1.0); alb = mix(alb, vec3(0.20, 0.17, 0.13), dirt * 0.75); rough = mix(rough, 0.75, dirt);
		float hh = m.a; float ew = 1.0; if (part == 0){ vec2 g = vec2(dFdx(hh), dFdy(hh)); alb *= mix(0.12, 1.0, smoothstep(0.15, 0.85, hh)); ao = mix(0.2, 1.0, hh); rough = mix(0.6, rough, smoothstep(0.1, 0.7, hh)); vec3 px = dFdx(wpos), py = dFdy(wpos); vec3 r1 = cross(py, N), r2 = cross(N, px); float det = dot(px, r1); vec3 sg = sign(det) * (g.x * r1 + g.y * r2); n = normalize(abs(det) * N - sg * 0.004 * smoothstep(40.0, 8.0, dist)); }
		vec3 dc = c.rgb; float dr = m.g, dm = m.b; float e = c.a; bool gls = cov > 0.5 && dc.r < 0.03 && dr < 0.04;
		if (e > 0.20 && e < 0.32) emi = vec3(1.0, 0.93, 0.82) * li.x * 11.0 + dc * 0.02; else if (e > 0.95) emi = vec3(0.85, 0.92, 1.0) * (li.x * 5.0 + 0.0); else if (e > 0.35 && e < 0.44) { emi = vec3(1.0, 0.02, 0.01) * (li.x * 0.55 + li.y * 6.0); } else if (e > 0.45 && e < 0.6) emi = vec3(1.0, 0.025, 0.01) * (li.x * 2.2 + li.y * 7.0); else if (e > 0.7 && e < 0.8) emi = vec3(1.0, 0.38, 0.02) * (lp.x < 0.0 ? li.z : li.w) * blink * 9.0;
		alb = mix(alb, dc, cov); rough = mix(rough, dr, cov); metal = dm * cov; if (gls){ spec = 0.75; vec3 L = normalize(transpose(mat3(MODEL_MATRIX)) * V); float seat = smoothstep(0.02, 0.0, abs(fract(lp.z * 0.9 + L.z * 0.5) - 0.5) - 0.16) * step(lp.y, 1.18); alb = mix(vec3(0.012, 0.014, 0.016), vec3(0.030), seat * 0.6); rough = 0.02 + dirt * 0.25; }
		float sc = smoothstep(0.12, 0.6, dam); if (sc > 0.0){ float cr = smoothstep(0.52, 0.60, d2 * 0.7 + sc * 0.42); if (gls){ float w = step(0.90, max(fract(d2 * 9.0), fract(d1 * 11.0))); alb = mix(alb, vec3(0.6), w * sc); rough = mix(rough, 0.5, sc); } else { alb = mix(alb, vec3(0.22, 0.21, 0.20), cr * 0.85); metal = mix(metal, 0.7, cr); rough = mix(rough, 0.45, cr); } emi *= 1.0 - smoothstep(0.35, 0.8, dam); }
	} else if (part == 2){ bool bl = vcol.r < 0.5; float t = fract(g_time * 2.4 + (vcol.g > 0.5 ? 0.5 : 0.0)); float f = step(0.5, t) * step(0.25, fract(t * 6.0)); alb = vec3(0.01, 0.03, 0.18); emi = vec3(0.05, 0.18, 1.0) * f * mi.w * 9.0; rough = 0.08; }
	else if (part == 3){ alb = vcol.rgb; emi = vec3(0.35, 1.0, 0.35) * g_night * 1.6; rough = 0.35; }
	else if (part == 4){ alb = vcol.rgb; rough = 0.85; float tr = abs(fract(UV.x * 3.0) - 0.5) * step(0.25, UV.y) * step(UV.y, 0.75); alb *= 0.7 + tr; alb = mix(alb, vec3(0.13, 0.12, 0.10), 0.25 * d1); }
	else if (part == 5){ float id = floor(mi.x + 0.5); alb = texture(plates, (vec2(mod(id, 4.0), floor(id / 4.0)) + clamp(UV, 0.01, 0.99)) / 4.0).rgb * 0.8; rough = 0.35; emi = alb * li.x * 0.35; }
	if (part < 2 && g_wet > 0.01 && dist < 30.0){ vec2 q = lp.xz * 42.0 + lp.y * 20.0; vec2 id = floor(q); float r = h21(id); vec2 f = fract(q) - 0.5 - (h22(id) - 0.5) * 0.5; float dp = smoothstep(0.30 * r + 0.05, 0.0, length(f)) * step(1.0 - g_wet * 0.6, r); n = normalize(n + vec3(f.x, 0.0, f.y) * dp * 1.6); rough = mix(rough, 0.05, dp); }
	ALBEDO = alb; ROUGHNESS = rough; METALLIC = metal; SPECULAR = spec; EMISSION = emi + alb * far_lamps(wpos, N, dist) * (1.0 - metal); AO = ao; NORMAL = normalize((VIEW_MATRIX * vec4(n, 0.0)).xyz);
	IRRADIANCE = rt_irr(FRAGCOORD.xy); RADIANCE = rt_rad(FRAGCOORD.xy, rough);
}
