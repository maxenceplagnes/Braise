extends Node3D
## Joue un chapitre entier avec un pilote automatique, pour vérifier que chaque étape s'enchaîne.
func arg(k: String, d := "") -> String:
	for a in OS.get_cmdline_user_args(): if a.begins_with(k + "="): return a.split("=")[1]
	return d
func _ready() -> void:
	if arg("vues") != "": RenderingServer.render_loop_enabled = false
	G.test = true; G.no_save = true; G.cfg.quality = 0; var hud := Hud.new(); add_child(hud); var g := Game.new(); add_child(g); await get_tree().process_frame; await g.boot(); hud.load_box.visible = false; var ms := Missions.new(); add_child(ms); ms.bot = true; ms.fast = arg("lent", "0") == "0"; G.playing = true; G.player.god = true; g.start()
	for i in 10: await get_tree().physics_frame
	var t0 := Time.get_ticks_msec(); var res := []; if arg("q") != "": G.cfg.quality = int(arg("q")); G.apply_gfx()
	ms.ended.connect(func(i: int, ok: bool) -> void: res.append([i, ok]))
	if arg("libre") != "": G.progress = 3; ms.story.open()
	if arg("pilote") != "": ms.bot = false; G.player.god = false; pilote(ms, float(arg("pilote")))
	if arg("libre").begins_with("course"): ms.story.course(int(arg("libre").right(1)))
	if arg("libre").begins_with("contrat"): G.stats.contracts = int(arg("libre").right(1)); ms.story.contrat()
	if arg("libre") != "":
		var m0 := G.money
		for i in 60 * 400:
			await get_tree().physics_frame
			if i > 60 and not ms.story.busy: break
		print("LIBRE ", arg("libre"), " argent ", m0, " -> ", G.money, " occupé ", ms.story.busy, " en ", (Time.get_ticks_msec() - t0) / 1000, " s"); get_tree().quit(); return
	if arg("vues") != "": ms.vues = Array(arg("vues").split(",")); RenderingServer.render_loop_enabled = false
	var c := int(arg("chap", "0")); G.stats.bot_fin = int(arg("fin", "0")); ms.start(c, int(arg("etape", "0"))); var last := -1; var n := 0; var reprise := arg("reprise", "0") == "1"; var done := {}
	while res.is_empty() or (reprise and not res[-1][1]):
		await get_tree().physics_frame; n += 1
		if ms.cp != last: last = ms.cp; print("étape ", last, " à ", (Time.get_ticks_msec() - t0) / 1000, " s, image ", n, " pos ", G.player.pos().round())
		if reprise and ms.active and not done.has(ms.cp) and n % 200 == 199: done[ms.cp] = 1; ms.fail("test de reprise")
		if n > 60 * 60 * 8: print("BLOQUÉ étape ", ms.cp, " objectif : ", G.hud.obj.text); break
		if n % 1800 == 0: print("  … ", n / 60, " s jeu, objectif : ", G.hud.obj.text.replace("\n", " "), " | ", G.player.pos().round(), " vit ", G.player.car.speed if G.player.car else 0.0)
	print("CHAPITRE ", c, " résultat ", res, " en ", (Time.get_ticks_msec() - t0) / 1000, " s, nœuds ", Performance.get_monitor(Performance.OBJECT_NODE_COUNT), " orphelins ", Performance.get_monitor(Performance.OBJECT_ORPHAN_NODE_COUNT)); get_tree().quit()

func pilote(ms: Missions, sk: float) -> void: ## conduit réellement la voiture du joueur vers les portes de la course, sans triche
	var d: Driver = null; var n := 0; var pos := {}
	while true:
		await get_tree().physics_frame; var c: Car = G.player.car; n += 1
		if d == null and c and G.player.control and ms.story.busy:
			var gates: Array = Free.COURSES[int(arg("libre").right(1))].g; d = Driver.new(c); d.mode = "route"; d.skill = sk; d.max_v = float(arg("vmax", "46")); d.stop_at_end = false; d.set_path(G.game.roads.tour([c.global_position] + gates)); print("pilote : parcours %.0f m" % d.total()); n = 0
			for i in gates.size():
				var b := 1e9; var bs := 0.0
				for j in d.P.size():
					var x := d.P[j].distance_to(gates[i])
					if x < b: b = x; bs = d.cum[j]
				print("pilote porte %d : %.1f m du tracé (abscisse %.0f)" % [i + 1, b, bs])
		if d and n % 900 == 0: print("  t %.0f s  %s  v %.0f km/h  carrosserie %.0f  %.0f/%.0f m" % [n / 60.0, G.hud.gauge.get("t", "-") if G.hud.gauge is Dictionary else "-", c.speed * 3.6 if c else 0.0, c.health if c else 0.0, d.s, d.total()])
		if d and n % 900 == 0 and c: print("     moi ", c.global_position.round(), " ", etat(c))
		if d and n % 900 == 0: for o in ms.story.fleet: if is_instance_valid(o) and o.ai: print("  adv %s s=%.0f v=%.0f km/h carrosserie %.0f pos %s fini %s | " % [o.kind, o.ai.s, o.speed * 3.6, o.health, o.global_position.round(), o.ai.done], etat(o))
		if d and not ms.story.busy: print("fin de course à %.1f s" % (n / 60.0)); return

func etat(o: Car) -> String:
	if o.ai and o.speed < 1.0: print("       >> max %.1f lim %.1f devant %.1f mode %s hold %s cible %s conducteurs %s" % [o.ai.max_v, o.ai._lim_at(o.ai.s), o.ai._devant(), o.ai.mode, o.ai.hold, o.ai.target, o.ai.stop_at_end])
	return "haut %.2f roues %d gaz %.1f frein %.1f main %s dir %.2f cote %.1f recul %.1f gel %s rail %s ecart %.1f touche %s" % [o.global_basis.y.y, o.grounded, o.throttle, o.brake, o.hand, o.steer, o.ai.side if o.ai else 0.0, o.ai.back if o.ai else 0.0, o.freeze, o.rail, o.global_position.distance_to(o.ai.at(o.ai.s)) if o.ai else 0.0, o.get_colliding_bodies().map(func(x): return x.name)]
