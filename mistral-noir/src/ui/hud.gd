class_name Hud extends CanvasLayer
## Interface de jeu : minicarte, vie, armes, objectifs, sous-titres, cinéma, bandeaux.
const AMBER := Color(1.0, 0.70, 0.28); const RED := Color(0.93, 0.26, 0.25); const BLUE := Color(0.38, 0.68, 1.0); const INK := Color(0.03, 0.04, 0.055)
var F := {}; var root := Control.new(); var play := Control.new(); var map := Minimap.new(); var over := Control.new(); var top := Control.new(); var veil := ColorRect.new(); var bars: Array[ColorRect] = []; var sub := RichTextLabel.new(); var obj := RichTextLabel.new(); var obj_box := PanelContainer.new(); var msg_box := VBoxContainer.new(); var pr := Label.new(); var load_box := Control.new(); var load_bar := ColorRect.new(); var load_txt := Label.new(); var load_art := TextureRect.new()
var hit_t := 0.0; var hit_kill := false; var dmg: Array = []; var show_w := 0.0; var car_t := 0.0; var car_txt := ""; var zone := ""; var zone_t := 0.0; var zone_cd := 0.0; var money_t := 0.0; var money_v := 0; var mark := Vector3.INF; var mark_node: Node3D; var mark_off := 2.2; var timer := -1.0; var gauge := {}; var cine := 0.0; var cine_on := false; var hidden := false; var star_t := 0.0; var red := 0.0; var sub_t := 0.0; var banner_box: Control; var prompt_txt := ""; var prompt_key := ""; var stars_n := 0; var help_t := 0.0; var detect_v := 0.0
func font(n: String) -> Font:
	if not F.has(n): F[n] = load("res://assets/fonts/%s.ttf" % n)
	return F[n]
func lab(t: String, f: String, s: int, col := Color.WHITE, sh := true) -> Label:
	var l := Label.new(); l.text = t; l.add_theme_font_override("font", font(f)); l.add_theme_font_size_override("font_size", s); l.add_theme_color_override("font_color", col); if sh: l.add_theme_color_override("font_shadow_color", Color(0, 0, 0, 0.65)); l.add_theme_constant_override("shadow_offset_x", 1); l.add_theme_constant_override("shadow_offset_y", 2); l.add_theme_constant_override("shadow_outline_size", 4)
	return l
func _full(c: Control) -> void: c.set_anchors_preset(Control.PRESET_FULL_RECT); c.mouse_filter = Control.MOUSE_FILTER_IGNORE
func _rich(f: int) -> RichTextLabel: var r := RichTextLabel.new(); r.bbcode_enabled = true; r.fit_content = true; r.scroll_active = false; r.mouse_filter = Control.MOUSE_FILTER_IGNORE; r.add_theme_font_override("normal_font", font("inter-400")); r.add_theme_font_override("bold_font", font("inter-600")); r.add_theme_font_size_override("normal_font_size", f); r.add_theme_font_size_override("bold_font_size", f); r.add_theme_color_override("font_shadow_color", Color(0, 0, 0, 0.8)); r.add_theme_constant_override("shadow_offset_y", 2); r.add_theme_constant_override("shadow_outline_size", 6); return r
func _init() -> void: G.hud = self; layer = 10; process_mode = Node.PROCESS_MODE_ALWAYS
func _ready() -> void:
	add_child(root); _full(root); root.add_child(play); _full(play); play.draw.connect(_draw_play); play.add_child(map); map.font = font("barlow-condensed-700"); map.set_anchors_preset(Control.PRESET_BOTTOM_LEFT); map.position = Vector2(48, -308); map.size = Vector2(252, 252)
	var sb := StyleBoxFlat.new(); sb.bg_color = Color(0.03, 0.04, 0.055, 0.62); sb.border_width_left = 4; sb.border_color = AMBER; sb.content_margin_left = 20; sb.content_margin_right = 22; sb.content_margin_top = 12; sb.content_margin_bottom = 12; obj_box.add_theme_stylebox_override("panel", sb); obj = _rich(23); obj.custom_minimum_size = Vector2(430, 0); obj_box.add_child(obj); obj_box.position = Vector2(48, 44); obj_box.visible = false; obj_box.mouse_filter = Control.MOUSE_FILTER_IGNORE; play.add_child(obj_box)
	msg_box.position = Vector2(48, 190); msg_box.add_theme_constant_override("separation", 6); msg_box.mouse_filter = Control.MOUSE_FILTER_IGNORE; play.add_child(msg_box)
	for i in 2: var b := ColorRect.new(); b.color = Color.BLACK; b.mouse_filter = Control.MOUSE_FILTER_IGNORE; b.set_anchors_preset(Control.PRESET_TOP_WIDE if i == 0 else Control.PRESET_BOTTOM_WIDE); root.add_child(b); bars.append(b)
	root.add_child(over); _full(over); over.draw.connect(_draw_over); sub = _rich(31); root.add_child(sub); sub.set_anchors_preset(Control.PRESET_CENTER_BOTTOM); sub.offset_left = -640; sub.offset_right = 640; sub.offset_top = -170; sub.offset_bottom = -70; sub.grow_vertical = Control.GROW_DIRECTION_BEGIN
	root.add_child(top); _full(top); veil.color = Color(0, 0, 0, 0); _full(veil); root.add_child(veil); _loading_ui(); play.visible = false
	G.money_changed.connect(func() -> void: money_t = 4.0); money_v = G.money
func _loading_ui() -> void:
	_full(load_box); root.add_child(load_box); var bg := ColorRect.new(); bg.color = INK; _full(bg); load_box.add_child(bg); _full(load_art); load_art.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; load_art.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED; load_box.add_child(load_art); if ResourceLoader.exists("res://assets/ui/charge.jpg"): load_art.texture = load("res://assets/ui/charge.jpg")
	var g := TextureRect.new(); var gt := GradientTexture2D.new(); var gr := Gradient.new(); gr.colors = PackedColorArray([Color(0, 0, 0, 0.88), Color(0, 0, 0, 0.0), Color(0, 0, 0, 0.0)]); gr.offsets = PackedFloat32Array([0, 0.55, 1]); gt.gradient = gr; gt.fill_from = Vector2(0, 1); gt.fill_to = Vector2(0, 0); g.texture = gt; _full(g); g.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; load_box.add_child(g)
	var t := lab("MISTRAL NOIR", "bebas-neue-400", 120); t.set_anchors_preset(Control.PRESET_BOTTOM_LEFT); t.position = Vector2(90, -290); load_box.add_child(t); load_txt = lab("Chargement", "inter-400", 22, Color(1, 1, 1, 0.75)); load_txt.set_anchors_preset(Control.PRESET_BOTTOM_LEFT); load_txt.position = Vector2(96, -140); load_box.add_child(load_txt)
	var bk := ColorRect.new(); bk.color = Color(1, 1, 1, 0.16); bk.set_anchors_preset(Control.PRESET_BOTTOM_WIDE); bk.offset_left = 96; bk.offset_right = -96; bk.offset_top = -92; bk.offset_bottom = -88; load_box.add_child(bk); load_bar.color = AMBER; load_bar.set_anchors_preset(Control.PRESET_LEFT_WIDE); bk.add_child(load_bar); load_box.visible = false
func loading(p: float, t: String) -> void: load_box.visible = p < 1.0; load_box.modulate.a = 1.0; load_txt.text = t; load_bar.anchor_right = p; load_bar.offset_right = 0; load_bar.offset_bottom = 0; load_bar.anchor_bottom = 1
func loaded() -> void: var tw := create_tween(); tw.tween_property(load_box, "modulate:a", 0.0, 0.9); tw.tween_callback(func() -> void: load_box.visible = false)
func fade(on: bool, t := 0.6) -> void: var tw := create_tween(); tw.set_ignore_time_scale(true); tw.tween_property(veil, "color:a", 1.0 if on else 0.0, t); await tw.finished
# --- appels du jeu ---
func hitmark(kill: bool) -> void: hit_t = 0.22 if not kill else 0.4; hit_kill = kill; Snd.ui("touche" if not kill else "touche_mort")
func weapon_flash() -> void: show_w = 3.0
func damage(from: Vector3) -> void: dmg.append([from, 1.2]); red = minf(1.0, red + 0.45)
func car_name(c: Car) -> void: car_txt = c.name_fr; car_t = 3.5
func tick_msg(t: String, col := Color.WHITE) -> void:
	var p := PanelContainer.new(); var sb := StyleBoxFlat.new(); sb.bg_color = Color(0.03, 0.04, 0.055, 0.6); sb.content_margin_left = 16; sb.content_margin_right = 16; sb.content_margin_top = 6; sb.content_margin_bottom = 7; p.add_theme_stylebox_override("panel", sb); p.add_child(lab(t, "barlow-condensed-600", 24, col, false)); p.size_flags_horizontal = Control.SIZE_SHRINK_BEGIN; msg_box.add_child(p); if msg_box.get_child_count() > 4: msg_box.get_child(0).queue_free()
	var tw := create_tween(); p.modulate.a = 0; tw.tween_property(p, "modulate:a", 1.0, 0.15); tw.tween_interval(3.0); tw.tween_property(p, "modulate:a", 0.0, 0.5); tw.tween_callback(p.queue_free)
func objective(t: String) -> void:
	if t == "": obj_box.visible = false; return
	obj.text = "[color=#ffb347][b]OBJECTIF[/b][/color]\n" + t; obj_box.visible = true; obj_box.reset_size(); obj_box.modulate = Color(1, 1, 1, 0); var tw := create_tween(); obj_box.position.x = 18; tw.set_parallel(); tw.tween_property(obj_box, "modulate:a", 1.0, 0.35); tw.tween_property(obj_box, "position:x", 48.0, 0.45).set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_OUT); Snd.ui("objectif")
func help(t: String, d := 6.0) -> void: tick_help(t, d)
func tick_help(t: String, d: float) -> void:
	var p := PanelContainer.new(); var sb := StyleBoxFlat.new(); sb.bg_color = Color(0.03, 0.04, 0.055, 0.78); sb.border_width_top = 2; sb.border_color = Color(1, 1, 1, 0.35); sb.content_margin_left = 22; sb.content_margin_right = 22; sb.content_margin_top = 14; sb.content_margin_bottom = 14; p.add_theme_stylebox_override("panel", sb); var r := _rich(23); r.custom_minimum_size = Vector2(420, 0); r.text = t; p.add_child(r); for o in top.get_children(): if o.has_meta("aide"): o.queue_free()
	p.set_meta("aide", 1); top.add_child(p); p.set_anchors_preset(Control.PRESET_CENTER_RIGHT); p.offset_left = -520; p.offset_top = -120; p.modulate.a = 0; var tw := create_tween(); tw.set_ignore_time_scale(true); tw.tween_property(p, "modulate:a", 1.0, 0.3); tw.tween_interval(d); tw.tween_property(p, "modulate:a", 0.0, 0.5); tw.tween_callback(p.queue_free)
func subtitle(who: String, t: String, d: float) -> void:
	if not G.cfg.subs: sub.text = ""; return
	sub.text = "[center]%s%s[/center]" % ["[color=#ffc56b][b]%s[/b][/color]  " % who if who != "" else "", t]; sub_t = d
func clear_sub() -> void: sub.text = ""; sub_t = 0.0
func letterbox(on: bool) -> void: cine_on = on; play.visible = not on and not hidden
func set_play(on: bool) -> void: hidden = not on; play.visible = on and not cine_on
func title_card(num: String, nm: String, sub_t2 := "") -> void:
	var b := Control.new(); _full(b); top.add_child(b); var v := VBoxContainer.new(); v.set_anchors_preset(Control.PRESET_CENTER_LEFT); v.position = Vector2(130, -90); v.add_theme_constant_override("separation", -6); b.add_child(v); v.add_child(lab(num, "barlow-condensed-600", 32, AMBER)); v.add_child(lab(nm.to_upper(), "bebas-neue-400", 118)); if sub_t2 != "": v.add_child(lab(sub_t2, "inter-400", 25, Color(1, 1, 1, 0.8)))
	b.modulate.a = 0; var tw := create_tween(); tw.tween_property(b, "modulate:a", 1.0, 0.8); tw.parallel().tween_property(v, "position:x", 150.0, 5.0); tw.tween_property(b, "modulate:a", 0.0, 1.0); tw.tween_callback(b.queue_free)
func banner(t: String, s: String, col: Color, d := 4.0) -> void:
	var b := Control.new(); _full(b); top.add_child(b); var bg := ColorRect.new(); bg.color = Color(0, 0, 0, 0.55); bg.set_anchors_preset(Control.PRESET_HCENTER_WIDE); bg.offset_top = -110; bg.offset_bottom = 110; b.add_child(bg); var v := VBoxContainer.new(); _full(v); v.alignment = BoxContainer.ALIGNMENT_CENTER; bg.add_child(v); var a := lab(t, "bebas-neue-400", 112, col); a.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; v.add_child(a); var c := lab(s, "inter-400", 27, Color(1, 1, 1, 0.85)); c.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; v.add_child(c)
	b.modulate.a = 0; var tw := create_tween(); tw.set_ignore_time_scale(true); tw.tween_property(b, "modulate:a", 1.0, 0.35); tw.tween_interval(d); tw.tween_property(b, "modulate:a", 0.0, 0.5); tw.tween_callback(b.queue_free)
func prompt(key := "", t := "") -> void: prompt_key = key; prompt_txt = t
func choice(q: String, opts: Array) -> int: ## décision : le monde ralentit, deux ou trois réponses
	var res := [-1]; var b := Control.new(); _full(b); top.add_child(b); var dk := ColorRect.new(); dk.color = Color(0, 0, 0, 0.45); _full(dk); b.add_child(dk); var v := VBoxContainer.new(); v.set_anchors_preset(Control.PRESET_CENTER); v.grow_horizontal = Control.GROW_DIRECTION_BOTH; v.grow_vertical = Control.GROW_DIRECTION_BOTH; v.add_theme_constant_override("separation", 16); b.add_child(v); var ql := lab(q, "bebas-neue-400", 62); ql.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; v.add_child(ql); var mm := Input.mouse_mode; Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
	for i in opts.size(): var bt := Menu.button(self, opts[i]); bt.custom_minimum_size = Vector2(820, 66); bt.pressed.connect(func() -> void: res[0] = i); v.add_child(bt); if i == 0: bt.grab_focus.call_deferred()
	while res[0] < 0: await get_tree().process_frame
	Input.mouse_mode = mm; b.queue_free(); return res[0]
# --- mise à jour et dessin ---
func _process(dt: float) -> void:
	cine = move_toward(cine, 1.0 if cine_on else 0.0, dt * 2.4); var hgt := root.size.y * 0.115 * smoothstep(0, 1, cine); bars[0].offset_bottom = hgt; bars[1].offset_top = -hgt; if sub_t > 0: sub_t -= dt; if sub_t <= 0: sub.text = ""
	hit_t -= dt; show_w -= dt; car_t -= dt; money_t -= dt; red = move_toward(red, 0.0, dt * 0.7); star_t += dt; for i in range(dmg.size() - 1, -1, -1): dmg[i][1] -= dt; if dmg[i][1] <= 0: dmg.remove_at(i)
	money_v = int(move_toward(money_v, G.money, maxf(1.0, absf(G.money - money_v) * dt * 5.0))); if timer > 0 and not get_tree().paused: timer = maxf(0.0, timer - dt)
	zone_cd -= dt; zone_t -= dt; if zone_cd < 0 and G.player and G.game and G.game.roads: zone_cd = 1.0; var z: String = G.game.roads.street(G.player.pos()); if z != zone: zone = z; zone_t = 4.0
	play.queue_redraw(); over.queue_redraw()
func _txt(c: Control, f: String, p: Vector2, t: String, s: int, col := Color.WHITE, al := HORIZONTAL_ALIGNMENT_LEFT, w := -1.0) -> void:
	var ft := font(f); if al == HORIZONTAL_ALIGNMENT_RIGHT: w = 600.0; p.x -= 600.0
	elif al == HORIZONTAL_ALIGNMENT_CENTER and w < 0: w = 900.0; p.x -= 450.0
	c.draw_string_outline(ft, p, t, al, w, s, 6, Color(0, 0, 0, 0.45 * col.a)); c.draw_string(ft, p, t, al, w, s, col)
func _bar(p: Vector2, w: float, h: float, v: float, col: Color) -> void: play.draw_rect(Rect2(p - Vector2(2, 2), Vector2(w + 4, h + 4)), Color(0, 0, 0, 0.5)); play.draw_rect(Rect2(p, Vector2(w, h)), Color(1, 1, 1, 0.14)); play.draw_rect(Rect2(p, Vector2(w * clampf(v, 0, 1), h)), col)
func _draw_play() -> void:
	var pl: Player = G.player; if pl == null: return
	var S := play.size; if S.x < 400: return
	var by := S.y - 40.0; _bar(Vector2(48, by), 122, 8, pl.hp / 100.0, Color(0.55, 0.86, 0.52) if pl.hp > 35 else RED); _bar(Vector2(178, by), 58, 8, pl.armor / 100.0, BLUE); _bar(Vector2(244, by), 56, 8, pl.focus, AMBER)
	if zone_t > 0 and zone != "": _txt(play, "barlow-condensed-600", Vector2(322, S.y - 44), zone, 34, Color(1, 1, 1, clampf(zone_t, 0, 1)))
	if G.sky: _txt(play, "barlow-condensed-500", Vector2(322, S.y - 82), "%02d:%02d" % [int(G.sky.hour), int(fmod(G.sky.hour, 1.0) * 60)], 25, Color(1, 1, 1, 0.65))
	# haut droite : recherche, argent
	var lv: int = G.police.level if G.police else 0
	if lv > 0:
		var blink: bool = not G.police.seen and fmod(star_t, 0.9) < 0.45
		for i in 5: var c := Vector2(S.x - 66 - (4 - i) * 40, 66); var pts := PackedVector2Array(); pts.append_array(range(10).map(func(k: int) -> Vector2: return c + Vector2(0, -(16.0 if k % 2 == 0 else 7.0)).rotated(k * PI / 5))); play.draw_colored_polygon(pts, (Color(1, 1, 1, 0.4) if blink else Color.WHITE) if i < lv else Color(0, 0, 0, 0.42))
		if not G.police.seen: _txt(play, "barlow-condensed-600", Vector2(S.x - 48, 112), "RECHERCHE EN COURS", 23, Color(1, 1, 1, 0.75), HORIZONTAL_ALIGNMENT_RIGHT)
	if money_t > 0 or pl.car == null and show_w > 0: _txt(play, "bebas-neue-400", Vector2(S.x - 48, 162 if lv > 0 else 84), "%s €" % sep(money_v), 48, Color(0.72, 0.93, 0.66), HORIZONTAL_ALIGNMENT_RIGHT)
	if pl.car: _speedo(S, pl.car)
	if pl.weapon != "poings" and (pl.car == null or pl.weapon in ["pistolet", "smg"]): var y := S.y - (52.0 if pl.car == null else 210.0); var w: Dictionary = Combat.W[pl.weapon]; _txt(play, "bebas-neue-400", Vector2(S.x - 118, y), str(pl.mags.get(pl.weapon, 0)), 62, RED if pl.mags.get(pl.weapon, 0) <= w.mag * 0.2 else Color.WHITE, HORIZONTAL_ALIGNMENT_RIGHT); _txt(play, "bebas-neue-400", Vector2(S.x - 108, y), str(pl.ammo.get(pl.weapon, 0)), 34, Color(1, 1, 1, 0.6)); _txt(play, "barlow-condensed-600", Vector2(S.x - 48, y - 58), w.n if pl.reload_t <= 0 else "Rechargement…", 25, Color(1, 1, 1, 0.8), HORIZONTAL_ALIGNMENT_RIGHT)
	if car_t > 0: _txt(play, "bebas-neue-400", Vector2(S.x - 48, S.y - 262), car_txt, 46, Color(1, 1, 1, clampf(car_t, 0, 1)), HORIZONTAL_ALIGNMENT_RIGHT)
	if prompt_txt != "" and pl.control: _prompt(S, prompt_key, prompt_txt)
	elif pl.prompt_car and pl.car == null and pl.control: _prompt(S, G.key("entrer"), "Monter" if pl.prompt_car.driver == null else "Voler le véhicule")
	if timer >= 0: _txt(play, "bebas-neue-400", Vector2(S.x * 0.5, 96), "%d:%02d" % [int(timer) / 60, int(timer) % 60], 66, RED if timer < 15 else Color.WHITE, HORIZONTAL_ALIGNMENT_CENTER)
	if not gauge.is_empty(): var gx := S.x * 0.5 - 210; _txt(play, "barlow-condensed-600", Vector2(S.x * 0.5, 138), gauge.t, 25, Color.WHITE, HORIZONTAL_ALIGNMENT_CENTER); _bar(Vector2(gx, 152), 420, 9, gauge.v, gauge.get("c", AMBER))
	_marker(S)
func _prompt(S: Vector2, k: String, t: String) -> void:
	var f := font("barlow-condensed-700"); var kw := maxf(38.0, f.get_string_size(k, HORIZONTAL_ALIGNMENT_LEFT, -1, 26).x + 22); var tw := font("barlow-condensed-600").get_string_size(t, HORIZONTAL_ALIGNMENT_LEFT, -1, 29).x; var x := S.x * 0.5 - (kw + 14 + tw) * 0.5; var y := S.y * 0.80; play.draw_rect(Rect2(x - 14, y - 10, kw + tw + 42, 58), Color(0.03, 0.04, 0.055, 0.6)); play.draw_rect(Rect2(x, y, kw, 38), Color.WHITE); play.draw_string(f, Vector2(x, y + 28), k, HORIZONTAL_ALIGNMENT_CENTER, kw, 26, INK); play.draw_string(font("barlow-condensed-600"), Vector2(x + kw + 14, y + 29), t, HORIZONTAL_ALIGNMENT_LEFT, -1, 29, Color.WHITE)
func _speedo(S: Vector2, c: Car) -> void:
	var o := Vector2(S.x - 168, S.y - 118); var a0 := PI * 0.80; var a1 := PI * 2.12; var k := clampf(c.rpm / 8000.0, 0, 1); play.draw_circle(o, 104, Color(0, 0, 0, 0.32)); play.draw_arc(o, 94, a0, a1, 64, Color(1, 1, 1, 0.16), 7, true); play.draw_arc(o, 94, a0, lerpf(a0, a1, k), 64, AMBER if k < 0.86 else RED, 7, true)
	_txt(play, "bebas-neue-400", o + Vector2(0, 22), str(int(absf(c.fwd_speed) * 3.6)), 82, Color.WHITE, HORIZONTAL_ALIGNMENT_CENTER); _txt(play, "barlow-condensed-600", o + Vector2(0, 50), "km/h", 23, Color(1, 1, 1, 0.65), HORIZONTAL_ALIGNMENT_CENTER); _txt(play, "bebas-neue-400", o + Vector2(0, 90), "R" if c.fwd_speed < -0.5 else str(c.gear), 36, AMBER, HORIZONTAL_ALIGNMENT_CENTER); if c.health < 55: _bar(o + Vector2(-60, 100), 120, 5, c.health / 100.0, RED)
	if Snd.station_name() != "" and Snd.show_radio > 0: _txt(play, "barlow-condensed-600", o + Vector2(120, -128), "♪ " + Snd.station_name(), 27, Color(1, 1, 1, clampf(Snd.show_radio, 0, 1)), HORIZONTAL_ALIGNMENT_RIGHT)
func _marker(S: Vector2) -> void:
	var p := mark; if mark_node != null: if not is_instance_valid(mark_node): return
	if mark_node != null: p = mark_node.global_position + Vector3.UP * mark_off
	if p == Vector3.INF or G.cam == null: return
	var cam: Camera3D = G.cam.cam; var d: float = G.player.pos().distance_to(p); if d < 4.0 and mark_node == null: return
	var q := cam.unproject_position(p); var bh := cam.is_position_behind(p); if bh: q = S - q
	var m := Rect2(Vector2(90, 90), S - Vector2(180, 260)); var inside := m.has_point(q) and not bh; if not inside: var c := S * 0.5; var v := q - c; if bh and v.length() < 10: v = Vector2(0, 1); v = v / maxf(absf(v.x) / (m.size.x * 0.5), absf(v.y) / (m.size.y * 0.5)); q = c + v
	var t := 1.0 + 0.08 * sin(star_t * 4.0); play.draw_colored_polygon(PackedVector2Array([q + Vector2(0, -13) * t, q + Vector2(11, 0) * t, q + Vector2(0, 13) * t, q + Vector2(-11, 0) * t]), Color(0, 0, 0, 0.6)); play.draw_colored_polygon(PackedVector2Array([q + Vector2(0, -9) * t, q + Vector2(7.5, 0) * t, q + Vector2(0, 9) * t, q + Vector2(-7.5, 0) * t]), AMBER); _txt(play, "barlow-condensed-600", q + Vector2(0, 38), "%d m" % int(d) if d < 1000 else "%.1f km" % (d / 1000.0), 23, Color.WHITE, HORIZONTAL_ALIGNMENT_CENTER)
static func sep(n: int) -> String:
	var s := str(n); var o := ""; for i in s.length(): o += s[i] + (" " if (s.length() - 1 - i) % 3 == 0 and i < s.length() - 1 else "")
	return o
func _draw_over() -> void:
	var S := over.size; var pl: Player = G.player; if pl == null or cine_on or hidden or S.x < 400: return
	var lowhp := clampf(1.0 - pl.hp / 35.0, 0, 1) * (0.5 + 0.2 * sin(star_t * 5.0)); var r := maxf(red, lowhp); if r > 0.01: _vignette(S, Color(0.5, 0.0, 0.0, 0.55 * r))
	if pl.focus_on: _vignette(S, Color(0.95, 0.55, 0.15, 0.22))
	var c := S * 0.5
	if (pl.aiming or Time.get_ticks_msec() - pl.last_shot < 700) and pl.weapon != "poings":
		var g := 5.0 + pl.bloom * 16.0 + (4.0 if pl.velocity.length() > 2 else 0.0); if pl.weapon == "pompe": over.draw_arc(c, 26 + g, 0, TAU, 40, Color(1, 1, 1, 0.8), 2, true)
		for v in [Vector2(1, 0), Vector2(-1, 0), Vector2(0, 1), Vector2(0, -1)]: over.draw_line(c + v * g, c + v * (g + 9), Color(0, 0, 0, 0.5), 4); over.draw_line(c + v * g, c + v * (g + 9), Color.WHITE, 2)
		over.draw_circle(c, 1.6, Color.WHITE)
	if hit_t > 0: for v in [Vector2(1, 1), Vector2(-1, 1), Vector2(1, -1), Vector2(-1, -1)]: over.draw_line(c + v * 8, c + v * 17, RED if hit_kill else Color.WHITE, 3, true)
	for d in dmg: var v: Vector3 = d[0] - G.cam.cam.global_position; var a: float = atan2(v.x, -v.z) + G.cam.yaw; over.draw_arc(c, 190, a - PI / 2 - 0.28, a - PI / 2 + 0.28, 20, Color(0.95, 0.15, 0.12, clampf(d[1], 0, 1) * 0.85), 9, true)
	for n in get_tree().get_nodes_in_group("personnes"): if n is Npc and n.role == "goon" and not n.aware and n.detect > 0.05: var p: Vector3 = n.global_position + Vector3.UP * 2.15; if not G.cam.cam.is_position_behind(p): var q: Vector2 = G.cam.cam.unproject_position(p); over.draw_arc(q, 13, -PI / 2, -PI / 2 + TAU, 24, Color(0, 0, 0, 0.5), 6, true); over.draw_arc(q, 13, -PI / 2, -PI / 2 + TAU * n.detect, 24, AMBER.lerp(RED, n.detect), 5, true)
var _vt: GradientTexture2D
func _vignette(S: Vector2, col: Color) -> void:
	if _vt == null: _vt = GradientTexture2D.new(); _vt.width = 256; _vt.height = 256; _vt.fill = GradientTexture2D.FILL_RADIAL; _vt.fill_from = Vector2(0.5, 0.5); _vt.fill_to = Vector2(1.15, 0.5); var g := Gradient.new(); g.offsets = PackedFloat32Array([0.0, 0.45, 1.0]); g.colors = PackedColorArray([Color(1, 1, 1, 0), Color(1, 1, 1, 0), Color(1, 1, 1, 1)]); _vt.gradient = g
	over.draw_texture_rect(_vt, Rect2(Vector2.ZERO, S), false, col)
func big(t: String) -> void: ## compte à rebours
	var l := lab(t, "bebas-neue-400", 230); l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; l.vertical_alignment = VERTICAL_ALIGNMENT_CENTER; _full(l); top.add_child(l); l.pivot_offset = root.size * 0.5; var tw := create_tween(); tw.tween_property(l, "scale", Vector2.ONE * 1.25, 0.8).from(Vector2.ONE * 0.9); tw.parallel().tween_property(l, "modulate:a", 0.0, 0.8).set_ease(Tween.EASE_IN); tw.tween_callback(l.queue_free)
func logo(d := 5.0) -> void:
	var b := Control.new(); _full(b); add_child(b); var v := VBoxContainer.new(); _full(v); v.alignment = BoxContainer.ALIGNMENT_CENTER; b.add_child(v); var a := lab("MISTRAL NOIR", "bebas-neue-400", 250); a.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; v.add_child(a); var s := lab("Cinq ans plus tard", "inter-400", 32, Color(1, 1, 1, 0.7)); s.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; v.add_child(s); s.modulate.a = 0; b.modulate.a = 0; var tw := create_tween(); tw.tween_property(b, "modulate:a", 1.0, 1.0); tw.tween_property(s, "modulate:a", 1.0, 0.8); tw.tween_interval(maxf(0.1, d - 2.8)); tw.tween_property(b, "modulate:a", 0.0, 1.0); tw.tween_callback(b.queue_free)
func credits() -> void:
	var r := _rich(28); r.text = "[center][font_size=110]MISTRAL NOIR[/font_size]\n\n\n%s\n\n\nMerci d'avoir joué.[/center]" % Menu.CREDITS.trim_prefix("[b]Mistral Noir[/b]\n"); r.custom_minimum_size = Vector2(1000, 0); r.set_anchors_preset(Control.PRESET_CENTER_TOP); r.offset_left = -500; r.offset_right = 500; r.position.y = root.size.y; top.add_child(r); var tw := create_tween(); tw.tween_property(r, "position:y", -1100.0, 25.0); tw.tween_callback(r.queue_free)
