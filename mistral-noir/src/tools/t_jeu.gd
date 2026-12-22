extends Node3D
# essai de la partie sans affichage : circulation, passants, police, combat
func arg(k: String, d: String) -> String:
	for a in OS.get_cmdline_user_args(): if a.begins_with(k + "="): return a.substr(k.length() + 1)
	return d
func steps(n: int) -> void: for i in n: await get_tree().physics_frame
func _ready() -> void:
	RenderingServer.render_loop_enabled = false; G.test = true; G.no_save = true; G.cfg.quality = 1; var g := Game.new(); add_child(g); await g.boot(); var pl := G.player; print("chargé"); pl.global_position = Vector3(-152, 0.3, -128); pl.reset_physics_interpolation(); g.start(); if arg("prof", "0") == "1": await prof(); get_tree().quit(); return
	await steps(30); await call("t_" + arg("essai", "ville")); get_tree().quit()
func t_ville() -> void:
	var pl := G.player; await steps(240); var t0 := Time.get_ticks_usec(); await steps(600); var ms := (Time.get_ticks_usec() - t0) / 600000.0
	var sp := 0.0; var phys := 0; var bad := 0; for c in G.traffic.list: if c.ai: sp += c.ai.v; phys += int(not c.rail); if c.global_position.y < -0.6 or c.global_basis.y.y < 0.8: bad += 1
	print("ville : %.2f ms/pas, voitures %d (physiques %d, anormales %d) vitesse moy %.1f, garées vives %d, passants %d, conducteurs %d, sol joueur %.2f, projecteurs %d" % [ms, G.traffic.list.size(), phys, bad, sp / maxf(1, G.traffic.list.size()), G.traffic.live.size(), G.peds.list.size(), G.traffic.drivers.size(), pl.global_position.y, G.game.lamp_cells.size()])
	var st := {}; for n in G.peds.list: st[n.st] = st.get(n.st, 0) + 1
	print("états ", st); await steps(900); var v0 := []; for c in G.traffic.list: if c.ai: v0.append("%.0f" % c.ai.v)
	print("vitesses ", v0)
func t_volant() -> void: ## traverse la ville puis la corniche avec un pilote automatique
	var pl := G.player; var c := G.traffic.make("heros", -1, Transform3D(Basis(Vector3.UP, 0), Vector3(-87.9, 0.2, 60))); await steps(20); pl.enter(c, true); await steps(5); print("au volant ", pl.car != null); var d := Driver.new(c); d.mode = "route"; d.max_v = 30.0; d.set_path(G.game.roads.route(c.global_position, Vector3(1380, 47, 485), c.forward())); print("itinéraire %.0f m, %d points" % [d.total(), d.P.size()]); var t := 0; var mx := 0.0; var far := 0.0
	while t < 60 * 100 and not d.done: await steps(1); t += 1; mx = maxf(mx, c.speed); far = maxf(far, d.at(d.s).distance_to(c.global_position)); if t % 900 == 0: print("t %.0f s, s=%.0f/%.0f, %s v=%.0f écart %.1f santé %.0f" % [t / 60.0, d.s, d.total(), c.global_position.round(), c.speed, d.at(d.s).distance_to(c.global_position), c.health])
	print("arrivée=%s en %.0f s, vmax %.0f km/h, écart max %.1f m, santé %.0f, pos %s" % [d.done, t / 60.0, mx * 3.6, far, c.health, c.global_position.round()])
func t_police() -> void:
	var pl := G.player; pl.god = true; G.police.crime(3.0, pl.global_position); print("niveau ", G.police.level); for i in 8: await steps(150); print("t%d niv %d unités %d à pied %d vu %s distances %s" % [i, G.police.level, G.police.units.size(), G.police.foot.size(), G.police.seen, G.police.units.map(func(u): return int(u.global_position.distance_to(pl.global_position)) if is_instance_valid(u) else -1)])
	pl.god = false; var h0 := pl.hp; await steps(500); print("vie %.0f -> %.0f mort=%s" % [h0, pl.hp, pl.dead])
func t_combat() -> void:
	var pl := G.player; G.traffic.enabled = false; G.police.enabled = false; pl.global_position = Vector3(-480, 0.3, 150); g_nav(pl.global_position); await steps(120); print("nav ", G.game.nav.ready_once, " chemin ", G.game.nav.path(pl.global_position, pl.global_position + Vector3(30, 0, 25)).size())
	var L := []; for i in 5: var n := Npc.new(); n.position = pl.global_position + Vector3(18 + i * 2, 0.2, -10 + i * 5); G.game.add_child(n); n.setup("goon%d" % (i % 4 + 1), "goon", ["pistolet", "smg", "pompe"][i % 3]); L.append(n)
	pl.add_weapon("fusil", 200); pl.equip("fusil"); pl.god = true; pl.hp = 100; var hits := 0; L[0].alert()
	for i in 14: await steps(60); print("s%d " % i, L.map(func(n): return "%s%s%s w%d/%d %.1f" % [n.st, "*" if n.sees else "", n.global_position.snapped(Vector3.ONE * 0.1), n.wi, n.way.size(), n.want] if is_instance_valid(n) else "x"))
	pl.god = false; await steps(400); print("vie joueur %.0f" % pl.hp)
	for n in L: if is_instance_valid(n) and not n.dead: n.hurt(300, pl, Vector3(1, 0, 0), n.global_position + Vector3.UP)
	await steps(120); print("morts ", L.map(func(n): return n.dead), " y bassin ", L.map(func(n): return "%.2f" % n.h.bodies[0].global_position.y))
func g_nav(p: Vector3) -> void: G.game.nav.area(p, 60.0, true)
func prof() -> void:
	for i in 10: var t0 := Time.get_ticks_usec(); await steps(10); print("pas %d : %.1f ms/pas  voitures %d garées %d passants %d, objets %d" % [i * 10, (Time.get_ticks_usec() - t0) / 10000.0, G.traffic.list.size(), G.traffic.live.size(), G.peds.list.size(), Performance.get_monitor(Performance.OBJECT_NODE_COUNT)])
	for nm in ["traffic", "peds", "police", "fx", "cam", "player", "sky"]:
		var n: Node = G.get(nm); n.process_mode = Node.PROCESS_MODE_DISABLED; var t0 := Time.get_ticks_usec(); await steps(8); print("sans ", nm, " : %.1f ms/pas" % ((Time.get_ticks_usec() - t0) / 8000.0))
# --- images prises en jeu : la simulation avance sans rendu, puis quelques images complètes ---
func snap(nm: String, n := 9) -> void:
	RenderingServer.render_loop_enabled = true; for i in n: await get_tree().process_frame
	await RenderingServer.frame_post_draw; get_viewport().get_texture().get_image().save_png(arg("out", "/tmp") + "/j_%s.png" % nm); RenderingServer.render_loop_enabled = false; print("image ", nm)
func t_vue_volant() -> void:
	RenderingServer.render_loop_enabled = false; var pl := G.player; G.sky.hour = float(arg("heure", "17.9")); var c := G.traffic.make("heros", -1, Transform3D(Basis(Vector3.UP, 0), Vector3(-87.9, 0.2, 60))); await steps(20); pl.enter(c, true); G.cam.mode = "pied"; var d := Driver.new(c); d.mode = "route"; d.max_v = 26.0; d.set_path(G.game.roads.route(c.global_position, Vector3(1380, 47, 485), c.forward())); await steps(60 * 9); await snap("volant1"); await steps(60 * 30); await snap("volant2")
func t_vue_ville() -> void:
	RenderingServer.render_loop_enabled = false; var pl := G.player; G.sky.hour = float(arg("heure", "10.5")); pl.control = false; pl.global_position = Vector3(-176, 0.2, -196); G.cam.yaw = 2.6; await steps(60 * 14); await snap("ville1"); pl.rotation.y = 0; G.cam.yaw = -1.2; await steps(60 * 3); await snap("ville2")
func t_vue_police() -> void:
	RenderingServer.render_loop_enabled = false; var pl := G.player; G.sky.hour = 23.0; G.sky.set_weather(0.95, 0.7, 0.6, 0.2, true); pl.god = true; pl.add_weapon("fusil", 200); pl.equip("fusil"); pl.global_position = Vector3(-152, 0.3, -128); G.cam.yaw = 0.6; G.police.crime(12.0, pl.global_position); for i in 40: await steps(60); G.police.unseen = 0; G.police.last_pos = pl.global_position; if G.police.foot.size() >= 3 and i > 10: break
	if G.police.foot.size(): var q: Vector3 = G.police.foot[0].global_position - pl.global_position; G.cam.yaw = atan2(-q.x, -q.z) + 0.15
	print("à pied ", G.police.foot.size()); await steps(60); await snap("police1", 12)
func t_lent() -> void:
	RenderingServer.render_loop_enabled = false; for i in 30: var t0 := Time.get_ticks_usec(); await steps(10); print("pas ", i, " ", (Time.get_ticks_usec() - t0) / 10000, " ms, physique %.1f, process %.1f, navigation %.1f, objets dessinés %d" % [Performance.get_monitor(Performance.TIME_PHYSICS_PROCESS) * 1000, Performance.get_monitor(Performance.TIME_PROCESS) * 1000, Performance.get_monitor(Performance.TIME_NAVIGATION_PROCESS) * 1000, Performance.get_monitor(Performance.RENDER_TOTAL_OBJECTS_IN_FRAME)])
func t_cretes() -> void: ## une voiture seule sur la route des crêtes, avec relevé du sol
	RenderingServer.render_loop_enabled = false; var pl := G.player; G.traffic.enabled = false; G.traffic.density = 0.0; pl.god = true; for q in G.traffic.list.duplicate(): q.queue_free()
	G.traffic.list.clear(); await steps(5)
	var gates: Array = Free.COURSES[int(arg("course", "1"))].g; var p0: Vector3 = Free.COURSES[int(arg("course", "1"))].p; var l: Array = G.game.roads.nearest_lane(p0); var c := G.traffic.make("heros", -1, Transform3D(Basis.looking_at(l[5]), l[4] + Vector3.UP * 0.4)); await steps(20); pl.enter(c, true); var d := Driver.new(c); d.mode = "route"; d.skill = float(arg("skill", "1.0")); d.max_v = float(arg("vmax", "40")); d.stop_at_end = false; if arg("a", "") != "": var f := arg("a", "").split_floats(","); gates = [Vector3(f[3], f[4], f[5])]; l = G.game.roads.nearest_lane(Vector3(f[0], f[1], f[2])); c.global_transform = Transform3D(Basis.looking_at(l[5]), l[4] + Vector3.UP * 0.4)
	d.set_path(G.game.roads.tour([c.global_position] + gates)); var t := 0; var h := c.health
	while t < 60 * 200 and not d.done and not c.wreck:
		await steps(1); t += 1
		if c.health < h - 0.5 or t % 300 == 0: print("t %.1f s=%.0f %s v=%.0f lim=%.0f carrosserie %.0f haut %.2f écart %.1f pente %.2f" % [t / 60.0, d.s, c.global_position.snapped(Vector3.ONE * 0.1), c.fwd_speed * 3.6, d.lims[d._seg(d.s)] * 3.6, c.health, c.global_position.y - d.at(d.s).y, Vector2(c.global_position.x - d.at(d.s).x, c.global_position.z - d.at(d.s).z).length(), d.dir_at(d.s).y]); h = c.health
	print("FIN en %.1f s santé %.0f s=%.0f/%.0f" % [t / 60.0, c.health, d.s, d.total()])
func t_sol() -> void: ## écart entre le sol solide et la chaussée prévue, sur toutes les routes
	RenderingServer.render_loop_enabled = false; var R: Roads = G.game.roads; var tot := 0; var bad := 0; var worst := []
	for e in R.edges.size():
		var pts: PackedVector3Array = R.lane_pts(e, 1, 0); var mxu := 0.0; var mxd := 0.0; var wh := Vector3(); var nb := 0; var nn := 0; var who := ""
		for i in range(1, pts.size()):
			var L := pts[i - 1].distance_to(pts[i]); var dir := (pts[i] - pts[i - 1]).normalized(); var r := dir.cross(Vector3.UP); var k := 0.0
			while k < L:
				var q := pts[i - 1] + dir * k; k += 3.0
				for o: float in [-1.2, 0.0, 1.2]:
					var a := q + r * o; var h := Combat.ray(a + Vector3.UP * 3.5, a - Vector3.UP * 4.0, [], 1); nn += 1; var dy: float = (h.position.y - a.y) if not h.is_empty() else -9.0
					if absf(dy) > 0.25: nb += 1
					if dy > mxu: mxu = dy; wh = a; who = str(h.collider.name) + "/" + str(h.collider.get_parent().name)
					if dy < mxd: mxd = dy
		tot += nn; bad += nb
		if nb > 0: worst.append([nb, nn, e, R.edges[e].name, mxu, mxd, wh.round(), who])
	worst.sort_custom(func(a, b): return a[0] > b[0]); print("SOL points %d, écarts > 25 cm : %d" % [tot, bad]); for w in worst.slice(0, 22): print("sol ", w)
func t_duel() -> void: ## joueur moyen : immobile, il abat l'ennemi visible le plus proche toutes les « cadence » secondes
	var pl := G.player; G.traffic.enabled = false; G.police.enabled = false; pl.global_position = Vector3(-480, 0.3, 150); g_nav(pl.global_position); await steps(120); G.cfg.dif = int(arg("dif", "1")); pl.armor = float(arg("armure", "0")); var cad := float(arg("cadence", "1.6")); var L := []; var nb := int(arg("n", "5"))
	for i in nb: var n := Npc.new(); n.position = pl.global_position + Vector3(18 + i * 2, 0.2, -10 + i * 5); G.game.add_child(n); n.setup("goon%d" % (i % 4 + 1), "goon", ["pistolet", "smg", "pompe"][i % 3]); L.append(n)
	L[0].alert(); var t := 0; var nx := 60 * 1.5
	while t < 60 * 40 and not pl.dead:
		await steps(1); t += 1; var V := L.filter(func(n): return is_instance_valid(n) and not n.dead)
		if V.is_empty(): break
		if t > nx:
			V = V.filter(func(n): return n.sees); V.sort_custom(func(a, b): return a.global_position.distance_to(pl.global_position) < b.global_position.distance_to(pl.global_position)); if V.size(): V[0].hurt(300, pl, Vector3(1, 0, 0), V[0].global_position + Vector3.UP); nx = t + 60 * cad
	print("DUEL dif %d : %s en %.1f s, vie %.0f armure %.0f, ennemis restants %d" % [int(G.cfg.dif), "perdu" if pl.dead else "gagné", t / 60.0, pl.hp, pl.armor, L.filter(func(n): return is_instance_valid(n) and not n.dead).size()])
