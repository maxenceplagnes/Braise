shader_type spatial;
// Voiture héroïne : une seule famille de matériaux, « part » choisit la matière.
#include "common.gdshaderinc"
uniform int part = 0; // 0 peinture 1 carbone 2 méca 3 noir 4 cuir 5 cuir couleur 6 tapis 7 alu 8 cadran 9 phare 10 stop 11 clignotant 12 miroir 13 disque 14 jante 15 jante2 16 pneu
uniform sampler2D occ : filter_linear_mipmap;
instance uniform vec4 paint : source_color = vec4(0.5, 0.5, 0.5, 0.0); instance uniform vec4 lights = vec4(0.0); instance uniform vec4 misc = vec4(0.0);
instance uniform vec4 hit0 = vec4(0.0); instance uniform vec4 hit1 = vec4(0.0); instance uniform vec4 hit2 = vec4(0.0); instance uniform vec4 hit3 = vec4(0.0); instance uniform vec4 hit4 = vec4(0.0);
instance uniform float spin : instance_index(12) = 0.0; // roues : rotation faite ici, sans vecteur de mouvement parasite
varying vec3 lp; varying vec3 wpos; varying vec3 wn; varying float dam;
void dent(vec4 h, inout vec3 v, inout float dm){ if (h.w <= 0.0) return; vec3 d = v - h.xyz; float r = length(d); float k = smoothstep(0.85, 0.0, r) * h.w; float n = sin(v.x * 17.0 + v.y * 23.0) * sin(v.z * 19.0 + v.y * 11.0); v += normalize(vec3(-h.x * 0.8, 0.1, -h.z * 0.45)) * k * (0.20 + 0.09 * n); dm += k; }
void vertex(){ lp = VERTEX; vec3 q = VERTEX; float dm = 0.0; if (part < 13){ dent(hit0, q, dm); dent(hit1, q, dm); dent(hit2, q, dm); dent(hit3, q, dm); dent(hit4, q, dm); VERTEX = q; } dam = dm; if (spin != 0.0){ float cs = cos(spin), sn = sin(spin); mat3 rx = mat3(vec3(1.0, 0.0, 0.0), vec3(0.0, cs, sn), vec3(0.0, -sn, cs)); VERTEX = rx * VERTEX; NORMAL = rx * NORMAL; } wpos = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; wn = normalize(mat3(MODEL_MATRIX) * NORMAL); }
void fragment(){
	vec3 N = normalize(wn); if (!FRONT_FACING) N = -N; vec3 V = wpos - CAMERA_POSITION_WORLD; float dist = length(V); V /= dist; vec3 alb = vec3(0.02); float rough = 0.5, metal = 0.0, spec = 0.5; vec3 emi = vec3(0.0); vec3 n = N; float o = mix(1.0, texture(occ, UV2).r, 0.85); float blink = step(0.5, fract(g_time * 1.45)); float d1 = texture(g_noise, lp.zy * 0.31 + lp.x * 0.1).g; float ndv = clamp(dot(N, -V), 0.0, 1.0);
	if (part == 0){ alb = paint.rgb; float fl = h21(floor(lp.xz * 900.0) + floor(lp.y * 900.0)); alb *= mix(1.0, mix(0.5, 1.35, pow(ndv, 1.4)) * (1.0 + (fl - 0.5) * 0.4 * smoothstep(12.0, 3.0, dist)), paint.a); rough = 0.05; spec = 0.65; float dt = misc.y * smoothstep(0.7, 0.1, lp.y + (d1 - 0.5) * 0.5) * 0.7; alb = mix(alb, vec3(0.20, 0.17, 0.13), dt); rough = mix(rough, 0.7, dt); float sc = smoothstep(0.12, 0.6, dam) * smoothstep(0.45, 0.6, d1 + dam * 0.2); alb = mix(alb, vec3(0.2), sc * 0.8); rough = mix(rough, 0.5, sc); }
	else if (part == 1){ vec2 q = lp.xz * 90.0 + lp.y * 45.0; vec2 c = floor(q); float w = mod(c.x + floor(c.y * 0.5) , 2.0); vec2 f = fract(q); alb = vec3(0.018, 0.019, 0.021) * (0.6 + 0.8 * mix(f.x, f.y, w) * smoothstep(9.0, 2.0, dist)); rough = 0.12; spec = 0.6; }
	else if (part == 2){ alb = vec3(0.045); metal = 0.6; rough = 0.55; } else if (part == 3){ alb = vec3(0.014); rough = 0.45; }
	else if (part == 4 || part == 5){ alb = part == 4 ? vec3(0.022, 0.021, 0.021) : vec3(0.20, 0.075, 0.028); vec2 q = UV * 1.0; float g = texture(g_noise, UV * 6.0).a; rough = 0.52 + 0.15 * g; alb *= 0.85 + 0.3 * g; }
	else if (part == 6){ alb = vec3(0.018); rough = 0.95; } else if (part == 7){ alb = vec3(0.55, 0.56, 0.57); metal = 1.0; rough = 0.28; }
	else if (part == 8){ alb = vec3(0.004); rough = 0.12; float g = smoothstep(0.035, 0.0, abs(length(fract(lp.xz * 9.0) - 0.5) - 0.38)); emi = vec3(0.75, 0.9, 1.0) * g * 0.7; }
	else if (part == 9){ alb = vec3(0.5); rough = 0.06; metal = 0.8; emi = vec3(0.92, 0.96, 1.0) * lights.x * 26.0; }
	else if (part == 10){ alb = vec3(0.12, 0.004, 0.004); rough = 0.08; emi = vec3(1.0, 0.02, 0.01) * (lights.x * 1.5 + lights.y * 5.0); }
	else if (part == 11){ alb = vec3(0.25, 0.08, 0.01); rough = 0.08; emi = vec3(1.0, 0.36, 0.02) * (lp.x < 0.0 ? lights.z : lights.w) * blink * 10.0; }
	else if (part == 12){ alb = vec3(0.85); metal = 1.0; rough = 0.01; } else if (part == 13){ alb = vec3(0.42); metal = 1.0; float r = length(lp.yz); rough = 0.30 + 0.1 * sin(r * 900.0); }
	else if (part == 14){ alb = vec3(0.58, 0.59, 0.60); metal = 1.0; rough = 0.20; } else if (part == 15){ alb = vec3(0.030, 0.031, 0.034); metal = 0.4; rough = 0.24; }
	else if (part == 16){ alb = vec3(0.020); rough = 0.88; if (abs(N.x) > 0.8 || true){ float r = length(lp.yz); alb *= 0.9 + 0.35 * smoothstep(0.004, 0.0, abs(r - 0.335)); float a = atan(lp.y, lp.z); if (r > 0.365){ float t = step(0.5, fract(a * 22.0 + abs(lp.x) * 12.0)); alb *= 0.55 + 0.45 * t; } } alb = mix(alb, vec3(0.12, 0.11, 0.09), 0.2 * d1); }
	if (part < 2 && g_wet > 0.01 && dist < 30.0){ vec2 q = lp.xz * 42.0 + lp.y * 20.0; vec2 id = floor(q); float r = h21(id); vec2 f = fract(q) - 0.5 - (h22(id) - 0.5) * 0.5; float dp = smoothstep(0.30 * r + 0.05, 0.0, length(f)) * step(1.0 - g_wet * 0.6, r); n = normalize(n + vec3(f.x, 0.0, f.y) * dp * 1.6); }
	ALBEDO = alb * mix(1.0, o, 0.5); ROUGHNESS = rough; METALLIC = metal; SPECULAR = spec; EMISSION = emi + alb * far_lamps(wpos, N, dist) * (1.0 - metal); AO = o; AO_LIGHT_AFFECT = 0.3; NORMAL = normalize((VIEW_MATRIX * vec4(n, 0.0)).xyz); IRRADIANCE = rt_irr(FRAGCOORD.xy) * vec4(vec3(o), 1.0); RADIANCE = rt_rad(FRAGCOORD.xy, rough) * vec4(vec3(mix(o, 1.0, 0.4)), 1.0);
}
