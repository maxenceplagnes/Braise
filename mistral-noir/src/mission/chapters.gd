class_name Chapters extends Node
## Les huit chapitres. Une étape = un point de passage : elle remet tout en place si `m.fresh`.
var m: Missions
const GAR := Vector3(-592, 0, 38); const Q17 := Vector3(-500, 0, 222); const H9 := Vector3(-374, 0, 38); const PHARE := Vector3(1448, 47.6, 508)
func steps(i: int) -> Array:
	return [[p_a, p_b, p_c], [a_a, a_b, a_c], [b_a, b_b, b_c], [c_a, c_b, c_c], [d_a, d_b], [e_a, e_b, e_c], [f_a, f_b, f_c, f_d], [g_a, g_b, g_c]][i]
func lane(p: Vector3, d: Vector3) -> Array: ## [point, direction] de la voie de droite la plus proche allant vers d
	var best := []; var bd := 1e9
	for o in [Vector3.ZERO, Vector3(5, 0, 0), Vector3(-5, 0, 0), Vector3(0, 0, 5), Vector3(0, 0, -5)]: var n: Array = G.game.roads.nearest_lane(p + o); if n.size() and n[5].dot(d) > 0.6: var q: float = n[4].distance_to(p); if q < bd: bd = q; best = [n[4], n[5]]
	return best if best.size() else [p, d]
func crew(c: Car, mod: String, nm: String, i: int) -> Npc: var n := m.npc(mod, c.global_position + Vector3.UP, c.global_position + c.forward() * 9, "other", "", nm); n.board(c, i); n.god = true; return n
func squad(P: Array, w := ["pistolet", "smg"], look := Vector3.INF) -> Array: ## hommes de Castellan ; [position] ou [position, ronde]
	var A := []; var k := 0
	for e in P:
		var p: Vector3 = e if e is Vector3 else e[0]; var n := m.npc("goon%d" % (1 + k % 4), p, look if look != Vector3.INF else p + Vector3(randf() - 0.5, 0, randf() - 0.5), "goon", w[k % w.size()]); n.acc = 0.8; if e is Array: n.patrol.assign([m.ground(e[0]), m.ground(e[1])])
		else: n.idle_act = ["idle_look_around_01", "idle_waiting_01", "cell_phone_listen_01"][k % 3]
		k += 1; A.append(n)
	return A
func hunters(P: Array, k := "suv") -> Array: ## voitures lancées à la poursuite du joueur
	var A := []
	for e in P:
		var l := lane(e[0], e[1]); var c := m.auto(k, l[0], l[1], 0); for i in 2: var n := m.npc("goon%d" % (1 + (A.size() * 2 + i) % 4), c.global_position + Vector3.UP, c.global_position + c.forward() * 9, "goon", "smg"); n.board(c, i); n.aware = true; n.target = G.player; n.acc = 0.6
		var d := Driver.new(c); d.mode = "poursuite"; d.target = G.player; d.max_v = 33.0; d.skill = 1.1; c.throttle = 0.5; A.append(c)
	return A
func fleet(A: Array) -> void: for i in A.size(): if is_instance_valid(A[i]) and not A[i].wreck: G.hud.map.blips["v%d" % i] = {n = A[i], p = Vector3.ZERO, c = Hud.RED, s = 6.0, near = true}
func quiet(r := 60.0) -> void: G.traffic.clear_around(G.player.pos(), r)
func gate(P: Array, t: float, txt: String, c: Car = null) -> bool: ## suite de portes à franchir ; t : temps imparti
	var my := m.run; G.hud.timer = t
	for i in P.size():
		m.obj("%s\n[color=#ffffffaa]Porte %d sur %d[/color]" % [txt, i + 1, P.size()]); m.mark(m.ground(P[i]), null, 7.5); var e := 0
		while m.run == my and G.player.pos().distance_to(P[i] + Vector3(0, G.player.pos().y - P[i].y, 0)) > 9.0:
			e += 1; if m.bot and e == 30: m._bot(m.ground(P[i]), c)
			if G.hud.timer == 0.0 and not m.bot: G.hud.timer = -1; return false
			if c and (c.perdue() or G.player.car == null and e > 900): return false
			await get_tree().physics_frame
		if m.run != my: return false
		Snd.ui("valide", 3)
	m.mark(Vector3.INF); G.hud.timer = -1.0; return true
# ------------------------------------------------------------------ Prologue
func p_a() -> bool:
	if not await m.black(true, 0.05): return false
	m.wipe(); m.ambience(23.4, 0.95, 0.75, 0.6, 0.25, true); G.game.nav.area(Vector3(-20, 0, -400)); G.player.load_inv({}); G.player.holster()
	var l := lane(Vector3(-26, 0, -470), Vector3(0, 0, 1)); var c := m.auto("coupe", l[0], l[1], 2); crew(c, "vasco", "vasco", 1); crew(c, "sandro", "sandro", 2); G.player.teleport(l[0]); G.player.enter(c, true); quiet(130); c.god = true; m.cine_on(); G.traffic.density = 0.5; G.police.max_level = 3; Snd.music("tension", 0.5)
	m.shot(Vector3(-20, 34, -350), Vector3(-20, 14, -440), 46, Vector3(-20, 9, -425), Vector3(-22, 4, -462), 9.0); await m.wait(0.6); await m.black(false, 1.6); if not await m.line("p1_1"): return false
	if not await m.wait(1.2): return false
	G.cam.follow(c, Vector3(1.9, 0.9, -3.4), Vector3(0, 0.75, 0.2), 34, Vector3(0.6, 0.85, -3.7), 5.0); if not await m.talk("p2"): return false
	m.cine_off(PI); Snd.music("poursuite", 0.4); G.police.set_level(2); c.linear_velocity = c.forward() * 11.0; m.chat("p3")
	G.hud.help("[b]%s[/b] accélérer  ·  [b]%s[/b] freiner  ·  [b]%s[/b] frein à main\nSuis la ligne orange de la carte." % [G.key("accel"), G.key("frein"), G.key("frein_main")], 9.0)
	return await m.goto(m.ground(Vector3(-90, 0, 218)), "Rejoins le pont transbordeur", {car = c, r = 9.0, stop = false})
func p_b() -> bool:
	if m.fresh: m.ambience(23.5, 0.95, 0.75, 0.6, 0.25, true); var l := lane(Vector3(-90, 0, 200), Vector3(0, 0, 1)); var k := m.auto("coupe", l[0], l[1], 2); G.player.teleport(l[0]); G.player.enter(k, true); crew(k, "vasco", "vasco", 1); crew(k, "sandro", "sandro", 2); k.god = true; G.hud.fade(false, 0.6)
	var c: Car = G.player.car; m.cine_on(); G.police.clear(); c.brake = 1.0; Snd.music("tension", 1.0); quiet(90); G.cam.follow(c, Vector3(-3.0, 1.1, -3.2), Vector3(0, 0.8, 0), 32, Vector3(-3.4, 1.25, -1.6), 9.0)
	if not await m.talk("p4"): return false
	for q in ["vasco", "sandro"]: var n: Npc = m.who(q); if n: n.alight(); n.walk_to(n.global_position + Vector3(-22 if q == "vasco" else -26, 0, 14), true)
	G.cam.at(c.global_position + Vector3(4.5, 1.5, -6.5), c.global_position + Vector3(-1.5, 1.2, 2), 40, c.global_position + Vector3(4.0, 1.4, -5.5)); Snd.at("portiere", c.global_position); if not await m.talk("p5"): return false
	m.cine_off(c.rotation.y); Snd.music("poursuite", 0.4); G.police.max_level = 3; G.police.set_level(3); G.traffic.density = 0.25; G.hud.help("Quand la jauge orange est pleine, [b]%s[/b] ralentit le temps." % G.key("ralenti"), 7.0)
	if not await m.goto(Vector3(560, 0.6, 268), "Prends la corniche", {car = c, r = 16.0, stop = false}): return false
	m.chat("p6"); G.police.enabled = false; return await m.goto(Vector3(985, 26, 374), "Fonce vers le phare", {car = c, r = 42.0, stop = false})
func p_c() -> bool:
	if not await m.black(true, 0.35): return false
	m.release_all(true); G.police.clear(); m.ambience(23.6, 0.96, 0.8, 0.7, 0.3, true); var l := lane(Vector3(1000, 26, 385), Vector3(0.7, 0, 0.6)); var p: Vector3 = l[0]; var d: Vector3 = l[1]; var r := d.cross(Vector3.UP); G.player.teleport(p); quiet(200); G.traffic.density = 0.0; G.game.nav.area(p)
	var c := m.auto("coupe", p, d, 2); c.head_on = true; for i in 3: var k := m.auto("berline", p + d * (15 + 1.5 * absf(i - 1)) + r * (i - 1) * 4.6, r if i != 1 else -r, 0, 1); k.siren = true; k.head_on = true; var o := m.npc("cop%d" % (1 + i), p + d * 12.6 + r * ((i - 1) * 4.2 + 0.8), p, "other", "pistolet"); o.h.rig.aim = 1.0; o.h.rig.two_hands = true; o.look_at_p(p)
	var ro := m.npc("roussel", p + d * 7.2 + r * 0.5, p, "other", "", "roussel"); m.place(p + d * 4.6 - r * 0.2, p + d * 9); G.game.hero_car = null; m.cine_on(); Snd.music("emotion", 1.0)
	m.shot(p + d * 26 + Vector3.UP * 9, p + Vector3.UP, 38, p + d * 21 + Vector3.UP * 5.5, p + d * 4 + Vector3.UP, 7.0); await m.wait(0.5); await m.black(false, 1.0); if not await m.wait(3.2): return false
	ro.h.act("idle_neutral_01"); if not await m.conv("p7", {elias = "", roussel = "sur"}): return false
	m.shot(p + d * 9 - r * 2.0 + Vector3.UP * 1.1, m.head(G.player), 24, p + d * 7.6 - r * 1.8 + Vector3.UP * 1.3, m.head(G.player), 7.0); if not await m.talk("p8"): return false
	await m.black(true, 1.6); m.cine_off(0); G.player.control = false; if not m.skipping: G.hud.logo(5.0); await m.wait(5.2)
	return m.active
# ------------------------------------------------------------------ Chapitre 1
func a_a() -> bool:
	if not await m.black(true, 0.1): return false
	m.wipe(); m.ambience(7.7, 0.32, 0, 0.35, 0.05); G.player.load_inv({}); G.player.holster(); var q := m.ground(Vector3(-79.5, 0, 128)); G.player.teleport(q); G.game.nav.area(q); var l := lane(Vector3(-86, 0, 139), Vector3(0, 0, -1)); var c := m.auto("compacte", l[0], l[1], 3); c.locked = false
	var v := m.npc("vasco", q + Vector3(0.4, 0, 9.0), q, "other", "", "vasco"); m.place(q, q + Vector3(5, 0, 1.0)); m.cine_on(); G.player.h.act("idle_breathe_01"); Snd.music("emotion", 0.5)
	m.shot(q + Vector3(24, 7.5, -26), q + Vector3(0, 2, 6), 40, q + Vector3(16, 3.4, -13), q + Vector3(0, 1.5, 0), 9.0); await m.wait(0.5); await m.black(false, 1.8); if not await m.wait(5.5): return false
	v.walk_to(m.ground(q + Vector3(0.1, 0, 1.7))); m.shot(q + Vector3(2.6, 1.5, -2.4), q + Vector3(0, 1.45, 2.5), 34, q + Vector3(2.2, 1.55, -1.8), q + Vector3(0, 1.5, 1.4), 6.0); if not await m.wait(4.2): return false
	if not await m.conv("a1", {}): return false
	m.cine_off(0.0); Snd.music("", 3.0); m.chat("a2"); v.walk_to(c.door(1)); G.hud.help("[b]%s[/b] pour monter dans un véhicule ou en descendre." % G.key("entrer"), 7.0); if not await m.into(c, "Prends le volant de la voiture de Vasco"): return false
	if v.car == null: v.board(c, 1)
	get_tree().create_timer(9.0).timeout.connect(func() -> void: if m.active and m.idx == 1 and m.cp == 0: m.chat("a3")); G.hud.help("Les rues ont leurs feux et leur circulation. Brûle-les si tu veux, mais évite de renverser quelqu'un devant une patrouille.", 9.0); return await m.goto(m.ground(GAR + Vector3(6, 0, 6)), "Conduis Vasco au garage de ta sœur", {car = c, r = 7.0, clean = true})
func a_b() -> bool:
	if not await m.black(true, 0.4): return false
	m.release_all(true); m.ambience(8.4, 0.25, 0, 0.35, 0.0); var h := m.hero(); m.put_car(h, GAR + Vector3(8, 0, -4), Vector3(-0.5, 0, 1)); var i := m.npc("ines", GAR + Vector3(4.6, 0, -1.4), GAR + Vector3(2.0, 0, 3), "other", "", "ines"); var v := m.npc("vasco", GAR + Vector3(0.4, 0, 5.0), GAR + Vector3(4, 0, 0), "other", "", "vasco"); m.place(GAR + Vector3(3.3, 0, 0.2), GAR + Vector3(4.6, 0, -1.4)); G.game.nav.area(GAR); m.cine_on(); v.h.act("idle_look_around_01")
	m.shot(GAR + Vector3(12, 2.2, 14), GAR + Vector3(4, 1.4, -2), 36, GAR + Vector3(8.5, 1.7, 8.5), GAR + Vector3(4, 1.4, -1), 6.0); await m.black(false, 0.8); if not await m.wait(2.4): return false
	if not await m.conv("a4", {ines = "colere"}, 0, 5): return false
	G.cam.follow(h, Vector3(2.8, 0.7, -4.4), Vector3(0, 0.45, 0), 34, Vector3(-2.6, 0.55, -4.2), 9.0); if not await m.talk("a4", 5): return false
	i.h.act("idle_neutral_02"); m.cine_off(0.0); if not await m.into(h, "Monte dans la Vesper"): return false
	m.chat("a5"); get_tree().create_timer(22.0).timeout.connect(func() -> void: if m.active and m.cp == 1: m.chat("a6"); G.hud.help("[b]%s[/b] : sang-froid. La jauge se remplit en dérapant et en frôlant les voitures." % G.key("ralenti"), 8.0)); Snd.music("neon", 1.0); var P := [Vector3(-640, 0, -72), Vector3(-540, 0, -110), Vector3(-430, 0, -230), Vector3(-330, 0, -110), Vector3(-200, 0, -35), Vector3(-90, 0, 60), Vector3(-90, 0, 215), Vector3(-200, 0, 260), Vector3(-330, 0, 215), Vector3(-330, 0, 20), Vector3(-470, 0, -35), GAR + Vector3(24, 0, 8)]
	var my := m.run; var ok: bool = await gate(P, 165.0, "Fais le tour du port", h); if ok: Snd.music("", 2.0); m.chat("a7"); return await m.wait(3.5)
	if m.run == my: m.fail("Tour trop lent")
	return false
func a_c() -> bool:
	if not await m.black(true, 0.4): return false
	m.release_all(true); m.ambience(9.1, 0.3, 0, 0.4, 0.0); var h := m.hero(); if G.player.car: G.player.exit_forced()
	m.put_car(h, GAR + Vector3(9, 0, -5), Vector3(-0.5, 0, 1)); m.npc("ines", GAR + Vector3(3.6, 0, 1.0), GAR + Vector3(-3, 0, 4), "other", "", "ines"); var s := m.npc("sandro", GAR + Vector3(-0.2, 0, 3.4), GAR + Vector3(3, 0, 1), "other", "", "sandro"); var g1 := m.npc("goon1", GAR + Vector3(-3.0, 0, 3.4), GAR + Vector3(3, 0, 1), "other"); g1.h.act("idle_angry_01"); m.auto("suv", GAR + Vector3(-7, 0, 6), Vector3(1, 0, -0.4), 3); m.place(GAR + Vector3(2.0, 0, 2.2), s.global_position); m.cine_on(); Snd.music("tension", 1.0)
	m.shot(GAR + Vector3(-9, 1.0, 10), GAR + Vector3(0, 1.4, 2.6), 36, GAR + Vector3(-6, 1.3, 8.4), GAR + Vector3(0.6, 1.4, 2.4), 6.0); await m.black(false, 0.7); if not await m.wait(2.0): return false
	if not await m.conv("a8", {sandro = "sur", ines = "colere"}): return false
	m.cine_off(PI); return true
# ------------------------------------------------------------------ Chapitre 2
func b_a() -> bool:
	if m.fresh: if m.cp == 0 and G.player.pos().distance_to(GAR) > 90.0: await m.black(true); m.wipe(); G.player.teleport(m.ground(GAR + Vector3(3, 0, 8)), 0.0); G.hud.fade(false)
	m.ambience(17.4, 0.35, 0, 0.45, 0.0); var h := m.hero(); if h.global_position.distance_to(G.player.pos()) > 60: m.put_car(h, GAR + Vector3(9, 0, -5), Vector3(-0.5, 0, 1))
	G.player.h.act("cell_phone_talk_01") if G.player.car == null else null; m.chat("b1"); return await m.goto(m.ground(Vector3(424, 0, 82)), "Va aux Roucas repérer le coupé rouge", {r = 26.0, stop = false, clean = true})
func b_b() -> bool:
	if m.fresh: m.ambience(17.9, 0.35, 0, 0.45, 0.0); m.place(Vector3(420, 0, 110), Vector3(430, 0, 70)); G.hud.fade(false)
	var l := lane(Vector3(430, 0, 78), Vector3(0, 0, -1)); G.traffic.clear_around(l[0], 25); var c := m.auto("coupe", l[0] + l[1].cross(Vector3.UP) * 0.4, l[1], 5); c.set_meta("cible", 1); if not await m.into(c, "Vole le coupé rouge"): return false
	m.chat("b2"); G.police.set_level(3); Snd.music("poursuite", 0.5); G.hud.gauge = {t = "ÉTAT DU COUPÉ", v = 1.0}; _coupe(c); if not await m.wait(2.5): return false
	m.chat("b3"); m.obj("Sème la police sans abîmer le coupé"); var my := m.run; var e := 0.0
	while m.run == my and G.police.level > 0:
		e += 1.0 / 60.0; if m.bot and e > 2: G.police.set_level(0)
		if e > 45.0 and G.police.level > 0 and not G.police.seen and G.police.unseen > 4.0: G.police.set_level(0)
		await get_tree().physics_frame
	if m.run != my: return false
	m.chat("b4"); Snd.music("neon", 2.0); return await m.goto(m.ground(Q17), "Livre le coupé sur le quai 17", {car = c, r = 7.0, clean = true})
func _coupe(c: Car) -> void: ## surveille l'état de la voiture à livrer
	var my := m.run
	while m.run == my and is_instance_valid(c) and m.cp == 1:
		G.hud.gauge = {t = "ÉTAT DU COUPÉ", v = clampf((c.health - 35.0) / 65.0, 0, 1), c = Hud.AMBER if c.health > 60 else Hud.RED}; if m.bot: c.health = 100
		if c.health < 35.0: m.fail("Le coupé est en trop mauvais état"); return
		await get_tree().physics_frame
	G.hud.gauge = {}
func b_c() -> bool:
	if not await m.black(true, 0.5): return false
	G.hud.gauge = {}; m.release_all(true); m.ambience(19.45, 0.42, 0, 0.45, 0.0); G.player.teleport(m.ground(Q17)); G.game.nav.area(Q17); var c := m.auto("coupe", Q17 + Vector3(7, 0, -2), Vector3(-1, 0, 0.3), 5); c.locked = true; var su := m.auto("suv", Q17 + Vector3(-8, 0, -4), Vector3(1, 0, 0.4), 3); su.head_on = true
	m.npc("sandro", Q17 + Vector3(1.8, 0, 0.6), Q17, "other", "", "sandro"); m.npc("goon2", Q17 + Vector3(-5, 0, -1.5), Q17, "other"); m.npc("goon3", Q17 + Vector3(-6.5, 0, 0.5), Q17, "other"); m.place(Q17 + Vector3(0.2, 0, 1.4), Q17 + Vector3(1.8, 0, 0.6)); m.cine_on(); Snd.music("tension", 1.0)
	m.shot(Q17 + Vector3(16, 1.0, 14), Q17 + Vector3(0, 2.4, 0), 36, Q17 + Vector3(11, 1.2, 9), Q17 + Vector3(0, 1.7, 0), 6.5); await m.black(false, 0.8); if not await m.wait(2.6): return false
	if not await m.conv("b5", {sandro = "sur"}): return false
	var ca := m.npc("castellan", Q17 + Vector3(-3.4, 0, 4.6), Q17 + Vector3(0, 0, 1.4), "other", "", "castellan"); ca.walk_to(m.ground(Q17 + Vector3(-1.3, 0, 2.2))); m.shot(Q17 + Vector3(-1.0, 1.3, -2.6), Q17 + Vector3(-2.4, 1.5, 4), 34, Q17 + Vector3(-0.6, 1.4, -1.8), Q17 + Vector3(-1.5, 1.55, 3), 5.0); if not await m.wait(2.6): return false
	if not await m.conv("b6", {castellan = "sur"}): return false
	m.shot(Q17 + Vector3(-1.5, 1.6, -7), Q17 + Vector3(-0.6, 1.6, 30), 42, Q17 + Vector3(-1.5, 4.6, -12), Q17 + Vector3(-0.6, 3, 30), 6.0); if not await m.wait(3.5): return false
	G.pay(1500); G.hud.tick_msg("+1 500 €", Color(0.72, 0.93, 0.66)); m.cine_off(PI); return true
# ------------------------------------------------------------------ Chapitre 3
const RONDES := [[Vector3(-600, 0, 175), Vector3(-560, 0, 175)], [Vector3(-545, 0, 152), Vector3(-600, 0, 152)], [Vector3(-500, 0, 175), Vector3(-500, 0, 130)], [Vector3(-540, 0, 130), Vector3(-505, 0, 130)], [Vector3(-470, 0, 108), Vector3(-425, 0, 108)], [Vector3(-440, 0, 155), Vector3(-480, 0, 152)], [Vector3(-500, 0, 68), Vector3(-460, 0, 68)], [Vector3(-420, 0, 68), Vector3(-385, 0, 68)], [Vector3(-392, 0, 42), Vector3(-405, 0, 42)], [Vector3(-352, 0, 42), Vector3(-360, 0, 46)]]
func c_a() -> bool:
	if not await m.black(true, 0.4): return false
	m.wipe(); m.ambience(23.2, 0.55, 0, 0.35, 0.35); var q := Vector3(-628, 0, 212); G.player.teleport(m.ground(q)); G.game.nav.area(Vector3(-500, 0, 110), 150.0, true); G.traffic.clear_around(q, 200); var v := m.npc("vasco", q + Vector3(1.6, 0, -0.6), q, "other", "", "vasco"); m.auto("compacte", q + Vector3(-6, 0, 2), Vector3(0, 0, -1), 3); m.place(q, q + Vector3(1.6, 0, -0.6)); m.cine_on(); Snd.music("tension", 1.0)
	m.shot(Vector3(-560, 26, 250), Vector3(-500, 4, 120), 44, Vector3(-600, 12, 236), Vector3(-560, 3, 170), 7.0); await m.wait(0.4); await m.black(false, 1.0); if not await m.wait(4.6): return false
	if not await m.conv("c1", {}): return false
	m.cine_off(-PI / 2); G.player.add_weapon("pistolet", 60); G.player.equip("pistolet"); v.role = "ally"; v.leader = G.player; v.set_weapon("pistolet"); v.max_hp = 900; v.hp = 900; m.chat("c2"); G.hud.help("[b]%s[/b] s'accroupir  ·  [b]%s[/b] frapper en silence\nLe cercle au-dessus des gardes montre s'ils t'ont repéré." % [G.key("accroupir"), G.key("frapper")], 10.0); return await _infiltre(squad(RONDES), v)
func _infiltre(A: Array, v: Npc) -> bool:
	var hit := [false]; for g in A: g.spotted.connect(func() -> void: if not hit[0] and m.active: hit[0] = true; m.chat("c3"); Snd.music("combat", 0.3); m.ring.visible = true)
	return await m.goto(m.ground(H9 + Vector3(0, 0, 4)), "Atteins le hangar 9, de préférence sans te faire voir", {foot = true, r = 4.0, stop = false, watch = func() -> void: _spots(A)})
func _spots(A: Array) -> void:
	for i in A.size():
		var a = A[i]; var k := "e%d" % i
		if is_instance_valid(a) and not a.dead and (a.detect > 0.1 or a.aware): G.hud.map.blips[k] = {n = a, p = Vector3.ZERO, c = Hud.RED if a.aware else Hud.AMBER, s = 5.0, near = true}
		else: G.hud.map.blips.erase(k)
func c_b() -> bool:
	if not await m.black(true, 0.4): return false
	m.release_all(true); m.ambience(23.6, 0.6, 0, 0.35, 0.3); G.game.nav.area(H9 + Vector3(-20, 0, 30), 90.0); var bx := crate(H9 + Vector3(0.6, 0, 0.4)); m.npc("vasco", H9 + Vector3(-0.6, 0, 1.4), H9 + Vector3(0.6, 0, 0.4), "other", "", "vasco").h.act("work_mid"); m.place(H9 + Vector3(0.9, 0, 1.6), H9 + Vector3(0.6, 0, 0.4)); m.cine_on(); Snd.music("tension", 1.0)
	m.shot(H9 + Vector3(4.0, 2.6, 5.0), bx.global_position + Vector3.UP * 0.7, 34, H9 + Vector3(2.0, 1.9, 3.2), bx.global_position + Vector3.UP * 0.7, 5.0); await m.black(false, 0.7); if not await m.wait(2.0): return false
	if not await m.conv("c4", {elias = "sur", vasco = "peur"}): return false
	var sa := m.npc("sandro", H9 + Vector3(-16, 0, 16), H9, "other", "", "sandro"); m.shot(H9 + Vector3(-13.5, 1.2, 14.2), m.head(sa), 34, H9 + Vector3(-13.2, 1.3, 13.8), m.head(sa), 3.0); if not await m.talk("c5", 0, 1): return false
	sa.queue_free(); m.alive.erase("sandro"); m.cine_off(PI); return true
func c_c() -> bool:
	if m.fresh: m.ambience(23.6, 0.6, 0, 0.35, 0.3); G.game.nav.area(H9 + Vector3(-20, 0, 30), 90.0); m.npc("vasco", H9 + Vector3(-0.6, 0, 1.4), H9 + Vector3(9, 0, 0.4), "other", "", "vasco"); m.place(H9 + Vector3(0.9, 0, 1.6), H9 + Vector3(9, 0, 1)); G.player.add_weapon("pistolet", 40); G.hud.fade(false)
	var v: Npc = m.who("vasco"); v.role = "ally"; v.leader = G.player; v.god = true; v.h.stop_act(); v.set_weapon("pistolet"); G.player.equip("pistolet"); G.player.add_weapon("smg", 90); var c := m.auto("fourgon", H9 + Vector3(13, 0, 5), Vector3(1, 0, 0.3), 1); m.chat("c5", 1); Snd.music("combat", 0.3)
	for g in squad([H9 + Vector3(-18, 0, 14), H9 + Vector3(-22, 0, 9), H9 + Vector3(-15, 0, 20), H9 + Vector3(-26, 0, 16)], ["smg", "pistolet"], H9): g.target = G.player; g.alert(false)
	if not await m.into(c, "Fuis avec le fourgon"): return false
	v.role = "other"; v.board(c, 1); c.health = 170.0; Snd.music("poursuite", 0.4); var A := hunters([[Vector3(-330, 0, 60), Vector3(0, 0, -1)], [Vector3(-330, 0, 130), Vector3(0, 0, -1)]]); fleet(A); get_tree().create_timer(6.0).timeout.connect(func() -> void: if m.active and m.idx == 3: m.chat("c6"))
	if not await m.goto(Vector3(-330, 0, -270), "Sors du port par la République", {car = c, r = 14.0, stop = false}): return false
	A += hunters([[Vector3(-430, 0, -230), Vector3(0, 0, 1)]]); fleet(A); if not await m.goto(m.ground(GAR + Vector3(4, 0, 8)), "Rejoins le garage", {car = c, r = 9.0}): return false
	if not await m.black(true, 0.5): return false
	m.release_all(true); m.ambience(0.4, 0.5, 0, 0.3, 0.15); m.npc("ines", GAR + Vector3(2.0, 0, 0.4), GAR, "other", "", "ines"); m.npc("vasco", GAR + Vector3(0.4, 0, -0.8), GAR + Vector3(1, 0, 1), "other", "", "vasco"); m.place(GAR + Vector3(0.6, 0, 1.6), GAR + Vector3(2, 0, 0.4)); G.game.nav.area(GAR); m.cine_on(); Snd.music("emotion", 1.0); m.shot(GAR + Vector3(6, 1.5, 7), GAR + Vector3(1, 1.4, 0.4), 34, GAR + Vector3(4.6, 1.5, 5), GAR + Vector3(1, 1.4, 0.4), 5.0); await m.black(false, 0.8); if not await m.wait(1.8): return false
	if not await m.conv("c7", {ines = "colere", elias = "sur", vasco = "triste"}): return false
	m.cine_off(PI); return true
func crate(p: Vector3, s := Vector3(1.3, 0.62, 0.8)) -> Node3D: var n := MeshInstance3D.new(); var b := BoxMesh.new(); b.size = s; n.mesh = b; var mt := StandardMaterial3D.new(); mt.albedo_color = Color(0.16, 0.18, 0.11); mt.roughness = 0.75; mt.albedo_texture = load("res://assets/tex/bouffee.png"); mt.uv1_scale = Vector3(2, 2, 2); n.material_override = mt; var body := StaticBody3D.new(); body.collision_layer = 1; var cs := CollisionShape3D.new(); var bs := BoxShape3D.new(); bs.size = s; cs.shape = bs; body.add_child(cs); n.add_child(body); G.game.add_child(n); n.global_position = m.ground(p) + Vector3.UP * s.y * 0.5; m.actors.append(n) if false else null; n.add_to_group("decor_mission"); return n
# ------------------------------------------------------------------ Chapitre 4
func d_a() -> bool:
	if not await m.black(true, 0.4): return false
	m.wipe(); m.ambience(10.5, 0.3, 0, 0.35, 0.0); var h := m.hero(); var l := lane(Vector3(-26, 0, -575), Vector3(0, 0, 1)); m.put_car(h, l[0], l[1]); G.player.teleport(l[0]); G.player.enter(h, true); G.player.allowed_guns = false; quiet(110); var t := lane(Vector3(-26, 0, -520), Vector3(0, 0, 1)); var c := m.auto("berline", t[0], t[1], 2); c.god = true; crew(c, "vidal", "vidal", 0); m.cine_on(); G.cam.follow(h, Vector3(1.7, 0.75, -3.6), Vector3(0, 0.6, 0), 34, Vector3(0.9, 0.8, -3.9), 9.0); await m.black(false, 0.8); if not await m.talk("d1"): return false
	m.cine_off(h.rotation.y); Snd.music("tension", 1.0); var P: PackedVector3Array = G.game.roads.tour([t[0], Vector3(-20, 0, -35), Vector3(-90, 0, 40), Vector3(-90, 0, 260), Vector3(50, 0, 260), Vector3(180, 0, 190), Vector3(180, 0, -110), Vector3(180, 0, -190), Vector3(240, 0, -190)])
	var d := Driver.new(c); d.mode = "route"; d.max_v = 12.5; d.set_path(P); d.stop_at_end = true; m.chat("d2"); m.obj("Suis la berline de Vidal sans te faire repérer"); m.mark(Vector3.INF, c, 0, 2.3); var my := m.run; var sus := 0.0; var far := 0.0; var say := 0.0
	while m.run == my and not d.done:
		var L := G.player.pos().distance_to(c.global_position); var dt := 1.0 / 60.0; say -= dt; if L < 15.0 or (G.player.car and G.player.car.siren):
			sus += dt * 0.16; if say < 0: say = 9.0; m.chat("d3")
		else: sus = maxf(0.0, sus - dt * 0.07)
		if L > 105.0:
			far += dt; if say < 0: say = 9.0; m.chat("d4")
		else: far = maxf(0, far - dt * 2)
		G.hud.gauge = {t = "MÉFIANCE", v = sus, c = Hud.AMBER if sus < 0.6 else Hud.RED} if far < 0.5 else {t = "VIDAL S'ÉLOIGNE", v = far / 9.0, c = Hud.RED}
		m.repecher(d)
		if m.bot: sus = 0; far = 0; if c.global_position.distance_to(P[-1]) > 60.0: d.max_v = 40.0; G.player.car.global_position = c.global_position - c.forward() * 30.0 + Vector3.UP * 0.5; G.player.car.linear_velocity = Vector3.ZERO
		if sus >= 1.0: m.fail("Vidal t'a repéré"); return false
		if far >= 9.0: m.fail("Tu as perdu Vidal"); return false
		await get_tree().physics_frame
	G.hud.gauge = {}; m.mark(Vector3.INF); return m.run == my
func d_b() -> bool:
	var q := Vector3(238, 0, -150)
	if m.fresh: m.ambience(10.9, 0.3, 0, 0.35, 0.0); m.place(Vector3(228, 0, -196), q); var l := lane(Vector3(236, 0, -194), Vector3(1, 0, 0)); m.auto("berline", l[0], l[1], 2).locked = true; G.hud.fade(false)
	else: var c: Car = m.cars[0]; c.ai = null; c.hand = true; c.locked = true; var o: Npc = m.who("vidal"); if o: o.queue_free()
	m.alive.erase("vidal"); G.game.nav.area(q, 70.0); var vi := m.npc("vidal", q, q + Vector3(1.6, 0, 0.4), "other", "", "vidal"); var sa := m.npc("sandro", q + Vector3(1.7, 0, 0.3), q, "other", "", "sandro"); vi.h.act("gestic_talk_nervous_01"); sa.h.act("gestic_listen_neutral_01"); vi.look_at_p(sa.global_position); sa.look_at_p(vi.global_position)
	if not await m.goto(m.ground(q + Vector3(-13, 0, 3)), "Approche à pied et écoute leur conversation", {foot = true, r = 2.6, stop = false}): return false
	if not await m.black(true, 0.3): return false
	m.place(q + Vector3(-13, 0, 3), q); m.cine_on(); G.player.h.rig.crouch = 0.6; m.shot(q + Vector3(-13.6, 1.5, 4.6), q + Vector3(0.8, 1.45, 0), 13, q + Vector3(-13.0, 1.5, 3.6), q + Vector3(0.8, 1.45, 0), 9.0); m.dof(16.0, 6.0); await m.black(false, 0.4); if not await m.talk("d5", 0, 2): return false
	if not await m.conv("d5", {vidal = "peur", sandro = "sur"}, 2): return false
	m.shot(m.head(G.player) + Vector3(1.4, 0.0, 0.5), m.head(G.player), 28, m.head(G.player) + Vector3(1.0, 0.02, 0.4), m.head(G.player), 5.0); Snd.music("emotion", 1.0); if not await m.talk("d6"): return false
	m.cine_off(-PI / 2); vi.walk_to(q + Vector3(18, 0, -14)); sa.walk_to(q + Vector3(24, 0, 12)); return true
# ------------------------------------------------------------------ Chapitre 5
func e_a() -> bool:
	if not await m.black(true, 0.4): return false
	m.wipe(); m.ambience(18.0, 0.4, 0, 0.5, 0.0); var h := m.hero(); m.put_car(h, GAR + Vector3(9, 0, -3), Vector3(-0.3, 0, 1)); m.npc("vasco", GAR + Vector3(4.4, 0, 0.8), GAR + Vector3(3, 0, 2), "other", "", "vasco"); m.place(GAR + Vector3(3.2, 0, 2.0), GAR + Vector3(4.4, 0, 0.8)); G.game.nav.area(GAR); m.cine_on(); m.shot(GAR + Vector3(9, 1.6, 9), GAR + Vector3(4, 1.4, 1), 34, GAR + Vector3(7, 1.6, 7), GAR + Vector3(4, 1.4, 1), 4.0); await m.black(false, 0.7); if not await m.wait(1.4): return false
	if not await m.conv("e1", {vasco = "peur", elias = "sur"}): return false
	m.cine_off(0.0); if not await m.into(h, "Monte dans la Vesper"): return false
	return await m.goto(lane(Vector3(-548, 0, -430), Vector3(0, 0, -1))[0], "Intercepte Vidal au quartier d'affaires", {r = 28.0, stop = false, tmax = 100.0, late = "Vidal s'est envolé"})
func e_b() -> bool:
	if m.fresh: m.ambience(18.3, 0.4, 0, 0.5, 0.0); var l := lane(Vector3(-534, 0, -400), Vector3(0, 0, -1)); var h := m.hero(); m.put_car(h, l[0], l[1]); G.player.teleport(l[0]); G.player.enter(h, true); G.hud.fade(false)
	G.traffic.density = 0.55; var t := lane(Vector3(-520, 0, -446), Vector3(1, 0, 0)); G.traffic.clear_around(t[0], 40); var c := m.auto("berline", t[0], t[1], 2); c.health = 100.0; var vi := crew(c, "vidal", "vidal", 0); var R: Roads = G.game.roads; var d := Driver.new(c); d.mode = "route"; d.max_v = 27.0; d.skill = 1.05; var W := [t[0], Vector3(-250, 0, -440), Vector3(-90, 0, -240), Vector3(180, 0, -190), Vector3(345, 0, -350), Vector3(180, 0, -530), Vector3(-170, 0, -530), Vector3(-330, 0, -300), Vector3(-90, 0, -35), Vector3(180, 0, 40), Vector3(300, 0, 260), Vector3(-200, 0, 260), Vector3(-330, 0, -110), Vector3(-540, 0, -440), Vector3(-250, 0, -440)]
	var P := R.tour(W)
	d.set_path(P); d.loop = false; m.obj("Percute la berline de Vidal pour l'arrêter"); m.mark(Vector3.INF, c, 0, 2.3); Snd.music("poursuite", 0.4); m.chat("e2"); G.police.enabled = false; var my := m.run; var far := 0.0; var e := 0.0
	while m.run == my and is_instance_valid(c) and c.health > 32.0 and not c.wreck:
		m.repecher(d); var L := G.player.pos().distance_to(c.global_position); far = far + 1.0 / 60.0 if L > 170.0 else maxf(0, far - 0.05); G.hud.gauge = {t = "VOITURE DE VIDAL", v = clampf((c.health - 32.0) / 68.0, 0, 1), c = Hud.RED}; d.max_v = 27.0 if L < 60 else (22.0 if L < 120 else 17.0); e += 1.0 / 60.0; if m.bot and e > 3.0: c.damage(30, G.player); e = 2.6
		if far > 14.0: m.fail("Vidal t'a échappé"); return false
		if d.done: m.fail("Vidal a quitté la ville"); return false
		await get_tree().physics_frame
	if m.run != my: return false
	G.hud.gauge = {}; c.wreck = false; c.burning = 0.0; c.health = 30.0; c.ai = null; c.god = true; c.throttle = 0; c.brake = 1; c.hand = true; m.mark(Vector3.INF); vi.god = true; return await m.wait(1.4)
func e_c() -> bool:
	if not await m.black(true, 0.5): return false
	var at: Vector3 = m.cars[0].global_position if m.cars.size() and is_instance_valid(m.cars[0]) and not m.fresh else Vector3(-90, 0, -215); var n: Array = G.game.roads.nearest_lane(at); var p: Vector3 = n[4]; var d: Vector3 = n[5]; var r := d.cross(Vector3.UP); m.release_all(true); m.ambience(18.6, 0.45, 0, 0.5, 0.0); if G.player.car: G.player.exit_forced()
	G.player.teleport(p); G.traffic.clear_around(p, 90); G.game.nav.area(p); var c := m.auto("berline", p, d, 2); c.locked = true; c.damage(68); c.vis.hit(Vector3(0.4, 0.6, -2.1), 0.9); c.vis.hit(Vector3(-0.8, 0.6, 1.9), 0.7); m.put_car(m.hero(), p - d * 8 + r * 1.0, d); m.npc("vidal", p + r * 2.3 + d * 0.4, p + r * 4, "other", "", "vidal"); m.place(p + r * 3.7 + d * 0.6, p + r * 2.3); m.cine_on(); Snd.music("tension", 0.6)
	m.shot(p + r * 7 - d * 5 + Vector3.UP * 1.2, p + r * 2.6 + Vector3.UP * 1.2, 36, p + r * 6 - d * 4 + Vector3.UP * 1.4, p + r * 2.8 + Vector3.UP * 1.3, 5.0); await m.black(false, 0.6); if not await m.wait(1.6): return false
	if not await m.conv("e3", {vidal = "peur", elias = "colere"}): return false
	var k := m.auto("berline", p - d * 15 + r * 1.5, d, 0, 1); k.siren = true; var ro := m.npc("roussel", p - d * 6.4 + r * 3.4, p + r * 3.7, "other", "pistolet", "roussel"); ro.h.rig.aim = 1.0; ro.look_at_p(G.player.global_position); ro.walk_to(m.ground(p - d * 1.9 + r * 3.6)); m.alive.erase("vidal"); m.shot(p + r * 5.2 + d * 2.4 + Vector3.UP * 1.45, p - d * 5 + r * 3.0 + Vector3.UP * 1.2, 36, p + r * 5.0 + d * 1.8 + Vector3.UP * 1.5, p - d * 2 + r * 3.4 + Vector3.UP * 1.4, 4.0); if not await m.talk("e4", 0, 1): return false
	ro.h.rig.aim = 0; ro.set_weapon(""); if not await m.conv("e4", {roussel = "sur"}, 1): return false
	m.cine_off(atan2(-d.x, -d.z)); return true
# ------------------------------------------------------------------ Chapitre 6
func f_a() -> bool:
	if not await m.black(true, 0.5): return false
	m.wipe(); m.ambience(20.6, 0.6, 0, 0.7, 0.0); var h := m.hero(); m.put_car(h, GAR + Vector3(12, 0, -6), Vector3(-0.3, 0, 1)); m.npc("ines", GAR + Vector3(3.6, 0, -2.2), GAR + Vector3(3, 0, 0), "other", "", "ines"); m.place(GAR + Vector3(2.8, 0, -0.8), GAR + Vector3(3.6, 0, -2.2)); G.game.nav.area(GAR + Vector3(10, 0, 20), 80.0); m.cine_on(); Snd.music("emotion", 0.8)
	m.shot(GAR + Vector3(9, 3.0, 12), GAR + Vector3(3, 1.4, -1), 34, GAR + Vector3(6.4, 2.0, 7), GAR + Vector3(3, 1.4, -1), 5.0); await m.black(false, 1.0); if not await m.wait(2.2): return false
	if not await m.conv("f1", {ines = "triste", elias = "colere"}): return false
	if not await m.talk("f2"): return false
	m.cine_off(PI); return true
func f_b() -> bool:
	if m.fresh: m.ambience(20.8, 0.6, 0, 0.7, 0.0); m.npc("ines", GAR + Vector3(3.6, 0, -9), GAR, "other", "", "ines"); m.place(GAR + Vector3(2.8, 0, -0.8), GAR + Vector3(6, 0, 30)); G.game.nav.area(GAR + Vector3(10, 0, 20), 80.0); G.hud.fade(false)
	var i: Npc = m.who("ines"); i.god = true; i.walk_to(m.ground(GAR + Vector3(-1, 0, -9.0)), true); G.traffic.clear_around(GAR, 90); G.player.add_weapon("pompe", 24); G.player.add_weapon("smg", 150); G.player.equip("pompe"); G.player.armor = 60; Snd.music("combat", 0.4); G.hud.help("Vise avec [b]%s[/b], tire avec [b]%s[/b]. Change d'arme avec [b]%s[/b].\nMets-toi à couvert derrière les voitures et les conteneurs." % [G.key("viser"), G.key("tirer"), G.key("arme_suiv")], 9.0)
	for w in 2:
		var P := [GAR + Vector3(34 + w * 6, 0, 18), GAR + Vector3(-22, 0, 16 + w * 3)]; for k in P.size(): var c := m.auto("suv", P[k], GAR + Vector3(4, 0, 0) - P[k], 3); c.linear_velocity = c.forward() * 3.0; c.hand = true; c.head_on = true; Snd.at("pneus", c.global_position)
		var A := squad([P[0] + Vector3(-2, 0, 2.6), P[0] + Vector3(2.4, 0, 3), P[0] + Vector3(4, 0, -2.5), P[1] + Vector3(-1, 0, 3), P[1] + Vector3(-3, 0, -2)], ["smg", "pistolet", "pompe"] if w else ["pistolet", "smg"], GAR); for g in A: g.target = G.player; g.alert(false)
		if not await m.clear_out(A, "Défends le garage"): return false
		if w == 0 and not await m.wait(2.0): return false
	return await m.wait(1.2)
func f_c() -> bool:
	if not await m.black(true, 0.3): return false
	m.release_all(true); m.ambience(21.0, 0.75, 0, 0.8, 0.05); G.game.nav.area(GAR + Vector3(10, 0, 20), 80.0); var s0 := GAR + Vector3(14, 0, 22); var su := m.auto("suv", s0, Vector3(1, 0, -0.1), 3); su.head_on = true; var i := m.npc("ines", s0 + Vector3(0.4, 0, -1.9), GAR, "other", "", "ines"); var sa := m.npc("sandro", s0 + Vector3(-0.45, 0, -2.0), GAR, "other", "pistolet", "sandro"); m.npc("goon2", s0 + Vector3(2.4, 0, -1.6), GAR, "other", "smg"); i.h.act("idle_nervous_01"); m.place(GAR + Vector3(4, 0, 2), s0); m.cine_on(); Snd.music("tension", 0.3)
	m.shot(GAR + Vector3(5.2, 1.6, 3.4), s0 + Vector3(0, 1.4, -2), 26, GAR + Vector3(5.6, 1.6, 4.4), s0 + Vector3(0, 1.4, -2), 5.0); await m.black(false, 0.3); if not await m.talk("f3", 0, 1): return false
	m.over(sa, G.player, 2); G.cam.at(m.head(sa) + Vector3(-1.2, 0.05, -1.6), m.head(sa) + Vector3(0.2, -0.05, 0), 32); if not await m.talk("f3", 1): return false
	i.board(su, 1); sa.board(su, 0); Snd.at("portiere", s0); m.leave(su, Vector3(-430, 0, -110), 20.0); m.shot(GAR + Vector3(2.6, 1.3, 0.0), GAR + Vector3(16, 1.2, 24), 40, GAR + Vector3(2.4, 1.4, -0.4), GAR + Vector3(34, 1.0, 14), 4.0); if not await m.wait(3.6): return false
	if not await m.black(true, 0.4): return false
	m.release_all(true); m.npc("vasco", GAR + Vector3(5.4, 0, 3.0), GAR + Vector3(4, 0, 2), "other", "", "vasco"); m.place(GAR + Vector3(4, 0, 2), GAR + Vector3(5.4, 0, 3)); m.shot(GAR + Vector3(9, 1.5, -1), GAR + Vector3(4.6, 1.4, 2.4), 32); await m.black(false, 0.4); if not await m.conv("f4", {elias = "colere", vasco = "triste"}): return false
	m.cine_off(-PI / 2); return true
const ASSAUT := [Vector3(-500, 0, 62), Vector3(-478, 0, 70), Vector3(-455, 0, 45), Vector3(-440, 0, 66), Vector3(-418, 0, 42), Vector3(-405, 0, 68), Vector3(-392, 0, 48), Vector3(-384, 0, 34)]
func f_d() -> bool:
	if m.fresh: m.ambience(21.0, 0.75, 0, 0.8, 0.05); m.npc("vasco", GAR + Vector3(5.4, 0, 3.0), GAR + Vector3(4, 0, 2), "other", "", "vasco"); m.place(GAR + Vector3(4, 0, 2), GAR + Vector3(30, 0, 2)); G.player.add_weapon("pompe", 16); G.player.add_weapon("smg", 120); G.hud.fade(false)
	G.game.nav.area(Vector3(-470, 0, 70), 150.0, true); G.traffic.clear_around(Vector3(-450, 0, 60), 160); var v: Npc = m.who("vasco"); v.role = "ally"; v.leader = G.player; v.god = true; v.set_weapon("fusil"); G.player.add_weapon("fusil", 90); G.player.equip("fusil"); G.player.armor = 100; Snd.music("combat", 0.6); m.chat("f5"); var A := squad(ASSAUT, ["pistolet", "smg", "smg", "pompe"], GAR); for g in A: g.acc = 0.72
	if not await m.goto(m.ground(Vector3(-505, 0, 40)), "Donne l'assaut sur le hangar 9", {r = 14.0, stop = false}): return false
	for g in A: if is_instance_valid(g) and not g.dead: g.target = G.player; g.alert(false)
	if not await m.clear_out(A, "Élimine les hommes de Sandro"): return false
	if not await m.goto(m.ground(H9 + Vector3(-8, 0, 8)), "Rejoins le hangar 9", {foot = true, r = 6.0, stop = false}): return false
	m.chat("f6"); var sa := m.npc("sandro", H9 + Vector3(12, 0, 10), H9, "goon", "fusil", "sandro"); sa.hp = 320; sa.max_hp = 320; sa.acc = 0.9; var B := squad([H9 + Vector3(15, 0, 4), H9 + Vector3(8, 0, 24), H9 + Vector3(-4, 0, 30)], ["smg", "pompe"], H9); B.append(sa); for g in B: g.target = G.player; g.alert(false)
	G.hud.gauge = {t = "SANDRO", v = 1.0, c = Hud.RED}; _boss(sa); if not await m.clear_out(B, "Abats Sandro"): return false
	G.hud.gauge = {}; if not await m.wait(1.6): return false
	if not await m.black(true, 0.7): return false
	m.release_all(true); m.ambience(21.4, 0.9, 0.12, 0.8, 0.05); m.alive.erase("sandro"); var p := H9 + Vector3(2, 0, 2); crate(p, Vector3(0.9, 0.42, 0.6)); v = m.npc("vasco", p + Vector3(0, 0, 0.05), p + Vector3(0, 0, 3), "other", "", "vasco"); v.phys = false; v.cs.disabled = true; v.set_physics_process(false); v.global_position = m.ground(p + Vector3(0.0, 0, 1.2)) * Vector3(1, 0, 1) + Vector3(0, m.ground(p + Vector3(0, 0, 1.2)).y, -1.15); v.rotation.y = PI; v.h.sitting = true; v.h.act("sit_chair_idle_relaxed_01"); m.npc("ines", p + Vector3(1.0, 0, 1.0), p, "other", "", "ines").h.act("idle_nervous_01"); m.place(p + Vector3(-0.35, 0, 1.5), p); m.cine_on(); G.player.h.rig.crouch = 0.75; Snd.music("emotion", 0.8)
	m.shot(p + Vector3(5, 2.0, 6), p + Vector3(0, 0.9, 0.4), 32, p + Vector3(3.6, 1.6, 4.4), p + Vector3(0, 0.9, 0.4), 7.0); await m.black(false, 1.2); if not await m.wait(2.4): return false
	for k in 5: var hv := m.head(v); var he := m.head(G.player); m.shot(hv + Vector3(-0.75, 0.10, 1.1) if k != 1 and k != 3 else he + Vector3(0.5, -0.05, -1.05), hv if k != 1 and k != 3 else he, 28); m.dof(1.9); if not await m.talk("f7", k, k + 1): return false
	v.h.rig.look = 1; v.h.rig.look_dir = Vector3(0, -0.8, 0.6); m.shot(p + Vector3(2.4, 1.4, 4), p + Vector3(0, 0.9, 0.4), 34, p + Vector3(5, 6.5, 9), p + Vector3(0, 0.6, 0.4), 8.0); if not await m.wait(6.0): return false
	await m.black(true, 1.5); for o in get_tree().get_nodes_in_group("decor_mission"): o.queue_free()
	m.cine_off(PI); m.release_all(true); G.player.teleport(m.ground(GAR + Vector3(2, 0, 8)), 0.0); m.put_car(m.hero(), GAR + Vector3(9, 0, -4), Vector3(-0.3, 0, 1)); G.hud.fade(false, 1.5); return true
func _boss(n: Npc) -> void:
	var my := m.run
	while m.run == my and is_instance_valid(n) and not n.dead: G.hud.gauge = {t = "SANDRO", v = clampf(n.hp / n.max_hp, 0, 1), c = Hud.RED}; await get_tree().physics_frame
	G.hud.gauge = {}
# ------------------------------------------------------------------ Chapitre 7
func g_a() -> bool:
	if not await m.black(true, 0.5): return false
	m.wipe(); m.ambience(4.9, 1.0, 0.9, 1.0, 0.25, true); var h := m.hero(); m.put_car(h, GAR + Vector3(9, 0, -2), Vector3(0.3, 0, 1)); m.npc("ines", GAR + Vector3(5.2, 0, 1.4), GAR + Vector3(4, 0, 2.4), "other", "", "ines"); m.place(GAR + Vector3(4.2, 0, 2.6), GAR + Vector3(5.2, 0, 1.4)); G.game.nav.area(GAR); m.cine_on(); h.head_on = true; Snd.music("tension", 0.8); m.shot(GAR + Vector3(13, 1.2, 10), GAR + Vector3(6, 1.2, 0), 34, GAR + Vector3(10, 1.3, 7.5), GAR + Vector3(5.4, 1.3, 1), 5.0); await m.black(false, 0.9); if not await m.wait(2.4): return false
	if not await m.conv("g1", {ines = "sur"}): return false
	G.player.add_weapon("fusil", 120); G.player.add_weapon("smg", 120); m.cine_off(0.0); if not await m.into(h, "Monte dans la Vesper"): return false
	Snd.music("final", 1.0); G.traffic.density = 0.25; h.health = 160.0; G.hud.timer = 300.0; m.chat("g2"); if not await m.goto(Vector3(600, 1.5, 276), "Prends la corniche avant l'aube", {r = 16.0, stop = false, car = h, tmax = 175.0, late = "Castellan a pris la mer"}): return false
	return true
func g_b() -> bool:
	if m.fresh: m.ambience(5.2, 1.0, 0.9, 1.0, 0.2, true); var l := lane(Vector3(560, 1, 270), Vector3(1, 0, 0.2)); var k := m.hero(); m.put_car(k, l[0], l[1]); G.player.teleport(l[0]); G.player.enter(k, true); k.head_on = true; G.hud.fade(false); Snd.music("final", 0.5)
	var h := m.hero(); h.health = 160.0; G.traffic.density = 0.0; G.hud.timer = 170.0; G.police.enabled = false; m.chat("g3")
	for e in [[Vector3(760, 8, 338), 0], [Vector3(930, 21, 336), 1], [Vector3(1120, 35, 424), 0], [Vector3(1290, 44, 430), 1]]:
		var l := lane(e[0], Vector3(1, 0, 0.1)); var r: Vector3 = l[1].cross(Vector3.UP); for i in 2: var c := m.auto("suv", l[0] + r * (-0.6 if i == 0 else -5.4) + l[1] * i * 5.0, r, 3); c.hand = true; c.head_on = true
		for g in squad([l[0] + l[1] * 4 + r * 2.4, l[0] + l[1] * 7 - r * 4.0], ["smg", "fusil"], l[0] - l[1] * 40): g.target = G.player; g.alert(false); g.acc = 0.55
	var A := hunters([[Vector3(570, 1, 268), Vector3(1, 0, 0.2)]]); fleet(A); if not await m.goto(Vector3(850, 15, 331), "Force les barrages jusqu'au phare", {r = 22.0, stop = false, car = h}): return false
	m.chat("g4"); if not await m.goto(Vector3(1240, 42, 404), "Force les barrages jusqu'au phare", {r = 22.0, stop = false, car = h}): return false
	m.chat("g5"); return await m.goto(Vector3(1400, 47.5, 488), "Rejoins le phare", {r = 20.0, stop = false, car = h, tmax = 120.0, late = "Castellan a pris la mer"})
func g_c() -> bool:
	if m.fresh: m.ambience(5.5, 1.0, 0.6, 1.0, 0.15, true); m.put_car(m.hero(), Vector3(1392, 47.6, 484), Vector3(1, 0, 0.3)); m.place(Vector3(1396, 47.6, 489), PHARE); G.player.add_weapon("fusil", 90); G.hud.fade(false); Snd.music("final", 0.5)
	G.hud.timer = -1.0; G.game.nav.area(PHARE, 75.0, true); G.player.armor = 100; var P := []; for o in [Vector3(-6, 0, -4), Vector3(4, 0, -10), Vector3(10, 0, 2), Vector3(-4, 0, 9), Vector3(14, 0, 12), Vector3(20, 0, -2)]: P.append(PHARE + o)
	var A := squad(P, ["fusil", "smg", "pompe"], PHARE - Vector3(30, 0, 10)); for g in A: g.target = G.player; g.alert(false); g.acc = 0.75
	if not await m.clear_out(A, "Élimine la garde de Castellan"): return false
	if not await m.wait(1.0): return false
	if not await m.goto(m.ground(PHARE + Vector3(2, 0, 2)), "Trouve Castellan au pied du phare", {foot = true, r = 5.0, stop = false}): return false
	if not await m.black(true, 0.6): return false
	m.release_all(true); m.ambience(6.05, 0.62, 0.0, 0.8, 0.05); G.traffic.density = 0.0; var p := PHARE + Vector3(4, 0, -6); var ca := m.npc("castellan", p + Vector3(1.8, 0, 0.2), p, "other", "", "castellan"); var sac := crate(p + Vector3(2.5, 0, 0.9), Vector3(0.62, 0.3, 0.32)); m.place(p, ca.global_position); G.player.equip("pistolet") if G.player.ammo.has("pistolet") else null; m.cine_on(); Snd.music("emotion", 1.0)
	m.shot(p + Vector3(-14, 7, 16), PHARE + Vector3(4, 9, -4), 44, p + Vector3(-9, 2.4, 10), p + Vector3(1, 1.4, 0), 8.0); await m.wait(0.3); await m.black(false, 1.2); if not await m.wait(5.0): return false
	if not await m.conv("g6", {castellan = "sur", elias = "colere"}): return false
	m.shot(p + Vector3(0.9, 1.5, 3.4), p + Vector3(0.9, 1.45, 0), 32); m.skipping = false; var k := 0; if not m.bot: k = await G.hud.choice("Que faire de Castellan ?", ["Le livrer à la commissaire", "Le tuer, pour Vasco", "Prendre l'argent et partir avec Inès"])
	elif G.stats.has("bot_fin"): k = G.stats.bot_fin
	G.stats.ending = ["justice", "vengeance", "large"][k]
	match k:
		0:
			await m.black(true, 0.5); var ro := m.npc("roussel", p + Vector3(-1.6, 0, 1.2), p, "other", "", "roussel"); var cop := m.npc("cop1", p + Vector3(2.6, 0, 1.0), ca.global_position, "other"); cop.look_at_p(ca.global_position); var v := m.auto("berline", PHARE + Vector3(-12, 0, -8), Vector3(1, 0, 0.2), 0, 1); v.siren = true; ro.look_at_p(p); await m.black(false, 0.6); if not await m.conv("h1", {roussel = "sur"}): return false
		1:
			G.player.h.rig.aim = 1.0; m.over(ca, G.player, 1); if not await m.talk("h2", 0, 1): return false
			Snd.at("pistolet", p, 4); G.fx.muzzle(G.player.h.muzzle(), -G.player.global_basis.z, "pistolet"); ca.actor = true; ca.hurt(999, G.player, G.player.global_basis.z * -1.0, m.head(ca), true); G.police.clear(); m.shot(p + Vector3(-5, 1.0, 5), p + Vector3(0, 1.5, 0), 30, p + Vector3(-9, 2.5, 9), p + Vector3(0, 3, 0), 9.0); if not await m.wait(2.5): return false
			G.player.h.rig.aim = 0.0; if not await m.talk("h2", 1): return false
		2:
			if not await m.conv("h3", {castellan = "sur"}): return false
			sac.queue_free(); G.pay(2000000)
	await m.black(true, 1.2); for o in get_tree().get_nodes_in_group("decor_mission"): o.queue_free()
	return await epilogue(k)
func epilogue(k: int) -> bool:
	m.release_all(true); m.ambience(6.6, 0.4, 0, 0.4, 0.0); m.alive.erase("castellan"); var l := lane(Vector3(1300, 45, 440), Vector3(-1, 0, 0)); var h := m.hero(); m.put_car(h, l[0], l[1]); h.set_rail(false); if G.player.car == null: G.player.teleport(l[0]); G.player.enter(h, true)
	if k != 1: crew(h, "ines", "ines", 1)
	m.in_cine = true; var d := Driver.new(h); h.driver = G.player; d.mode = "route"; d.max_v = 21.0; d.set_path(G.game.roads.route(l[0], Vector3(560, 1, 262), l[1])); Snd.music("theme", 1.0, false); G.cam.follow(h, Vector3(4.6, 1.2, -6.5), Vector3(0, 0.6, 0), 38, Vector3(5.5, 1.6, 4.0), 13.0); await m.black(false, 2.0); if not await m.wait(2.0): return false
	if k != 1 and not await m.talk("h4"): return false
	G.cam.follow(h, Vector3(-9, 5, 10), Vector3(0, 0.5, -6), 46, Vector3(-24, 16, 26), 16.0); G.hud.credits(); if not await m.wait(26.0): return false
	await m.black(true, 1.5); h.ai = null; m.cine_off(PI); G.player.teleport(m.ground(GAR + Vector3(2, 0, 8)), 0.0) if G.player.car == null else null; if G.player.car: G.player.exit_forced(); G.player.teleport(m.ground(GAR + Vector3(2, 0, 8)), 0.0)
	m.put_car(h, GAR + Vector3(9, 0, -4), Vector3(-0.3, 0, 1)); G.hud.fade(false, 1.5); return true
