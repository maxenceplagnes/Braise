extends Node3D
# gd --path . res://src/tools/shot.tscn -- out=dossier heure=17.6 meteo=clair rt=1 vues=0,1,2 n=40
var V := [[Vector3(-250, 30, 75), Vector3(-20, 8, 60)], [Vector3(-90, 1.8, 40), Vector3(-90, 6, -120)], [Vector3(-160, 1.75, -128), Vector3(-60, 8, -132)], [Vector3(250, 90, 420), Vector3(-60, 10, 40)], [Vector3(-545, 1.8, -400), Vector3(-560, 40, -600)], [Vector3(560, 4, 266), Vector3(900, 30, 330)], [Vector3(150, 2, 60), Vector3(150, 6, -120)], [Vector3(1420, 60, 560), Vector3(700, 40, 100)], [Vector3(-20, 3, 20), Vector3(-20, 20, 260)], [Vector3(-400, 14, 250), Vector3(-200, 10, 300)], [Vector3(-149, 1.7, -130.5), Vector3(-144.6, 0.9, -122)], [Vector3(-141, 1.5, -111), Vector3(-146, 0.8, -120)], [Vector3(-154.0, 1.35, -127.2), Vector3(-150, 0.7, -124)], [Vector3(-149.4, 1.55, -125.6), Vector3(-149.2, 1.0, -120)], [Vector3(-151.4, 1.62, -122.4), Vector3(-151.4, 1.55, -121)]]
func arg(k: String, d: String) -> String:
	for a in OS.get_cmdline_user_args(): if a.begins_with(k + "="): return a.substr(k.length() + 1)
	return d
func _ready() -> void:
	var out := arg("out", "/tmp"); var sk := Sky3.new(); add_child(sk); var w := World.new(); add_child(w); var t0 := Time.get_ticks_msec(); await w.build(); print("monde chargé en ", Time.get_ticks_msec() - t0, " ms"); w.env = sk; sk.ocean = w.mats.ocean; sk.hour = float(arg("heure", "17.6"))
	match arg("meteo", "clair"):
		"pluie": sk.set_weather(0.95, 0.8, 0.7, 0.25, true)
		"gris": sk.set_weather(0.85, 0, 0.5, 0.1, true)
		_: sk.set_weather(float(arg("nuages", "0.34")), 0, 0.4, 0.0, true)
	var cam := Camera3D.new(); cam.fov = 62; cam.far = 9000; cam.near = 0.08; add_child(cam); cam.make_current(); var rt = null
	if arg("rt", "1") == "1" and ResourceLoader.exists("res://src/render/rt/rt_scene.gd"): rt = load("res://src/render/rt/rt_scene.gd").new(); add_child(rt); rt.setup(w, sk, cam)
	if arg("gens", "0") == "1": gens(rt)
	if arg("autos", "0") == "1": autos(rt)
	if arg("route", "") != "": # le coupé posé sur la voie la plus proche ; cam= devient relatif à la voiture
		var f := arg("route", "").split_floats(","); var rd := Roads.new(w.city); var n: Array = rd.nearest_lane(Vector3(f[0], f[1], f[2])); var c := CarVisual.new(); add_child(c); c.setup("heros", CarLib.COLORS[12], CarLib.METAL[12], 0); var dv: Vector3 = n[5]; if f.size() > 3: dv = dv.rotated(Vector3.UP, f[3])
		c.transform = Transform3D(Basis.looking_at(dv), n[4]); c.set_lights(1.0, 0.0, 0, 0, 0.0); cars.append(c); car_t = c.transform; if rt: rt.providers.append(self)
		print("voiture ", n[4], " ", dv)
	print("rt=", rt != null and rt.ok); if arg("taa", "1") == "1": get_viewport().use_taa = true
	if arg("fsr", "0") != "0": get_viewport().scaling_3d_mode = Viewport.SCALING_3D_MODE_FSR2; get_viewport().scaling_3d_scale = float(arg("fsr", "1"))
	if rt: rt.q_scale = int(arg("q", "1"))
	for i in arg("vues", "0,1,2").split(","):
		var v = V[int(i)]; if arg("cam", "") != "": var f := arg("cam", "").split_floats(","); v = [Vector3(f[0], f[1], f[2]), Vector3(f[3], f[4], f[5])]; if arg("route", "") != "": v = [car_t * v[0], car_t * v[1]]
		cam.look_at_from_position(v[0], v[1]); var t1 := Time.get_ticks_msec(); var n := int(arg("n", "30"))
		for k in n: await get_tree().process_frame
		await RenderingServer.frame_post_draw; get_viewport().get_texture().get_image().save_png(out + "/v%s%s.png" % [i, arg("suf", "")]); print("vue ", i, " ", (Time.get_ticks_msec() - t1) / n, " ms/image, tracés ", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME), " tris ", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME))
	get_tree().quit()
var cars: Array[CarVisual] = []; var car_t := Transform3D()
func autos(rt) -> void:
	var ks := ["heros", "berline", "suv", "fourgon", "coupe", "berline", "berline"]; var P := Vector3(-150, 0.15, -124)
	for i in ks.size(): var c := CarVisual.new(); add_child(c); c.setup(ks[i], CarLib.COLORS[[12, 6, 1, 0, 8, 0, 2][i]], CarLib.METAL[[12, 6, 1, 0, 8, 0, 2][i]], 1 if i == 5 else (2 if i == 6 else 0)); c.position = P + Vector3((i % 4) * 3.4, 0, (i / 4) * 6.5); c.rotation.y = 0.5 if i < 4 else 0.5 + PI; c.set_lights(1.0 if arg("phares", "0") == "1" else 0.0, 0.0, 0, 0, 1.0); cars.append(c); if arg("phares", "0") == "1": c.add_headlights()
	if arg("choc", "0") == "1": cars[0].hit(Vector3(0.7, 0.6, -1.8), 0.9); cars[0].hit(Vector3(-0.8, 0.6, 0.2), 0.6)
	if rt: rt.providers.append(self)
func rt_fill(rt: RTScene) -> void:
	for i in cars.size(): var c := cars[i]; rt.inst(c.kind, c.global_transform, c.paint, c.lights.x, c.lights.x * 0.3, 4 << (i % 6)); rt.obb(c.rt_box(), c.rt_box(), 4 << (i % 6))
var hum: Array[Human] = []
func gens(rt) -> void:
	var cast := ["elias", "ines", "vasco", "castellan", "roussel", "sandro", "vidal", "cop1", "goon1", "swat", "pf03", "pm05"]; var P := Vector3(-152, 0.15, -121)
	for i in cast.size():
		var h := Human.new(); add_child(h); h.setup(cast[i]); h.position = P + Vector3((i % 6) * 1.1, 0, (i / 6) * 2.6); h.rotation.y = 0.15; h.speed = [0, 0, 0, 0, 1.4, 3.1, 0, 0, 0, 0, 0, 5.4][i]; hum.append(h)
	hum[0].give("pistolet"); hum[0].rig.aim = 1.0; hum[1].act("gestic_talk_neutral_01"); hum[2].act("cell_phone_talk_01"); hum[8].give("smg"); hum[8].rig.aim = 1.0; hum[9].give("fusil"); hum[9].rig.aim = 1.0; hum[9].rig.crouch = 1.0; hum[7].rig.punch = 0.5; hum[1].shape("AA_VI_10_aa", 1.0)
	for h in hum: for q in 20: h.tick(0.05)
	if arg("mort", "0") == "1": hum[3].ragdoll(Vector3(0, 1, 3), Vector3(0, 2, 20), hum[3].position + Vector3(0, 1.4, 0))
	if rt: for h in hum: rt.providers.append(h)
