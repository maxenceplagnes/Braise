class_name Menu extends CanvasLayer
## Menu principal, pause, options, plan de la ville, crédits.
signal chosen(a: String)
var hud: Hud; var box := Control.new(); var col := VBoxContainer.new(); var head := Label.new(); var stack: Array[String] = []; var page := ""; var mapv: Minimap; var paused := false; var foot: Label; var drag := false; var in_game := false; var logo: Control
static func button(h: Hud, t: String) -> Button:
	var b := Button.new(); b.text = t; b.alignment = HORIZONTAL_ALIGNMENT_LEFT; b.add_theme_font_override("font", h.font("barlow-condensed-600")); b.add_theme_font_size_override("font_size", 35); b.custom_minimum_size = Vector2(560, 56)
	for s in ["normal", "hover", "pressed", "focus"]: var sb := StyleBoxFlat.new(); var on: bool = s != "normal"; sb.bg_color = Color(1, 0.70, 0.28, 0.92) if on else Color(0.03, 0.04, 0.055, 0.55); sb.content_margin_left = 24; sb.content_margin_right = 24; sb.border_width_left = 0; b.add_theme_stylebox_override(s, sb)
	b.add_theme_color_override("font_color", Color(1, 1, 1, 0.88)); for s in ["font_hover_color", "font_pressed_color", "font_focus_color", "font_hover_pressed_color"]: b.add_theme_color_override(s, Hud.INK)
	b.mouse_entered.connect(func() -> void: b.grab_focus()); b.focus_entered.connect(func() -> void: Snd.ui("menu")); b.pressed.connect(func() -> void: Snd.ui("valide")); return b
func _init(h: Hud) -> void: hud = h; layer = 20; process_mode = Node.PROCESS_MODE_ALWAYS
func _ready() -> void:
	add_child(box); Hud.pin(box, Control.PRESET_FULL_RECT, 0, 0, 0, 0); var g := TextureRect.new(); var gt := GradientTexture2D.new(); var gr := Gradient.new(); gr.colors = PackedColorArray([Color(0.01, 0.015, 0.025, 0.86), Color(0.01, 0.015, 0.025, 0.0)]); gr.offsets = PackedFloat32Array([0.18, 1]); gt.gradient = gr; gt.fill_to = Vector2(0.75, 0); g.texture = gt; Hud.pin(g, Control.PRESET_FULL_RECT, 0, 0, 0, 0); g.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; box.add_child(g)
	mapv = Minimap.new(); mapv.full = true; Hud.pin(mapv, Control.PRESET_FULL_RECT, 0, 0, 0, 0); mapv.visible = false; box.add_child(mapv); head = hud.lab("", "bebas-neue-400", 118); head.position = Vector2(110, 90); box.add_child(head); var ln := ColorRect.new(); ln.color = Hud.AMBER; ln.position = Vector2(114, 226); ln.size = Vector2(120, 5); ln.name = "ligne"; box.add_child(ln); col.position = Vector2(110, 268); col.add_theme_constant_override("separation", 7); box.add_child(col)
	foot = hud.lab("", "inter-400", 20, Color(1, 1, 1, 0.6)); Hud.pin(foot, Control.PRESET_BOTTOM_LEFT, 112, -62); box.add_child(foot); box.visible = false; mapv.font = hud.font("barlow-condensed-700")
func open(p: String) -> void: page = p; box.visible = true; Input.mouse_mode = Input.MOUSE_MODE_VISIBLE; _build()
func go(p: String) -> void: stack.append(page); open(p)
func back() -> void:
	if stack.size(): var p: String = stack.pop_back(); open(p)
	elif page == "pause": resume()
func close() -> void: box.visible = false; stack.clear(); page = ""; mapv.visible = false; G.save_cfg()
func resume() -> void: close(); get_tree().paused = false; Input.mouse_mode = Input.MOUSE_MODE_CAPTURED; Snd.pause(false)
func pause(p := "pause") -> void: in_game = true; get_tree().paused = true; Snd.pause(true); stack.clear(); open("pause"); if p != "pause": go(p)
func _add(t: String, f: Callable) -> Button: var b := button(hud, t); b.pressed.connect(f); col.add_child(b); return b
func _opt(t: String, key: String, vals: Array, names: Array) -> void: ## ligne de réglage : gauche/droite ou clic
	var b := button(hud, ""); b.custom_minimum_size.x = 820; col.add_child(b)
	var idx := func() -> int:
		var i := 0
		for k in vals.size(): if absf(float(vals[k]) - float(G.cfg[key])) < absf(float(vals[i]) - float(G.cfg[key])): i = k
		return i
	var v := hud.lab("", "barlow-condensed-600", 33, Color.WHITE, false); Hud.pin(v, Control.PRESET_FULL_RECT, 0, 0, 0, 0); v.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT; v.vertical_alignment = VERTICAL_ALIGNMENT_CENTER; v.offset_right = -24.0; v.mouse_filter = Control.MOUSE_FILTER_IGNORE; b.add_child(v); b.text = t; var ref := func() -> void: v.text = "‹  %s  ›" % names[idx.call()]
	ref.call(); var step := func(d: int) -> void:
		var i := posmod(idx.call() + d, vals.size()); G.cfg[key] = vals[i]; ref.call(); G.apply_gfx(); Snd.ui("menu")
		if key in ["quality", "rt", "fsr"] and G.cfg.auto: G.cfg.auto = false; go("image")
	b.focus_entered.connect(func() -> void: v.add_theme_color_override("font_color", Hud.INK)); b.focus_exited.connect(func() -> void: v.add_theme_color_override("font_color", Color.WHITE)); b.pressed.connect(func() -> void: step.call(1)); b.gui_input.connect(func(e: InputEvent) -> void:
		if e.is_action_pressed("ui_left"): step.call(-1); b.accept_event()
		elif e.is_action_pressed("ui_right"): step.call(1); b.accept_event())
func _build() -> void:
	for c in col.get_children(): c.queue_free()
	mapv.visible = page == "carte"; box.get_node("ligne").visible = page != "carte"; head.visible = page != "carte"; foot.text = ""; head.text = "MISTRAL NOIR"; var pc := ["0 %", "10 %", "20 %", "30 %", "40 %", "50 %", "60 %", "70 %", "80 %", "90 %", "100 %"]; var pv := range(11).map(func(i: int) -> float: return i / 10.0); var oui := ["Non", "Oui"]
	match page:
		"principal":
			if G.has_save(): _add("Continuer", func() -> void: chosen.emit("continuer"))
			_add("Nouvelle partie", func() -> void: chosen.emit("nouvelle")); _add("Balade libre", func() -> void: chosen.emit("libre")); if G.progress > 0 or G.has_save(): _add("Rejouer un chapitre", func() -> void: go("chapitres"))
			_add("Réglages", func() -> void: go("options")); _add("Commandes", func() -> void: go("commandes")); _add("Crédits", func() -> void: go("credits")); _add("Quitter", func() -> void: get_tree().quit()); foot.text = "Port-Sauveur, une ville qui n'existe pas. Manette ou clavier-souris."
		"pause":
			head.text = "PAUSE"; _add("Reprendre", resume); _add("Plan de la ville", func() -> void: go("carte")); if G.missions and G.missions.active: _add("Recommencer au point de passage", func() -> void: resume(); G.missions.retry())
			if G.missions and G.missions.active: _add("Abandonner la mission", func() -> void: resume(); G.missions.abandon())
			_add("Mode photo", func() -> void: resume(); chosen.emit("photo")); _add("Réglages", func() -> void: go("options")); _add("Commandes", func() -> void: go("commandes")); _add("Menu principal", func() -> void: chosen.emit("menu")); foot.text = "%s € · chapitre %d sur 8" % [Hud.sep(G.money), mini(G.progress + 1, 8)]
		"chapitres": head.text = "CHAPITRES"; for i in Missions.NOMS.size(): if i <= G.progress: _add("%d. %s" % [i, Missions.NOMS[i]], func() -> void: chosen.emit("chapitre%d" % i))
		"options": head.text = "RÉGLAGES"; _add("Image", func() -> void: go("image")); _add("Son", func() -> void: go("son")); _add("Jeu et commandes", func() -> void: go("jeu"))
		"image":
			head.text = "IMAGE"; _opt("Réglage automatique", "auto", [0, 1], oui); _opt("Qualité générale", "quality", [0, 1, 2], ["Moyenne", "Élevée", "Ultra"]); _opt("Ray tracing", "rt", [0, 1, 2, 3], ["Désactivé", "Demi-résolution", "Pleine résolution", "Maximal"]); _opt("Mise à l'échelle FSR", "fsr", [0, 1, 2, 3, 4], ["Native", "Ultra qualité", "Qualité", "Équilibré", "Performance"]); _opt("Plein écran", "fullscreen", [0, 1], oui); _opt("Synchronisation verticale", "vsync", [0, 1], oui); _opt("Limite d'images", "fps", [0, 60, 90, 120, 144, 165, 240], ["Aucune", "60", "90", "120", "144", "165", "240"]); _opt("Champ de vision", "fov", [58, 63, 68, 73, 78, 84], ["58°", "63°", "68°", "73°", "78°", "84°"]); _opt("Afficher les performances", "perf", [0, 1], oui)
			foot.text = "%s%s" % [RenderingServer.get_video_adapter_name(), " · ray tracing matériel actif" if G.rt and G.rt.ok else " · ray tracing matériel indisponible"]
		"son": head.text = "SON"; _opt("Musique et radio", "music", pv, pc); _opt("Effets", "sfx", pv, pc); _opt("Voix", "voice", pv, pc); _opt("Sous-titres", "subs", [0, 1], oui)
		"jeu": head.text = "JEU"; _opt("Difficulté", "dif", [0, 1, 2], ["Détente", "Normale", "Dure"]); _opt("Sensibilité", "sens", [0.4, 0.6, 0.8, 1.0, 1.25, 1.5, 2.0], ["40 %", "60 %", "80 %", "100 %", "125 %", "150 %", "200 %"]); _opt("Inverser l'axe vertical", "invert", [0, 1], oui); _opt("Secousses de caméra", "shake", [0.0, 0.5, 1.0], ["Aucune", "Réduites", "Normales"]); _opt("Aide à la visée (manette)", "aim_assist", [0, 1], oui); _opt("Vibrations", "rumble", [0, 1], oui)
		"commandes": head.text = "COMMANDES"; _help()
		"credits": head.text = "CRÉDITS"; var l := hud._rich(24); l.custom_minimum_size = Vector2(980, 0); l.text = CREDITS; col.add_child(l)
		"carte": mapv.zoom = 1.0; mapv.center = Vector2(G.player.pos().x, G.player.pos().z).clamp(Vector2(-500, -400), Vector2(1300, 480)) if G.player else Vector2(200, 0); mapv.route = hud.map.route; mapv.blips = hud.map.blips; mapv.goal = hud.map.goal; mapv.way = hud.map.way; foot.text = "Glisser pour déplacer · molette pour zoomer · clic droit pour poser un repère · Échap pour revenir"
	if page != "principal": var b := _add("Retour" if page != "pause" else "", back); b.modulate.a = 0.0 if page == "carte" else 1.0; b.mouse_filter = Control.MOUSE_FILTER_IGNORE if page == "carte" else Control.MOUSE_FILTER_STOP; if page == "pause": b.queue_free()
	await get_tree().process_frame; for c in col.get_children(): if c is Button and not c.is_queued_for_deletion(): c.grab_focus(); break
const CREDITS := "[b]Mistral Noir[/b]\nÉcriture, code, ville, musique et mise en scène : Claude.\n\n[b]Personnages et animations[/b] : Microsoft Rocketbox Avatar Library, licence MIT.\n[b]Supercar Vesper GT[/b] : d'après « Car Concept » d'Eric Chadwick et DGG, Khronos glTF Sample Assets, CC BY 4.0, logos retirés.\n[b]Matières photo[/b] : Poly Haven, CC0.\n[b]Voix[/b] : synthèse Supertonic 3 par sherpa-onnx.\n[b]Moteur[/b] : Godot Engine 4.8, licence MIT. FSR 2 : AMD, licence MIT.\n[b]Polices[/b] : Barlow Condensed, Bebas Neue, Inter, Cinzel, licence OFL.\n\nPort-Sauveur, ses habitants et ses marques sont imaginaires."
func _help() -> void:
	var g := GridContainer.new(); g.columns = 4; g.add_theme_constant_override("h_separation", 34); g.add_theme_constant_override("v_separation", 9); col.add_child(g)
	for e in [["Se déplacer / conduire", "avancer"], ["Courir", "courir"], ["Sauter / frein à main", "sauter"], ["S'accroupir", "accroupir"], ["Monter / descendre", "entrer"], ["Action", "action"], ["Viser", "viser"], ["Tirer / frapper", "tirer"], ["Recharger", "recharger"], ["Changer d'arme", "arme_suiv"], ["Sang-froid (ralenti)", "ralenti"], ["Vue", "camera"], ["Radio", "radio"], ["Klaxon / sirène", "klaxon"], ["Phares", "phares"], ["Plan", "carte"], ["Pause", "pause"], ["Passer une scène", "passer"]]:
		var k: String = G.key(e[1]); if e[1] == "avancer" and not G.pad: k = " ".join(["avancer", "gauche", "reculer", "droite"].map(func(q: String) -> String: return G.key(q)))
		g.add_child(hud.lab(e[0], "inter-400", 24, Color(1, 1, 1, 0.8))); g.add_child(hud.lab(k, "barlow-condensed-700", 28, Hud.AMBER))
func _input(e: InputEvent) -> void:
	if not box.visible: return
	if e.is_action_pressed("ui_cancel") or e.is_action_pressed("pause"): get_viewport().set_input_as_handled(); if page != "principal": back()
	if page == "carte":
		if e is InputEventMouseButton and e.button_index == MOUSE_BUTTON_WHEEL_UP: mapv.zoom = minf(4.0, mapv.zoom * 1.12)
		elif e is InputEventMouseButton and e.button_index == MOUSE_BUTTON_WHEEL_DOWN: mapv.zoom = maxf(0.7, mapv.zoom / 1.12)
		elif e is InputEventMouseButton and e.button_index == MOUSE_BUTTON_RIGHT and e.pressed: var sc := mapv.size.y / Minimap.WZ * 1.25 * mapv.zoom; var w := (mapv.get_local_mouse_position() - mapv.size * 0.5) / sc + mapv.center; _pin(Vector3(w.x, 0, w.y))
		elif e is InputEventMouseMotion and e.button_mask & MOUSE_BUTTON_MASK_LEFT: mapv.center -= e.relative / (mapv.size.y / Minimap.WZ * 1.25 * mapv.zoom)
		if e.is_action_pressed("action"): _pin(Vector3(mapv.center.x, 0, mapv.center.y))
func _pin(p: Vector3) -> void: hud.map.way = p if hud.map.way == Vector3.INF or hud.map.way.distance_to(p) > 30 else Vector3.INF; hud.map._route(); mapv.way = hud.map.way; mapv.route = hud.map.route; Snd.ui("valide")
func _process(dt: float) -> void:
	if page == "carte": var j := Input.get_vector("gauche", "droite", "avancer", "reculer"); mapv.center += j * dt * 700.0 / mapv.zoom; mapv.zoom = clampf(mapv.zoom * (1.0 + (Input.get_joy_axis(0, JOY_AXIS_TRIGGER_RIGHT) - Input.get_joy_axis(0, JOY_AXIS_TRIGGER_LEFT)) * dt), 0.7, 4.0)
