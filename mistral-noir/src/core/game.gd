class_name Game extends Node3D
## La partie : monde, joueur, circulation, police, météo, morts et arrestations.
var roads: Roads; var nav: Nav; var slow_lock := false; var car_grid := {}; var block_cells := {}; var fade_rect: ColorRect; var drops: Array[Node3D] = []; var lamp_pool: Array[SpotLight3D] = []; var weather_t := 200.0; var free_weather := true; var hour_speed := 24.0 / 2880.0; var lamp_cells := {}; var lamp_t := 0.0; var sirens: Array[OmniLight3D] = []; var started := false; var hero_car: Car
const EN := [17.0, 90.0, 26.0]; const LC := [Color(1, 0.60, 0.30), Color(1, 0.74, 0.46), Color(1, 0.85, 0.68)]; const LH := [5.2, 17.5, 8.0]
func boot() -> void:
	G.game = self; var sky := Sky3.new(); add_child(sky); G.sky = sky; var w := World.new(); G.world = w; add_child(w)
	if G.hud: w.progress.connect(G.hud.loading)
	await w.build(); w.env = sky; sky.ocean = w.mats.ocean
	roads = Roads.new(w.city); nav = Nav.new(); add_child(nav); for i in w.city.blocks.size():
		var b: Dictionary = w.city.blocks[i]
		for x in range(floori(b.x0 / 40.0), floori(b.x1 / 40.0) + 1): for z in range(floori(b.z0 / 40.0), floori(b.z1 / 40.0) + 1): var k := Vector2i(x, z); if not b.d in ["bassin", "docks"]: block_cells.get_or_add(k, []).append(b)
	G.cam = CamRig.new(); add_child(G.cam); G.fx = Fx.new(); add_child(G.fx); if RTScene.available() and not OS.get_cmdline_user_args().has("--no-rt"): var rt := RTScene.new(); add_child(rt); rt.setup(w, sky, G.cam.cam); G.rt = rt if rt.ok else null
	G.traffic = Traffic.new(); G.traffic.enabled = false; add_child(G.traffic); G.traffic.setup(); G.peds = Peds.new(); G.peds.enabled = false; add_child(G.peds); G.police = Police.new(); add_child(G.police); G.police.busted.connect(func() -> void: G.missions.on_arrest() if G.missions else null); _lamps()
	Human.load_lib(); for m in ["elias"]: Human.get_mats(m)
	var p := Player.new(); add_child(p); p.setup(); G.player = p; p.killed.connect(func() -> void: G.missions.on_death() if G.missions else null); p.control = false; sky.thunder.connect(func(d: float) -> void: get_tree().create_timer(d / 340.0).timeout.connect(func() -> void: Snd.thunder(d))); G.apply_gfx()
func start() -> void: started = true; G.traffic.enabled = true; G.peds.enabled = true
func _physics_process(dt: float) -> void:
	car_grid.clear()
	for c in get_tree().get_nodes_in_group("autos"): if c.speed > 0.8: var k := Vector2i(floori(c.global_position.x / 8.0), floori(c.global_position.z / 8.0)); car_grid.get_or_add(k, []).append(c)
	for i in range(drops.size() - 1, -1, -1):
		var d := drops[i]; if G.player and not G.player.dead and G.player.car == null and d.global_position.distance_to(G.player.global_position) < 1.5:
			var w: String = d.get_meta("w"); var n: int = d.get_meta("n"); G.player.add_weapon(w, n) if Combat.W.has(w) else null; Snd.ui("ramasse"); d.queue_free(); drops.remove_at(i); if G.hud: G.hud.tick_msg("%s  +%d" % [Combat.W[w].n, n])
		elif G.player and d.global_position.distance_to(G.player.pos()) > 120: d.queue_free(); drops.remove_at(i)
func _process(dt: float) -> void:
	if G.sky and started: G.sky.speed = hour_speed if free_weather else 0.0
	weather_t -= dt; if free_weather and weather_t < 0 and started: _weather()
	lamp_t -= dt; if lamp_t < 0 and G.cam: lamp_t = 0.25; _lamp_tick()
	_siren_tick()
func _weather() -> void:
	weather_t = randf_range(240, 480); var r := randf(); G.sky.weather_speed = 0.02
	if r < 0.62: G.sky.set_weather(randf_range(0.1, 0.5), 0, randf_range(0.2, 0.6), 0.0)
	elif r < 0.82: G.sky.set_weather(0.85, 0.0, 0.5, 0.15)
	else: G.sky.set_weather(0.95, randf_range(0.35, 0.8), 0.7, 0.25, false, r > 0.93)
func near_cars(p: Vector3) -> Array:
	if car_grid.is_empty(): return []
	var k := Vector2i(floori(p.x / 8.0), floori(p.z / 8.0)); var R := []
	for dx in range(-1, 2): for dz in range(-1, 2): var a = car_grid.get(k + Vector2i(dx, dz)); if a: R.append_array(a)
	return R
func on_sidewalk(p: Vector3) -> bool:
	for b in block_cells.get(Vector2i(floori(p.x / 40.0), floori(p.z / 40.0)), []): if p.x > b.x0 and p.x < b.x1 and p.z > b.z0 and p.z < b.z1: return true
	return false
func can_cross(a: Vector3, b: Vector3) -> bool: var n := roads.near_node((a + b) * 0.5); return not roads.nodes[n].light or roads.green(n, absf(b.x - a.x) > absf(b.z - a.z)) == 2
func noise(p: Vector3, r: float, who: Node) -> void:
	for n in get_tree().get_nodes_in_group("personnes"):
		if not n is Npc or n.dead or n == who: continue
		var d: float = n.global_position.distance_to(p); if d > r: continue
		if n.role == "ped" and r > 20: n.panic(p)
		elif n.role == "goon" and not n.aware and who is Player:
			n.last_seen = p; n.target = who; if r > 20: n.alert()
		elif n.role == "goon" and not n.aware and d < r: n.look_at_p(p)
	if r > 20: for c in get_tree().get_nodes_in_group("autos"): if c.ai and c.ai.mode == "trafic" and c.global_position.distance_to(p) < 32: c.ai.panic = 14.0
func drop(w: String, p: Vector3, n: int) -> void:
	var o := Node3D.new(); add_child(o); var m := MeshInstance3D.new(); m.mesh = Human.item_mesh(w); m.rotation = Vector3(0, randf() * TAU, PI / 2); m.position.y = 0.05; o.add_child(m); var h := Combat.ray(p + Vector3.UP, p - Vector3.UP * 3, [], 1); o.global_position = h.position if h else p; o.set_meta("w", w); o.set_meta("n", n); drops.append(o)
func eject(n: Npc, c: Car) -> void: ## conducteur sorti de force
	n.alight(c.door(0) - c.global_basis.x * 0.9); n.reparent(self); G.traffic.drivers.erase(n); n.role = "ped"; n.phys = true; if n.brave > 0.82: n.role = "goon"; n.target = G.player; n.aware = true; n.weapon = ""; G.peds.shout(n.global_position, "colere", n.h)
	else: n.panic(c.global_position)
	G.peds.list.append(n)
func fade(on: bool, t := 0.6) -> void:
	if G.hud == null: return
	await G.hud.fade(on, t)
func dry_spot(p: Vector3) -> Vector3:
	if p.x > 560: var a := roads.nearest_lane(p); if a.size(): return a[4] + Vector3.UP * 0.2
	var q := roads.near_foot(p); return q + Vector3.UP * 0.1 if q.distance_to(p) < 200 else Vector3(-60, 0.3, 250)
# --- éclairage nocturne : un nombre limité de vrais projecteurs suit la caméra ---
func _lamps() -> void:
	var L: PackedFloat32Array = G.world.lamps; for i in L.size() / 4: var k := Vector2i(floori(L[i * 4] / 40.0), floori(L[i * 4 + 2] / 40.0)); lamp_cells.get_or_add(k, []).append(i)
	for i in 40: var s := SpotLight3D.new(); s.rotation.x = -PI / 2; s.spot_angle = 74; s.spot_angle_attenuation = 0.8; s.spot_attenuation = 2.0; s.visible = false; s.light_volumetric_fog_energy = 1.0; s.light_size = 0.15; s.distance_fade_enabled = true; s.distance_fade_begin = 70; s.distance_fade_length = 20; s.distance_fade_shadow = 45; add_child(s); lamp_pool.append(s); s.physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
func _lamp_tick() -> void:
	if G.world.lamps.is_empty(): return
	var on: bool = G.sky.night > 0.25; var c: Vector3 = G.cam.cam.global_position - G.cam.cam.global_basis.z * 14.0; var L: PackedFloat32Array = G.world.lamps; var near := []
	if on:
		var cc := Vector2i(floori(c.x / 40.0), floori(c.z / 40.0))
		for dx in range(-2, 3): for dz in range(-2, 3): for i in lamp_cells.get(cc + Vector2i(dx, dz), []): near.append([Vector2(L[i * 4] - c.x, L[i * 4 + 2] - c.z).length_squared(), i])
		near.sort_custom(func(a: Array, b: Array) -> bool: return a[0] < b[0])
	var used := {}; var nb: int = mini(int(G.q().lamps), near.size()); var want := {}; for k in nb: want[near[k][1]] = k
	for s in lamp_pool:
		var id: int = s.get_meta("i", -1); if want.has(id): used[id] = 1
		else: s.set_meta("i", -1); s.visible = false
	for k in nb:
		var i: int = near[k][1]; if used.has(i): continue
		for s in lamp_pool: if s.get_meta("i", -1) == -1: var t := int(L[i * 4 + 3]); s.set_meta("i", i); s.global_position = Vector3(L[i * 4], L[i * 4 + 1] - 0.15, L[i * 4 + 2]); s.light_energy = EN[t] * smoothstep(0.25, 0.8, G.sky.night); s.light_color = LC[t].linear_to_srgb(); s.spot_range = LH[t] * 3.4; s.visible = true; break
	for s in lamp_pool: if s.visible: var k: int = want.get(s.get_meta("i"), 99); s.shadow_enabled = k < 10; var t := int(L[int(s.get_meta("i")) * 4 + 3]); s.light_energy = EN[t] * smoothstep(0.25, 0.8, G.sky.night)
func _siren_tick() -> void: ## éclats bleus des gyrophares sur les façades
	if sirens.is_empty():
		for i in 3: var l := OmniLight3D.new(); l.light_color = Color(0.08, 0.22, 1.0); l.omni_range = 26; l.omni_attenuation = 1.4; l.visible = false; add_child(l); sirens.append(l)
	if G.cam == null: return
	var L := []
	for u in G.police.units: if is_instance_valid(u) and u.siren: L.append(u)
	L.sort_custom(func(a: Car, b: Car) -> bool: return a.global_position.distance_squared_to(G.cam.cam.global_position) < b.global_position.distance_squared_to(G.cam.cam.global_position)); var t := Time.get_ticks_msec() * 0.001
	for i in 3: var l := sirens[i]; l.visible = i < L.size() and G.sky.night > 0.1; if l.visible: var p := fmod(t * 2.2 + i * 0.37, 1.0); l.global_position = L[i].get_global_transform_interpolated() * Vector3(-0.4 if p < 0.5 else 0.4, 1.9, 0); l.light_energy = 14.0 * exp(-fmod(p, 0.5) * 9.0)
