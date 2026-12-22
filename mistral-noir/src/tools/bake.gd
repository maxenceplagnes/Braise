extends SceneTree
# godot --headless --path . -s src/tools/bake.gd -- [meshes] [terrain] [arrays] [anims]
const B := "res://assets/baked/"
func _init() -> void:
	var a := OS.get_cmdline_user_args()
	DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path(B))
	if a.has("meshes"): meshes()
	if a.has("cars"): cars()
	if a.has("terrain"): terrain()
	if a.has("arrays"): arrays()
	if a.has("anims"): anims()
	quit()
static func read_meshes(path: String, lods := true) -> Dictionary:
	var tab: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(path + ".json")); var blob := FileAccess.get_file_as_bytes(path + ".bin"); var out := {}
	for name in tab:
		var im := ImporterMesh.new(); var ok := false
		for s in tab[name]:
			var off := int(s[1]); var nv := int(s[2]); var ni := int(s[3]); var f := blob.slice(off, off + nv * 56).to_float32_array(); var idx := blob.slice(off + nv * 56, off + nv * 56 + ni * 4).to_int32_array()
			var p := PackedVector3Array(); var n := PackedVector3Array(); var u := PackedVector2Array(); var u2 := PackedVector2Array(); var c := PackedColorArray(); p.resize(nv); n.resize(nv); u.resize(nv); u2.resize(nv); c.resize(nv)
			for i in nv:
				var o := i * 14; p[i] = Vector3(f[o], f[o + 1], f[o + 2]); n[i] = Vector3(f[o + 3], f[o + 4], f[o + 5]); u[i] = Vector2(f[o + 6], f[o + 7]); u2[i] = Vector2(f[o + 8], f[o + 9]); c[i] = Color(f[o + 10], f[o + 11], f[o + 12], f[o + 13])
			var arr := []; arr.resize(Mesh.ARRAY_MAX); arr[Mesh.ARRAY_VERTEX] = p; arr[Mesh.ARRAY_NORMAL] = n; arr[Mesh.ARRAY_TEX_UV] = u; arr[Mesh.ARRAY_TEX_UV2] = u2; arr[Mesh.ARRAY_COLOR] = c; arr[Mesh.ARRAY_INDEX] = idx
			var m := StandardMaterial3D.new(); m.resource_name = s[0]; im.add_surface(Mesh.PRIMITIVE_TRIANGLES, arr, [], {}, m, s[0]); ok = true
		if ok and lods: im.generate_lods(25.0, 60.0, [])
		out[name] = im.get_mesh()
	return out
func meshes() -> void:
	var d := read_meshes("res://tools/out/props/props"); var lib := {}
	for k in d: lib[k] = d[k]
	var ar := read_meshes("res://tools/out/props/armes"); for k in ar: lib[k] = ar[k]
	var r := MeshLib.new(); r.meshes = lib; print("props ", lib.size(), " ", ResourceSaver.save(r, B + "props.res", ResourceSaver.FLAG_COMPRESS))
func cars() -> void:
	var d := read_meshes("res://tools/out/cars/cars"); var r := MeshLib.new(); r.meshes = d; print("cars ", d.size(), " ", ResourceSaver.save(r, B + "cars.res", ResourceSaver.FLAG_COMPRESS))
func terrain() -> void:
	var j: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://assets/world/city.json")); var t: Array = j.terrain; var N := int(t[0]); var H := FileAccess.get_file_as_bytes("res://assets/world/terrain.bin").to_float32_array(); var st: float = t[3] / N; var C := 64; var lib := {}
	for cz in range(0, N - 1, C):
		for cx in range(0, N - 1, C):
			var p := PackedVector3Array(); var nn := PackedVector3Array(); var idx := PackedInt32Array(); var w := mini(C, N - 1 - cx) + 1; var h := mini(C, N - 1 - cz) + 1; var mx := -99.0; var vis := false
			for z in h: for x in w:
				var gx := cx + x; var gz := cz + z; var y := H[gz * N + gx]; var X: float = t[1] + (gx + 0.5) * st; var Z: float = t[2] + (gz + 0.5) * st; p.append(Vector3(X, y, Z)); mx = maxf(mx, y); if y > -6.0 and not (X > -640 and X < 520 and Z > -610 and Z < 255): vis = true
				var hx := H[gz * N + mini(gx + 1, N - 1)] - H[gz * N + maxi(gx - 1, 0)]; var hz := H[mini(gz + 1, N - 1) * N + gx] - H[maxi(gz - 1, 0) * N + gx]; nn.append(Vector3(-hx, 2.0 * st, -hz).normalized())
			if not vis: continue
			for z in h - 1: for x in w - 1:
				var a := z * w + x; idx.append_array([a, a + 1, a + w, a + 1, a + w + 1, a + w])
			var arr := []; arr.resize(Mesh.ARRAY_MAX); arr[Mesh.ARRAY_VERTEX] = p; arr[Mesh.ARRAY_NORMAL] = nn; arr[Mesh.ARRAY_INDEX] = idx; var im := ImporterMesh.new(); im.add_surface(Mesh.PRIMITIVE_TRIANGLES, arr); im.generate_lods(30.0, 60.0, []); lib["%d_%d" % [cx, cz]] = im.get_mesh()
	var r := MeshLib.new(); r.meshes = lib; print("terrain ", lib.size(), " ", ResourceSaver.save(r, B + "terrain.res", ResourceSaver.FLAG_COMPRESS))
func arrays() -> void:
	var names := ["asphalt", "paving", "plaster", "limestone", "concrete", "cobble", "rooftile", "rock", "scrub", "sand", "paintmetal", "bark"]
	for suf in ["a", "n"]:
		var L: Array[Image] = []
		for i in names.size():
			var im := Image.load_from_file(ProjectSettings.globalize_path("res://tools/out/tex/m%02d_%s_%s.png" % [i, names[i], suf])); im.convert(Image.FORMAT_RGBA8)
			if suf == "n": im.resize(1024, 1024, Image.INTERPOLATE_LANCZOS) # 2 mm par pixel suffisent au relief, la couleur garde 1 mm
			im.generate_mipmaps(suf == "n"); im.compress(Image.COMPRESS_BPTC, Image.COMPRESS_SOURCE_GENERIC if suf == "n" else Image.COMPRESS_SOURCE_SRGB); L.append(im)
		var ta := Texture2DArray.new(); print("array ", ta.create_from_images(L), " fmt ", L[0].get_format()); print(ResourceSaver.save(ta, B + "mat_%s.res" % suf, ResourceSaver.FLAG_COMPRESS))
	var n3 := FileAccess.get_file_as_bytes("res://tools/out/tex/vol64.bin"); var S := 64; var V: Array[Image] = []
	for z in S: V.append(Image.create_from_data(S, S, false, Image.FORMAT_RG8, n3.slice(z * S * S * 2, (z + 1) * S * S * 2)))
	var t3 := ImageTexture3D.new(); t3.create(Image.FORMAT_RG8, S, S, S, false, V); print("vol ", ResourceSaver.save(t3, B + "vol.res", ResourceSaver.FLAG_COMPRESS))
func anims() -> void:
	var tab: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://tools/out/anims.json")); var blob := FileAccess.get_file_as_bytes("res://tools/out/anims.bin"); var lib := AnimationLibrary.new(); var meta := {}
	for k in tab.clips:
		var c: Dictionary = tab.clips[k]; var n := int(c.n); var bones: Array = tab.bones; var q := blob.slice(int(c.q), int(c.q) + n * bones.size() * 8); var p := blob.slice(int(c.p), int(c.p) + n * 12).to_float32_array(); var an := Animation.new(); an.length = (n - 1) / float(c.fps); an.loop_mode = Animation.LOOP_LINEAR if c.loop else Animation.LOOP_NONE; an.step = 1.0 / c.fps
		var tp := an.add_track(Animation.TYPE_POSITION_3D); an.track_set_path(tp, NodePath("%Skeleton:" + String(bones[0])))
		for i in n: an.position_track_insert_key(tp, i / float(c.fps), Vector3(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]))
		for b in bones.size():
			var tr := an.add_track(Animation.TYPE_ROTATION_3D); an.track_set_path(tr, NodePath("%Skeleton:" + String(bones[b])))
			for i in n:
				var o := (i * bones.size() + b) * 8; an.rotation_track_insert_key(tr, i / float(c.fps), Quaternion(q.decode_half(o), q.decode_half(o + 2), q.decode_half(o + 4), q.decode_half(o + 6)).normalized())
		an.optimize(0.004, 0.002, 4); an.compress(8192, 120, 4.0); lib.add_animation(k, an); meta[k] = [c.speed, an.length]
	print("anims ", lib.get_animation_list().size(), " ", ResourceSaver.save(lib, B + "anims.res", ResourceSaver.FLAG_COMPRESS)); FileAccess.open(B + "anims_meta.json", FileAccess.WRITE).store_string(JSON.stringify(meta))
