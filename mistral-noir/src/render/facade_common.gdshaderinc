// Partagé entre le shader de façade et le moteur de rayons (GLSL pur).
void style_dims(int st, out float fh, out float gh, out float ww, out float wh, out float sill){
	fh = 3.1; gh = 4.0; ww = 1.1; wh = 1.9; sill = 0.65;
	if (st == 0){ fh = 3.3; gh = 4.3; ww = 1.25; wh = 2.15; sill = 0.45; }
	else if (st == 1){ fh = 2.8; gh = 3.4; ww = 2.4; wh = 1.5; sill = 0.9; }
	else if (st == 2){ fh = 3.7; gh = 5.2; ww = 1.5; wh = 3.35; sill = 0.2; }
	else if (st == 3){ fh = 3.4; gh = 4.6; ww = 2.86; wh = 1.75; sill = 0.95; }
	else if (st == 4){ fh = 6.0; gh = 6.0; ww = 4.2; wh = 1.3; sill = 4.2; }
	else if (st == 6){ fh = 3.0; gh = 3.2; ww = 1.6; wh = 1.5; sill = 0.85; }
}
float fhash(vec3 p){ p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
vec3 lit_color(float r, int st){ if (st == 2 || st == 3) return mix(vec3(0.80, 0.92, 1.0), vec3(1.0, 0.88, 0.70), step(0.6, r)); return r < 0.72 ? mix(vec3(1.0, 0.62, 0.30), vec3(1.0, 0.76, 0.48), r) : (r < 0.93 ? vec3(1.0, 0.86, 0.68) : vec3(0.45, 0.62, 1.0)); }
float lit_prob(int st){ return st == 2 ? 0.34 : (st == 3 ? 0.40 : 0.36); }
