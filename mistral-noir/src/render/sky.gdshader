shader_type sky;
render_mode use_half_res_pass;
#include "sky_common.gdshaderinc"
uniform vec3 sun_dir; uniform vec4 par = vec4(0.0, 0.3, 0.0, 4.0); uniform vec3 moon_dir; uniform vec3 sun_col; uniform vec2 cloud_off; uniform float frame = 0.0;
uniform sampler3D vol : filter_linear_mipmap, repeat_enable; uniform sampler2D noise : filter_linear_mipmap, repeat_enable;
#include "clouds_common.gdshaderinc"
float h31(vec3 p){ p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
void sky(){
	vec3 d = EYEDIR;
	if (AT_HALF_RES_PASS){ vec4 c = clouds(d, SKY_COORDS * vec2(1920.0, 1080.0), 26); COLOR = c.rgb; ALPHA = c.a; }
	else {
		vec3 c = sky_color(d, sun_dir, par, AT_CUBEMAP_PASS ? 0.0 : 1.0);
		if (!AT_CUBEMAP_PASS && par.x > 0.01 && d.y > 0.0){ vec3 q = d * 210.0; vec3 id = floor(q); float s = h31(id); vec3 f = fract(q) - 0.5; float st = step(0.9965, s) * smoothstep(0.32, 0.0, length(f)) * (0.4 + 0.6 * fract(s * 919.0)); c += vec3(0.9, 0.95, 1.1) * st * par.x * 0.9 * smoothstep(0.0, 0.25, d.y); }
		float mu = dot(d, moon_dir); float md = smoothstep(0.99985, 0.99989, mu); vec3 tn = d - moon_dir * mu; float cr = 0.72 + 0.28 * texture(noise, tn.xz * 26.0 + 0.3).r; c += (vec3(1.0, 0.96, 0.88) * md * cr * 2.6 + vec3(0.06, 0.08, 0.12) * pow(max(mu, 0.0), 260.0)) * par.x;
		vec4 cl = AT_CUBEMAP_PASS ? clouds(d, vec2(0.0), 8) : HALF_RES_COLOR; COLOR = c * cl.a + cl.rgb;
	}
}
