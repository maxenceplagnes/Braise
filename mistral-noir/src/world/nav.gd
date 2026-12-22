class_name Nav extends Node
## Maillage de navigation local, calculé en tâche de fond autour d'un lieu (combats, police à pied).
var map: RID; var region: RID; var center := Vector3.INF; var half := 0.0; var busy := false; var cols: PackedFloat32Array; var ready_once := false; var extra: Array[AABB] = []
func _ready() -> void:
	map = NavigationServer3D.map_create(); NavigationServer3D.map_set_active(map, true); NavigationServer3D.map_set_cell_size(map, 0.3); NavigationServer3D.map_set_cell_height(map, 0.1); region = NavigationServer3D.region_create(); NavigationServer3D.region_set_map(region, map); cols = FileAccess.get_file_as_bytes(World.W + "colliders.bin").to_float32_array()
func _exit_tree() -> void: NavigationServer3D.free_rid(region); NavigationServer3D.free_rid(map)
func covers(p: Vector3, m := 6.0) -> bool: return ready_once and absf(p.x - center.x) < half - m and absf(p.z - center.z) < half - m
func area(c: Vector3, h := 70.0, force := false) -> void:
	if busy or (not force and center.distance_to(c) < h * 0.35 and half >= h): return
	busy = true; var nm := NavigationMesh.new(); nm.cell_size = 0.3; nm.cell_height = 0.1; nm.agent_radius = 0.6; nm.agent_height = 1.8; nm.agent_max_climb = 0.3; nm.agent_max_slope = 46; nm.edge_max_length = 12.0; nm.filter_baking_aabb = AABB(Vector3(c.x - h, -3, c.z - h), Vector3(h * 2, 120, h * 2))
	var src := NavigationMeshSourceGeometryData3D.new(); var f := PackedVector3Array(); var gt: PackedVector3Array = G.world.ground_tris
	for i in range(0, gt.size(), 3):
		var a := gt[i]; var b := gt[i + 1]; var d := gt[i + 2]; if maxf(a.x, maxf(b.x, d.x)) < c.x - h or minf(a.x, minf(b.x, d.x)) > c.x + h or maxf(a.z, maxf(b.z, d.z)) < c.z - h or minf(a.z, minf(b.z, d.z)) > c.z + h: continue
		f.append(a); f.append(b); f.append(d)
	if c.x + h > 530.0: # relief
		var st := 4.0; var x := maxf(c.x - h, 530.0)
		while x < c.x + h:
			var z := c.z - h
			while z < c.z + h: var p0 := _g(x, z); var p1 := _g(x + st, z); var p2 := _g(x + st, z + st); var p3 := _g(x, z + st); f.append_array([p0, p1, p2, p0, p2, p3]); z += st
			x += st
	src.add_faces(f, Transform3D())
	for i in range(0, cols.size(), 7): if absf(cols[i + 1] - c.x) < h + cols[i + 4] * 0.5 and absf(cols[i + 3] - c.z) < h + cols[i + 6] * 0.5: _box(src, Vector3(cols[i + 1], cols[i + 2], cols[i + 3]), Vector3(cols[i + 4], cols[i + 5], cols[i + 6]))
	for b in extra: if absf(b.get_center().x - c.x) < h + 20 and absf(b.get_center().z - c.z) < h + 20: _box(src, b.get_center(), b.size)
	NavigationServer3D.bake_from_source_geometry_data_async(nm, src, func() -> void: NavigationServer3D.region_set_navigation_mesh(region, nm); center = c; half = h; busy = false; ready_once = true)
func _g(x: float, z: float) -> Vector3: return Vector3(x, G.world.height(x, z), z)
func _box(src: NavigationMeshSourceGeometryData3D, c: Vector3, s: Vector3) -> void:
	src.add_faces(RTScene.box_tris(c - s * 0.5, c + s * 0.5), Transform3D()); src.add_projected_obstruction(PackedVector3Array([c + Vector3(-s.x, 0, -s.z) * 0.5, c + Vector3(s.x, 0, -s.z) * 0.5, c + Vector3(s.x, 0, s.z) * 0.5, c + Vector3(-s.x, 0, s.z) * 0.5]), c.y - s.y * 0.5, s.y, false)
func path(a: Vector3, b: Vector3) -> PackedVector3Array:
	if not covers(a, 1.0) or not covers(b, 1.0): return PackedVector3Array([a, b])
	var p := NavigationServer3D.map_get_path(map, a, b, true); return p if p.size() > 1 else PackedVector3Array([a, b])
func snap(p: Vector3) -> Vector3: return NavigationServer3D.map_get_closest_point(map, p) if covers(p, 0.5) else p
