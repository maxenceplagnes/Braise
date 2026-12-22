shader_type spatial;
render_mode cull_disabled;
#include "common.gdshaderinc"
uniform sampler2D tex : source_color, filter_linear_mipmap_anisotropic;
varying vec3 wpos; varying vec4 vc;
void vertex(){ vc = COLOR; vec3 w = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; float g = sin(g_time * 1.3 + w.x * 0.21 + w.z * 0.17) * 0.5 + 0.5; float amp = (0.05 + 0.16 * g) * length(g_wind) * smoothstep(0.5, 5.0, VERTEX.y); vec3 o = g_wind * amp + vec3(sin(g_time * 5.1 + vc.a * 40.0 + w.x), sin(g_time * 6.3 + vc.a * 60.0), cos(g_time * 4.7 + vc.a * 50.0)) * 0.035 * length(g_wind); VERTEX += (inverse(MODEL_MATRIX) * vec4(o, 0.0)).xyz; wpos = w; vec3 c = vec3(0.0, max(VERTEX.y * 0.72, 1.0), 0.0); NORMAL = normalize(mix(NORMAL, normalize(VERTEX - c), 0.72)); }
void fragment(){
	vec4 t = texture(tex, UV); float d = length(wpos - CAMERA_POSITION_WORLD); float cut = mix(0.45, 0.18, smoothstep(15.0, 120.0, d)); if (t.a < cut) discard;
	vec3 alb = t.rgb * vc.rgb * mix(vec3(0.90, 1.0, 0.85), vec3(1.15, 1.02, 0.7), vc.a * 0.6); alb = mix(vec3(dot(alb, vec3(0.2126, 0.7152, 0.0722))), alb, 0.72) * vec3(0.88, 0.80, 0.56); alb *= mix(1.0, 0.75, g_wet);
	ALBEDO = alb; ROUGHNESS = mix(0.55, 0.28, g_wet); SPECULAR = 0.3; BACKLIGHT = alb * vec3(0.95, 1.0, 0.40) * 0.65; vec3 N = FRONT_FACING ? NORMAL : -NORMAL; N = normalize(N); NORMAL = N; vec3 nw = normalize((INV_VIEW_MATRIX * vec4(N, 0.0)).xyz); EMISSION = alb * far_lamps(wpos, nw, d) * 0.6; AO = clamp(vc.g * 1.2, 0.3, 1.0); AO_LIGHT_AFFECT = 0.5;
	IRRADIANCE = rt_irr(FRAGCOORD.xy); RADIANCE = rt_rad(FRAGCOORD.xy, 0.6);
}
