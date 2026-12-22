class_name Roads
## Graphe routier : nœuds, arêtes, voies de droite, itinéraires, feux, réseau piéton et navigation à pied.
var nodes: Array[Dictionary] = []      # {p, light, adj:[[arête, sens, voisin]]}
var edges: Array[Dictionary] = []      # {a, b, pts, w, lanes, h, name, lim, cw}
var astar := AStar3D.new(); var foot: Array[Dictionary] = []; var foot_cells := {}; var edge_cells := {}
const CELL := 60.0
func _init(city: Dictionary) -> void:
	for n in city.nodes: nodes.append({p = Vector3(n.x, 0, n.z), light = n.light == 1, adj = [], hx = n.hx, hz = n.hz, inside = {}}); astar.add_point(nodes.size() - 1, nodes[-1].p)
	for s in city.segs:
		var h: bool = s.kind == "h"; var a := Vector3(s.p0, 0, s.c) if h else Vector3(s.c, 0, s.p0); var b := Vector3(s.p1, 0, s.c) if h else Vector3(s.c, 0, s.p1)
		_edge(int(s.a), int(s.b), PackedVector3Array([a, b]), s.w, int(s.lanes) / 2, h, s.name, 13.5 if s.lanes == 4 else 11.0)
	var start := near_node(Vector3(520, 0, 260)); var end := near_node(Vector3(520, 0, -350)); var cor := _v3(city.corniche); var cre := _v3(city.crete); var ph := nodes.size(); nodes.append({p = cor[-1], light = false, adj = [], hx = 0.0, hz = 0.0, inside = {}}); astar.add_point(ph, cor[-1])
	_long(start, ph, cor, "Corniche du Large", 9.0); _long(ph, end, cre, "Route des Crêtes", 0.0); _foot(city)
func _v3(a: Array) -> PackedVector3Array: return PackedVector3Array(a.map(func(v: Array) -> Vector3: return Vector3(v[0], v[1] + 0.04, v[2])))
func _long(a: int, b: int, pts: PackedVector3Array, nm: String, skip: float) -> void:
	var cur := a; var i := 0
	if skip > 0:
		while pts[i].distance_to(nodes[a].p) < skip: i += 1
	var last := pts.size() - 1
	if skip == 0.0:
		while pts[last].distance_to(nodes[b].p) < 9.0: last -= 1
	while i < last:
		var j := mini(i + 14, last); if last - j < 6: j = last
		var nb := b if j == last else nodes.size(); if j != last: nodes.append({p = pts[j], light = false, adj = [], hx = 0.0, hz = 0.0, inside = {}}); astar.add_point(nb, pts[j])
		_edge(cur, nb, pts.slice(i, j + 1), 9.0, 1, false, nm, 19.0); cur = nb; i = j
func _edge(a: int, b: int, pts: PackedVector3Array, w: float, lanes: int, h: bool, nm: String, lim: float) -> void:
	var L := 0.0; for i in pts.size() - 1: L += pts[i].distance_to(pts[i + 1])
	var e := {a = a, b = b, pts = pts, w = w, lanes = lanes, h = h, name = nm, lim = lim, L = L, relief = w == 9.0}; edges.append(e); var k := edges.size() - 1; nodes[a].adj.append([k, 1, b]); nodes[b].adj.append([k, -1, a]); astar.connect_points(a, b)
	var n := maxi(1, int(L / 30.0))
	for i in n + 1: var p := pts[0].lerp(pts[-1], float(i) / n) if pts.size() == 2 else pts[mini(int(float(i) / n * (pts.size() - 1)), pts.size() - 1)]; var c := Vector2i(floori(p.x / CELL), floori(p.z / CELL)); var A: Array = edge_cells.get_or_add(c, []); if not k in A: A.append(k)
func near_node(p: Vector3) -> int: return astar.get_closest_point(p)
func lane_off(e: Dictionary, lane: int) -> float:
	if e.relief: return 2.15
	var hw: float = e.w * 0.5; return (hw - 2.25) * 0.5 if e.lanes == 1 else hw * 0.5 * (lane + 0.5)
func lane_pts(k: int, sens: int, lane: int) -> PackedVector3Array: ## points de la voie, dans le sens de la marche
	var e := edges[k]; var P: PackedVector3Array = e.pts.duplicate(); if sens < 0: P.reverse()
	var o := lane_off(e, lane); var R := PackedVector3Array(); var n := P.size()
	for i in n: var d := (P[mini(i + 1, n - 1)] - P[maxi(i - 1, 0)]); d.y = 0; d = d.normalized(); R.append(P[i] + Vector3(-d.z, 0, d.x) * o)
	return R
static func curve(a: Vector3, da: Vector3, b: Vector3, db: Vector3, n := 7) -> PackedVector3Array: ## raccord d'un carrefour
	var R := PackedVector3Array(); var L := a.distance_to(b) * 0.42; for i in range(1, n): R.append(a.bezier_interpolate(a + da * L, b - db * L, b, float(i) / n))
	return R
func green(node: int, h: bool) -> int: ## 2 vert, 1 orange, 0 rouge ; identique au shader
	var t := fmod(G.sky.time + phase(node), 32.0); var me := t if h else fmod(t + 16.0, 32.0); return 2 if me < 12.5 else (1 if me < 15.0 else 0)
func phase(node: int) -> float: return fmod(node * 7.0, 32.0)
func route(from: Vector3, to: Vector3, dir := Vector3.ZERO, lane := 0) -> PackedVector3Array: ## itinéraire routier complet, voies de droite
	var a := near_node(from + dir * 12.0); var b := near_node(to); var ids := astar.get_id_path(a, b); return along(ids, lane, from, to)
func tour(W: Array, lane := 0) -> PackedVector3Array: ## itinéraire continu passant par plusieurs points, sans demi-tour
	var ids := PackedInt64Array(); for i in W.size() - 1:
		var a := near_node(W[i]) if ids.is_empty() else ids[-1]; var b := near_node(W[i + 1]); var ban := ids[-2] if ids.size() > 1 else -1; if ban >= 0: astar.set_point_disabled(ban, true)
		var q := astar.get_id_path(a, b); if ban >= 0: astar.set_point_disabled(ban, false)
		if q.is_empty(): q = astar.get_id_path(a, b)
		for k in q: if ids.is_empty() or ids[-1] != k: ids.append(k)
	return along(ids, lane, W[0], W[-1])
func along(ids: PackedInt64Array, lane := 0, from := Vector3.INF, to := Vector3.INF) -> PackedVector3Array:
	var R := PackedVector3Array(); if from != Vector3.INF: R.append(from)
	for i in ids.size() - 1:
		var k := -1; var s := 1
		for ad in nodes[ids[i]].adj: if ad[2] == ids[i + 1]: k = ad[0]; s = ad[1]
		if k < 0: continue
		var P := lane_pts(k, s, mini(lane, edges[k].lanes - 1))
		if i == 0 and from != Vector3.INF: # on démarre déjà engagé dans la rue
			while P.size() > 2 and P[1].distance_to(P[-1]) > from.distance_to(P[-1]): P.remove_at(0)
			if P.size() == 2: var d := (P[1] - P[0]).normalized(); var u := (from - P[0]).dot(d); if u > -8.0: P[0] = P[0] + d * clampf(u + 14.0, 0.0, P[0].distance_to(P[1]) - 0.5)
		if R.size() > 1: var da := (R[-1] - R[-2]).normalized(); var db := (P[1] - P[0]).normalized(); if R[-1].distance_to(P[0]) > 2.0: R.append_array(curve(R[-1], da, P[0], db))
		R.append_array(P)
	if to != Vector3.INF:
		while R.size() > 2 and R[-2].distance_to(to) < R[-1].distance_to(to): R.remove_at(R.size() - 1)
		if R.size() >= 2: var d := R[-1] - R[-2]; var u := clampf((to - R[-2]).dot(d) / maxf(d.length_squared(), 0.01), 0.02, 1.0); R[-1] = R[-2] + d * u
		R.append(to)
	return R
func nearest_lane(p: Vector3) -> Array: ## [arête, sens, voie, distance, point, direction]
	var best := []; var bd := 1e9; var c := Vector2i(floori(p.x / CELL), floori(p.z / CELL)); var seen := {}
	for dx in range(-1, 2): for dz in range(-1, 2):
		for k in edge_cells.get(c + Vector2i(dx, dz), []):
			if seen.has(k): continue
			seen[k] = true
			for s in [1, -1]: for l in edges[k].lanes:
				var P := lane_pts(k, s, l)
				for i in P.size() - 1: var q := Geometry3D.get_closest_point_to_segment(p, P[i], P[i + 1]); var d := q.distance_to(p); if d < bd: bd = d; best = [k, s, l, d, q, (P[i + 1] - P[i]).normalized()]
	return best
func street(p: Vector3) -> String: var n := nearest_lane(p); return edges[n[0]].name if n.size() and n[3] < 40.0 else ("Môle du Large" if p.x < -330 else "Calanques")
func spawn_points(c: Vector3, r0: float, r1: float) -> Array: ## voies candidates dans un anneau : [arête, sens, voie, s]
	var R := []; var m := ceili(r1 / CELL); var cc := Vector2i(floori(c.x / CELL), floori(c.z / CELL)); var seen := {}
	for dx in range(-m, m + 1): for dz in range(-m, m + 1):
		for k in edge_cells.get(cc + Vector2i(dx, dz), []):
			if seen.has(k): continue
			seen[k] = true; var e := edges[k]; var P: PackedVector3Array = e.pts; var u := randf_range(0.15, 0.75); var p := P[0].lerp(P[-1], u); var d := Vector2(p.x - c.x, p.z - c.z).length(); if d > r0 and d < r1: R.append([k, 1 if randf() < 0.5 else -1, randi() % int(e.lanes), u])
	return R
# --- piétons ---
const INSET := 2.6
func _foot(city: Dictionary) -> void:
	var corners := []
	for b in city.blocks:
		if b.d in ["bassin", "docks"]: continue
		var o := foot.size(); var i := INSET; for q in [Vector3(b.x0 + i, 0.15, b.z0 + i), Vector3(b.x1 - i, 0.15, b.z0 + i), Vector3(b.x1 - i, 0.15, b.z1 - i), Vector3(b.x0 + i, 0.15, b.z1 - i)]: foot.append({p = q, adj = [], cross = []})
		for q in 4: foot[o + q].adj.append(o + (q + 1) % 4); foot[o + q].adj.append(o + (q + 3) % 4)
	for i in foot.size(): for j in range(i + 1, foot.size()):
		if i / 4 == j / 4: continue
		var d: Vector3 = foot[j].p - foot[i].p; var ax := absf(d.x); var az := absf(d.z)
		if (ax < 32.0 and az < 0.6) or (az < 32.0 and ax < 0.6): foot[i].cross.append(j); foot[j].cross.append(i)
	for i in foot.size(): var c := Vector2i(floori(foot[i].p.x / CELL), floori(foot[i].p.z / CELL)); foot_cells.get_or_add(c, []).append(i)
func foot_spawn(c: Vector3, r0: float, r1: float) -> Array: ## [nœud a, nœud b, position]
	var m := ceili(r1 / CELL) + 1; var cc := Vector2i(floori(c.x / CELL), floori(c.z / CELL))
	for t in 14:
		var L: Array = foot_cells.get(cc + Vector2i(randi_range(-m, m), randi_range(-m, m)), []); if L.is_empty(): continue
		var a: int = L.pick_random(); var b: int = foot[a].adj.pick_random(); var p: Vector3 = foot[a].p.lerp(foot[b].p, randf()); var d := Vector2(p.x - c.x, p.z - c.z).length(); if d > r0 and d < r1: return [a, b, p]
	return []
func near_foot(p: Vector3) -> Vector3: ## point de trottoir le plus proche
	var c := Vector2i(floori(p.x / CELL), floori(p.z / CELL)); var best := p; var bd := 1e9
	for dx in range(-2, 3): for dz in range(-2, 3):
		for a in foot_cells.get(c + Vector2i(dx, dz), []): for b in foot[a].adj: var q := Geometry3D.get_closest_point_to_segment(p, foot[a].p, foot[b].p); var d := q.distance_to(p); if d < bd: bd = d; best = q
	return best
