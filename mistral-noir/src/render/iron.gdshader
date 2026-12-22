shader_type spatial;
render_mode cull_disabled;
#include "common.gdshaderinc"
varying vec3 wpos; varying float wx; varying float hy;
void vertex(){ vec3 sc = vec3(length(MODEL_MATRIX[0].xyz), 1.0, length(MODEL_MATRIX[2].xyz)); wx = abs(NORMAL.x) > 0.5 ? VERTEX.z * sc.z : VERTEX.x * sc.x; hy = UV.y; wpos = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; }
void fragment(){
	float fw = fwidth(wx); float p = abs(fract(wx / 0.115) - 0.5) * 0.115; float bar = smoothstep(0.009 + fw, 0.009 - fw * 0.2, p);
	// volutes de ferronnerie
	vec2 q = vec2(fract(wx / 0.46) - 0.5, (hy - 0.5) * 2.0); float r = length(q * vec2(1.0, 0.55)); float sc = smoothstep(0.035 + fw * 2.0, 0.02, abs(r - 0.30)) + smoothstep(0.035 + fw * 2.0, 0.02, abs(r - 0.14)); float a = max(bar, sc * step(fw, 0.05)); float cov = mix(a, 0.34, smoothstep(0.03, 0.09, fw));
	if (cov < h21(FRAGCOORD.xy + fract(g_time) * 61.0) * 0.9 + 0.05) discard;
	ALBEDO = vec3(0.045, 0.05, 0.05); ROUGHNESS = 0.45; METALLIC = 0.6; IRRADIANCE = rt_irr(FRAGCOORD.xy); RADIANCE = rt_rad(FRAGCOORD.xy, 0.6);
}
