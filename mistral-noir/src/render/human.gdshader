shader_type spatial;
render_mode cull_back, diffuse_burley;
#include "common.gdshaderinc"
uniform sampler2D tc : source_color, filter_linear_mipmap_anisotropic; uniform sampler2D tn : hint_normal, filter_linear_mipmap_anisotropic; uniform sampler2D ts : filter_linear_mipmap; uniform int kind = 0; // 0 corps 1 tête 2 cheveux
varying vec3 wpos; varying vec3 wn;
void vertex(){ wpos = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; wn = normalize(mat3(MODEL_MATRIX) * NORMAL); }
void fragment(){
	vec4 c = texture(tc, UV); float dist = length(wpos - CAMERA_POSITION_WORLD); if (kind == 2 && c.a < mix(0.42, 0.22, smoothstep(4.0, 25.0, dist))) discard; vec3 s = texture(ts, UV).rgb; vec3 alb = c.rgb; float sp = dot(s, vec3(0.333));
	float skin = kind == 1 ? 1.0 : smoothstep(0.06, 0.16, alb.r - alb.b) * smoothstep(0.10, 0.25, alb.r) * smoothstep(0.55, 0.25, abs(alb.r - 1.55 * alb.g));
	float rough = kind == 2 ? 0.55 : mix(mix(0.92, 0.52, sp * 1.6), mix(0.62, 0.36, clamp(sp * 1.8, 0.0, 1.0)), skin); vec3 N = normalize(wn); if (!FRONT_FACING) N = -N; float wet = g_wet * smoothstep(-0.2, 0.6, N.y + 0.5) * step(0.05, g_rain); alb *= mix(1.0, mix(0.55, 0.92, skin), wet); rough = mix(rough, 0.24, wet * 0.75);
	NORMAL_MAP = texture(tn, UV).xyz; NORMAL_MAP_DEPTH = kind == 2 ? 0.3 : 1.0; ALBEDO = alb; ROUGHNESS = rough; SPECULAR = mix(0.35, 0.42, skin); SSS_STRENGTH = skin * 0.16 * step(float(kind), 1.5); EMISSION = alb * far_lamps(wpos, N, dist);
	if (kind == 2) BACKLIGHT = alb * 0.4; else if (skin > 0.5) BACKLIGHT = vec3(0.03, 0.007, 0.004) * skin;
	IRRADIANCE = rt_irr(FRAGCOORD.xy); RADIANCE = rt_rad(FRAGCOORD.xy, rough);
	if (kind == 1 && UV.x < 0.2 && UV.y > 0.6){ ALBEDO *= vec3(0.75, 0.55, 0.5); SPECULAR = 0.12; ROUGHNESS = 0.6; AO = 0.25; AO_LIGHT_AFFECT = 0.8; IRRADIANCE = vec4(IRRADIANCE.rgb * vec3(0.30, 0.22, 0.20), max(IRRADIANCE.a, 0.0)); RADIANCE = vec4(RADIANCE.rgb * 0.05, RADIANCE.a); SSS_STRENGTH = 0.0; } // intérieur de la bouche
}
