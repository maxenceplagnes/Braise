class_name Minimap extends Control
## Minicarte circulaire et plan plein écran.
var tex: Texture2D; var full := false; var zoom := 1.0; var center := Vector2.ZERO; var route := PackedVector3Array(); var rt := 0.0; var goal := Vector3.INF; var blips := {}; var yaw := 0.0; var span := 150.0; var way := Vector3.INF; var font: Font
const X0 := -760.0; const Z0 := -760.0; const WX := 2400.0; const WZ := 1600.0
func _ready() -> void: tex = load("res://assets/tex/carte.png"); mouse_filter = MOUSE_FILTER_IGNORE
func uv(p: Vector2) -> Vector2: return Vector2((p.x - X0) / WX, (p.y - Z0) / WZ)
func _process(dt: float) -> void:
	if not is_visible_in_tree() or G.player == null: return
	rt -= dt; if rt < 0: rt = 0.8; _route()
	queue_redraw()
func _route() -> void:
	var t := goal if goal != Vector3.INF else way; route = PackedVector3Array(); if t == Vector3.INF or G.game == null or G.game.roads == null: return
	var p: Vector3 = G.player.pos(); if p.distance_to(t) < 25: way = Vector3.INF if way == t else way; return
	route = G.game.roads.route(p, t, G.player.car.forward() if G.player.car else Vector3.ZERO)
func _draw() -> void:
	if G.player == null: return
	if full: _full(); return
	var R := size.x * 0.5; var c := size * 0.5; var p: Vector3 = G.player.pos(); yaw = G.cam.yaw if G.cam.mode != "cine" else yaw; var sp := G.player.car.speed if G.player.car else 0.0; span = lerpf(span, 95.0 + sp * 3.2, 0.03); var pc := Vector2(p.x, p.z); var off := Vector2(0, -0.22 * R) if G.player.car else Vector2.ZERO
	var pts := PackedVector2Array(); var uvs := PackedVector2Array(); for i in 64: var a := TAU * i / 64.0; var d := Vector2(cos(a), sin(a)) * R; pts.append(c + d); uvs.append(uv(pc + (d + off).rotated(-yaw) * span / R))
	draw_circle(c, R + 3.0, Color(0, 0, 0, 0.55)); draw_colored_polygon(pts, Color(1, 1, 1, 0.96), uvs, tex); var to := func(w: Vector3) -> Vector2: return c + (Vector2(w.x, w.z) - pc).rotated(yaw) * R / span - off
	var prev := Vector2.INF
	for w in route: var q: Vector2 = to.call(w); if prev != Vector2.INF: _clip(prev, q, c, R - 4.0); prev = q
	for k in blips:
		var b: Dictionary = blips[k]; var w: Vector3 = b.p; if b.has("n"): if not is_instance_valid(b.n): continue
		if b.has("n"): w = b.n.global_position
		_blip(to.call(w), c, R, b)
	if G.police and G.police.level > 0: for u in G.police.units: if is_instance_valid(u): var q: Vector2 = to.call(u.global_position); if q.distance_to(c) < R - 5: draw_circle(q, 5, Color(0.25, 0.5, 1) if fmod(Time.get_ticks_msec() * 0.004, 2) < 1 else Color(1, 0.2, 0.2))
	if goal != Vector3.INF: _blip(to.call(goal), c, R, {c = Hud.AMBER, s = 7.0})
	elif way != Vector3.INF: _blip(to.call(way), c, R, {c = Color(0.75, 0.5, 1), s = 7.0})
	var f: float = -(G.player.car.global_rotation.y if G.player.car else G.player.rotation.y) + yaw; var o := c - off; draw_colored_polygon(PackedVector2Array([o + Vector2(0, -11).rotated(f), o + Vector2(7.5, 9).rotated(f), o + Vector2(0, 5).rotated(f), o + Vector2(-7.5, 9).rotated(f)]), Color.WHITE)
	draw_arc(c, R + 1.0, 0, TAU, 96, Color(1, 1, 1, 0.22), 2.0, true); var n := c + Vector2(0, -R).rotated(yaw); draw_circle(n, 11, Color(0, 0, 0, 0.8)); if font: draw_string(font, n + Vector2(-5, 6), "N", HORIZONTAL_ALIGNMENT_LEFT, -1, 17, Color.WHITE)
func _clip(a: Vector2, b: Vector2, c: Vector2, R: float) -> void:
	var da := a.distance_to(c) < R; var db := b.distance_to(c) < R; if not da and not db: return
	if da != db: var h := Geometry2D.segment_intersects_circle(a if da else b, b if da else a, c, R); if h >= 0: var x := (a if da else b).lerp(b if da else a, h); a = a if da else x; b = x if da else b
	draw_line(a, b, Hud.AMBER, 6.0, true)
func _blip(q: Vector2, c: Vector2, R: float, b: Dictionary) -> void:
	if q.distance_to(c) > R - 6: if b.get("near", false): return
	if q.distance_to(c) > R - 6: q = c + (q - c).limit_length(R - 4.0)
	var s: float = b.get("s", 6.0); draw_circle(q, s + 2.0, Color(0, 0, 0, 0.7)); draw_circle(q, s, b.get("c", Color.WHITE)); if b.has("t") and font: draw_string(font, q + Vector2(-s * 0.55, s * 0.72), b.t, HORIZONTAL_ALIGNMENT_LEFT, -1, int(s * 2.0), Color(0, 0, 0))
func _full() -> void:
	var sc := size.y / WZ * 1.25 * zoom; var c := size * 0.5; var to := func(w: Vector3) -> Vector2: return c + (Vector2(w.x, w.z) - center) * sc
	draw_rect(Rect2(Vector2.ZERO, size), Color(0.045, 0.085, 0.12)); draw_texture_rect(tex, Rect2(to.call(Vector3(X0, 0, Z0)), Vector2(WX, WZ) * sc), false); for i in route.size() - 1: draw_line(to.call(route[i]), to.call(route[i + 1]), Hud.AMBER, 5.0, true)
	var seen: Array[Vector2] = []
	for k in blips:
		var b: Dictionary = blips[k]; var w: Vector3 = b.p; if b.has("n") and is_instance_valid(b.n): w = b.n.global_position
		var q: Vector2 = to.call(w); for z in seen: if absf(q.x - z.x) < 160 and absf(q.y - z.y) < 30: q.y = z.y + 30
		seen.append(q); var s: float = b.get("s", 6.0) * 1.7; draw_circle(q, s + 3, Color(0, 0, 0, 0.75)); draw_circle(q, s, b.get("c", Color.WHITE)); if font: draw_string(font, q + Vector2(-s * 0.5, s * 0.7), b.get("t", ""), HORIZONTAL_ALIGNMENT_LEFT, -1, int(s * 1.9), Color.BLACK); draw_string_outline(font, q + Vector2(s + 8, 8), b.get("l", ""), HORIZONTAL_ALIGNMENT_LEFT, -1, 22, 6, Color(0, 0, 0, 0.8)); draw_string(font, q + Vector2(s + 8, 8), b.get("l", ""), HORIZONTAL_ALIGNMENT_LEFT, -1, 22, Color.WHITE)
	if goal != Vector3.INF: draw_circle(to.call(goal), 12, Hud.AMBER)
	if way != Vector3.INF: draw_circle(to.call(way), 11, Color(0.75, 0.5, 1))
	var o: Vector2 = to.call(G.player.pos()); var f: float = -(G.player.car.global_rotation.y if G.player.car else G.player.rotation.y); draw_colored_polygon(PackedVector2Array([o + Vector2(0, -18).rotated(f), o + Vector2(12, 14).rotated(f), o + Vector2(0, 8).rotated(f), o + Vector2(-12, 14).rotated(f)]), Color.WHITE)
	for e in [["Quartier d'affaires", -540, -480], ["Le Panier", -210, 60], ["Centre", -60, -300], ["Vieux-Port", -20, 110], ["Docks", -540, 200], ["Les Roucas", 420, 160], ["Corniche du Large", 900, 440], ["Route des Crêtes", 1080, -60], ["Phare de Saint-Elme", 1480, 610], ["Notre-Dame du Large", 690, -80]]: if font: var q: Vector2 = to.call(Vector3(e[1], 0, e[2])); draw_string_outline(font, q + Vector2(-90, 0), e[0], HORIZONTAL_ALIGNMENT_CENTER, 180, 24, 8, Color(0, 0, 0, 0.55)); draw_string(font, q + Vector2(-90, 0), e[0], HORIZONTAL_ALIGNMENT_CENTER, 180, 24, Color(1, 1, 1, 0.72))
