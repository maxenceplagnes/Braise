class_name RTEffect extends CompositorEffect
var sc: RTScene; var role := 0; var main: RTEffect
var rd: RenderingDevice; var sh := {}; var pipe := {}; var ready_ok := false; var dead := false
var ubo: RID; var qbuf: RID; var tbuf: RID; var ibuf: RID; var tlas: RID; var rng := 0; var keep: Array = []; var arr: Array[RDAccelerationStructureInstance] = []; var pool: Array[RDAccelerationStructureInstance] = []
var tx := {}; var size := Vector2i(); var scale := 0; var frame := 0; var prev_vp: Projection; var prev_cam := Vector3(); var cur_inv: Projection
var s_lin: RID; var s_rep: RID; var s_near: RID; var gi2d := Texture2DRD.new(); var re2d := Texture2DRD.new(); var data_in: Array = []; var mtx := Mutex.new(); var bn: Texture2D; var noise: Texture2D; var vol: Texture3D
func push(i: Array, o: Array, sd: Vector3, scol: Vector3, par: Vector4, night: float, wet: float, off: Vector2) -> void:
	mtx.lock(); data_in = [i, o, sd, scol, par, night, wet, off]; mtx.unlock()
func _err(t: String) -> void: push_error("RT : " + t); dead = true; sc.fail = t; sc.ok = false; sc.call_deferred("activate", false)
func _comp(name: String, rq := false) -> bool:
	var inc := func(f: String) -> String: var t := FileAccess.get_file_as_string("res://src/render/" + f); return t if t != "" else (load("res://src/render/" + f) as ShaderInclude).code
	var body := FileAccess.get_file_as_string(RTScene.D + name + ".txt").replace("//#SKY", inc.call("sky_common.gdshaderinc")).replace("//#CLOUDS", inc.call("clouds_common.gdshaderinc")).replace("//#FACADE", inc.call("facade_common.gdshaderinc"))
	var s := RDShaderSource.new(); s.language = RenderingDevice.SHADER_LANGUAGE_GLSL; s.source_compute = "#version 460\n" + ("#extension GL_EXT_ray_query : require\n" if rq else "") + FileAccess.get_file_as_string(RTScene.D + "lib.txt") + body
	var sp := rd.shader_compile_spirv_from_source(s); if sp.compile_error_compute != "": _err(name + " : " + sp.compile_error_compute); return false
	sh[name] = rd.shader_create_from_spirv(sp, name); pipe[name] = rd.compute_pipeline_create(sh[name]); return sh[name].is_valid() and pipe[name].is_valid()
func _init_rd() -> void:
	rd = RenderingServer.get_rendering_device(); bn = load("res://assets/tex/bn.png"); noise = load("res://assets/tex/noise.png"); vol = load("res://assets/baked/vol.res")
	for n in ["trace", "skylut", "temporal", "atrous", "upsample", "copy"]: if not _comp(n, n == "trace"): if not dead: _err("pipeline " + n)
	if dead: return
	var B := RenderingDevice.BUFFER_CREATION_DEVICE_ADDRESS_BIT | RenderingDevice.BUFFER_CREATION_ACCELERATION_STRUCTURE_BUILD_INPUT_READ_ONLY_BIT
	# plage SBT factice : exigée par l'API même pour les ray queries
	var rs := RDShaderSource.new(); rs.language = RenderingDevice.SHADER_LANGUAGE_GLSL; var hd := "#version 460\n#extension GL_EXT_ray_tracing : require\n"; rs.source_raygen = hd + "layout(location=0) rayPayloadEXT vec4 p; void main(){ p=vec4(0); }"; rs.source_miss = hd + "layout(location=0) rayPayloadInEXT vec4 p; void main(){ p=vec4(0); }"; rs.source_closest_hit = hd + "layout(location=0) rayPayloadInEXT vec4 p; void main(){ p=vec4(1); }"
	var ps := RDPipelineShader.new(); ps.shader = rd.shader_create_from_spirv(rd.shader_compile_spirv_from_source(rs)); var hg := RDHitGroup.new(); hg.closest_hit_shader = ps; var rp := rd.raytracing_pipeline_create([ps], [ps], [hg], 1); var sbt := rd.hit_sbt_create(rp, 16); rng = rd.hit_sbt_range_alloc(sbt, 1); rd.hit_sbt_range_update(sbt, rng, 0, PackedInt32Array([0])); keep.append_array([ps, hg, rp, sbt])
	var pos := FileAccess.get_file_as_bytes(World.W + "rt_pos.bin"); var nq := pos.size() / 48; var idx := PackedInt32Array(); idx.resize(nq * 6); for i in nq: var b := i * 4; idx[i * 6] = b; idx[i * 6 + 1] = b + 1; idx[i * 6 + 2] = b + 2; idx[i * 6 + 3] = b; idx[i * 6 + 4] = b + 2; idx[i * 6 + 5] = b + 3
	var city := _blas(pos, nq * 4, idx, B); var tri := PackedVector4Array(); var base := 0
	for g in sc.order:
		var e: Array = sc.geo[g]; var v: PackedVector3Array = e[0]; var m: PackedInt32Array = e[1]; var id2 := PackedInt32Array(); id2.resize(v.size()); for i in v.size(): id2[i] = i
		e[2] = base; e[3] = _blas(v.to_byte_array(), v.size(), id2, B); base += m.size(); var o := tri.size(); tri.resize(o + v.size()); for i in v.size(): tri[o + i] = Vector4(v[i].x, v[i].y, v[i].z, m[i / 3] if i % 3 == 0 else 0)
	tbuf = rd.storage_buffer_create(tri.size() * 16, tri.to_byte_array()); var qb := FileAccess.get_file_as_bytes(World.W + "rt_quads.bin"); qbuf = rd.storage_buffer_create(qb.size(), qb); ibuf = rd.storage_buffer_create(RTScene.MAXI * 32); ubo = rd.uniform_buffer_create(64 * 3 + 16 * 11 + 64 * 48)
	tlas = rd.tlas_create(RTScene.MAXI, RenderingDevice.ACCELERATION_STRUCTURE_PREFER_FAST_BUILD_BIT); pool.resize(RTScene.MAXI); for i in RTScene.MAXI: var n := RDAccelerationStructureInstance.new(); n.id = i; n.hit_sbt_range = rng; n.flags = RenderingDevice.ACCELERATION_STRUCTURE_INSTANCE_TRIANGLE_FACING_CULL_DISABLE_BIT; pool[i] = n
	pool[0].blas = city; pool[0].mask = 1; pool[1].blas = sc.geo["land"][3]; pool[1].mask = 1
	var a := RDSamplerState.new(); a.min_filter = RenderingDevice.SAMPLER_FILTER_LINEAR; a.mag_filter = RenderingDevice.SAMPLER_FILTER_LINEAR; a.mip_filter = RenderingDevice.SAMPLER_FILTER_LINEAR; s_lin = rd.sampler_create(a); a.repeat_u = RenderingDevice.SAMPLER_REPEAT_MODE_REPEAT; a.repeat_v = RenderingDevice.SAMPLER_REPEAT_MODE_REPEAT; a.repeat_w = RenderingDevice.SAMPLER_REPEAT_MODE_REPEAT; s_rep = rd.sampler_create(a); s_near = rd.sampler_create(RDSamplerState.new()); tx.lut = _tex(Vector2i(256, 128)); ready_ok = true
func _blas(v: PackedByteArray, nv: int, idx: PackedInt32Array, B: int) -> RID:
	var vb := rd.vertex_buffer_create(v.size(), v, B); var ib := rd.index_buffer_create(idx.size(), RenderingDevice.INDEX_BUFFER_FORMAT_UINT32, idx.to_byte_array(), false, B); var g := RDAccelerationStructureGeometry.new(); g.vertex_buffer = vb; g.vertex_count = nv; g.vertex_stride = 12; g.vertex_format = RenderingDevice.DATA_FORMAT_R32G32B32_SFLOAT; g.index_buffer = ib; g.index_count = idx.size(); g.flags = RenderingDevice.ACCELERATION_STRUCTURE_GEOMETRY_OPAQUE_BIT
	var b := rd.blas_create([g], RenderingDevice.ACCELERATION_STRUCTURE_PREFER_FAST_TRACE_BIT); rd.blas_build(b); keep.append_array([vb, ib, b]); return b
func _tex(s: Vector2i, f := RenderingDevice.DATA_FORMAT_R16G16B16A16_SFLOAT) -> RID:
	var t := RDTextureFormat.new(); t.format = f; t.width = maxi(s.x, 1); t.height = maxi(s.y, 1); t.usage_bits = RenderingDevice.TEXTURE_USAGE_STORAGE_BIT | RenderingDevice.TEXTURE_USAGE_SAMPLING_BIT | RenderingDevice.TEXTURE_USAGE_CAN_COPY_TO_BIT; var r := rd.texture_create(t, RDTextureView.new()); rd.texture_clear(r, Color(0, 0, 0, 0), 0, 1, 0, 1); return r
func _alloc(s: Vector2i) -> void:
	for k in tx: if k != "lut" and tx[k].is_valid(): rd.free_rid(tx[k])
	var lut: RID = tx.lut; tx = {lut = lut}; size = s; scale = sc.q_scale; var h := s / scale
	for k in ["cd", "cs", "gn0", "gn1", "hd0", "hd1", "hs0", "hs1", "mo0", "mo1", "a0", "a1", "b0", "b1"]: tx[k] = _tex(h)
	for k in ["gz0", "gz1"]: tx[k] = _tex(h, RenderingDevice.DATA_FORMAT_R32G32_SFLOAT)
	tx.gi = _tex(s); tx.re = _tex(s); tx.pc = _tex(s / 2); tx.pz = _tex(s / 2, RenderingDevice.DATA_FORMAT_R32_SFLOAT); gi2d.texture_rd_rid = tx.gi; re2d.texture_rd_rid = tx.re; RenderingServer.global_shader_parameter_set("g_rt_gi", gi2d); RenderingServer.global_shader_parameter_set("g_rt_refl", re2d); RenderingServer.global_shader_parameter_set("g_rt_on", 1.0); frame = 0
func _u(b: int, t: RID, s := RID()) -> RDUniform:
	var u := RDUniform.new(); u.binding = b
	if s.is_valid(): u.uniform_type = RenderingDevice.UNIFORM_TYPE_SAMPLER_WITH_TEXTURE; u.add_id(s); u.add_id(t)
	else: u.uniform_type = RenderingDevice.UNIFORM_TYPE_IMAGE; u.add_id(t)
	return u
func _b(b: int, r: RID, t: int) -> RDUniform: var u := RDUniform.new(); u.binding = b; u.uniform_type = t; u.add_id(r); return u
func _run(name: String, us: Array[RDUniform], s: Vector2i, pc := PackedByteArray()) -> void:
	us.push_front(_b(0, ubo, RenderingDevice.UNIFORM_TYPE_UNIFORM_BUFFER)); var set := UniformSetCacheRD.get_cache(sh[name], 0, us); var cl := rd.compute_list_begin(); rd.compute_list_bind_compute_pipeline(cl, pipe[name]); rd.compute_list_bind_uniform_set(cl, set, 0)
	if pc.size() > 0: rd.compute_list_set_push_constant(cl, pc, pc.size())
	rd.compute_list_dispatch(cl, (s.x + 7) / 8, (s.y + 7) / 8, 1); rd.compute_list_end()
static func _pm(o: PackedFloat32Array, m: Projection) -> void: for c in 4: var v: Vector4 = m[c]; o.append_array([v.x, v.y, v.z, v.w])
static func _pt(o: PackedFloat32Array, t: Transform3D, w := 1.0) -> void:
	o.append_array([t.basis.x.x, t.basis.x.y, t.basis.x.z, 0, t.basis.y.x, t.basis.y.y, t.basis.y.z, 0, t.basis.z.x, t.basis.z.y, t.basis.z.z, 0, t.origin.x, t.origin.y, t.origin.z, w])
func _render_callback(_t: int, data: RenderData) -> void:
	if role == 1: if main.ready_ok and not main.dead and main.frame > 0: main._copy(data); return
	if role == 1 or dead: return
	if not ready_ok: _init_rd(); if not ready_ok: return
	var buf: RenderSceneBuffersRD = data.get_render_scene_buffers(); var sd := data.get_render_scene_data(); var s := buf.get_internal_size(); if s.x < 16 or s.y < 16: return
	mtx.lock(); var din := data_in; mtx.unlock(); if din.is_empty(): return
	if s != size or scale != sc.q_scale: _alloc(s)
	var ct := sd.get_cam_transform(); var vp := sd.get_view_projection(0) * Projection(ct.affine_inverse()); var inv := vp.inverse(); cur_inv = inv; if frame == 0: prev_vp = vp; prev_cam = ct.origin
	# instances mobiles
	arr.clear(); arr.append(pool[0]); arr.append(pool[1]); var ib := PackedFloat32Array(); ib.append_array([1, 1, 1, 0, 0, 0, 0, 0, 1, 1, 1, 0, sc.geo["land"][2], 0, 0, 0])
	for e in din[0]:
		if arr.size() >= RTScene.MAXI: break
		var g: Array = sc.geo[e[0]]; var n := pool[arr.size()]; n.blas = g[3]; n.transform = e[1]; n.mask = e[5]; arr.append(n); var c: Color = e[2]; ib.append_array([c.r, c.g, c.b, 0, g[2], e[3], e[4], 0])
	rd.tlas_build(tlas, arr); var ibb := ib.to_byte_array(); rd.buffer_update(ibuf, 0, ibb.size(), ibb)
	var o := PackedFloat32Array(); _pm(o, inv); _pm(o, prev_vp); _pt(o, Transform3D(ct.basis, Vector3.ZERO)); var sdv: Vector3 = din[2]; var scv: Vector3 = din[3]; var pr: Vector4 = din[4]; var off: Vector2 = din[7]; var glow := 0.010 * float(din[5])
	o.append_array([ct.origin.x, ct.origin.y, ct.origin.z, 0, prev_cam.x, prev_cam.y, prev_cam.z, 0, sdv.x, sdv.y, sdv.z, 0.006, scv.x, scv.y, scv.z, 0, pr.x, pr.y, pr.z, pr.w, -0.457, 0.63, -0.63, 0, off.x, off.y, 0, 0, din[5], din[6], 0, 0])
	var ob: Array = din[1]; var iv := PackedInt32Array([s.x, s.y, scale, frame]).to_byte_array(); var o2 := PackedFloat32Array([lerpf(6.0, 2.5, din[5]), sc.q_hist, 260.0, ob.size(), 1.0 if sc.q_reuse and frame > 1 else 0.0, glow, glow * 0.8, glow * 0.7])
	for k in 24: _pt(o2, ob[k][0] if k < ob.size() else Transform3D())
	for k in 24: _pt(o2, ob[k][1] if k < ob.size() else Transform3D(), ob[k][2] if k < ob.size() else 1.0)
	var all := o.to_byte_array(); all.append_array(iv); all.append_array(o2.to_byte_array()); rd.buffer_update(ubo, 0, all.size(), all)
	var c0 := frame & 1; var c1 := 1 - c0; var h := s / scale; var depth := buf.get_depth_layer(0); var nr := buf.get_texture("forward_clustered", "normal_roughness"); var lm: RID = RenderingServer.texture_get_rd_texture((sc.world.get_meta("lm") as Texture2D).get_rid()); var nz := RenderingServer.texture_get_rd_texture(noise.get_rid()); var bnr := RenderingServer.texture_get_rd_texture(bn.get_rid())
	rd.draw_command_begin_label("Ray tracing", Color.ORANGE)
	if frame % 4 == 0: _run("skylut", [_u(1, tx.lut), _u(2, RenderingServer.texture_get_rd_texture(vol.get_rid()), s_rep), _u(3, nz, s_rep)], Vector2i(256, 128))
	_run("trace", [_b(1, tlas, RenderingDevice.UNIFORM_TYPE_ACCELERATION_STRUCTURE), _b(2, qbuf, RenderingDevice.UNIFORM_TYPE_STORAGE_BUFFER), _b(3, tbuf, RenderingDevice.UNIFORM_TYPE_STORAGE_BUFFER), _b(4, ibuf, RenderingDevice.UNIFORM_TYPE_STORAGE_BUFFER), _u(5, depth, s_near), _u(6, nr, s_near), _u(7, tx.lut, s_lin), _u(8, lm, s_lin), _u(9, nz, s_rep), _u(10, bnr, s_near), _u(11, tx.pc, s_lin), _u(12, tx.pz, s_near), _u(13, tx.cd), _u(14, tx.cs), _u(15, tx["gn%d" % c0]), _u(16, tx["gz%d" % c0])], h)
	var gn: RID = tx["gn%d" % c0]; var gz: RID = tx["gz%d" % c0]
	_run("temporal", [_u(1, tx.cd, s_near), _u(2, tx.cs, s_near), _u(3, gn, s_near), _u(4, gz, s_near), _u(5, tx["gn%d" % c1], s_near), _u(6, tx["gz%d" % c1], s_near), _u(7, tx["hd%d" % c1], s_near), _u(8, tx["hs%d" % c1], s_lin), _u(9, depth, s_near), _u(10, tx.a0), _u(11, tx.b0), _u(12, tx["mo%d" % c0]), _u(13, tx["mo%d" % c1], s_near)], h)
	var ina: RID = tx.a0; var inb: RID = tx.b0
	for k in sc.q_atrous:
		var oa: RID = tx["hd%d" % c0] if k == 0 else (tx.a1 if k % 2 == 1 else tx.a0); var obb_: RID = tx["hs%d" % c0] if k == 0 else (tx.b1 if k % 2 == 1 else tx.b0)
		_run("atrous", [_u(1, ina, s_near), _u(2, inb, s_near), _u(3, gn, s_near), _u(4, gz, s_near), _u(5, tx["mo%d" % c0], s_near), _u(6, oa), _u(7, obb_)], h, PackedInt32Array([1 << k, 1 if k < 3 else 0, 0, 0]).to_byte_array()); ina = oa; inb = obb_
	_run("upsample", [_u(1, ina, s_near), _u(2, inb, s_near), _u(3, gn, s_near), _u(4, gz, s_near), _u(5, depth, s_near), _u(6, nr, s_near), _u(7, tx.gi), _u(8, tx.re)], s)
	rd.draw_command_end_label(); prev_vp = vp; prev_cam = ct.origin; frame += 1
func _copy(data: RenderData) -> void:
	var buf: RenderSceneBuffersRD = data.get_render_scene_buffers(); if buf.get_internal_size() != size: return
	_run("copy", [_u(1, buf.get_color_layer(0), s_lin), _u(2, buf.get_depth_layer(0), s_near), _u(3, tx.pc), _u(4, tx.pz)], size / 2)
