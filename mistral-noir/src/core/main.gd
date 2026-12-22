extends Node3D
## Point d'entrée : chargement, menu, partie, pause, mode photo, garde-fou du ray tracing.
var hud := Hud.new(); var menu: Menu; var ms: Missions; var state := "charge"; var shots_t := 0.0; var shot_i := -1; var perf: Label; var frames := 0; var guard := false; var photo := false
const VUES := [[Vector3(-86, 3.0, 236), Vector3(-30, 8, 120), Vector3(-70, 6, 250), Vector3(-20, 9, 120), 46], [Vector3(1250, 52, 520), Vector3(1470, 66, 500), Vector3(1300, 50, 560), Vector3(1470, 66, 515), 40], [Vector3(-150, 2.2, -100), Vector3(-125, 5, -150), Vector3(-108, 2.4, -98), Vector3(-130, 6, -155), 50], [Vector3(-460, 5, 262), Vector3(-560, 14, 262), Vector3(-430, 14, 268), Vector3(-560, 16, 250), 44], [Vector3(700, 14, 380), Vector3(820, 16, 330), Vector3(760, 20, 372), Vector3(900, 24, 330), 42]]
func _ready() -> void:
	process_mode = PROCESS_MODE_ALWAYS; add_child(hud); hud.loading(0.02, "Port-Sauveur se réveille"); menu = Menu.new(hud); add_child(menu); menu.chosen.connect(_choice); perf = hud.lab("", "barlow-condensed-600", 22, Color(0.7, 1, 0.7)); perf.position = Vector2(12, 6); hud.add_child(perf)
	if FileAccess.file_exists(G.GUARD) and G.cfg.rt > 0: G.cfg.rt = 0; G.cfg.auto = false; G.save_cfg(); hud.tick_help("Le dernier lancement s'est arrêté pendant le ray tracing. Il est désactivé pour cette fois : tu peux le réactiver dans Réglages, Image.", 14.0)
	if G.cfg.rt > 0 and not G.test: var f := FileAccess.open(G.GUARD, FileAccess.WRITE); if f: f.store_string("1"); guard = true
	var game := Game.new(); game.process_mode = PROCESS_MODE_PAUSABLE; add_child(game); await get_tree().process_frame; await game.boot(); ms = Missions.new(); ms.process_mode = PROCESS_MODE_PAUSABLE; add_child(ms); G.traffic.enabled = true; G.peds.enabled = true; hud.loading(0.97, "Dernières vérifications")
	for i in 12: await get_tree().process_frame
	_menu(); await get_tree().create_timer(0.4).timeout; hud.loaded(); print("Mistral Noir prêt")
	for a in OS.get_cmdline_user_args(): if a.begins_with("lancer="): _choice(a.get_slice("=", 1))
func _menu() -> void: state = "menu"; G.playing = true; G.player.control = false; G.player.visible = false; hud.set_play(false); shot_i = -1; shots_t = 0; G.sky.hour = 19.25; G.sky.set_weather(0.38, 0, 0.4, 0.0, true); G.game.free_weather = false; Snd.radio_off = false; Snd.music("theme", 1.5); menu.in_game = false; menu.open("principal")
func _choice(a: String) -> void:
	if a == "menu":
		get_tree().paused = false; Snd.pause(false); menu.close(); G.save_game(); ms.stop(); ms.story.close(); await hud.fade(true, 0.4); ms.clear_ui(); ms.wipe(); if G.player.dead: G.player.revive()
		G.player.teleport(Vector3(-592, 0.3, 60)); _menu(); hud.fade(false, 0.8); return
	if a == "photo": photo = true; hud.set_play(false); get_tree().paused = true; G.cam.process_mode = PROCESS_MODE_ALWAYS; G.cam.mode = "photo"; Input.mouse_mode = Input.MOUSE_MODE_CAPTURED; hud.tick_help("Déplacement libre, molette pour le zoom. [b]%s[/b] enregistre l'image, [b]%s[/b] pour sortir." % [G.key("photo"), G.key("pause")], 5.0); return
	get_tree().paused = false; Snd.pause(false); menu.close(); await hud.fade(true, 0.6); state = "jeu"; G.player.visible = true; Input.mouse_mode = Input.MOUSE_MODE_CAPTURED; Snd.music("", 1.0); ms.stop(); ms.wipe(); hud.set_play(true); G.cam.release(0.0); G.game.start()
	if a == "nouvelle": G.new_game(); G.player.load_inv({}); _run(0); return
	if a.begins_with("chapitre"): _run(int(a.trim_prefix("chapitre"))); return
	if a == "continuer": var d := G.load_game(); G.player.load_inv(d.get("weapons", {}))
	elif a == "libre" and G.has_save(): G.load_game()
	if a == "continuer" and G.progress == 0: _run(0); return
	G.player.holster(); ms.hero(); G.player.teleport(ms.ground(Chapters.GAR + Vector3(4, 0, 9)), 0.0); G.sky.hour = 17.2; ms.story.open(); G.game.free_weather = true; hud.fade(false, 1.2); hud.tick_help("Le port est à toi. Les pastilles de la carte sont des activités, et le [b]![/b] lance le prochain chapitre.", 8.0)
func _run(i: int) -> void:
	ms.start(i); if i != 0: return
	while state == "jeu":
		var r: Array = await ms.ended
		if r[0] != 0: return
		if r[1]: ms.start(1); return
func _process(dt: float) -> void:
	frames += 1; if guard and frames > 600 and state != "charge": guard = false; DirAccess.remove_absolute(ProjectSettings.globalize_path(G.GUARD))
	perf.visible = G.cfg.perf; if G.cfg.perf and frames % 15 == 0: var vp := get_viewport().get_viewport_rid(); RenderingServer.viewport_set_measure_render_time(vp, true); perf.text = "%d i/s  ·  GPU %.1f ms  ·  CPU %.1f ms  ·  %d Mo vidéo" % [Engine.get_frames_per_second(), RenderingServer.viewport_get_measured_render_time_gpu(vp), RenderingServer.viewport_get_measured_render_time_cpu(vp), int(Performance.get_monitor(Performance.RENDER_VIDEO_MEM_USED) / 1048576.0)]
	if G.cfg.auto and not G.test and state != "charge" and not get_tree().paused: _auto(dt)
	if state == "menu":
		shots_t -= dt; if shots_t < 0: shots_t = 16.0; shot_i = (shot_i + 1) % VUES.size(); var v: Array = VUES[shot_i]; G.cam.at(v[0], v[1], v[4], v[2], v[3], 17.0)
		return
	if photo:
		if Input.is_action_just_pressed("photo"): hud.visible = false; await RenderingServer.frame_post_draw; var im := get_viewport().get_texture().get_image(); var d := OS.get_system_dir(OS.SYSTEM_DIR_PICTURES) + "/Mistral Noir"; DirAccess.make_dir_recursive_absolute(d); var f := d + "/mistral_%s.png" % Time.get_datetime_string_from_system().replace(":", "-"); im.save_png(f); hud.visible = true; hud.tick_msg("Image enregistrée : " + f)
		return
	if state == "jeu" and not get_tree().paused and not ms.in_cine and hud.veil.color.a < 0.5:
		if Input.is_action_just_pressed("carte"): menu.pause("carte")
# --- réglage automatique : le temps GPU mesuré choisit le palier, du plus beau au plus léger ---
const PALIERS := [[2, 3, 0], [2, 2, 0], [2, 2, 1], [2, 2, 2], [2, 1, 2], [2, 1, 3], [1, 1, 3], [1, 0, 3], [0, 0, 4]] ## qualité, ray tracing, FSR
var au_t := 0.0; var au_m: Array[float] = []; var au_i := 2; var au_down := false; var au_ok := 0
func _auto(dt: float) -> void:
	var vp := get_viewport().get_viewport_rid(); RenderingServer.viewport_set_measure_render_time(vp, true); au_t += dt
	if au_t < 2.0: return
	au_m.append(RenderingServer.viewport_get_measured_render_time_gpu(vp))
	if au_t < 5.0: return
	au_m.sort(); var ms_gpu: float = au_m[int(au_m.size() * 0.7)]; au_m.clear(); au_t = 0.0; if ms_gpu <= 0.0: return
	var i := au_i
	if ms_gpu > 14.0: i = mini(au_i + (2 if ms_gpu > 26.0 else 1), PALIERS.size() - 1); au_down = true
	elif ms_gpu < 7.5 and not au_down and state == "menu": i = maxi(au_i - 1, 0)
	if i != au_i: au_i = i; au_ok = 0; G.cfg.quality = PALIERS[i][0]; G.cfg.rt = mini(PALIERS[i][1], 3 if rt_ok() else 0); G.cfg.fsr = PALIERS[i][2]; G.apply_gfx(); return
	if state != "jeu": return
	au_ok += 1; if au_ok >= 5: G.cfg.auto = false; G.save_cfg(); hud.tick_msg("Image réglée pour ta carte : %s, %.1f ms" % [["moyenne", "élevée", "ultra"][G.cfg.quality], ms_gpu])
func rt_ok() -> bool: return G.rt != null and G.rt.ok
func _unhandled_input(e: InputEvent) -> void:
	if state != "jeu": return
	if e.is_action_pressed("pause"):
		get_viewport().set_input_as_handled()
		if photo: photo = false; get_tree().paused = false; G.cam.process_mode = PROCESS_MODE_INHERIT; G.cam.release(); hud.set_play(true)
		elif not get_tree().paused: menu.pause()
func _notification(w: int) -> void:
	if w == NOTIFICATION_WM_WINDOW_FOCUS_OUT and state == "jeu" and not get_tree().paused and not photo and not G.test: menu.pause()
	if w == NOTIFICATION_WM_CLOSE_REQUEST: G.save_game(); if guard: DirAccess.remove_absolute(ProjectSettings.globalize_path(G.GUARD))
