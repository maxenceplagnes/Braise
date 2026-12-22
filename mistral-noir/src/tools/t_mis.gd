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
	if arg("libre").begins_with("course"): ms.story.course(int(arg("libre").right(1)))
	if arg("libre").begins_with("contrat"): G.stats.contracts = int(arg("libre").right(1)); ms.story.contrat()
	if arg("libre") != "":
		var m0 := G.money
		for i in 60 * 220:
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
