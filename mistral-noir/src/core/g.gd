extends Node
## État global, réglages, entrées, sauvegarde.
signal money_changed; signal settings_changed
var world: World; var sky: Sky3; var rt: RTScene; var player: Player; var hud: Node; var cam: CamRig; var traffic: Traffic; var peds: Peds; var police: Police; var missions: Node; var fx: Fx; var game: Game
var money := 250; var progress := 0; var stats := {ending = "", contracts = 0, races = {}}; var no_save := false; var test := false; var pad := false; var playing := false
var cfg := {quality = 2, rt = 2, fsr = 1, fullscreen = true, vsync = true, fps = 0, hdr = false, motion_blur = true, fov = 68, sens = 1.0, invert = false, music = 0.7, sfx = 0.9, voice = 1.0, subs = true, shake = 1.0, aim_assist = true, rumble = true, perf = false, auto = true, dif = 1}
const SAVE := "user://partie.json"; const CFG := "user://reglages.json"; const GUARD := "user://rt_essai.flag"
const KEYS := {
	avancer = [KEY_W, JOY_AXIS_LEFT_Y, -1], reculer = [KEY_S, JOY_AXIS_LEFT_Y, 1], gauche = [KEY_A, JOY_AXIS_LEFT_X, -1], droite = [KEY_D, JOY_AXIS_LEFT_X, 1],
	accel = [KEY_W, JOY_AXIS_TRIGGER_RIGHT, 1], frein = [KEY_S, JOY_AXIS_TRIGGER_LEFT, 1], tirer = ["m1", JOY_AXIS_TRIGGER_RIGHT, 1], viser = ["m2", JOY_AXIS_TRIGGER_LEFT, 1],
	courir = [KEY_SHIFT, JOY_BUTTON_A], sauter = [KEY_SPACE, JOY_BUTTON_X], accroupir = [KEY_C, JOY_BUTTON_B], frein_main = [KEY_SPACE, JOY_BUTTON_RIGHT_SHOULDER], entrer = [KEY_F, JOY_BUTTON_Y], action = [KEY_E, JOY_BUTTON_DPAD_RIGHT], recharger = [KEY_R, JOY_BUTTON_B], frapper = [KEY_Q, JOY_BUTTON_RIGHT_STICK],
	arme_suiv = ["wu", JOY_BUTTON_RIGHT_SHOULDER], arme_prec = ["wd", JOY_BUTTON_LEFT_SHOULDER], klaxon = [KEY_H, JOY_BUTTON_LEFT_STICK], radio = [KEY_T, JOY_BUTTON_DPAD_LEFT], phares = [KEY_L, JOY_BUTTON_DPAD_DOWN], camera = [KEY_V, JOY_BUTTON_BACK], carte = [KEY_M, JOY_BUTTON_DPAD_UP], pause = [KEY_ESCAPE, JOY_BUTTON_START], passer = [KEY_ENTER, JOY_BUTTON_A], ralenti = [KEY_X, JOY_BUTTON_LEFT_SHOULDER], photo = [KEY_P, -1]}
func _ready() -> void:
	process_mode = PROCESS_MODE_ALWAYS; randomize(); load_cfg()
	for k in KEYS:
		if not InputMap.has_action(k): InputMap.add_action(k, 0.25)
		var a: Array = KEYS[k]
		if a[0] is String: var e := InputEventMouseButton.new(); e.button_index = {"m1": MOUSE_BUTTON_LEFT, "m2": MOUSE_BUTTON_RIGHT, "wu": MOUSE_BUTTON_WHEEL_UP, "wd": MOUSE_BUTTON_WHEEL_DOWN}[a[0]]; InputMap.action_add_event(k, e)
		else: var e := InputEventKey.new(); e.set("keycode" if a[0] == KEY_M else "physical_keycode", a[0]); InputMap.action_add_event(k, e) # M se déplace sur AZERTY
		if a.size() > 2: var j := InputEventJoypadMotion.new(); j.axis = a[1]; j.axis_value = a[2]; InputMap.action_add_event(k, j)
		elif a[1] >= 0: var j := InputEventJoypadButton.new(); j.button_index = a[1]; InputMap.action_add_event(k, j)
	for p in [["avancer", KEY_UP], ["reculer", KEY_DOWN], ["gauche", KEY_LEFT], ["droite", KEY_RIGHT], ["accel", KEY_UP], ["frein", KEY_DOWN]]: var e := InputEventKey.new(); e.physical_keycode = p[1]; InputMap.action_add_event(p[0], e)
	for i in 5: var n := "arme%d" % (i + 1); InputMap.add_action(n); var e := InputEventKey.new(); e.physical_keycode = KEY_1 + i; InputMap.action_add_event(n, e)
func _input(e: InputEvent) -> void:
	if e is InputEventKey or e is InputEventMouseButton or (e is InputEventMouseMotion and e.relative.length() > 3): pad = false
	elif e is InputEventJoypadButton or (e is InputEventJoypadMotion and absf(e.axis_value) > 0.4): pad = true
func key(a: String) -> String: ## libellé de la touche selon la disposition réelle du clavier
	if pad: return {JOY_BUTTON_A: "A", JOY_BUTTON_B: "B", JOY_BUTTON_X: "X", JOY_BUTTON_Y: "Y", JOY_BUTTON_RIGHT_SHOULDER: "RB", JOY_BUTTON_LEFT_SHOULDER: "LB", JOY_BUTTON_DPAD_UP: "↑", JOY_BUTTON_DPAD_DOWN: "↓", JOY_BUTTON_DPAD_LEFT: "←", JOY_BUTTON_DPAD_RIGHT: "→", JOY_BUTTON_START: "Menu", JOY_BUTTON_BACK: "Vue", JOY_BUTTON_LEFT_STICK: "L3", JOY_BUTTON_RIGHT_STICK: "R3"}.get(KEYS[a][1], "?") if KEYS[a].size() == 2 else {JOY_AXIS_TRIGGER_RIGHT: "RT", JOY_AXIS_TRIGGER_LEFT: "LT"}.get(KEYS[a][1], "Stick")
	var k = KEYS[a][0]
	if k is String: return {"m1": "Clic gauche", "m2": "Clic droit", "wu": "Molette", "wd": "Molette"}[k]
	if k == KEY_SPACE: return "Espace"
	if k == KEY_M: return "M"
	if k == KEY_SHIFT: return "Maj"
	if k == KEY_ENTER: return "Entrée"
	if k == KEY_ESCAPE: return "Échap"
	var kc: int = DisplayServer.keyboard_get_keycode_from_physical(k) if DisplayServer.get_name() != "headless" else k; return OS.get_keycode_string(kc if kc != 0 else k)
func pay(n: int) -> void: money = maxi(0, money + n); money_changed.emit()
func load_cfg() -> void:
	if FileAccess.file_exists(CFG): var d = JSON.parse_string(FileAccess.get_file_as_string(CFG)); if d is Dictionary: for k in d: if cfg.has(k): cfg[k] = d[k]
func save_cfg() -> void: if not test: FileAccess.open(CFG, FileAccess.WRITE).store_string(JSON.stringify(cfg))
func save_game() -> void:
	if no_save or test: return
	FileAccess.open(SAVE, FileAccess.WRITE).store_string(JSON.stringify({v = 1, money = money, progress = progress, stats = stats, weapons = player.inventory() if player and player.has_method("inventory") else {}}))
func has_save() -> bool: return FileAccess.file_exists(SAVE)
func load_game() -> Dictionary:
	var d = JSON.parse_string(FileAccess.get_file_as_string(SAVE)) if has_save() else null
	if d is Dictionary: money = int(d.get("money", 250)); progress = int(d.get("progress", 0)); stats.merge(d.get("stats", {}), true); return d
	return {}
func new_game() -> void: money = 250; progress = 0; stats = {ending = "", contracts = 0, races = {}}
# --- application des réglages graphiques ---
const PRE := [{n = "Moyen", sh = 2048, dist = 220.0, vf = false, lod = 2.0, det = 0.6, cl = 2, peds = 14, cars = 14, lamps = 18}, {n = "Élevé", sh = 4096, dist = 320.0, vf = true, lod = 1.0, det = 0.85, cl = 1, peds = 22, cars = 20, lamps = 28}, {n = "Ultra", sh = 8192, dist = 420.0, vf = true, lod = 0.6, det = 1.15, cl = 0, peds = 32, cars = 26, lamps = 40}]
func q() -> Dictionary: return PRE[clampi(int(cfg.quality), 0, 2)]
func apply_gfx() -> void:
	var vp := get_viewport(); var p := q(); RenderingServer.directional_shadow_atlas_set_size(p.sh, false); vp.positional_shadow_atlas_size = 4096 if cfg.quality > 0 else 2048; vp.mesh_lod_threshold = p.lod
	var f := int(cfg.fsr); vp.use_taa = false; vp.scaling_3d_mode = Viewport.SCALING_3D_MODE_FSR2; vp.scaling_3d_scale = [1.0, 0.77, 0.67, 0.59, 0.5][clampi(f, 0, 4)]; vp.fsr_sharpness = 0.35
	if DisplayServer.get_name() != "headless" and not test:
		DisplayServer.window_set_vsync_mode(DisplayServer.VSYNC_ENABLED if cfg.vsync else DisplayServer.VSYNC_DISABLED); var m := DisplayServer.WINDOW_MODE_FULLSCREEN if cfg.fullscreen else DisplayServer.WINDOW_MODE_WINDOWED; if DisplayServer.window_get_mode() != m: DisplayServer.window_set_mode(m)
	Engine.max_fps = int(cfg.fps)
	if sky: sky.quality(p, rt != null and rt.ok and cfg.rt > 0)
	if rt: rt.q_scale = 2 if cfg.rt == 1 else 1; rt.q_atrous = 4 if cfg.rt < 3 else 5; rt.activate(cfg.rt > 0)
	if world: for n in get_tree().get_nodes_in_group("detail"): var r: float = n.get_meta("r", 0.0); if r > 0: n.visibility_range_end = r * p.det
	for i in 4: AudioServer.set_bus_volume_db(i, linear_to_db(maxf(0.0001, [1.0, cfg.music, cfg.sfx, cfg.voice][i])) + [0, -5, 0, 2][i])
	settings_changed.emit()
