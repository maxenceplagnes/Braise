class_name CarLib
## Fabrique de véhicules : maillages partagés, matériaux par modèle, visuels.
static var info: Dictionary; static var meshes: Dictionary; static var mats := {}; static var hero_scene: PackedScene
const COLORS := [Color(0.82, 0.82, 0.80), Color(0.80, 0.80, 0.79), Color(0.015, 0.015, 0.018), Color(0.02, 0.022, 0.026), Color(0.30, 0.31, 0.33), Color(0.52, 0.53, 0.54), Color(0.10, 0.11, 0.12), Color(0.02, 0.06, 0.20), Color(0.36, 0.015, 0.015), Color(0.10, 0.02, 0.025), Color(0.02, 0.10, 0.12), Color(0.45, 0.38, 0.26), Color(0.86, 0.27, 0.015), Color(0.05, 0.10, 0.055)]
const METAL := [0.0, 0.8, 0.7, 0.0, 0.9, 1.0, 0.8, 0.8, 0.3, 0.7, 0.7, 0.8, 0.4, 0.5]
static func load_all() -> void:
	if not info.is_empty(): return
	info = JSON.parse_string(FileAccess.get_file_as_string("res://assets/cars/cars.json")); meshes = (load("res://assets/baked/cars.res") as MeshLib).meshes; var sh: Shader = load("res://src/render/car.gdshader"); var pl := load("res://assets/cars/plaques.png")
	info.heros = {L = 4.35, W = 1.05, H = 1.15, wb = 2.80, fo = 0.93, wr = 0.384, gc = 0.11, tx = 0.977, rim = -1, rt = [0, 0]}; hero_scene = load("res://assets/cars/heros.glb"); var hs: Shader = load("res://src/render/hero.gdshader"); var hp := ["paint", "carbone", "meca", "noir", "cuir", "cuir2", "tapis", "alu", "cadran", "phare", "stop", "cligno", "miroir", "disque", "jante", "jante2", "pneu"]
	for i in hp.size(): var m := ShaderMaterial.new(); m.shader = hs; m.set_shader_parameter("part", i); m.set_shader_parameter("occ", load("res://assets/cars/occlusion.jpg")); mats["m_" + hp[i]] = m
	var gm := ShaderMaterial.new(); gm.shader = load("res://src/render/glass.gdshader"); mats.m_vitre = gm
	var mk := func(part: int, multi := false, t := "") -> ShaderMaterial:
		var m := ShaderMaterial.new(); m.shader = sh; m.set_shader_parameter("part", part); m.set_shader_parameter("multi", multi); m.set_shader_parameter("plates", pl)
		if t != "": m.set_shader_parameter("mask", load("res://assets/cars/%s_m.png" % t)); m.set_shader_parameter("detail", load("res://assets/cars/%s_c.png" % t))
		return m
	for k in info: if k != "heros": mats[k] = mk.call(0, false, k); mats[k + "*"] = mk.call(0, true, k)
	mats.carpaint = mk.call(1); mats["carpaint*"] = mk.call(1, true); mats.gyro = mk.call(2); mats.taxisign = mk.call(3); mats.tyre = mk.call(4); mats.plate = mk.call(5); mats["plate*"] = mk.call(5, true); var pm := ShaderMaterial.new(); pm.shader = load("res://src/render/props.gdshader"); mats.props = pm
	for k in meshes:
		var m: ArrayMesh = meshes[k]
		for s in m.get_surface_count(): var n := m.surface_get_material(s).resource_name if m.surface_get_material(s) else m.surface_get_name(s); m.surface_set_name(s, n); m.surface_set_material(s, mats[k] if n == "carbody" else mats[n])
	for k in info.keys().filter(func(q: String) -> bool: return q != "heros"): # variante pour véhicules garés (MultiMesh)
		var src: ArrayMesh = meshes[k]; var d: ArrayMesh = src.duplicate(); for s in d.get_surface_count(): var n := src.surface_get_name(s); d.surface_set_material(s, mats[k + "*"] if n == "carbody" else (mats["carpaint*"] if n == "carpaint" else (mats["plate*"] if n == "plate" else mats[n])))
		meshes[k + "*"] = d
static func wheel_pos(k: String) -> Array: # avant gauche, avant droit, arrière gauche, arrière droit ; avant = -Z
	if k == "heros": return [Vector3(-0.975, 0.384, -1.486), Vector3(0.975, 0.384, -1.486), Vector3(-0.98, 0.384, 1.314), Vector3(0.98, 0.384, 1.314)]
	var i: Dictionary = info[k]; var zf: float = -(i.L / 2.0 - i.fo); var zr: float = zf + i.wb; return [Vector3(-i.tx, i.wr, zf), Vector3(i.tx, i.wr, zf), Vector3(-i.tx, i.wr, zr), Vector3(i.tx, i.wr, zr)]
