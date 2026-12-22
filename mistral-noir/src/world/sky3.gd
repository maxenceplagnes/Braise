class_name Sky3 extends Node3D
## Heure, météo, soleil, lune, brouillard et exposition.
var hour := 17.6; var speed := 0.0            # heures par seconde réelle
var cover := 0.30; var rain := 0.0; var wet := 0.0; var wind := 0.4; var fog := 0.0; var sea := 1.0
var t_cover := 0.30; var t_rain := 0.0; var t_wind := 0.4; var t_fog := 0.0; var weather_speed := 0.05
var flash := 0.0; var storm := false
var sun := DirectionalLight3D.new(); var moon := DirectionalLight3D.new(); var we := WorldEnvironment.new(); var e := Environment.new(); var sky := Sky.new(); var smat := ShaderMaterial.new(); var cam_attr := CameraAttributesPractical.new()
var time := 0.0; var night := 0.0; var sun_dir := Vector3.UP; var par := Vector4(); var sun_col := Vector3(); var off := Vector2(); var ocean: ShaderMaterial; var next_flash := 6.0; var frame := 0; var sky_age := 99.0; var exposure_mul := 1.0
signal thunder(dist: float)
func _ready() -> void:
	smat.shader = load("res://src/render/sky.gdshader"); smat.set_shader_parameter("vol", load("res://assets/baked/vol.res")); smat.set_shader_parameter("noise", load("res://assets/tex/noise.png"))
	sky.sky_material = smat; sky.radiance_size = Sky.RADIANCE_SIZE_128; sky.process_mode = Sky.PROCESS_MODE_INCREMENTAL
	e.background_mode = Environment.BG_SKY; e.sky = sky; e.ambient_light_source = Environment.AMBIENT_SOURCE_SKY; e.reflected_light_source = Environment.REFLECTION_SOURCE_SKY; e.ambient_light_energy = 1.0
	e.tonemap_mode = Environment.TONE_MAPPER_AGX; e.tonemap_exposure = 1.0; e.set("tonemap_agx_contrast", 1.52); e.set("tonemap_agx_white", 12.0)
	e.glow_enabled = true; e.glow_blend_mode = Environment.GLOW_BLEND_MODE_SOFTLIGHT; e.glow_blend_mode = Environment.GLOW_BLEND_MODE_SCREEN; e.glow_intensity = 0.42; e.glow_strength = 0.95; e.glow_bloom = 0.02; e.glow_hdr_threshold = 2.2; e.glow_hdr_scale = 1.6; e.glow_hdr_luminance_cap = 7.0
	for i in 7: e.set_glow_level(i, [0.0, 0.6, 0.8, 0.7, 0.5, 0.35, 0.2][i])
	e.adjustment_enabled = true; e.adjustment_contrast = 1.04; e.adjustment_saturation = 1.12
	e.fog_enabled = true; e.fog_mode = Environment.FOG_MODE_EXPONENTIAL; e.fog_aerial_perspective = 0.75; e.fog_sky_affect = 0.0; e.fog_density = 0.00022
	e.volumetric_fog_enabled = true; e.volumetric_fog_density = 0.004; e.volumetric_fog_length = 160.0; e.volumetric_fog_anisotropy = 0.55; e.volumetric_fog_gi_inject = 0.0; e.volumetric_fog_ambient_inject = 0.25; e.volumetric_fog_sky_affect = 0.0; e.volumetric_fog_detail_spread = 2.0
	we.environment = e; cam_attr.auto_exposure_enabled = false; we.camera_attributes = cam_attr; add_child(we)
	for l in [sun, moon]:
		l.shadow_enabled = true; l.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_4_SPLITS; l.directional_shadow_max_distance = 420.0; l.directional_shadow_split_1 = 0.045; l.directional_shadow_split_2 = 0.14; l.directional_shadow_split_3 = 0.40; l.directional_shadow_blend_splits = true; l.directional_shadow_fade_start = 0.85; l.shadow_bias = 0.04; l.shadow_normal_bias = 1.2; l.sky_mode = DirectionalLight3D.SKY_MODE_LIGHT_ONLY; l.light_volumetric_fog_energy = 0.6; add_child(l)
	sun.light_angular_distance = 0.5; moon.light_angular_distance = 0.0; moon.light_color = Color(0.60, 0.72, 1.0); moon.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS; moon.directional_shadow_max_distance = 160.0
	apply(true)
func set_weather(c: float, r: float, w: float, f: float, instant := false, orage := false) -> void:
	t_cover = c; t_rain = r; t_wind = w; t_fog = f; storm = orage
	if instant: cover = c; rain = r; wind = w; fog = f; wet = 1.0 if r > 0.05 else 0.0; apply(true)
func dir_at(h: float) -> Vector3: # latitude 43°, été
	var a := (h - 13.0) / 24.0 * TAU; var dec := deg_to_rad(18.0); var lat := deg_to_rad(43.3); var y := sin(lat) * sin(dec) + cos(lat) * cos(dec) * cos(a); var x := -cos(dec) * sin(a); var z := sin(lat) * cos(dec) * cos(a) - cos(lat) * sin(dec); return Vector3(x, y, z).normalized()
func _process(dt: float) -> void:
	time += dt; hour = fposmod(hour + speed * dt, 24.0); var k := weather_speed * dt; cover = move_toward(cover, t_cover, k); rain = move_toward(rain, t_rain, k); wind = move_toward(wind, t_wind, k); fog = move_toward(fog, t_fog, k); wet = move_toward(wet, 1.0 if rain > 0.05 else 0.0, dt * (0.08 if rain > 0.05 else 0.012))
	if storm:
		next_flash -= dt
		if next_flash < 0: next_flash = randf_range(5, 14); flash = 1.0; thunder.emit(randf_range(300, 1800))
	flash = maxf(0.0, flash - dt * (2.6 if flash > 0.55 else 1.5)); off += Vector2(14, 5) * dt * (0.5 + wind * 2.0); apply()
func apply(force := false) -> void:
	frame += 1; sun_dir = dir_at(hour); var sy := sun_dir.y; night = smoothstep(0.06, -0.10, sy); if cover > 0.8: night = maxf(night, smoothstep(0.22, -0.02, sy))
	var md := Vector3(-0.45, 0.62, -0.62).normalized(); var turb := lerpf(3.2, 6.5, clampf(cover + fog, 0, 1)); par = Vector4(smoothstep(0.02, -0.16, sy), cover, flash * (0.6 + 0.4 * sin(time * 70.0)), turb)
	var am := 1.0 / maxf(sy + 0.12, 0.04); var ext := Vector3(exp(-0.045 * am), exp(-0.105 * am), exp(-0.215 * am)) * smoothstep(-0.03, 0.05, sy); var clear := 1.0 - smoothstep(0.55, 0.85, cover) * 0.97; sun_col = ext * 4.6 * clear
	var mx := maxf(sun_col.x, maxf(sun_col.y, sun_col.z)); sun.visible = mx > 0.01; if mx > 0.01: sun.light_color = Color(sun_col.x / mx, sun_col.y / mx, sun_col.z / mx).linear_to_srgb(); sun.light_energy = mx
	if sun_dir.y > -0.1: sun.look_at_from_position(Vector3.ZERO, -sun_dir, Vector3.UP if absf(sun_dir.y) < 0.99 else Vector3.RIGHT)
	moon.look_at_from_position(Vector3.ZERO, -md, Vector3.UP); moon.light_energy = (0.055 * par.x * (1.0 - 0.75 * smoothstep(0.5, 0.9, cover)) + flash * 1.1); moon.visible = moon.light_energy > 0.004 and not sun.visible
	smat.set_shader_parameter("sun_dir", sun_dir); smat.set_shader_parameter("par", par); smat.set_shader_parameter("moon_dir", md); smat.set_shader_parameter("cloud_off", off); smat.set_shader_parameter("frame", float(frame % 64)); smat.set_shader_parameter("sun_col", sun_col if sy > -0.05 else Vector3(0.05, 0.06, 0.08) * par.x + Vector3(0.10, 0.05, 0.025) * par.x)
	RenderingServer.global_shader_parameter_set("g_time", time); RenderingServer.global_shader_parameter_set("g_wet", wet); RenderingServer.global_shader_parameter_set("g_rain", rain); RenderingServer.global_shader_parameter_set("g_night", night); RenderingServer.global_shader_parameter_set("g_wind", Vector3(1.0, wind, 0.35))
	# brume : couleur prise à l'horizon
	var day := smoothstep(-0.10, 0.25, sy); var hz := Color(0.62, 0.72, 0.86).lerp(Color(0.98, 0.62, 0.38), smoothstep(0.30, 0.02, sy) * (1.0 - cover * 0.7)); hz = hz.lerp(Color(0.55, 0.60, 0.67), smoothstep(0.5, 0.9, cover)); e.fog_light_color = hz * (0.15 + 0.85 * day) if day > 0.02 else Color(0.10, 0.075, 0.06); e.fog_light_energy = lerpf(0.30, 0.85, day); e.fog_sun_scatter = 0.035 * day * clear; e.fog_density = 0.00011 + 0.0013 * fog + 0.0007 * rain
	e.volumetric_fog_density = 0.00022 + 0.012 * fog + 0.0030 * rain + 0.0012 * night; e.volumetric_fog_albedo = Color(0.95, 0.96, 1.0)
	e.set("tonemap_agx_contrast", lerpf(1.72, 1.32, night)); e.tonemap_exposure = exposure_mul * lerpf(1.95, 0.72, smoothstep(-0.12, 0.35, sy)) * lerpf(1.0, 0.84, smoothstep(0.35, 0.85, sy)) * (1.0 + 0.35 * smoothstep(0.6, 1.0, cover) * day); if ocean: ocean.set_shader_parameter("amp", (0.45 + 1.5 * wind) * sea)
func quality(p: Dictionary, rt_on: bool) -> void:
	e.volumetric_fog_enabled = p.vf; sun.directional_shadow_max_distance = p.dist; e.ssao_enabled = not rt_on; e.ssr_enabled = not rt_on; e.sdfgi_enabled = not rt_on and p.vf; e.sdfgi_use_occlusion = true; e.sdfgi_cascades = 4; e.sdfgi_min_cell_size = 0.3; sky.radiance_size = Sky.RADIANCE_SIZE_256 if p.vf else Sky.RADIANCE_SIZE_128
