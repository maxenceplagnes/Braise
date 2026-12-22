// Diffusion atmosphérique (modèle Preetham/Hoffman). GLSL pur : utilisé par le ciel et par les rayons.
vec3 atmos_core(vec3 d, vec3 s, float turb, float disk){
	const vec3 BR0 = vec3(5.804542996e-6, 1.3562911419e-5, 3.0265902468e-5); const vec3 MK = vec3(1.8399918514e14, 2.7798023919e14, 4.0790479543e14);
	float sy = clamp(s.y, -1.0, 1.0); float sunE = 1000.0 * max(0.0, 1.0 - exp(-((1.6110731556 - acos(sy)) / 1.5))); float fade = 1.0 - clamp(1.0 - exp(sy * 1.1), 0.0, 1.0);
	vec3 bR = BR0 * (1.9 - (1.0 - fade)); vec3 bM = 0.434 * (0.2 * turb) * 1e-17 * MK * 0.0052;
	float cz = max(d.y, 0.0); float inv = 1.0 / (cz + 0.15 * pow(93.885 - degrees(acos(cz)), -1.253)); vec3 Fex = exp(-(bR * 8400.0 * inv + bM * 1250.0 * inv));
	float ct = dot(d, s); float rp = 0.0596831 * (1.0 + pow(ct * 0.5 + 0.5, 2.0)); const float g = 0.80; float mp = 0.0795775 * (1.0 - g * g) / pow(1.0 - 2.0 * g * ct + g * g, 1.5);
	vec3 r = (bR * rp + bM * mp) / (bR + bM); vec3 Lin = pow(sunE * r * (1.0 - Fex), vec3(1.5)); Lin *= mix(vec3(1.0), pow(sunE * r * Fex, vec3(0.5)), clamp(pow(1.0 - sy, 5.0), 0.0, 1.0));
	vec3 L0 = 0.1 * Fex + sunE * 1900.0 * Fex * smoothstep(0.99993, 0.99996, ct) * disk; return (Lin + L0) * 0.04;
}
// p : x nuit, y couverture, z éclair, w trouble
vec3 sky_color(vec3 d, vec3 s, vec4 p, float disk){
	vec3 dd = normalize(vec3(d.x, max(d.y, 0.0), d.z)); vec3 c = atmos_core(dd, s, p.w, disk) * 0.62; float lum = dot(atmos_core(vec3(0.0, 1.0, 0.0), vec3(0.0, max(s.y, 0.05), sqrt(1.0 - 0.0025)), 6.0, 0.0), vec3(0.35)) * smoothstep(-0.12, 0.25, s.y);
	vec3 ov = vec3(0.62, 0.68, 0.76) * (0.10 + lum * 1.5) * mix(1.15, 0.75, dd.y) * smoothstep(-0.16, 0.12, s.y);
	c.g = min(c.g, mix(max(c.r, c.b), (c.r + c.b) * 0.5, 0.7) * 1.04); // pas de vert au crépuscule
	c = mix(c, ov, smoothstep(0.55, 1.0, p.y) * 0.96);
	vec3 n = vec3(0.0045, 0.0075, 0.0165) * (1.2 - 0.6 * dd.y) + vec3(0.090, 0.046, 0.022) * exp(-dd.y * 5.5) * (0.5 + 0.9 * p.y) + vec3(0.030, 0.019, 0.013) * p.y * (1.0 - 0.5 * dd.y); c += n * p.x; c += vec3(0.75, 0.82, 1.0) * p.z * (0.4 + 0.6 * dd.y);
	return max(c, vec3(0.0));
}
