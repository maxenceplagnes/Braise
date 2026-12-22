class_name Missions extends Node3D
## Moteur de missions : chaque chapitre est une suite d'étapes (points de passage) écrites en coroutines.
## Toute étape renvoie faux si elle est interrompue ; `run` change à chaque interruption.
const NOMS := ["Onze minutes", "La sortie", "La dette", "Quai 17", "Filature", "Le prix du silence", "Le vent se lève", "Mistral noir"]
const SOUS := ["Port-Sauveur, il y a cinq ans", "Aujourd'hui, 7 h 40", "Les Roucas, fin d'après-midi", "Port de commerce, 23 h 10", "La Canebière, 10 h 30", "Quartier d'affaires, 18 h", "Garage Marchetti, 20 h 45", "Corniche du Large, 5 h 05"]
signal ended(i: int, ok: bool)
var run := 0; var active := false; var idx := -1; var cp := 0; var fresh := true; var actors: Array[Node] = []; var cars: Array[Car] = []; var L := {}; var G_lines := {}; var skipping := false; var in_cine := false; var why := ""; var bot := false; var bot_t := 0.0; var fast := false; var book: Chapters; var alive := {}; var talk_k := 0; var ring: MeshInstance3D; var story: Free
func _ready() -> void:
	G.missions = self; L = Snd.lines; for id in L: G_lines.get_or_add(id.get_slice("_", 0) if not L[id].has("k") else L[id].g, []).append(id)
	book = Chapters.new(); book.m = self; add_child(book); story = Free.new(); story.m = self; add_child(story); ring = _ring(); add_child(ring); ring.visible = false
	G.police.lost.connect(func() -> void: Snd.bark("perdu", Vector3.INF); G.hud.tick_msg("La police a perdu ta trace"))
func _ring() -> MeshInstance3D: var m := MeshInstance3D.new(); var c := CylinderMesh.new(); c.top_radius = 1; c.bottom_radius = 1; c.height = 1; c.cap_top = false; c.cap_bottom = false; c.radial_segments = 48; m.mesh = c; var s := ShaderMaterial.new(); s.shader = Shader.new(); s.shader.code = "shader_type spatial; render_mode unshaded, blend_add, cull_disabled, depth_draw_never, shadows_disabled; uniform vec3 col = vec3(1.0, 0.6, 0.2); void fragment(){ float h = 1.0 - UV.y; ALBEDO = col * 0.9; ALPHA = pow(1.0 - h, 2.6) * 0.55 + smoothstep(0.05, 0.0, h) * 0.6; ALPHA *= UV.y > 0.0 && abs(NORMAL.y) < 0.5 ? 1.0 : 0.0; }"; m.material_override = s; m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; return m
# --- déroulement ---
func start(i: int, from := 0) -> void:
	stop(); run += 1; var my := run; active = true; idx = i; cp = from; fresh = true; story.close(); if from == 0: _card(i)
	var S: Array = book.steps(i)
	while cp < S.size():
		G.police.max_level = 5; G.player.allowed_guns = true; var ok: bool = await S[cp].call(); if my != run: return
		if not ok: fail("Mission interrompue"); return
		cp += 1; fresh = false; _healthy()
	_done(i)
func _card(i: int) -> void: G.hud.title_card("PROLOGUE" if i == 0 else "CHAPITRE %d" % i, NOMS[i], SOUS[i])
func _healthy() -> void: G.player.hp = maxf(G.player.hp, 70.0)
func _done(i: int) -> void:
	active = false; clear_ui(); Snd.music("", 3.0); if i >= 1 and i < 7: G.hud.banner("CHAPITRE TERMINÉ", NOMS[i], Hud.AMBER, 3.2); Snd.ui("reussite", 2)
	G.progress = maxi(G.progress, i + 1); G.save_game(); ended.emit(i, true); release_all(); story.open()
func stop() -> void: run += 1; active = false; skipping = false; Snd.hush(); if in_cine: cine_off()
func fail(t: String) -> void:
	if not active: return
	var i := idx; var c := cp; stop(); active = true; var my := run; why = t; clear_ui(); Snd.music("", 0.6); Snd.ui("echec", 2); G.hud.banner("ÉCHEC", t, Hud.RED, 2.4); if bot: print("ÉCHEC ", NOMS[i], " étape ", c, " : ", t)
	await get_tree().create_timer(3.0, true, false, true).timeout; if my != run: return
	await G.hud.fade(true, 0.5); if my != run: return
	wipe(); if G.player.dead: G.player.revive()
	G.player.hp = 100; ended.emit(i, false); if i < 0: active = false; G.player.teleport(G.game.dry_spot(G.player.pos())); G.hud.fade(false, 0.8); story.open(); return
	start(i, c)
func retry() -> void: if active: fail("Reprise au dernier point de passage")
func abandon() -> void:
	stop(); clear_ui(); Snd.music(""); await G.hud.fade(true, 0.5); wipe(); if G.player.dead: G.player.revive()
	G.player.teleport(book.GAR + Vector3(6, 0, 12), 0.0); G.sky.set_weather(0.3, 0, 0.4, 0, true); G.hud.fade(false, 0.8); story.open()
func on_death() -> void:
	if active: fail("Elias est mort"); return
	_respawn("À L'HÔPITAL", "Soins : 150 €", 150)
func on_arrest() -> void:
	if active: fail("Elias a été arrêté"); return
	_respawn("ARRÊTÉ", "Caution : 300 €, armes confisquées", 300)
func _respawn(t: String, s: String, cost: int) -> void:
	var pl := G.player; Snd.ui("echec"); G.hud.banner(t, s, Hud.RED, 2.6); story.cancel(); await get_tree().create_timer(3.2, true, false, true).timeout; await G.hud.fade(true, 0.6); G.pay(-mini(cost, G.money)); G.police.clear(); if pl.car: pl.exit_forced()
	if pl.dead: pl.revive()
	pl.hp = 100; if t == "ARRÊTÉ": pl.load_inv({}); pl.holster(); pl.teleport(Vector3(145, 0.3, -343.0), PI)
	else: pl.teleport(G.game.dry_spot(pl.global_position + Vector3(60, 0, 60)))
	pl.control = true; G.hud.fade(false, 0.8); G.save_game()
func wipe() -> void:
	release_all(true); G.police.clear(); G.traffic.clear(); G.peds.clear(); for d in G.game.drops: d.queue_free()
	G.game.drops.clear(); G.game.nav.extra.clear(); G.player.god = false; G.game.free_weather = true; Engine.time_scale = 1.0; G.traffic.density = 1.0; G.peds.density = 1.0; G.traffic.enabled = true; G.peds.enabled = true; G.police.enabled = true
func release_all(hard := false) -> void: ## acteurs et voitures de la mission rendus à la ville
	for a in actors:
		if not is_instance_valid(a): continue
		var n := a as Npc; if hard or n.role in ["goon", "ally", "other"]: n.actor = false; if n.car: n.alight()
		if n.role != "ped" or hard: n.queue_free()
	actors.clear()
	for c in cars:
		if not is_instance_valid(c): continue
		if hard and c.driver == G.player: G.player.exit_forced()
		if hard: c.queue_free()
		elif c != G.player.car and c != G.game.hero_car: c.persistent = false; c.ai = null; if not c in G.traffic.list: G.traffic.list.append(c)
	cars.clear(); G.game.free_weather = true; G.player.god = false; G.traffic.density = 1.0; G.peds.density = 1.0; G.police.max_level = 5; G.police.enabled = true; G.police.lock_level = 0
func clear_ui() -> void: G.hud.objective(""); mark(Vector3.INF); G.hud.timer = -1.0; G.hud.gauge = {}; G.hud.prompt(); G.hud.clear_sub(); ring.visible = false; G.hud.map.blips.clear(); story.blips()
func mark(p: Vector3, n: Node3D = null, r := 0.0, off := 2.2) -> void:
	var h: Hud = G.hud; h.mark = p + (Vector3.UP * 1.6 if p != Vector3.INF else Vector3.ZERO); h.mark_node = n; h.mark_off = off; h.map.goal = p if n == null else Vector3.INF; h.map.rt = 0.0; if n: h.map.blips["cible"] = {n = n, p = Vector3.ZERO, c = Hud.AMBER, s = 7.0}
	else: h.map.blips.erase("cible")
	ring.visible = p != Vector3.INF and r > 0.5; if ring.visible: ring.global_position = p + Vector3.UP * 0.5; ring.scale = Vector3(r, 1.4, r)
func obj(t: String) -> void: G.hud.objective(t)
# --- briques attendues ---
func tick() -> bool: ## une image ; faux si la mission a changé
	var r := run; await get_tree().physics_frame; return r == run
func wait(t: float) -> bool:
	var r := run; var e := 0.0; while e < t * (0.05 if fast else 1.0) and run == r and not (skipping and in_cine): await get_tree().physics_frame; e += 1.0 / 60.0
	return run == r
func until(f: Callable, tmax := 1e9) -> bool:
	var r := run; var e := 0.0; while run == r and e < tmax and not f.call(): await get_tree().physics_frame; e += 1.0 / 60.0
	return run == r
func who(q: String) -> Node: return G.player if q == "elias" else (alive[q] if alive.has(q) and is_instance_valid(alive[q]) and not alive[q].dead else null)
func line(id: String) -> bool:
	if not L.has(id) or (skipping and in_cine): return true
	var d: Dictionary = L[id]; var n := who(d.q); G.hud.subtitle(d.w, d.t, d.d + 0.35); var t := Snd.say(id); if n and d.has("v"): n.h.speak(d.v)
	if vues.size() and vues.has(id): await snap(id)
	t = d.d if t <= 0 else t; if not await wait(t + 0.28): return false
	if skipping and in_cine: Snd.hush(); if n: n.h.hush()
	return true
var vues := []
func snap(id: String) -> void: ## capture de contrôle : le rendu ne tourne que le temps de l'image
	for i in 25: await get_tree().physics_frame
	RenderingServer.render_loop_enabled = true; for i in 7: await get_tree().process_frame
	await RenderingServer.frame_post_draw; get_viewport().get_texture().get_image().save_png("/tmp/claude-0/s/729745206952/scratchpad/shots/q_%s.png" % id) if OS.has_feature("editor") else null; RenderingServer.render_loop_enabled = false; print("image ", id)
func talk(g: String, from := 0, to := 99) -> bool: ## réplique à réplique, sans cadrage
	talk_k += 1; var my := talk_k; var A: Array = G_lines.get(g, [])
	for i in range(from, mini(to, A.size())):
		if my != talk_k: return true
		if not await line(A[i]): return false
	return true
func chat(g: String, from := 0, to := 99) -> void: talk(g, from, to) ## conversation pendant le jeu, sans attendre
func player_in(c: Car) -> bool: return G.player.car == c
func into(c: Car, t := "Monte dans la voiture") -> bool:
	obj(t); mark(Vector3.INF, c, 0, 1.9); if bot: G.player.enter(c, true)
	var ok := await until(func() -> bool: return G.player.car == c or c.wreck or c.global_position.y < -3.4); if not ok: return false
	if c.wreck or c.global_position.y < -3.4: fail("Le véhicule est perdu"); return false
	mark(Vector3.INF); return true
func goto(p: Vector3, t: String, o := {}) -> bool: ## o : r, car, npc, clean, stop, foot, tmax, watch
	var r: float = o.get("r", 6.0); var my := run; var c: Car = o.get("car"); var st := ""; var pl := G.player; var ck := 0; var e := 0.0
	while run == my:
		var want := "va"
		if c and (c.wreck or c.global_position.y < -3.4): fail("Le véhicule est détruit" if c.wreck else "Le véhicule est à l'eau"); return false
		if o.has("npc") and (not is_instance_valid(o.npc) or o.npc.dead): fail("%s est mort" % o.get("nom", "Ton équipier")); return false
		if c and pl.car != c: want = "car"
		elif o.get("clean", false) and G.police.level > 0: want = "flics"
		if want != st:
			st = want
			match st:
				"va": obj(t); mark(p, null, r)
				"car": obj("Remonte dans la voiture"); mark(Vector3.INF, c, 0, 1.9)
				"flics": obj("Sème la police"); mark(Vector3.INF)
		if st == "va" and pl.pos().distance_to(p) < r + 0.5 and not (o.get("foot", false) and pl.car) and (not o.get("stop", c != null) or pl.car == null or pl.car.speed < 2.5): break
		if o.has("tmax"): e += 1.0 / 60.0; if e > o.tmax and not bot: fail(o.get("late", "Trop tard")); return false
		if bot: ck += 1; if ck == 40: if o.get("foot", false) and pl.car: pl.exit_forced()
		if bot and ck == 41: _bot(p, c)
		if o.has("watch"): o.watch.call()
		await get_tree().physics_frame
	if run != my: return false
	if o.get("stop", c != null) and pl.car: pl.car.throttle = 0
	mark(Vector3.INF); Snd.ui("valide"); return true
func _bot(p: Vector3, c: Car) -> void: ## pilote de test : amène le joueur à l'objectif
	var pl := G.player; G.police.set_level(0); pl.hp = 100
	if c and pl.car != c: if pl.car: pl.exit_forced()
	if c and pl.car != c: pl.enter(c, true)
	if pl.car: pl.car.health = 100; pl.car.global_position = p + Vector3.UP * 0.6; pl.car.linear_velocity = Vector3.ZERO; pl.car.angular_velocity = Vector3.ZERO; pl.car.rotation = Vector3(0, pl.car.rotation.y, 0)
	else: pl.global_position = p + Vector3.UP * 0.2; pl.velocity = Vector3.ZERO
func press(p: Vector3, label: String, t := "", r := 2.0, n: Node3D = null) -> bool: ## action contextuelle
	var my := run; if t != "": obj(t)
	mark(p if n == null else Vector3.INF, n, 0.0 if n else 0.7); if bot: _bot(p, null); await wait(0.3)
	while run == my:
		var q: Vector3 = n.global_position if n else p; var near := G.player.car == null and G.player.global_position.distance_to(q) < r + 0.3; G.hud.prompt(G.key("action") if near else "", label if near else ""); if near and (Input.is_action_just_pressed("action") or bot): break
		await get_tree().physics_frame
	G.hud.prompt(); if run == my: mark(Vector3.INF); Snd.ui("valide")
	return run == my
func clear_out(A: Array, t: String, nm := "ennemis") -> bool: ## tous hors de combat
	var my := run; obj(t); mark(Vector3.INF); var n0 := -1; var e := 0.0
	while run == my:
		var n := 0; var last: Npc = null; for a in A: if is_instance_valid(a) and not a.dead: n += 1; last = a
		if n == 0: break
		if n != n0: n0 = n; if n <= 2: mark(Vector3.INF, last, 0, 2.3)
		for i in A.size(): var a = A[i]; var k := "e%d" % i; if is_instance_valid(a) and not a.dead:
			G.hud.map.blips[k] = {n = a, p = Vector3.ZERO, c = Hud.RED, s = 5.0, near = true}
		else: G.hud.map.blips.erase(k)
		if bot: e += 1.0 / 60.0; if fmod(e, 0.5) < 0.017 and last: last.hurt(500, G.player, Vector3.UP, last.global_position + Vector3.UP)
		await get_tree().physics_frame
	for i in A.size(): G.hud.map.blips.erase("e%d" % i)
	mark(Vector3.INF); return run == my
func lose_cops(t := "Sème la police") -> bool:
	obj(t); mark(Vector3.INF); var my := run; var e := 0.0
	while run == my and G.police.level > 0:
		e += 1.0 / 60.0; if bot and e > 1.5: G.police.set_level(0)
		await get_tree().physics_frame
	return run == my
# --- acteurs ---
func ground(p: Vector3) -> Vector3: var h := Combat.ray(p + Vector3.UP * 3.0, p - Vector3.UP * 12.0, [], 1); return h.position + Vector3.UP * 0.03 if h else p
func npc(mod: String, p: Vector3, look: Vector3, role := "other", w := "", nm := "") -> Npc:
	var n := Npc.new(); n.setup(mod, role, w); G.game.add_child(n); n.global_position = ground(p); var d := look - p; n.rotation.y = atan2(-d.x, -d.z); n.actor = role != "goon"; n.phys = true; n.reset_physics_interpolation(); actors.append(n); if nm != "": alive[nm] = n
	return n
func auto(k: String, p: Vector3, dir: Vector3, col := -1, liv := 0) -> Car:
	var c := G.traffic.make(k, col, Transform3D(Basis.looking_at(Vector3(dir.x, 0, dir.z).normalized()), ground(p) + Vector3.UP * 0.12), liv); c.persistent = true; c.owner_tag = "elias"; cars.append(c); return c
func place(p: Vector3, look: Vector3) -> void:
	if G.player.car: G.player.exit_forced()
	G.player.teleport(ground(p), atan2(-(look.x - p.x), -(look.z - p.z))); G.cam.yaw = G.player.rotation.y
func hero() -> Car:
	var c := G.game.hero_car; if c == null or not is_instance_valid(c) or c.wreck: c = G.traffic.make("heros", -1, Transform3D(Basis(), book.GAR + Vector3(9, 0.3, 6))); c.owner_tag = "elias"; c.persistent = true; G.game.hero_car = c
	return c
func repecher(d: Driver) -> void: ## une voiture de l'histoire tombée à l'eau revient sur son itinéraire
	var c := d.car; if is_instance_valid(c) and not c.wreck and (not c.engine_on or c.global_position.y < -3.0): var h := c.health; put_car(c, d.at(d.s), d.dir_at(d.s)); c.health = h
func put_car(c: Car, p: Vector3, dir: Vector3) -> void: c.set_rail(false); c.freeze = false; c.engine_on = true; c.global_transform = Transform3D(Basis.looking_at(Vector3(dir.x, 0, dir.z).normalized()), ground(p) + Vector3.UP * 0.15); c.linear_velocity = Vector3.ZERO; c.angular_velocity = Vector3.ZERO; c.health = 100.0; c.vis.repair() if c.vis.has_method("repair") else null; c.reset_physics_interpolation()
func ambience(h: float, c := 0.3, r := 0.0, w := 0.4, f := 0.0, storm := false, lock := true) -> void: G.sky.hour = h; G.game.free_weather = not lock; G.sky.set_weather(c, r, w, f, true, storm)
func black(on: bool, t := 0.5) -> bool:
	var r := run; if fast: t = 0.02
	await G.hud.fade(on, t); return r == run
# --- mise en scène ---
func cine_on() -> void: in_cine = true; skipping = false; G.player.control = false; G.player.god = true; G.hud.letterbox(true); G.hud.clear_sub(); Engine.time_scale = 1.0; G.player.focus_on = false; G.police.enabled = false; if G.player.car: G.player.car.hand = true
func cine_off(y := INF) -> void:
	if key: key.visible = false
	in_cine = false; skipping = false; Snd.hush(); G.hud.clear_sub(); G.player.control = true; G.player.god = bot; G.hud.letterbox(false); G.cam.release(y if y != INF else G.cam.yaw); G.police.enabled = true; dof(0); G.player.h.stop_act(); if G.player.car: G.player.car.hand = false
	for a in actors: if is_instance_valid(a) and a.h and not a.h.sitting: a.h.stop_act(); a.h.rig.look = 0
func dof(d: float, near := 0.0) -> void:
	var a: CameraAttributesPractical = G.sky.cam_attr; a.dof_blur_far_enabled = d > 0; if d > 0: a.dof_blur_far_distance = d; a.dof_blur_far_transition = d * 0.9 + 1.0; a.dof_blur_amount = 0.075
	a.dof_blur_near_enabled = near > 0; if near > 0: a.dof_blur_near_distance = near; a.dof_blur_near_transition = near * 0.5
func head(n: Node) -> Vector3: return n.h.bone_world("Head").origin + Vector3.UP * 0.05
func shot(a: Vector3, b: Vector3, f := 38.0, a2 := Vector3.INF, b2 := Vector3.INF, d := 6.0) -> void:
	dof(0); G.cam.at(a, b, f, a2, b2, d); if key: key.visible = false
	for q in alive: var n := who(q); if n and n.get("h") and head(n).distance_to(b) < 1.5 and a.distance_to(b) < 9.0: _key(head(n), a, Vector3.ZERO); return
const TALK := {"": ["gestic_talk_neutral_01", "gestic_talk_neutral_02", "gestic_talk_neutral_03", "gestic_talk_neutral_04", "gestic_talk_relaxed_01"], "colere": ["gestic_talk_angry_01", "gestic_talk_angry_02"], "triste": ["gestic_talk_sad_01"], "sur": ["gestic_talk_self_assured_01", "gestic_talk_self_assured_02"], "peur": ["gestic_talk_nervous_01"]}
var key: OmniLight3D
func _key(a: Vector3, p: Vector3, s: Vector3) -> void: ## lumière d'appoint de cinéma : trois quarts face, hors champ, dosée selon l'heure
	if key == null: key = OmniLight3D.new(); key.omni_range = 4.2; key.omni_attenuation = 1.0; key.light_size = 0.35; key.light_specular = 0.45; key.shadow_enabled = false; add_child(key)
	var v := (p - a); v.y = 0; v = v.normalized(); var side := v.cross(Vector3.UP); if side.dot(s) > 0: side = -side
	key.global_position = a + v * 1.25 + side * 0.95 + Vector3.UP * 0.55; key.light_color = Color(1.0, 0.90, 0.78).lerp(Color(0.86, 0.92, 1.0), 0.35); key.light_energy = lerpf(0.10, 0.85, G.sky.night) + 0.25 * smoothstep(0.7, 1.0, G.sky.cover) * (1.0 - G.sky.night); key.visible = true
func over(sp: Node, li: Node, k := 0) -> void: ## champ-contrechamp par-dessus l'épaule de l'interlocuteur
	var a := head(sp); var b := head(li); var d := (b - a); d.y = 0; var L0 := maxf(d.length(), 0.8); d /= L0; var s := d.cross(Vector3.UP) * (1.0 if sp.get_instance_id() > li.get_instance_id() else -1.0); var p: Vector3; var f := 24.0
	match k % 3:
		0: p = b + d * 0.75 + s * 0.52 + Vector3.UP * 0.06; f = 27.0
		1: p = a + d * minf(L0 * 0.62, 1.5) + s * 0.42 + Vector3.UP * 0.02; f = 34.0
		2: p = a + d * 1.9 + s * 1.25 + Vector3.UP * 0.02; f = 23.0
	var h := Combat.ray(a, p, [], 1); if h: p = a.lerp(h.position, 0.88)
	G.cam.at(p, a - Vector3.UP * 0.05, f, p + s * 0.10 + d * -0.10, a - Vector3.UP * 0.05, 6.0); G.cam.track(sp); dof(p.distance_to(a) + 0.8); _key(a, p, s)
func conv(g: String, mood := {}, from := 0, to := 99, wide := Vector3.INF) -> bool: ## dialogue filmé : cadrages automatiques, gestes, regards
	var A: Array = G_lines.get(g, []); var prev := ""; var k := 0
	for i in range(from, mini(to, A.size())):
		var d: Dictionary = L[A[i]]; var sp := who(d.q); var li: Node = null; var bd := 1e9
		for j in range(1, 6): # interlocuteur : la prochaine personne différente, sinon la précédente
			for q in [i + j, i - j]: if li == null and q >= 0 and q < A.size() and L[A[q]].q != d.q: li = who(L[A[q]].q)
		if li == null: for q in alive: var n := who(q); if n and n != sp and sp and n.global_position.distance_to(sp.global_position) < bd: bd = n.global_position.distance_to(sp.global_position); li = n
		if sp and li and sp.global_position.distance_to(li.global_position) < 12.0 and not (skipping and in_cine):
			if d.q != prev: k += 1; over(sp, li, (k * 2 + i) % 3)
			var T: Array = TALK[mood.get(d.q, "")]
			if not sp.h.sitting: sp.h.act(T[(i + k) % T.size()], true, 1.0, randf() * 0.4)
			if not li.h.sitting: li.h.act("gestic_listen_neutral_0%d" % (1 + i % 2))
			_face(sp, li); _face(li, sp); sp.h.brow = 0.6 if mood.get(d.q, "") == "colere" else 0.0
		prev = d.q; if not await line(A[i]): return false
	return true
func _face(a: Node, b: Node) -> void:
	if a is Npc and a.car == null: a.look_at_p(b.global_position)
	elif a is Player and a.car == null: var d: Vector3 = b.global_position - a.global_position; a.rotation.y = atan2(-d.x, -d.z)
	var h: Human = a.h; if h.skel: h.rig.look = 0.8; h.rig.look_dir = h.skel.global_basis.inverse() * (head(b) - head(a))
func leave(c: Car, tgt: Vector3, v := 14.0) -> Driver: var d := Driver.new(c); d.mode = "route"; d.max_v = v; d.set_path(G.game.roads.route(c.global_position, tgt, c.forward())); return d
func _process(dt: float) -> void:
	if ring.visible: ring.scale.y = 1.4 + 0.15 * sin(Time.get_ticks_msec() * 0.004)
	if in_cine:
		if Input.is_action_just_pressed("passer"): skipping = true
	if active and G.player and G.player.pos().y < -6 and not G.player.dead: G.player.teleport(G.game.dry_spot(G.player.pos()))
