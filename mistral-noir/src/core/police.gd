class_name Police extends Node3D
## Indice de recherche (0 à 5), patrouilles, barrages, hélicoptère, arrestation.
signal level_changed(l: int); signal lost; signal busted
var level := 0; var heat := 0.0; var enabled := true; var max_level := 5; var seen := false; var unseen := 0.0; var last_pos := Vector3(); var units: Array = []; var foot: Array[Npc] = []; var cd := 0.0; var chk := 0.0; var cuff := 0.0; var shot_t := 99.0; var block_cd := 0.0; var heli: Node3D; var lock_level := 0; var say_cd := 0.0
const TH := [0.0, 0.8, 2.2, 5.0, 10.0, 18.0]; const NB := [0, 2, 3, 4, 5, 6]
func crime(a: float, p: Vector3) -> void:
	if not enabled or a <= 0.0: return
	var w := level > 0; for n in get_tree().get_nodes_in_group("personnes"): if n is Npc and not n.dead and n.role in ["ped", "cop"] and n.global_position.distance_to(p) < (70.0 if n.role == "cop" else 38.0): w = true; break
	if not w and a < 2.0: return
	heat = minf(heat + a, 24.0); var l := 0; for i in 6: if heat >= TH[i]: l = i
	last_pos = p; if level > 0: unseen = 0.0
	G.peds.scare(p, 26.0 if a > 0.5 else 8.0)
	set_level(mini(maxi(l, level), max_level))
func shots(p: Vector3) -> void: shot_t = 0.0; crime(0.06 if level > 0 else 0.35, p)
func set_level(l: int) -> void:
	if l == level: return
	var up := l > level; level = l; heat = maxf(heat, TH[l]) if l > 0 else 0.0; unseen = 0.0; if up and l > 0: last_pos = G.player.pos(); if say_cd <= 0: say_cd = 6.0; Snd.bark("radio%d" % mini(l, 4), Vector3.INF)
	level_changed.emit(l)
	if l == 0: stand_down()
func stand_down() -> void:
	for u in units:
		if not is_instance_valid(u) or u.ai == null: continue
		u.siren = false; u.ai.mode = "route"; u.ai.max_v = 12.0; u.persistent = false; u.ai.set_path(G.game.roads.route(u.global_position, u.global_position + Vector3(randf_range(-300, 300), 0, randf_range(-300, 300)), u.forward()))
	for n in foot: if is_instance_valid(n) and not n.dead: n.aware = false; n.target = null; n.h.rig.aim = 0; n.st = "pose"
	units.clear(); if heli: heli.queue_free(); heli = null
func clear() -> void:
	for u in units: if is_instance_valid(u): _scrap(u)
	for n in foot: if is_instance_valid(n): n.queue_free()
	units.clear(); foot.clear(); level = 0; heat = 0; cuff = 0; if heli: heli.queue_free(); heli = null
	level_changed.emit(0)
func _physics_process(dt: float) -> void:
	shot_t += dt; say_cd -= dt; if level == 0 or G.player == null or G.player.dead: cuff = 0.0; return
	cd -= dt; chk -= dt; block_cd -= dt; var pl: Player = G.player; var pp := pl.pos()
	if chk < 0:
		chk = 0.3; seen = false
		for n in foot: if is_instance_valid(n) and not n.dead and n.global_position.distance_to(pp) < 60 and n._los(pl): seen = true
		for u in units: if is_instance_valid(u) and u.driver != null and not u.wreck and u.global_position.distance_to(pp) < 75.0 and Combat.ray(u.global_position + Vector3.UP * 1.5, pp + Vector3.UP * 1.2, [], 1).is_empty(): seen = true
		if heli and Vector2(heli.global_position.x - pp.x, heli.global_position.z - pp.z).length() < 90: seen = true
		if seen: last_pos = pp
		_crews(pl, pp)
	if seen:
		unseen = 0.0; if shot_t < 1.0: heat = minf(24.0, heat + dt * 0.12)
		var l := 0; for i in 6: if heat >= TH[i]: l = i
		if l > level and l <= max_level: set_level(l)
	else: unseen += dt
	if unseen > 9.0 + 5.0 * level and lock_level == 0: set_level(0); lost.emit(); return
	if cd < 0: cd = 1.4; _spawn(pp)
	if level >= 3 and pl.car and pl.car.speed > 14 and block_cd < 0: block_cd = 38.0; _roadblock(pl.car)
	if level >= 4 and heli == null: heli = Heli.new(); add_child(heli); heli.position = pp + Vector3(160, 70, 120)
	elif level < 3 and heli: heli.queue_free(); heli = null
	# arrestation
	var close := false; for n in foot: if is_instance_valid(n) and not n.dead and n.global_position.distance_to(pp) < 2.6: close = true
	if close and level <= 2 and shot_t > 3.0 and ((pl.car == null and pl.velocity.length() < 1.2) or (pl.car and pl.car.speed < 1.0)):
		cuff += dt; if cuff > 1.5: cuff = 0; busted.emit()
	else: cuff = maxf(0.0, cuff - dt)
func _scrap(u: Car) -> void:
	for n in u.get_meta("crew", []): if is_instance_valid(n) and n.car == u: n.queue_free()
	if u.driver != G.player: u.queue_free()
func _spawn(pp: Vector3) -> void:
	units = units.filter(func(u) -> bool: return is_instance_valid(u) and not u.wreck); foot = foot.filter(func(n) -> bool: return is_instance_valid(n) and not n.dead)
	for u in units: if u.global_position.distance_to(pp) > 330.0 and u.driver != G.player: units.erase(u); _scrap(u); return
	if units.size() >= NB[level]: return
	var S: Array = G.game.roads.spawn_points(last_pos, 70.0, 170.0); S = S.filter(func(s: Array) -> bool: var e: Dictionary = G.game.roads.edges[s[0]]; var q: Vector3 = e.pts[0].lerp(e.pts[-1], s[3]); return q.distance_to(pp) > 65.0 and (not G.cam.cam.is_position_in_frustum(q) or q.distance_to(pp) > 150.0))
	if S.is_empty(): return
	unit(S.pick_random())
func unit(s: Array, swat := level >= 4) -> Car:
	var c: Car = G.traffic.spawn_ai(s, "suv" if swat and randf() < 0.6 else "berline", 0, 1); if c == null: return null
	G.traffic.list.erase(c); c.set_rail(false); c.ai.mode = "poursuite"; c.ai.target = G.player; c.ai.max_v = [0, 24, 28, 32, 36, 40][level] if level > 0 else 20.0; c.ai.skill = 1.15; c.ai.repath = 0.0; c.siren = true; c.persistent = true; units.append(c); crew(c, swat); return c
func crew(c: Car, swat := false) -> void:
	var L := []; for i in 2: var n := Npc.new(); n.position = c.global_position; G.game.add_child(n); n.setup("swat" if swat else "cop%d" % randi_range(1, 3), "cop", ("fusil" if randf() < 0.5 else "smg") if swat else "pistolet"); n.hp = 160.0 if swat else 100.0; n.board(c, i); n.acc = 1.1 if swat else 0.85; n.target = G.player; n.aware = true; n.arrest = level == 1; L.append(n)
	c.set_meta("crew", L)
func _crews(pl: Player, pp: Vector3) -> void: ## descendre, remonter, tirer ou arrêter
	var arr: bool = level == 1 or (level == 2 and shot_t > 12.0 and pl.weapon == "poings"); var tgt_slow: bool = pl.car == null or pl.car.speed < 2.0
	for u in units:
		if not is_instance_valid(u) or u.wreck: continue
		var crw: Array = u.get_meta("crew", []); var d: float = u.global_position.distance_to(pp); if u.ai: u.ai.target = pl.car if pl.car else pl; u.ai.max_v = [0, 24, 28, 33, 38, 42][level] * (1.1 if d > 90 else 1.0)
		if tgt_slow and d < (13.0 if pl.car else 17.0) and u.speed < 7.0 and u.driver is Npc:
			u.ai.hold = true
			for n in crw: if is_instance_valid(n) and not n.dead and n.car == u and u.speed < 3.0: n.alight(); n.st = "pose"; n.tm = 0.1; n.react = 0.5; if not n in foot: foot.append(n)
		elif not tgt_slow and d > 14.0 and u.ai and u.driver == null: # remonte en voiture
			var k := 0
			for n in crw:
				if not is_instance_valid(n) or n.dead or n.car != null: continue
				if n.global_position.distance_to(u.global_position) < 3.4: n.board(u, 0 if u.driver == null else 1); n.h.rig.aim = 0; foot.erase(n)
				else: n.walk_to(u.door(k), true); n.tm = 2.0; n.spd = 4.8
				k += 1
			u.ai.hold = u.driver == null
		elif u.driver is Npc: u.ai.hold = false
	for n in foot: if is_instance_valid(n) and not n.dead: n.arrest = arr; n.target = pl; n.aware = true; if arr and n.car == null and n.global_position.distance_to(pp) > 1.8 and n.tm < 0.4: n.walk_to(pp, true); n.spd = 4.4; n.tm = 0.9
	if level > 1 or not tgt_slow: G.game.nav.area(pp, 60.0) if tgt_slow and foot.size() else null
	for i in range(foot.size() - 1, -1, -1): if is_instance_valid(foot[i]) and foot[i].global_position.distance_to(pp) > 130.0: foot[i].queue_free(); foot.remove_at(i)
func _roadblock(c: Car) -> void:
	var fw := c.linear_velocity.normalized(); var a: Array = G.game.roads.nearest_lane(c.global_position + fw * 170.0); if a.is_empty() or a[3] > 12.0: return
	var e: Dictionary = G.game.roads.edges[a[0]]; var P: PackedVector3Array = e.pts; var q: Vector3 = a[4]; var d: Vector3 = a[5]; var r := Vector3(-d.z, 0, d.x); if absf(d.dot(fw)) < 0.6: return
	var mid := q - r * (G.game.roads.lane_off(e, a[2])) if true else q; for i in 2:
		var p: Vector3 = mid + r * (-2.7 if i == 0 else 2.7) + d * i * 1.5 + Vector3.UP * 0.15; var k: Car = G.traffic.make("berline", 0, Transform3D(Basis.looking_at(r if i == 0 else -r), p), 1); k.siren = true; k.hand = true; k.persistent = true; units.append(k); k.set_meta("crew", [])
		var n := Npc.new(); n.position = p + d * signf(fw.dot(d)) * 2.4 + r * (i * 2 - 1) * 1.0; G.game.add_child(n); n.setup("cop%d" % randi_range(1, 3), "cop", "pistolet"); n.target = G.player; n.aware = true; foot.append(n)
class Heli extends Node3D:
	var rot: Node3D; var trot: Node3D; var spot := SpotLight3D.new(); var v := Vector3(); var t := 0.0; var beam: Vector3; var snd: AudioStreamPlayer3D
	func _box(s: Vector3, p: Vector3, m: Material, shape := 0) -> MeshInstance3D:
		var mi := MeshInstance3D.new(); var me: PrimitiveMesh; if shape == 1: var c := CapsuleMesh.new(); c.radius = 0.5; c.height = 2.0; me = c
		elif shape == 2: var c := CylinderMesh.new(); c.top_radius = 0.18; c.bottom_radius = 0.42; c.height = 1.0; me = c
		else: me = BoxMesh.new()
		me.material = m; mi.mesh = me; mi.scale = s; mi.position = p; add_child(mi); return mi
	func _ready() -> void:
		var b := StandardMaterial3D.new(); b.albedo_color = Color(0.03, 0.06, 0.16); b.metallic = 0.4; b.roughness = 0.3; b.clearcoat_enabled = true; var g := StandardMaterial3D.new(); g.albedo_color = Color(0.01, 0.012, 0.015); g.roughness = 0.05; g.metallic = 0.6; var k := StandardMaterial3D.new(); k.albedo_color = Color(0.03, 0.03, 0.03); k.roughness = 0.6; var w := StandardMaterial3D.new(); w.albedo_color = Color(0.85, 0.85, 0.85); w.roughness = 0.35
		var f := _box(Vector3(1.75, 2.2, 1.9), Vector3(0, 0, -0.6), b, 1); f.rotation.x = PI / 2; var n := _box(Vector3(1.62, 1.35, 1.6), Vector3(0, 0.05, -1.75), g, 1); n.rotation.x = PI / 2; var tl := _box(Vector3(1.1, 5.2, 1.1), Vector3(0, 0.35, 3.9), b, 2); tl.rotation.x = PI / 2; _box(Vector3(0.12, 1.5, 0.8), Vector3(0, 0.95, 6.3), w); _box(Vector3(1.9, 0.08, 0.45), Vector3(0, 0.4, 5.3), w); _box(Vector3(1.2, 0.6, 2.0), Vector3(0, 1.05, 0.0), b); _box(Vector3(1.78, 0.16, 2.6), Vector3(0, -0.2, -0.4), w)
		for s in [-1, 1]: _box(Vector3(0.09, 0.09, 3.4), Vector3(s * 1.0, -1.45, -0.5), k); _box(Vector3(0.07, 0.75, 0.07), Vector3(s * 0.9, -1.1, -1.3), k); _box(Vector3(0.07, 0.75, 0.07), Vector3(s * 0.9, -1.1, 0.4), k)
		rot = Node3D.new(); rot.position = Vector3(0, 1.6, 0); add_child(rot); for i in 4: var bl := _box(Vector3(0.28, 0.03, 5.2), Vector3(), k); remove_child(bl); bl.position = Vector3(0, 0, 2.6).rotated(Vector3.UP, i * PI / 2); bl.rotation.y = i * PI / 2; rot.add_child(bl)
		trot = Node3D.new(); trot.position = Vector3(0.2, 0.95, 6.35); add_child(trot); for i in 2: var bl := _box(Vector3(0.03, 1.6, 0.14), Vector3(), k); remove_child(bl); bl.rotation.x = i * PI / 2; trot.add_child(bl)
		spot.spot_range = 160; spot.spot_angle = 7.5; spot.light_energy = 130; spot.light_color = Color(0.86, 0.93, 1.0); spot.spot_attenuation = 1.2; spot.shadow_enabled = true; spot.light_volumetric_fog_energy = 1.2; spot.position = Vector3(0, -0.9, -2.0); add_child(spot); var rl := OmniLight3D.new(); rl.light_color = Color(1, 0.05, 0.05); rl.omni_range = 7; rl.light_energy = 2; rl.position = Vector3(0, -1, 2); add_child(rl); snd = Snd.loop3d("helico", self, 4.0, 60.0)
	func _physics_process(dt: float) -> void:
		t += dt; if G.player == null: return
		var pp: Vector3 = G.police.last_pos if not G.police.seen else G.player.pos(); var tv: Vector3 = G.player.car.linear_velocity if G.player.car and G.police.seen else Vector3.ZERO; var want := pp + tv * 0.9 + Vector3(cos(t * 0.12) * 34.0, 46.0, sin(t * 0.12) * 34.0); want.y = maxf(want.y, G.world.height(want.x, want.z) + 38.0 if want.x > 520 else 46.0 if want.x > -350 else 52.0); v = v.lerp((want - global_position).limit_length(52.0) * 0.7, 1.0 - exp(-dt * 0.9)); global_position += v * dt; var f := pp - global_position; f.y = 0; var y := atan2(-f.x, -f.z); rotation.y = lerp_angle(rotation.y, y, 1.0 - exp(-dt * 1.2)); var lv := global_basis.inverse() * v; rotation.x = lerpf(rotation.x, clampf(lv.z * 0.010, -0.35, 0.35), dt * 2); rotation.z = lerpf(rotation.z, clampf(-lv.x * 0.010, -0.35, 0.35), dt * 2)
		beam = beam.lerp(pp + tv * 0.12 + Vector3(sin(t * 0.9), 0, cos(t * 0.7)) * (0.8 if G.police.seen else 14.0), 1.0 - exp(-dt * 3.0)); spot.look_at(beam); spot.light_energy = 130.0 if G.sky.night > 0.2 else 0.0; rot.rotation.y += dt * 38.0; trot.rotation.x += dt * 60.0
