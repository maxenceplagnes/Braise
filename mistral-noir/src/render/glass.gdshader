shader_type spatial;
render_mode blend_mix, depth_draw_never, cull_disabled, specular_schlick_ggx;
#include "common.gdshaderinc"
instance uniform vec4 paint : source_color = vec4(0.5); instance uniform vec4 lights = vec4(0.0); instance uniform vec4 misc = vec4(0.0); uniform float tint = 0.30;
instance uniform vec4 hit0 = vec4(0.0); instance uniform vec4 hit1 = vec4(0.0); instance uniform vec4 hit2 = vec4(0.0); instance uniform vec4 hit3 = vec4(0.0); instance uniform vec4 hit4 = vec4(0.0);
varying float dam; varying vec3 lp;
void dent(vec4 h, inout vec3 v, inout float dm){ if (h.w <= 0.0) return; vec3 d = v - h.xyz; float r = length(d); float k = smoothstep(0.85, 0.0, r) * h.w; float n = sin(v.x * 17.0 + v.y * 23.0) * sin(v.z * 19.0 + v.y * 11.0); v += normalize(vec3(-h.x * 0.8, 0.1, -h.z * 0.45)) * k * (0.20 + 0.09 * n); dm += k; }
void vertex(){ lp = VERTEX; vec3 q = VERTEX; float dm = 0.0; dent(hit0, q, dm); dent(hit1, q, dm); dent(hit2, q, dm); dent(hit3, q, dm); dent(hit4, q, dm); VERTEX = q; dam = dm; }
void fragment(){ vec3 n = FRONT_FACING ? NORMAL : -NORMAL; NORMAL = n; float f = pow(1.0 - clamp(dot(n, VIEW), 0.0, 1.0), 4.0); ALBEDO = vec3(0.006, 0.008, 0.009); ROUGHNESS = 0.02; SPECULAR = 0.6; ALPHA = mix(tint, 0.94, f); float k = texture(g_noise, lp.zy * 1.3 + lp.x).g; float cr = step(0.9, fract(k * 13.0)) * smoothstep(0.2, 0.7, dam); ALBEDO = mix(ALBEDO, vec3(0.7), cr); ALPHA = max(ALPHA, cr); if (g_rain > 0.05 || g_wet > 0.5){ vec2 q = lp.xz * 38.0; vec2 id = floor(q); float r = h21(id); vec2 g = fract(q) - 0.5; float dp = smoothstep(0.22, 0.05, length(g)) * step(0.6, r); NORMAL = normalize(n + vec3(g, 0.0) * dp * 2.0); ALPHA = max(ALPHA, dp * 0.55); } }
