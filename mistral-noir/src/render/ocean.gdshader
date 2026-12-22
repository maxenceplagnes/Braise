shader_type spatial;
render_mode cull_disabled;
#include "common.gdshaderinc"
uniform sampler2D hmap : filter_linear, repeat_disable; uniform vec4 hrect; uniform float amp = 1.0; uniform vec3 scatter : source_color = vec3(0.004, 0.034, 0.050);
varying vec3 wpos; varying float crest; varying float calm;
void wave(vec2 p, vec2 d, float L, float a, float q, inout vec3 o, inout vec3 n, inout float c){ float k = 6.28318 / L; float w = sqrt(9.81 * k); float f = k * dot(d, p) - w * g_time; float s = sin(f), cc = cos(f); o += vec3(d.x * q * a * cc, a * s, d.y * q * a * cc); n += vec3(-d.x * k * a * cc, 0.0, -d.y * k * a * cc); c += s * a * k; }
void vertex(){
	vec3 w = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; vec2 p = w.xz; float depth = -2.2 - textureLod(hmap, (p - hrect.xy) / hrect.zw, 0.0).r; float inport = step(-84.0, p.x) * step(p.x, 44.0) * step(p.y, 262.0); calm = mix(clamp(depth * 0.16, 0.12, 1.0), 0.10, inport) * amp; float far = smoothstep(1400.0, 300.0, distance(w, CAMERA_POSITION_WORLD));
	vec3 o = vec3(0.0), n = vec3(0.0); float c = 0.0; wave(p, normalize(vec2(0.3, -1.0)), 41.0, 0.42, 0.7, o, n, c); wave(p, normalize(vec2(-0.5, -0.9)), 27.0, 0.27, 0.8, o, n, c); wave(p, normalize(vec2(0.9, -0.5)), 17.0, 0.17, 0.8, o, n, c); wave(p, normalize(vec2(-0.9, -0.2)), 10.3, 0.10, 0.8, o, n, c); wave(p, normalize(vec2(0.1, -1.0)), 6.1, 0.055, 0.8, o, n, c);
	VERTEX += o * calm * far; crest = c * calm; NORMAL = normalize(vec3(n.x * calm * far, 1.0, n.z * calm * far)); wpos = w + o * calm * far;
}
void fragment(){
	vec3 V = wpos - CAMERA_POSITION_WORLD; float dist = length(V); V /= dist; vec3 N = normalize((INV_VIEW_MATRIX * vec4(NORMAL, 0.0)).xyz); vec2 p = wpos.xz;
	vec3 a = texture(g_water_n, p * 0.11 + g_time * vec2(0.021, 0.013)).xyz * 2.0 - 1.0; vec3 b = texture(g_water_n, p * 0.043 - g_time * vec2(0.012, 0.017)).xyz * 2.0 - 1.0; vec3 c = texture(g_water_n, p * 0.31 + g_time * vec2(-0.045, 0.031)).xyz * 2.0 - 1.0; float s = mix(0.30, 0.65, clamp(calm, 0.0, 1.0)); vec2 d = (a.xy * 0.9 + b.xy + c.xy * 0.5 * smoothstep(120.0, 20.0, dist)) * s * mix(1.0, 0.45, smoothstep(100.0, 900.0, dist)); vec3 n = normalize(N + vec3(d.x, 0.0, d.y));
	if (dot(n, -V) < 0.02) n = normalize(n + -V * 0.1 + vec3(0.0, 0.1, 0.0));
	float depth = -2.2 - texture(hmap, (p - hrect.xy) / hrect.zw).r; float fn = texture(g_noise, p * 0.09 + d * 0.05 + g_time * 0.01).g; float shore = smoothstep(1.6, 0.0, depth + sin(g_time * 0.7 + p.x * 0.09 + fn * 5.0) * 0.55) * step(-6.0, p.y - 262.0) * step(520.0, p.x); float foam = clamp(smoothstep(0.42, 0.62, fn + shore * 0.55 - 0.18) * shore + smoothstep(0.13, 0.24, crest + (fn - 0.5) * 0.08) * smoothstep(0.5, 0.75, fn) * smoothstep(0.55, 1.1, calm) * 0.8, 0.0, 1.0);
	float day = 1.0 - g_night * 0.96; float up = pow(1.0 - max(dot(n, -V), 0.0), 2.0); vec3 sca = scatter * (0.75 + 0.8 * max(crest, 0.0) * 4.0) + vec3(0.012, 0.075, 0.070) * exp(-max(depth, 0.0) * 0.40); ALBEDO = mix(sca * 0.9, vec3(0.80, 0.84, 0.86), foam); EMISSION = sca * 0.35 * day * (1.0 - foam);
	float rr = mix(0.045, 0.16, smoothstep(80.0, 900.0, dist)); ROUGHNESS = mix(rr, 0.85, foam); SPECULAR = 0.42; NORMAL = normalize((VIEW_MATRIX * vec4(n, 0.0)).xyz);
	IRRADIANCE = rt_irr(FRAGCOORD.xy); RADIANCE = rt_rad(FRAGCOORD.xy, 0.05);
}
