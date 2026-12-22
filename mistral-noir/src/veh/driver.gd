class_name Driver
## Conducteur automatique : suit un itinéraire sur rail (circulation lointaine) ou au volant de la physique.
var car: Car; var mode := "trafic"; var P := PackedVector3Array(); var cum := PackedFloat32Array(); var s := 0.0; var v := 0.0; var cruise := 11.0; var edge := -1; var sens := 1; var lane := 0; var stops := []; var ends := []
var target: Node3D; var max_v := 30.0; var skill := 1.0; var stuck := 0.0; var back := 0.0; var gap := 99.0; var gap_v := 0.0; var gap_t := 0.0; var shy := 0.0; var panic := 0.0; var side := 0.0; var wait_node := -1; var done := false; var loop := false; var repath := 0.0; var yell := 0.0; var hold := false; var ram := true; var stop_at_end := true; var lims := PackedFloat32Array(); var keep := 0.0; var honk := 0.0; var patience := 0.0; var last_b := -1
const TOP := 95.0 # les limites de virage ne dépendent pas de max_v, qui change en cours de route
func _init(c: Car) -> void: car = c; c.ai = self; skill = randf_range(0.85, 1.1)
func set_path(p: PackedVector3Array, limits := true) -> void:
	P = PackedVector3Array(); for q in p: if P.is_empty() or P[-1].distance_to(q) > 0.25: P.append(q)
	cum.resize(P.size()); var a := 0.0; for i in P.size(): cum[i] = a; if i < P.size() - 1: a += P[i].distance_to(P[i + 1])
	s = 0.0; stops.clear(); ends.clear(); done = false; if limits: _limits()
func _limits() -> void: ## vitesse maximale en chaque point : rayon de courbure puis freinage anticipé
	var n := P.size(); lims.resize(n); var mu := 9.0 * skill
	for i in n:
		lims[i] = TOP; if i <= 1 or i == n - 1: continue
		var a := P[i] - P[i - 1]; var b := P[i + 1] - P[i]; a.y = 0; b.y = 0; var an := absf(a.signed_angle_to(b, Vector3.UP)); if an > 0.02: var R := minf(a.length() + b.length(), 24.0) * 0.5 / an; lims[i] = clampf(sqrt(mu * maxf(R, 2.0)), 6.5, TOP)
	if n > 0 and not loop and stop_at_end: lims[n - 1] = 0.0
	for i in range(n - 2, -1, -1): lims[i] = minf(lims[i], sqrt(lims[i + 1] * lims[i + 1] + 2.0 * 6.0 * skill * (cum[i + 1] - cum[i])))
func _lim_at(x: float) -> float: ## vitesse permise à l'abscisse x : on accélère en ligne droite, on freine avant le virage
	var k := _seg(x); var b := lims[mini(k + 1, lims.size() - 1)]; var w := sqrt(b * b + 2.0 * 6.0 * skill * maxf(0.0, cum[mini(k + 1, cum.size() - 1)] - x)); return minf(w, lims[k]) if x - cum[k] < 3.0 else w
func total() -> float: return cum[-1] if cum.size() else 0.0
func _seg(d: float) -> int: var i := cum.bsearch(d, false) - 1; return clampi(i, 0, maxi(0, P.size() - 2))
func at(d: float) -> Vector3:
	if P.size() < 2: return P[0] if P.size() else car.global_position
	var i := _seg(d); var L := maxf(cum[i + 1] - cum[i], 0.001); return P[i].lerp(P[i + 1], clampf((d - cum[i]) / L, 0, 1)) if d <= cum[-1] else P[-1] + (P[-1] - P[-2]).normalized() * (d - cum[-1])
func dir_at(d: float) -> Vector3: var i := _seg(d); return (P[i + 1] - P[i]).normalized() if P.size() > 1 else car.forward()
# --- circulation : prolonge l'itinéraire de carrefour en carrefour ---
func start_traffic(k: int, sn: int, ln: int, u: float) -> void:
	var R := G.game.roads as Roads; mode = "trafic"; edge = k; sens = sn; lane = ln; var L := R.lane_pts(k, sn, ln); set_path(L, false); s = u * total(); ends = [[total(), k, sn]]; cruise = R.edges[k].lim * randf_range(0.82, 1.05); v = cruise * 0.8; _extend(); max_v = cruise
func _extend() -> void:
	var R := G.game.roads as Roads; var guard := 0
	while total() - s < 95.0 and guard < 6:
		guard += 1; var e: Dictionary = R.edges[edge]; var nd: int = e.b if sens > 0 else e.a; var din := (P[-1] - P[-2]).normalized(); var opts := []; var wsum := 0.0
		for ad in R.nodes[nd].adj:
			if ad[0] == edge: continue
			var Q := R.lane_pts(ad[0], ad[1], 0); var d := (Q[1] - Q[0]).normalized(); var w := 3.0 if din.dot(d) > 0.6 else 1.0; if R.edges[ad[0]].relief and not e.relief: w = 0.35
			opts.append([ad, w]); wsum += w
		if opts.is_empty(): break
		var pick := randf() * wsum; var ch = opts[0][0]; for o in opts: pick -= o[1]; if pick <= 0: ch = o[0]; break
		var ne: Dictionary = R.edges[ch[0]]; var nl := mini(lane, ne.lanes - 1); var Q := R.lane_pts(ch[0], ch[1], nl); if ne.relief or e.relief: if P[-1].distance_to(Q[0]) < 1.0: Q.remove_at(0)
		var end_s := total(); if not e.relief and R.nodes[nd].adj.size() > 2: stops.append([end_s - 6.4, nd, e.h, end_s, end_s + P[-1].distance_to(Q[0])])
		var add := PackedVector3Array()
		if P[-1].distance_to(Q[0]) > 2.0: add.append_array(Roads.curve(P[-1], din, Q[0], (Q[mini(1, Q.size() - 1)] - Q[0]).normalized() if Q.size() > 1 else din, 8))
		add.append_array(Q)
		for q in add: if P[-1].distance_to(q) > 0.25: cum.append(cum[-1] + P[-1].distance_to(q)); P.append(q)
		edge = ch[0]; sens = ch[1]; lane = nl; ends.append([total(), edge, sens])
	if s > 160.0 and P.size() > 30: # oublie le chemin parcouru
		var c := 0; while c < P.size() - 4 and cum[c + 1] < s - 60.0: c += 1
		if c > 0:
			var off := cum[c]; P = P.slice(c); cum = cum.slice(c); s -= off
			for i in cum.size(): cum[i] -= off
			for x in stops: x[0] -= off; x[3] -= off; x[4] -= off
			for x in ends: x[0] -= off
func _project(p: Vector3, from: float, span: float) -> float: ## abscisse la plus proche dans une fenêtre
	var i := _seg(from); var best := from; var bd := 1e9
	while i < P.size() - 1 and cum[i] < from + span:
		var q := Geometry3D.get_closest_point_to_segment(p, P[i], P[i + 1]); var d := q.distance_squared_to(p); if d < bd: bd = d; best = cum[i] + P[i].distance_to(q)
		i += 1
	return best
func _want(dt: float) -> float: ## vitesse souhaitée en circulation : virages, feux, véhicule devant, piétons
	var w := cruise * (1.45 if panic > 0 else 1.0); var look := s + 4.0 + v * 1.1; var dn := dir_at(s).dot(dir_at(look)); if dn < 0.96: w = minf(w, lerpf(6.2, 11.0, clampf((dn - 0.5) / 0.46, 0, 1)) * (1.4 if panic > 0 else 1.0))
	var R := G.game.roads as Roads; var brk := 3.2
	while stops.size() and s > stops[0][4]: R.nodes[stops[0][1]].inside.erase(car.get_instance_id()); stops.pop_front()
	if stops.size():
		var x: Array = stops[0]; var d: float = x[0] - s - car.info.L * 0.5; var nd: Dictionary = R.nodes[x[1]]
		if d > -1.5 and d < 45.0 and panic <= 0:
			var stop := false
			if nd.light: var g := R.green(x[1], x[2]); stop = g == 0 or (g == 1 and d > v * v / (2.0 * brk) - 1.0)
			else:
				for id in nd.inside.keys(): if not is_instance_id_valid(id): nd.inside.erase(id)
				for id in nd.inside: if id != car.get_instance_id() and nd.inside[id] != x[2]: stop = d < 14.0
				if patience > 5.0: stop = false
			patience = patience + dt if stop and v < 0.5 else 0.0
			if stop: w = minf(w, sqrt(maxf(0.0, 2.0 * brk * (d - 0.4))))
			elif d < 6.0: nd.inside[car.get_instance_id()] = x[2]
	if gap < 60.0: var safe := maxf(0.0, gap - 2.4); w = minf(w, sqrt(maxf(0.0, gap_v * gap_v + 2.0 * brk * safe)) if safe > 0.2 else 0.0)
	return w if not hold else 0.0
func tick(dt: float) -> void:
	panic = maxf(0.0, panic - dt); yell -= dt; honk -= dt
	if car.wreck or not car.engine_on: car.throttle = 0; car.brake = 0.4; car.driver = null if car.wreck else car.driver; return
	if mode == "trafic": _extend()
	if car.rail: _rail(dt)
	else: _drive(dt)
func _rail(dt: float) -> void:
	var w := _want(dt); v = move_toward(v, w, dt * (2.4 if w > v else 5.0)); s += v * dt; var hw: float = car.info.wb * 0.5; var a := at(s + hw); var b := at(s - hw); var f := a - b; if f.length() < 0.1: return
	var c := (a + b) * 0.5; car.global_transform = Transform3D(Basis.looking_at(f.normalized()), c); car._pv = f.normalized() * v; car.brake = 1.0 if w < v - 0.4 or v < 0.2 else 0.0; car.throttle = 0.4; var turn := signf(dir_at(s).cross(dir_at(s + 14.0)).y); car.blink = 0 if dir_at(s).dot(dir_at(s + 16.0)) > 0.8 else ((1 if turn > 0 else 2) if fmod(G.sky.time, 0.8) < 0.45 else 0); car.steer_now = lerpf(car.steer_now, clampf(-dir_at(s - hw).signed_angle_to(dir_at(s + hw + 1.0), Vector3.UP), -0.5, 0.5), dt * 6)
func _drive(dt: float) -> void:
	var p := car.global_position; var spd := car.fwd_speed; v = maxf(0.0, spd); var w := max_v
	if mode == "poursuite": _chase(dt)
	if P.size() < 2: car.throttle = 0; car.brake = 1.0; return
	s = _project(p, maxf(0.0, s - 3.0), 12.0 + v * 0.6); if loop and total() - s < 25.0: var q := P.slice(0, mini(12, P.size() - 1)); var n := P.size(); for x in q: if P[-1].distance_to(x) > 0.25: cum.append(cum[-1] + P[-1].distance_to(x)); P.append(x); lims.append(TOP)
	if mode == "trafic": w = _want(dt)
	else:
		w = minf(max_v, _lim_at(s + v * 0.25)) if lims.size() == P.size() else max_v; var e := total() - s; if stop_at_end and not loop and mode != "poursuite": w = minf(w, sqrt(maxf(0.0, 2.0 * 5.0 * (e - 2.0)))); done = e < 5.0 and v < 2.0
		elif e < 4.0 and not loop: done = true
	if mode == "route": w = minf(w, _devant())
	if hold: w = 0.0
	var ld := clampf(3.5 + v * (0.52 if mode == "trafic" else 0.46), 4.5, 26.0); var t := at(s + ld)
	# évitement latéral des obstacles
	if mode != "trafic" or panic > 0: side = move_toward(side, _avoid(), dt * 7.0)
	else: side = move_toward(side, 0.0, dt * 3.0)
	var td := dir_at(s + ld); t += Vector3(-td.z, 0, td.x) * side; var lo := car.global_transform.affine_inverse() * t; var ang := atan2(lo.x, -lo.z); var wa := atan2(2.0 * car.info.wb * sin(ang), maxf(Vector2(lo.x, lo.z).length(), 3.0)); var smax: float = car.spec[6] * lerpf(1.0, 0.18, clampf((absf(spd) - 4.0) / 46.0, 0, 1)); car.steer = clampf(wa / smax, -1, 1); if absf(ang) > 1.9: w = minf(w, 7.0); car.steer = signf(ang)
	var dv := w - spd; car.hand = false; if back > 0.0: back -= dt; car.throttle = 0.0; car.brake = 0.9; car.steer = -car.steer; return
	car.throttle = clampf(dv * 0.45 + (0.12 if w > 1 else 0.0), 0, 1); car.brake = clampf(-dv * 0.35, 0, 1) if dv < -0.6 else 0.0; if w < 0.3 and spd < 1.0: car.brake = 0.0; car.throttle = 0.0; car.hand = true
	if w > 3.0 and absf(spd) < 0.9: stuck += dt
	else: stuck = maxf(0.0, stuck - dt * 2.0)
	if stuck > 1.6: stuck = 0.0; back = randf_range(0.9, 1.5)
func _avoid() -> float: ## décalage latéral (droite +) pour contourner voitures et épaves
	var f := car.forward(); var r := car.global_basis.x; var best := 0.0; var bd := 10.0 + v * 1.15
	for c in G.get_tree().get_nodes_in_group("autos"):
		if c == car or (target != null and c == target and ram): continue
		var d: Vector3 = c.global_position - car.global_position; var a := d.dot(f); if a < 1.0 or a > bd or absf(d.y) > 3: continue
		var l := d.dot(r); if absf(l) > 3.2: continue
		bd = a; if c.police and not car.police: best = l - signf(l) * 2.8; continue
		best = side + l + (3.25 if l < 0.0 else -3.25) # side : décalage déjà pris, l : écart restant
		if mode == "route" and best > 1.3: best = side + l - 3.25 # à droite il y a le trottoir ou le ravin : on double par la chaussée
	return clampf(best, -4.6, 1.3 if mode == "route" else 3.4)
func _devant() -> float: ## vitesse à ne pas dépasser derrière une voiture plus lente
	var f := car.forward(); var r := car.global_basis.x; var w := 999.0
	for c in G.get_tree().get_nodes_in_group("autos"):
		if c == car: continue
		var d: Vector3 = c.global_position - car.global_position; var a := d.dot(f); if a < 1.0 or a > 7.0 + v * 0.55 or absf(d.y) > 3 or absf(d.dot(r)) > 1.75: continue
		w = minf(w, maxf(0.0, c.linear_velocity.dot(f)) + maxf(0.0, a - 5.5) * 0.9)
	return maxf(w, 3.5)
func _chase(dt: float) -> void: ## poursuite : par les rues tant que la cible est loin, à vue ensuite
	repath -= dt; if target == null or not is_instance_valid(target): return
	var tp: Vector3 = target.global_position; var tv: Vector3 = target.linear_velocity if target is Car else (target.velocity if target is CharacterBody3D else Vector3.ZERO); var d := tp.distance_to(car.global_position)
	if repath > 0: return
	if d < 55.0 and _clear(tp): repath = 0.2; last_b = -1; var lead := tp + tv * clampf(d / 45.0, 0.0, 0.8); var a := car.global_position; keep = d; set_path(PackedVector3Array([a, a.lerp(lead, 0.5), lead, lead + (lead - a).normalized() * 6.0]), false); lims.resize(P.size()); lims.fill(max_v if d > 12.0 or not (target is Player) else clampf(d - 7.0, 0.0, 9.0) * 1.3)
	else:
		repath = 0.6; stop_at_end = false; var nb: int = G.game.roads.near_node(tp + tv * 1.5); if nb == last_b and total() - s > 25.0 and stuck < 1.0 and at(s).distance_to(car.global_position) < 9.0: return
		last_b = nb; set_path(G.game.roads.route(car.global_position, tp + tv * 1.5, car.forward()))
func _clear(tp: Vector3) -> bool: var h := Combat.ray(car.global_position + Vector3.UP * 1.1, tp + Vector3.UP * 1.1, [car.get_rid()], 1); return h.is_empty()
func bumped(o: Object, f: float) -> void:
	if car.rail: car.set_rail(false)
	if f > 0.15 and mode == "trafic": if yell < 0: yell = 6.0; if G.peds: G.peds.shout(car.global_position + Vector3.UP, "colere")
	if f > 0.5 and mode == "trafic": panic = 12.0
	if o is Car and o.driver == G.player and car.police and G.police: G.police.crime(1.0, car.global_position)
func shot_at(_w: Node) -> void:
	if mode == "trafic": panic = 25.0
