class_name Free extends Node
## Balade libre : prochain chapitre, courses, contrats, armurerie, garage.
var m: Missions; var on := false; var busy := false; var pts: Array = []; var fleet: Array = []
var DEP := [Vector3.ZERO, Chapters.GAR, Chapters.GAR + Vector3(2, 0, 6), Vector3(-626, 0, 214), Vector3(-12, 0, -575), Chapters.GAR + Vector3(2, 0, 6), Chapters.GAR + Vector3(2, 0, 6), Chapters.GAR + Vector3(2, 0, 6)]
const COURSES := [
	{n = "Tour du Vieux-Port", p = Vector3(-26, 0, -300), d = Vector3(0, 0, 1), prix = 2500, g = [Vector3(-20, 0, -110), Vector3(50, 0, -35), Vector3(50, 0, 110), Vector3(50, 0, 215), Vector3(-90, 0, 260), Vector3(-250, 0, 260), Vector3(-330, 0, 110), Vector3(-330, 0, -110), Vector3(-330, 0, -300), Vector3(-170, 0, -350), Vector3(-20, 0, -300)]},
	{n = "Corniche et crêtes", p = Vector3(500, 0, 266), d = Vector3(1, 0, 0.1), prix = 4000, g = [Vector3(732, 6.7, 334), Vector3(944, 22.5, 341), Vector3(1138, 36, 425), Vector3(1336, 46, 464), Vector3(1456, 51, 393), Vector3(1285, 68, 222), Vector3(1116, 81, 55), Vector3(927, 70, -103), Vector3(735, 35, -264), Vector3(540, 1, -350)]},
	{n = "Nuit au Prado", p = Vector3(172, 0, -500), d = Vector3(0, 0, 1), prix = 3000, g = [Vector3(180, 0, -270), Vector3(180, 0, -60), Vector3(180, 0, 150), Vector3(345, 0, 190), Vector3(345, 0, -110), Vector3(430, 0, -190), Vector3(345, 0, -350), Vector3(345, 0, -530), Vector3(180, 0, -530), Vector3(180, 0, -400)]}]
const ARMU := Vector3(-14, 0, -262)
func open() -> void: on = true; busy = false; pts.clear(); blips(); G.hud.set_play(true); G.player.control = true; if G.progress > 0 and G.progress < 8 and not m.bot: G.hud.tick_msg("Prochain chapitre : %s" % Missions.NOMS[G.progress], Hud.AMBER); G.hud.map.way = DEP[G.progress]
func close() -> void: on = false; busy = false; _wipe()
func cancel() -> void: busy = false; _wipe(); if on: m.clear_ui()
func _wipe() -> void:
	for c in fleet: if is_instance_valid(c) and c != G.player.car: c.queue_free()
	fleet.clear()
func blips() -> void:
	if not on or G.game == null: return
	pts.clear(); var B: Dictionary = G.hud.map.blips; if G.progress > 0 and G.progress < 8: _pt("chapitre", DEP[G.progress], Hud.AMBER, "!", Missions.NOMS[G.progress], func() -> void: m.start(G.progress))
	for i in COURSES.size(): _pt("course%d" % i, COURSES[i].p, Color(0.45, 0.85, 1.0), "C", COURSES[i].n, func() -> void: course(i))
	_pt("armu", G.game.roads.near_foot(ARMU), Color(1, 0.45, 0.4), "A", "Armurerie", armurerie); _pt("garage", Chapters.GAR + Vector3(-8, 0, -4), Color(0.6, 0.95, 0.6), "G", "Garage : réparer, soigner, dormir", garage); _pt("contrat", Chapters.GAR + Vector3(-14, 0, 10), Color(0.95, 0.85, 0.4), "€", "Contrats d'Inès", contrat)
	for p in pts: B[p.k] = {p = p.p, c = p.c, t = p.t, l = p.l, s = 8.0, near = p.k != "chapitre"}
func _pt(k: String, p: Vector3, c: Color, t: String, l: String, f: Callable) -> void: pts.append({k = k, p = m.ground(p), c = c, t = t, l = l, f = f})
func _process(_dt: float) -> void:
	if not on or busy or m.active or G.player == null or G.player.dead: return
	var pp := G.player.pos(); var best = null; var bd := 1e9; for p in pts: var d: float = p.p.distance_to(pp); if d < bd: bd = d; best = p
	if best == null: return
	if not m.active: m.ring.visible = bd < 90.0; if m.ring.visible: m.ring.global_position = best.p + Vector3.UP * 0.5; m.ring.scale = Vector3(1.7, 1.4, 1.7); m.ring.material_override.set_shader_parameter("col", Vector3(best.c.r, best.c.g, best.c.b))
	var ok := bd < 4.5 and (G.player.car == null or G.player.car.speed < 4.0) and G.police.level == 0; if bd < 4.5 and G.police.level > 0: G.hud.prompt("!", "Sème d'abord la police"); return
	G.hud.prompt(G.key("action") if ok else "", best.l if ok else ""); if ok and Input.is_action_just_pressed("action") and G.player.control: G.hud.prompt(); m.ring.visible = false; m.ring.material_override.set_shader_parameter("col", Vector3(1, 0.6, 0.2)); best.f.call()
func _begin(t: String) -> int: busy = true; m.run += 1; m.idx = -1; m.fresh = true; G.hud.map.blips.clear(); G.hud.tick_msg(t, Hud.AMBER); return m.run
func _end(win: bool, t: String, s: String, pay := 0) -> void:
	m.run += 1; _wipe(); m.clear_ui(); Snd.music("", 2.0); G.hud.banner(t, s, Hud.AMBER if win else Hud.RED, 2.6); Snd.ui("reussite" if win else "echec"); if pay > 0: G.pay(pay)
	busy = false; m.release_all(); blips(); G.save_game()
func course(i: int) -> void:
	var C: Dictionary = COURSES[i]; var my := _begin(C.n); await G.hud.fade(true, 0.4); G.police.clear(); G.traffic.density = 0.45; var l: Array = m.book.lane(C.p, C.d); var p: Vector3 = l[0]; var d: Vector3 = l[1]; var r := d.cross(Vector3.UP); G.traffic.clear_around(p, 120); var c := G.player.car
	if c == null or c.wreck or c.kind in ["fourgon", "compacte"]: c = m.hero()
	if G.player.car and G.player.car != c: G.player.exit_forced()
	m.put_car(c, p, d); if G.player.car == null: G.player.enter(c, true)
	var R: Roads = G.game.roads; var D: Array[Driver] = []; var gates: Array = C.g; var P0 := R.tour([p] + gates)
	for k in 3: var o := m.auto(["coupe", "heros", "coupe"][k], p + d * (7.0 + 6.0 * k) + r * (-3.6 if k % 2 == 0 else 0.0), d, [2, 4, 6][k]); fleet.append(o); var n := m.npc(["pm13", "pf04", "pm22"][k], o.global_position + Vector3.UP, o.global_position + d * 9, "other"); n.board(o, 0); var q := Driver.new(o); q.mode = "route"; q.skill = 1.08 + 0.07 * k; q.max_v = 0.0; q.set_path(P0); D.append(q); G.hud.map.blips["r%d" % k] = {n = o, p = Vector3.ZERO, c = Color(0.45, 0.85, 1.0), s = 5.0}
	G.player.control = false; G.cam.release(atan2(-d.x, -d.z)); m.chat("r1"); await G.hud.fade(false, 0.5); if not await m.wait(2.4): return
	for k in [3, 2, 1]: G.hud.big(str(k)); Snd.ui("valide"); if not await m.wait(0.9): return
	G.hud.big("PARTEZ"); Snd.ui("klaxon"); G.player.control = true; for q in D: q.max_v = [38.0, 44.0, 41.0][D.find(q)]
	Snd.music("horizon" if i == 1 else "neon", 0.4); var t0 := Time.get_ticks_msec(); var gi := 0; var e := 0; var rank := 4
	while gi < gates.size():
		m.mark(m.ground(gates[gi]), null, 8.0)
		while m.run == my and G.player.pos().distance_to(gates[gi]) > 13.0:
			e += 1; if m.bot and e % 40 == 0: m._bot(m.ground(gates[gi]), c)
			if e % 15 == 0: rank = 1; for q in D: if q.done or q.total() - q.s < _left(gates, gi) * 1.07: rank += 1
			G.hud.gauge = {t = "POSITION %d / 4   ·   PORTE %d / %d" % [rank, gi + 1, gates.size()], v = float(gi) / gates.size()}; if G.player.dead or c.wreck: _end(false, "COURSE PERDUE", C.n); m.chat("r3"); return
			await get_tree().physics_frame
		if m.run != my: return
		gi += 1; Snd.ui("valide", 3)
	var t := (Time.get_ticks_msec() - t0) / 1000.0; var win := D.filter(func(q: Driver) -> bool: return q.done).is_empty(); var rec: float = G.stats.races.get(str(i), 9999.0); if t < rec: G.stats.races[str(i)] = t
	_end(win, "PREMIER" if win else "BATTU", "%s en %d:%05.2f%s" % [C.n, int(t) / 60, fmod(t, 60.0), "  ·  record" if t < rec else ""], C.prix if win else 0); m.chat("r2" if win else "r3"); G.traffic.density = 1.0
func _left(gates: Array, gi: int) -> float:
	var x := G.player.pos().distance_to(gates[gi]); for k in range(gi, gates.size() - 1): x += gates[k].distance_to(gates[k + 1])
	return x
func contrat() -> void:
	var n: int = int(G.stats.contracts); var kind := n % 3; var my := _begin("Contrat"); var gain := 900 + 150 * mini(n, 12); m.chat("k%d" % (kind + 1)); var ok := false
	match kind:
		0:
			var z: Vector3 = [Vector3(260, 0, -500), Vector3(430, 0, 150), Vector3(115, 0, -230), Vector3(-250, 0, -560)][(n / 3) % 4]; var l: Array = G.game.roads.nearest_lane(z); var c := m.auto(["berline", "suv", "coupe"][(n / 3) % 3], l[4], l[5]); fleet.append(c); c.locked = false; ok = await m.into(c, "Récupère la voiture du client"); if ok: G.hud.timer = 150.0; ok = await _livre(c)
		1:
			var z: Vector3 = G.game.roads.near_foot([Vector3(180, 0, -440), Vector3(-430, 0, -350), Vector3(260, 0, 40), Vector3(-170, 0, 115)][(n / 3) % 4]); ok = await m.goto(m.ground(z), "Rends-toi au commerce racketté", {r = 40.0, stop = false}); if ok: G.game.nav.area(z, 70.0); if G.player.owned().size() < 2: G.player.add_weapon("pistolet", 48)
			if ok: var A := m.book.squad([z + Vector3(1, 0, 0), z + Vector3(-2, 0, 1), z + Vector3(3, 0, 2), z + Vector3(-4, 0, -1), z + Vector3(5, 0, 0)], ["pistolet", "smg"]); await m.wait(0.5); ok = await m.clear_out(A, "Chasse les hommes de Castellan")
		2:
			var l: Array = m.book.lane(Vector3(-200, 0, -440), Vector3(1, 0, 0)); var c := m.auto("coupe", l[0], l[1], 4); fleet.append(c); var v := m.npc("pm14", l[0], l[0] + l[1], "other"); v.board(c, 0); var d := Driver.new(c); d.mode = "route"; d.max_v = 0.0; d.set_path(G.game.roads.tour([l[0], Vector3(180, 0, -440), Vector3(180, 0, -110), Vector3(520, 0, 260), Vector3(1380, 47, 485)])); ok = await m.goto(l[0], "Rattrape le coursier", {r = 45.0, stop = false}); d.max_v = 30.0; m.mark(Vector3.INF, c, 0, 2.2); if ok: m.obj("Arrête le coursier avant le phare")
			while ok and m.run == my and is_instance_valid(c) and c.health > 32.0 and not c.wreck and not d.done:
				G.hud.gauge = {t = "COURSIER", v = clampf((c.health - 32.0) / 68.0, 0, 1), c = Hud.RED}
				if m.bot: c.damage(1.0, G.player)
				await get_tree().physics_frame
			ok = ok and m.run == my and not d.done
	if m.run != my and not ok:
		if busy: _end(false, "CONTRAT PERDU", "Retente ta chance quand tu veux"); m.chat("k5")
	else:
		if ok: G.stats.contracts = n + 1; _end(true, "CONTRAT REMPLI", "+%s €" % Hud.sep(gain), gain); m.chat("k4")
		else: _end(false, "CONTRAT PERDU", "Retente ta chance quand tu veux"); m.chat("k5")
func _livre(c: Car) -> bool:
	var my := m.run; m.obj("Ramène-la au garage sans la casser"); var g := m.ground(Chapters.GAR + Vector3(4, 0, 8)); m.mark(g, null, 6.0); var e := 0
	while m.run == my and (c.global_position.distance_to(g) > 6.5 or c.speed > 3.0):
		e += 1; G.hud.gauge = {t = "ÉTAT DE LA VOITURE", v = clampf((c.health - 40.0) / 60.0, 0, 1)}
		if m.bot and e == 40: m._bot(g, c)
		if c.health < 40.0 or G.hud.timer == 0.0 or G.player.dead: return false
		await get_tree().physics_frame
	return m.run == my
func garage() -> void:
	var c := G.player.car if G.player.car else G.game.hero_car; G.player.control = false; busy = true; var o := ["Réparer et repeindre la voiture (200 €)", "Dormir jusqu'au matin", "Dormir jusqu'au soir", "Annuler"]; var k: int = await G.hud.choice("Garage Marchetti", o); busy = false; G.player.control = true
	if k == 0:
		if c and is_instance_valid(c) and G.money >= 200: G.pay(-200); m.put_car(c, c.global_position, c.forward()); Snd.ui("ramasse"); G.hud.tick_msg("Voiture remise à neuf")
	elif k < 3: await G.hud.fade(true, 0.6); G.sky.hour = 8.0 if k == 1 else 20.3; G.player.hp = 100; G.sky.set_weather(randf_range(0.15, 0.5), 0, 0.4, 0, true); G.save_game(); G.hud.fade(false, 1.0); G.hud.tick_msg("Partie enregistrée")
	if G.game.hero_car == null or not is_instance_valid(G.game.hero_car) or G.game.hero_car.wreck: m.hero()
func armurerie() -> void:
	busy = true; G.player.control = false
	while true:
		var W := ["pistolet", "smg", "pompe", "fusil"]; var o := []; for w in W: var d: Dictionary = Combat.W[w]; var own: bool = G.player.ammo.has(w); o.append("%s   %s €" % [("Munitions : " if own else "") + d.n, Hud.sep(d.price / 5 if own else d.price)])
		o.append("Gilet pare-balles   400 €"); o.append("Sortir"); var k: int = await G.hud.choice("Armurerie   ·   %s €" % Hud.sep(G.money), o); if k == 5: break
		var cost: int = 400 if k == 4 else (int(Combat.W[W[k]].price) / 5 if G.player.ammo.has(W[k]) else int(Combat.W[W[k]].price)); if G.money < cost: G.hud.tick_msg("Pas assez d'argent", Hud.RED); continue
		G.pay(-cost); Snd.ui("ramasse"); if k == 4: G.player.armor = 100
		else: G.player.add_weapon(W[k], Combat.W[W[k]].mag * 3)
	busy = false; G.player.control = true; G.save_game()
