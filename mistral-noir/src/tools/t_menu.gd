extends Node3D
## Captures des écrans : menu, réglages, plan, HUD à pied, au volant, choix.
var hud: Hud; var menu: Menu
func pic(n: String, k := 3) -> void:
	for i in 4: await get_tree().process_frame
	RenderingServer.render_loop_enabled = true; for i in k: await get_tree().process_frame
	await RenderingServer.frame_post_draw; get_viewport().get_texture().get_image().save_png("/tmp/claude-0/s/729745206952/scratchpad/shots/u_%s.png" % n); RenderingServer.render_loop_enabled = false; print("image ", n)
func _ready() -> void:
	RenderingServer.render_loop_enabled = false; process_mode = PROCESS_MODE_ALWAYS; G.test = true; G.no_save = true; G.cfg.quality = 0; G.cfg.rt = 0; hud = Hud.new(); add_child(hud); menu = Menu.new(hud); add_child(menu); var g := Game.new(); g.process_mode = PROCESS_MODE_PAUSABLE; add_child(g); await get_tree().process_frame; hud.loading(0.4, "Façades et toitures"); await pic("charge", 2); hud.load_box.visible = false; await g.boot(); hud.load_box.visible = false; var ms := Missions.new(); add_child(ms); G.playing = true; g.start(); G.player.teleport(Vector3(-592, 0.3, 60)); G.cam.at(Vector3(1250, 52, 520), Vector3(1470, 66, 500), 40.0); G.sky.hour = 19.2; G.progress = 4
	if "jeu" in OS.get_cmdline_user_args(): await jeu(ms); return
	menu.open("principal"); await pic("menu", 8); menu.go("options"); menu.go("image"); await pic("image", 2); menu.go("commandes"); await pic("commandes", 2); menu.close(); get_tree().quit()
func jeu(ms: Missions) -> void:
	G.player.teleport(Vector3(-150, 0.3, -112), 0.0); G.cam.release(0.4); ms.story.open(); hud.objective("Rejoins le garage de ta sœur avant la nuit"); G.player.add_weapon("smg", 90); G.player.equip("smg"); G.police.level = 3; hud.subtitle("Vasco", "Cinq ans, et c'est tout ce que tu trouves à me dire ?", 9); ms.mark(Vector3(-170, 0.2, -190), null, 3.0); hud.tick_msg("+1 500 €"); for i in 90: await get_tree().physics_frame
	await pic("pied", 7); G.police.level = 0; var c := ms.auto("heros", Vector3(-20, 0, -150), Vector3(0, 0, 1)); G.player.enter(c, true); c.linear_velocity = Vector3(0, 0, 24); c.rpm = 5200; hud.gauge = {t = "ÉTAT DU COUPÉ", v = 0.7}; hud.timer = 74.0; for i in 30: await get_tree().physics_frame
	await pic("volant", 7); hud.gauge = {}; hud.timer = -1; get_tree().paused = true; menu.open("carte"); await pic("carte", 2); menu.close(); get_tree().paused = false; hud.choice("Que faire de Castellan ?", ["Le livrer à la commissaire", "Le tuer, pour Vasco", "Prendre l'argent et partir avec Inès"]); await pic("choix", 2); get_tree().quit()
