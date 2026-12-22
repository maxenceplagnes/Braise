shader_type spatial;
render_mode cull_disabled;
#include "common.gdshaderinc"
varying vec4 vc; varying vec4 ic;
void vertex(){ vc = COLOR; ic = INSTANCE_CUSTOM; }
void fragment(){ // cycle : 16 s nord-sud, 16 s est-ouest ; identique à Traffic.light_state()
	float t = mod(g_time + ic.x, 32.0); float me = ic.y > 0.5 ? t : mod(t + 16.0, 32.0); int s = me < 12.5 ? 2 : (me < 15.0 ? 1 : 0); int q = int(vc.r * 3.0); // 0 rouge en haut
	vec3 c = q == 0 ? vec3(1.0, 0.06, 0.03) : (q == 1 ? vec3(1.0, 0.45, 0.02) : vec3(0.05, 1.0, 0.35)); float on = (q == s) ? 1.0 : 0.02; ALBEDO = c * 0.05; EMISSION = c * on * 7.0; ROUGHNESS = 0.2; }
