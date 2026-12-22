class_name Traffic extends Node3D
## Circulation : voitures vivantes, voitures garées volables, conducteurs visibles, gestion rail/physique.
var list: Array[Car] = []; var cd := 0.0; var density := 1.0; var enabled := true; var frame := 0; var parked: PackedFloat32Array; var pcell := {}; var pmm := {}; var live := {}; var gone := {}; var drivers: Array[Npc] = []; var cell_of := []
const KINDS := ["compacte", "compacte", "compacte", "berline", "berline", "suv", "suv", "fourgon", "coupe"]
func setup() -> void:
	parked = FileAccess.get_file_as_bytes(World.W + "parked.bin").to_float32_array(); CarLib.load_all(); var groups := {}
	for i in parked.size() / 4:
		var x := parked[i * 4]; var z := parked[i * 4 + 1]; var r := parked[i * 4 + 3]; var k: String = KINDS[int(r * 899.0) % 9]; var c := Vector2i(floori(x / 160.0), floori(z / 160.0)); var key := [c, k]; if not groups.has(key): groups[key] = []
		groups[key].append(i); var pc := Vector2i(floori(x / 40.0), floori(z / 40.0)); if not pcell.has(pc): pcell[pc] = []
		pcell[pc].append(i)
	for key in groups:
		var L: Array = groups[key]; var k: String = key[1]; var body := _mm(CarLib.meshes[k + "*"], L.size(), true); var rim := int(CarLib.info[k].rim); var wh := _mm(CarLib.meshes["roue%d" % rim], L.size() * 4, false); wh[1].visibility_range_end = 110.0; body[1].visibility_range_end = 420.0
		var ws: float = CarLib.info[k].wr / [0.315, 0.35, 0.35, 0.345][rim]; var wp := CarLib.wheel_pos(k)
		for j in L.size():
			var i: int = L[j]; var t := ptf(i); var r := parked[i * 4 + 3]; var ci := int(r * 9973.0) % 14; body[0].set_instance_transform(j, t); var col: Color = CarLib.COLORS[ci]; body[0].set_instance_color(j, col); body[0].set_instance_custom_data(j, Color(int(r * 777.0) % 16, fmod(r * 31.0, 1.0) * 0.5, CarLib.METAL[ci], 0)); pmm[i] = [body[0], wh[0], j, k, ci]
			for q in 4: wh[0].set_instance_transform(j * 4 + q, t * Transform3D(Basis(Vector3.UP, PI if q % 2 == 1 else 0.0).scaled(Vector3.ONE * ws), wp[q]))
func ptf(i: int) -> Transform3D: return Transform3D(Basis(Vector3.UP, parked[i * 4 + 2]), Vector3(parked[i * 4], 0.0, parked[i * 4 + 1]))
func _mm(m: Mesh, n: int, col: bool) -> Array:
	var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.use_colors = col; mm.use_custom_data = col; mm.mesh = m; mm.instance_count = n; var mi := MultiMeshInstance3D.new(); mi.multimesh = mm; add_child(mi); return [mm, mi]
func _hide(i: int, on: bool) -> void:
	var a: Array = pmm[i]; var t := ptf(i) if not on else Transform3D(Basis.from_scale(Vector3.ONE * 0.0001), Vector3(parked[i * 4], -60, parked[i * 4 + 1])); a[0].set_instance_transform(a[2], t); var rim := int(CarLib.info[a[3]].rim); var ws: float = CarLib.info[a[3]].wr / [0.315, 0.35, 0.35, 0.345][rim]; var wp := CarLib.wheel_pos(a[3])
	for q in 4: a[1].set_instance_transform(a[2] * 4 + q, t * Transform3D(Basis(Vector3.UP, PI if q % 2 == 1 else 0.0).scaled(Vector3.ONE * ws), wp[q]))
func _park(c: Vector3) -> void: ## échange les voitures garées proches contre de vraies voitures
	var cc := Vector2i(floori(c.x / 40.0), floori(c.z / 40.0)); var best := -1; var bd := 34.0 + G.player.velocity.length() if G.player.car == null else 52.0
	for dx in range(-2, 3): for dz in range(-2, 3):
		for i in pcell.get(cc + Vector2i(dx, dz), []): if not live.has(i) and not gone.has(i): var d := Vector2(parked[i * 4] - c.x, parked[i * 4 + 1] - c.z).length(); if d < bd: bd = d; best = i
	if best >= 0: var a: Array = pmm[best]; var k := make(a[3], a[4], ptf(best)); k.vis.misc = Vector4(int(parked[best * 4 + 3] * 777.0) % 16, fmod(parked[best * 4 + 3] * 31.0, 1.0) * 0.5, 0, 0); k.vis.apply(); k.sleeping = true; k.hand = true; live[best] = k; _hide(best, true)
	for i in live:
		var k = live[i]; if not is_instance_valid(k): live.erase(i); gone[i] = 1; return
		if k.global_position.distance_to(c) <= 85.0: continue
		live.erase(i)
		if k.driver == null and k.global_position.distance_to(ptf(i).origin) < 0.8 and k.health > 95: k.queue_free(); _hide(i, false)
		else: gone[i] = 1; list.append(k)
		return
func make(kind: String, col := -1, t := Transform3D(), liv := 0) -> Car:
	if kind == "heros" and col < 0: col = 12
	var c := Car.new(); c.transform = t; add_child(c); c.setup(kind, col, liv); c.add_to_group("autos"); c.reset_physics_interpolation(); return c
func spawn_ai(p: Array, kind := "", col := -1, liv := 0) -> Car: ## p : [arête, sens, voie, u]
	var R: Roads = G.game.roads; var e: Dictionary = R.edges[p[0]]; var P := R.lane_pts(p[0], p[1], p[2]); var q := P[0].lerp(P[-1], p[3]) if P.size() == 2 else P[clampi(int(p[3] * P.size()), 0, P.size() - 2)]
	for c in get_tree().get_nodes_in_group("autos"): if c.global_position.distance_to(q) < 13.0: return null
	var cr := randf(); var c := make(kind if kind != "" else KINDS.pick_random(), col, Transform3D(Basis(), q), liv if liv > 0 else (2 if cr < 0.07 and kind == "" else 0)) if true else null; if c.livery == 2 and c.kind != "berline": var tr := c.transform; c.queue_free(); c.remove_from_group("autos"); c = make("berline", 0, tr, 2)
	var d := Driver.new(c); c.driver = null; c.set_rail(true); d.start_traffic(p[0], p[1], p[2], p[3]); d._rail(0.016); c.reset_physics_interpolation(); c.set_meta("ped", G.peds.models.pick_random() if G.peds and G.peds.models.size() else ""); list.append(c); return c
func _physics_process(dt: float) -> void:
	if G.player == null: return
	frame += 1; cd -= dt; var c: Vector3 = G.player.pos(); var phys: Array[Car] = []; var all := get_tree().get_nodes_in_group("autos")
	for k in all: if not k.rail and (k.driver != null or k.speed > 4.0) and k.speed > 2.5 and not k.freeze: phys.append(k)
	for i in all.size():
		var k: Car = all[i]; if k.ai == null: continue
		var d: Driver = k.ai; if (frame + i) % 6 == 0 and d.mode == "trafic": _gap(k, d, all)
		if d.mode == "trafic": if (frame + i) % 8 == 0: _switch(k, d, phys, c)
		d.tick(dt)
	if frame % 7 == 0: _park(c)
	if frame % 20 == 0: _drivers(c)
	if cd > 0 or not enabled: return
	cd = 0.2; var hr: float = G.sky.hour; var want := int(G.q().cars * density * (0.55 if hr < 6.0 or hr > 23.5 else 1.0)); var n := 0
	for i in range(list.size() - 1, -1, -1):
		var k := list[i]; if not is_instance_valid(k): list.remove_at(i); continue
		var dd := k.global_position.distance_to(c); if dd > 270.0 and not k.persistent and k.driver != G.player or (k.ai == null and dd > 160.0 and k.driver == null and not k.persistent) or (k.wreck and dd > 90): list.remove_at(i); kill(k); continue
		if k.ai: n += 1
	if n < want:
		var S: Array = G.game.roads.spawn_points(c, 95.0 if n > want / 2 else 60.0, 235.0); if S.size(): var s: Array = S.pick_random(); var cam: Camera3D = G.cam.cam; var e: Dictionary = G.game.roads.edges[s[0]]; var q: Vector3 = e.pts[0].lerp(e.pts[-1], s[3]); var ds := q.distance_to(cam.global_position); if ds > 170.0 or not cam.is_position_in_frustum(q): spawn_ai(s)
func kill(k: Car) -> void:
	if k.driver is Npc and k.driver != G.player: k.driver.queue_free()
	k.queue_free()
func _gap(k: Car, d: Driver, all: Array) -> void: ## distance au véhicule, piéton ou joueur devant
	d.gap = 99.0; d.gap_v = 0.0; var p := k.global_position; var f := k.forward(); var rx := k.global_basis.x; var reach := 12.0 + d.v * 2.4; var half: float = k.info.L * 0.5; var f2 := (d.at(d.s + minf(reach, 14.0)) - p); f2.y = 0; f2 = f2.normalized(); var r2 := Vector3(-f2.z, 0, f2.x)
	for o in all:
		if o == k: continue
		var q: Vector3 = o.global_position - p; if absf(q.x) > reach or absf(q.z) > reach: continue
		var a := q.dot(f2); if a < 0.5 or a > reach: continue
		var lat := absf(q.dot(r2)); var of: Vector3 = o.forward(); var al := absf(of.dot(f2)); var ext: float = o.info.W * al + o.info.L * 0.5 * (1.0 - al); if lat > ext + k.info.W + 0.25: continue
		if of.dot(f2) < -0.5 and lat > 1.2: continue
		if al < 0.4 and o.ai != null and o.ai.mode == "trafic" and a > 9.0: continue
		var g: float = a - half - (o.info.L * 0.5 * al + o.info.W * (1.0 - al)); if g < d.gap: d.gap = g; d.gap_v = maxf(0.0, o.linear_velocity.dot(f2) if not o.rail else o._pv.dot(f2))
	for n in get_tree().get_nodes_in_group("personnes"):
		if n.car: continue
		var q: Vector3 = n.global_position - p; var a := q.dot(f2); if a < 0.5 or a > reach or absf(q.dot(r2)) > 1.7 or absf(q.y) > 2.5: continue
		var g: float = a - half - 0.8; if g < d.gap: d.gap = g; d.gap_v = 0.0; if g < 7 and d.honk < 0 and d.v < 1.0 and n == G.player: d.honk = randf_range(2.5, 6.0); Snd.at("klaxon", p + Vector3.UP, -3, randf_range(0.85, 1.15))
	if d.panic > 0: d.gap = maxf(d.gap, 6.0 if d.gap > 1.5 else d.gap)
func _switch(k: Car, d: Driver, phys: Array[Car], c: Vector3) -> void:
	if k.rail:
		for o in phys: if o != k: var q: Vector3 = k.global_position - o.global_position; var L := q.length(); if L < 11.0 or (L < 34.0 and o.linear_velocity.dot(q / L) > L * 0.9): k.set_rail(false); return
		if d.panic > 0: k.set_rail(false)
	elif not k.wreck and k.global_basis.y.y > 0.97 and k.health > 30 and k.global_position.distance_to(c) > 48.0 and d.panic <= 0 and d.P.size() > 2:
		for o in phys: if o != k and o.global_position.distance_to(k.global_position) < 30.0: return
		if d.at(d.s).distance_to(k.global_position) < 0.7 and d.dir_at(d.s).dot(k.forward()) > 0.98: d.v = maxf(0, k.fwd_speed); k.set_rail(true)
func _drivers(c: Vector3) -> void: ## silhouettes au volant des voitures proches
	for i in range(drivers.size() - 1, -1, -1):
		var n := drivers[i]; if not is_instance_valid(n) or n.dead or n.car == null: drivers.remove_at(i); continue
		if n.car.global_position.distance_to(c) > 60.0: n.car.driver = null; n.queue_free(); drivers.remove_at(i)
	if drivers.size() >= 5 + 3 * int(G.cfg.quality): return
	if G.peds.models.is_empty(): return
	for k in list:
		if not is_instance_valid(k) or k.ai == null or k.driver != null or k.wreck or k.global_position.distance_to(c) > 48.0: continue
		if k.get_meta("ped", "") == "": k.set_meta("ped", G.peds.models.pick_random())
		var n := Npc.new(); n.position = k.global_position; add_child(n); n.setup(k.get_meta("ped")); n.board(k, 0); drivers.append(n); return
func clear(all := false) -> void:
	for k in list: if is_instance_valid(k) and k.driver != G.player and (all or not k.persistent): kill(k)
	list = list.filter(func(k) -> bool: return is_instance_valid(k) and not k.is_queued_for_deletion())
func clear_around(p: Vector3, r: float) -> void: for k in list.duplicate(): if is_instance_valid(k) and not k.persistent and k.driver != G.player and k.global_position.distance_to(p) < r: list.erase(k); kill(k)
