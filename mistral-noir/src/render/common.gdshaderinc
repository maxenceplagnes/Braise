// Entrées communes à tous les matériaux du monde : éclairage RT, pluie, lampadaires lointains.
global uniform sampler2D g_rt_gi : filter_nearest, repeat_disable;
global uniform sampler2D g_rt_refl : filter_nearest, repeat_disable;
global uniform float g_rt_on;
global uniform sampler2DArray g_mat_a : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
global uniform sampler2DArray g_mat_n : filter_linear_mipmap_anisotropic, repeat_enable;
global uniform sampler2D g_noise : filter_linear_mipmap, repeat_enable;
global uniform sampler2D g_water_n : filter_linear_mipmap_anisotropic, repeat_enable;
global uniform sampler2D g_lampmap : filter_linear, repeat_disable;
global uniform float g_wet;
global uniform float g_rain;
global uniform float g_night;
global uniform float g_time;
global uniform vec3 g_wind;
const vec4 LAMP_RECT = vec4(-700.0, -700.0, 2250.0, 1300.0); // x0 z0 largeur profondeur
float h11(float p){ p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }
float h21(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 h22(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
vec4 rt_irr(vec2 fc){ vec3 g = texelFetch(g_rt_gi, ivec2(fc), 0).rgb; g = mix(vec3(dot(g, vec3(0.2126, 0.7152, 0.0722))), g, 0.72); return vec4(g, g_rt_on); } // balance des blancs partielle des ombres
vec4 rt_rad(vec2 fc, float rough){ vec4 r = texelFetch(g_rt_refl, ivec2(fc), 0); vec3 g = texelFetch(g_rt_gi, ivec2(fc), 0).rgb; return vec4(mix(r.rgb, g, smoothstep(0.38, 0.62, rough)), g_rt_on); }
vec3 lampmap(vec3 p){ return texture(g_lampmap, (p.xz - LAMP_RECT.xy) / LAMP_RECT.zw).rgb; }
// lampadaires hors de portée des vraies lumières
vec3 far_lamps(vec3 p, vec3 n, float dist){
	float f = smoothstep(70.0, 110.0, dist) * g_night; if (f <= 0.0) return vec3(0.0);
	vec3 e = lampmap(p + n * 2.0); return e * f * mix(0.55, 1.0, max(n.y, 0.0)) * exp(-max(p.y - 1.0, 0.0) * 0.16);
}
vec3 nrm_unpack(vec4 t, float s){ vec2 xy = (t.xy * 2.0 - 1.0) * s; return vec3(xy, sqrt(max(0.0, 1.0 - dot(xy, xy)))); }
// surfaces mouillées. n et up en monde
void wet_apply(inout vec3 alb, inout float rough, inout vec3 n, vec3 up, vec3 p, float height, float porous){
	if (g_wet < 0.01) return;
	float horiz = smoothstep(0.55, 0.95, up.y);
	float pn = texture(g_noise, p.xz * 0.021).r * 0.65 + texture(g_noise, p.xz * 0.11).g * 0.35;
	float pud = smoothstep(0.60 - 0.13 * g_wet, 0.68 - 0.10 * g_wet, pn + (0.5 - height) * 0.10) * horiz * smoothstep(0.25, 0.8, g_wet);
	float w = g_wet * mix(0.55, 1.0, horiz);
	alb *= mix(1.0, mix(0.55, 0.85, 1.0 - porous), w);
	rough = mix(rough, mix(0.34, 0.16, horiz), w * 0.92);
	vec3 rip = vec3(0.0);
	if (g_rain > 0.01 && horiz > 0.5){
		for (int k = 0; k < 2; k++){
			vec2 q = p.xz * (3.1 + float(k) * 1.7) + float(k) * 7.3; vec2 c = floor(q); vec2 rnd = h22(c + float(k) * 31.0); float t = fract(g_time * (1.1 + rnd.x * 0.6) + rnd.y);
			vec2 d = fract(q) - 0.5 - (rnd - 0.5) * 0.5; float r = length(d); float wv = sin((r - t * 0.42) * 46.0) * smoothstep(0.07, 0.0, abs(r - t * 0.42)) * (1.0 - t); rip.xz += d / max(r, 1e-3) * wv * step(rnd.x, g_rain);
		}
	}
	vec3 pn3 = normalize(vec3(0.0, 1.0, 0.0) + rip * 0.35);
	n = normalize(mix(n, normalize(mix(n, up, 0.45)), w * horiz));
	n = normalize(mix(n, pn3, pud)); rough = mix(rough, 0.035, pud); alb *= mix(1.0, 0.6, pud);
}
