class_name Car extends RigidBody3D
## Voiture : suspension par rayons, pneus à cercle d'adhérence, boîte, dégâts. Avant = -Z.
signal crashed(f: float); signal exploded
const SPEC := { # masse, puissance (kW), vmax m/s, adhérence, transmission arrière 0-1, raideur, rapport de direction
	heros = [1380, 430, 92, 1.55, 1.0, 1.25, 0.52], coupe = [1420, 260, 72, 1.32, 1.0, 1.10, 0.54], compacte = [1120, 90, 52, 1.10, 0.0, 1.0, 0.58], berline = [1520, 150, 62, 1.15, 0.4, 1.0, 0.55], suv = [1850, 170, 56, 1.08, 0.5, 1.0, 0.54], fourgon = [2100, 110, 44, 0.98, 1.0, 1.15, 0.52]}
var kind := "compacte"; var vis: CarVisual; var spec: Array; var info: Dictionary; var wpos: Array; var travel := 0.24; var comp := PackedFloat32Array([0, 0, 0, 0]); var spin := PackedFloat32Array([0, 0, 0, 0]); var grounded := 0; var slip := PackedFloat32Array([0, 0, 0, 0]); var contact: Array[Vector3] = [Vector3(), Vector3(), Vector3(), Vector3()]
var throttle := 0.0; var brake := 0.0; var steer := 0.0; var hand := false; var steer_now := 0.0; var gear := 1; var rpm := 900.0; var engine_on := true; var health := 100.0; var burning := 0.0; var wreck := false; var speed := 0.0; var fwd_speed := 0.0; var flipped := 0.0
var driver: Node = null; var ai = null; var police := false; var rail := false; var head_on := false; var siren := false; var locked := false; var blink := 0; var livery := 0; var name_fr := ""; var last_hit := 0.0; var boost := 0.0; var god := false; var grip_mul := 1.0; var persistent := false; var owner_tag := ""
var _pv := Vector3(); var _xf := Transform3D(); var _excl: Array[RID] = []; var _q := PhysicsRayQueryParameters3D.new(); var rt_mask := 4; static var _n := 0
const NAMES := {heros = "Vesper GT", coupe = "Aurès Coupé", compacte = "Cigale", berline = "Montclar", suv = "Estaque 4", fourgon = "Portefaix"}
func setup(k: String, col := -1, liv := 0) -> Car:
	kind = k; livery = liv; police = liv == 1; spec = SPEC[k]; CarLib.load_all(); info = CarLib.info[k]; wpos = CarLib.wheel_pos(k); var c: int = col if col >= 0 else [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13][randi() % 14]
	if liv == 1: c = 0
	vis = CarVisual.new(); add_child(vis); vis.setup(k, CarLib.COLORS[c], CarLib.METAL[c], liv); name_fr = NAMES[k]
	if liv == 1: name_fr = "Police nationale"
	if liv == 2: name_fr = "Taxi"
	mass = spec[0]; collision_layer = 2; collision_mask = 1 | 2; can_sleep = true; contact_monitor = true; max_contacts_reported = 4; continuous_cd = true; linear_damp_mode = DAMP_MODE_REPLACE; angular_damp_mode = DAMP_MODE_REPLACE; linear_damp = 0.0; angular_damp = 0.6; center_of_mass_mode = CENTER_OF_MASS_MODE_CUSTOM; var zc: float = (wpos[0].z + wpos[2].z) * 0.5; center_of_mass = Vector3(0, 0.38 if k != "fourgon" else 0.5, zc)
	var pm := PhysicsMaterial.new(); pm.friction = 0.25; pm.bounce = 0.05; physics_material_override = pm
	inertia = Vector3(mass * (info.L * info.L + 1.2) / 12.0, mass * (info.L * info.L + 3.2) / 12.0, mass * 0.42)
	var zoff := 0.0 if k != "heros" else -0.24; var cs := CollisionShape3D.new(); var bx := ConvexPolygonShape3D.new(); var W: float = info.W; var L: float = info.L * 0.5; var y0: float = info.gc + 0.12; var ym: float = info.H * 0.62; var pts := PackedVector3Array(); for sx in [-1, 1]: for z in [-1, 1]: pts.append(Vector3(sx * W * 0.86, y0 + 0.12, z * L + zoff)); pts.append(Vector3(sx * W * 0.86, ym - 0.08, z * L * 0.99 + zoff)); pts.append(Vector3(sx * W, ym * 0.72, z * (L - 0.35) + zoff)); pts.append(Vector3(sx * W * 0.9, y0, z * (L - 0.35) + zoff))
	bx.points = pts; cs.shape = bx; add_child(cs); var c2 := CollisionShape3D.new(); var b2 := BoxShape3D.new(); b2.size = Vector3(W * 1.35, info.H - ym + 0.06, info.L * (0.42 if k != "fourgon" else 0.72)); c2.shape = b2; c2.position = Vector3(0, (info.H + ym) * 0.5 - 0.03, 0.25 if k != "fourgon" else 0.55); add_child(c2)
	_excl = [get_rid()]; _q.collision_mask = 1 | 2; _q.exclude = _excl; _n += 1; rt_mask = 4 << (_n % 6); return self
func set_rail(on: bool) -> void:
	if rail == on: return
	rail = on; freeze_mode = RigidBody3D.FREEZE_MODE_KINEMATIC; freeze = on
	if not on: linear_velocity = _pv; angular_velocity = Vector3.ZERO; sleeping = false
func perdue() -> bool: return wreck or not engine_on or global_position.y < -3.4 ## détruite ou noyée
func hold_release() -> void: hand = false; brake = 0.0; blink = 0
func forward() -> Vector3: return -global_basis.z
func _physics_process(dt: float) -> void:
	if rail: _wheels_rail(dt); return
	var up := global_basis.y; var fw := -global_basis.z; var rt := global_basis.x; speed = linear_velocity.length(); fwd_speed = linear_velocity.dot(fw); if wreck: throttle = 0; brake = 0.6
	if sleeping and absf(throttle) < 0.05 and driver == null: return
	var smax: float = spec[6] * lerpf(1.0, 0.18, clampf((absf(fwd_speed) - 4.0) / 46.0, 0, 1)); var cs := steer * smax; if absf(fwd_speed) > 8 and driver != null: var sa := atan2(linear_velocity.dot(rt), absf(fwd_speed)); cs += clampf(sa * 0.55, -0.35, 0.35) # contre-braquage assisté
	steer_now = lerpf(steer_now, clampf(cs, -0.62, 0.62), 1.0 - exp(-dt * (9.0 if absf(steer) > 0.05 else 13.0)))
	var sp := get_world_3d().direct_space_state; var F0: float = mass * 9.81 / 4.0; var grip: float = spec[3] * grip_mul * (1.0 - 0.26 * G.sky.wet if G.sky else 1.0); var k: float = F0 / 0.085 * spec[5]; var c: float = 2.0 * sqrt(k * mass / 4.0) * 0.42; grounded = 0; var P: float = spec[1] * 1000.0 * (1.0 + boost * 0.7); var com := global_transform * center_of_mass
	var want := 0.0; var brk := 0.0; if throttle > 0.02: want = throttle if fwd_speed > -1.0 else 0.0; brk = 1.0 if fwd_speed < -1.0 else 0.0
	if brake > 0.02:
		if fwd_speed > 1.2: brk = brake
		elif throttle < 0.1: want = -brake * 0.55
	if not engine_on or burning > 0.0 and health <= 0: want = 0.0
	var drive := 0.0; if want != 0.0: drive = minf(P * absf(want) / maxf(absf(fwd_speed), 9.0), mass * (8.6 if kind == "heros" else 6.0) * absf(want)) * signf(want); if absf(fwd_speed) > spec[2] * (1.0 + boost * 0.15) or (want < 0 and fwd_speed < -11): drive = 0.0
	for i in 4:
		var hub: Vector3 = wpos[i]; var top := global_transform * (hub + Vector3(0, travel * 0.55, 0)); var R: float = info.wr; _q.from = top; _q.to = top - up * (travel + R); var h := sp.intersect_ray(_q)
		if h.is_empty(): comp[i] = move_toward(comp[i], 0.0, dt * 1.5); slip[i] = 0.0; vis.wheels[i].position.y = hub.y + travel * 0.55 - travel + comp[i]; spin[i] += fwd_speed / R * dt; _wheel(i); continue
		grounded += 1; var d: float = top.distance_to(h.position); var x := clampf(travel + R - d, 0.0, travel); var vx := (x - comp[i]) / dt; comp[i] = x; var n: Vector3 = h.normal; var Fz := clampf(k * maxf(0.0, x - 0.045) + c * clampf(vx, -3.0, 3.0), 0.0, F0 * 4.2); var anti := (comp[i] - comp[i ^ 1]) * k * 0.35; Fz = maxf(0.0, Fz + anti); var cp: Vector3 = h.position; contact[i] = cp; var rel := cp - global_position; var vel := linear_velocity + angular_velocity.cross(cp - com); var ob = h.collider; if ob is RigidBody3D: vel -= ob.linear_velocity
		var wf := fw.rotated(up, -steer_now if i < 2 else 0.0).slide(n).normalized(); var wr := wf.cross(n).normalized(); var vl := vel.dot(wr); var vf := vel.dot(wf); var mu := grip * (1.0 + 0.10 * clampf(1.0 - absf(vl) / 6.0, 0, 1)); if hand and i >= 2: mu *= 0.55
		if want != 0.0 and i >= 2 and spec[4] > 0.7 and absf(steer) > 0.5 and fwd_speed > 7: mu *= 0.90
		var Fl := -vl * mass / 4.0 / dt * 0.42; var share: float = spec[4] * 0.5 if i >= 2 else (1.0 - spec[4]) * 0.5; if spec[4] == 0.5 or spec[4] == 0.4: share = 0.25
		var Ff := drive * share; if brk > 0: Ff -= signf(vf) * minf(brk * mass * 3.6 * (1.2 if i < 2 else 0.8), absf(vf) * mass / 4.0 / dt)
		if hand and i >= 2: Ff -= signf(vf) * minf(mass * 2.2, absf(vf) * mass / 4.0 / dt * 0.6)
		if want == 0.0 and brk == 0.0: Ff -= clampf(vf, -1, 1) * mass * (0.16 if driver != null else 1.2) + (0.0 if absf(vf) > 0.4 or driver != null else vf * mass / 4.0 / dt * 0.5)
		var Fm := mu * Fz; var tot := sqrt(Fl * Fl + Ff * Ff); var s := 0.0; if tot > Fm and tot > 1.0: s = clampf((tot - Fm) / (F0 * 1.5), 0, 1); Ff *= lerpf(1.0, Fm / tot, 0.75); Fl *= Fm / tot
		slip[i] = maxf(s * clampf(absf(vl) / 3.0 + (0.5 if hand and i >= 2 else 0.0) + (0.55 if brk > 0.8 else 0.0) + (0.6 if want > 0.8 and absf(fwd_speed) < 7 else 0.0), 0, 1), slip[i] - dt * 4.0); var lift := up * (0.30 if absf(vl) > 0.5 else 0.1); apply_force(n * Fz, rel); apply_force(wr * Fl + wf * Ff, rel + lift)
		vis.wheels[i].position.y = hub.y + travel * 0.55 - travel + x; var ws := vf / R; if hand and i >= 2: ws *= 0.1
		elif want > 0.8 and i >= 2 and slip[i] > 0.3: ws += 25.0
		spin[i] += ws * dt; _wheel(i)
	apply_central_force(-linear_velocity * speed * 0.42 - up * speed * speed * (1.2 if kind == "heros" else 0.6))
	if grounded >= 2:
		apply_torque(-up * angular_velocity.dot(up) * mass * (0.55 if not hand else 0.12))
		if hand and absf(steer) > 0.2 and fwd_speed > 6: apply_torque(-up * steer * mass * 1.5)
	elif driver != null: apply_torque((rt * -clampf(throttle - brake, -1, 1) * 0.0 + fw * steer * 1.1 - up * steer * 0.6) * mass)
	if up.y < 0.3 and speed < 2.5: flipped += dt
	else: flipped = 0.0
	if flipped > 2.2 and driver != null and absf(steer) + throttle + brake > 0.3: apply_impulse(Vector3.UP * mass * 3.2, rt * 0.7); flipped = 0.9
	if flipped > 5.0 and driver != null: health = minf(health, 0.0)
	_gears(dt); if health <= 0.0 and not wreck: _burn(dt)
	if global_position.y < -3.2: linear_velocity *= 0.94; angular_velocity *= 0.92; engine_on = false; if global_position.y < -12: health = -1; freeze = true
	_pv = linear_velocity
func _wheel(i: int) -> void: var w: Node3D = vis.wheels[i]; w.basis = Basis(Vector3.UP, -steer_now if i < 2 else 0.0); spin[i] = fmod(spin[i], TAU); (w.get_child(0) as MeshInstance3D).set_instance_shader_parameter("spin", spin[i] if i % 2 == 1 else -spin[i])
func _wheels_rail(dt: float) -> void:
	fwd_speed = _pv.dot(forward()); speed = absf(fwd_speed)
	for i in 4: spin[i] = fmod(spin[i] + fwd_speed / info.wr * dt, TAU); _wheel(i)
func _gears(dt: float) -> void:
	var v := absf(fwd_speed); var top: float = spec[2]; var g := clampi(int(pow(v / top, 0.72) * 6.0) + 1, 1, 6); if g > gear or v < top * pow((gear - 1) / 6.0, 1.0 / 0.72) * 0.86: gear = g
	var lo: float = top * pow((gear - 1) / 6.0, 1.0 / 0.72); var hi: float = top * pow(gear / 6.0, 1.0 / 0.72); var t := clampf((v - lo * 0.75) / (hi - lo * 0.75), 0, 1.05); var target := lerpf(2200.0 if gear > 1 else 950.0, 7600.0, t); if maxf(slip[2], slip[3]) > 0.4 and throttle > 0.7 and gear < 3: target = 7000.0
	if v < 1.5: target = 950.0 + throttle * 3500.0
	rpm = lerpf(rpm, target, 1.0 - exp(-dt * 9.0))
func _burn(dt: float) -> void:
	if burning == 0.0 and G.fx: G.fx.fire(self)
	burning += dt; if burning > 5.0: explode()
func explode() -> void:
	if wreck: return
	wreck = true; engine_on = false; vis.paint = Color(0.02, 0.018, 0.017, 0); vis.misc.y = 1.0; vis.set_lights(0, 0); vis.apply(); for q in 5: vis.hit(Vector3(randf_range(-0.9, 0.9), randf_range(0.4, 1.0), randf_range(-1.9, 1.9)), 0.9)
	apply_impulse(Vector3.UP * mass * 5.5, Vector3(randf_range(-0.6, 0.6), 0, randf_range(-0.8, 0.8))); if G.fx: G.fx.explosion(global_position + Vector3(0, 0.6, 0), self)
	exploded.emit()
func damage(d: float, _from: Node = null, at := Vector3.INF) -> void:
	if god or wreck: return
	health -= d; if at != Vector3.INF: vis.hit(global_transform.affine_inverse() * at, clampf(d / 60.0, 0.1, 0.5))
func _integrate_forces(st: PhysicsDirectBodyState3D) -> void:
	if rail: return
	var j := 0.0; var pt := Vector3(); var ob: Object = null
	for i in st.get_contact_count(): var im := st.get_contact_impulse(i).length(); if im > j: j = im; pt = st.get_contact_local_position(i); ob = st.get_contact_collider_object(i)
	var dv := j / mass; if dv < 1.1 or Time.get_ticks_msec() / 1000.0 - last_hit < 0.12: return
	last_hit = Time.get_ticks_msec() / 1000.0; var f := clampf(dv / 11.0, 0.0, 1.0); _crash.call_deferred(pt, f, ob)
func _crash(pt: Vector3, f: float, ob: Object) -> void:
	vis.hit(global_transform.affine_inverse() * pt, f * 1.2); if not god: health -= f * (13.0 if driver == G.player else 34.0)
	crashed.emit(f); if G.fx: G.fx.crash(pt, f, linear_velocity)
	Snd.at("choc" if f > 0.35 else "tole", pt, linear_to_db(clampf(0.25 + f * 1.2, 0, 1.6)), randf_range(0.85, 1.15)); if ob is Car and ob.ai: ob.ai.bumped(self, f)
	if ai: ai.bumped(ob, f)
func seat(i := 0) -> Transform3D: ## repère local d'assise (bassin)
	if i > 1 and kind != "heros": var f := seat(i - 2); return Transform3D(Basis(), f.origin * Vector3(0.95, 1.02, 1) + Vector3(0, 0, 0.84))
	match kind:
		"heros": return Transform3D(Basis(), [Vector3(0, 0.30, -0.28), Vector3(0.52, 0.34, 0.42), Vector3(-0.52, 0.34, 0.42)][i])
		"fourgon": return Transform3D(Basis(), Vector3(-0.42 if i == 0 else 0.42, 0.92, -0.95))
		"suv": return Transform3D(Basis(), Vector3(-0.40 if i == 0 else 0.40, 0.66, -0.12))
	return Transform3D(Basis(), Vector3(-0.38 if i == 0 else 0.38, 0.46, -0.08))
func door(i := 0) -> Vector3: return global_transform * Vector3((-1.0 if i == 0 else 1.0) * (info.W + 0.55), 0, seat(i).origin.z - 0.25)
func _process(dt: float) -> void:
	var gy := 1.0 if siren and not wreck else 0.0; var nite := G.sky.night > 0.35 or G.sky.rain > 0.3 if G.sky else false; var h := 1.0 if ((head_on or (nite and driver != null)) and not wreck and engine_on) else 0.0
	vis.set_lights(h, 1.0 if brake > 0.1 and driver != null and not wreck else 0.0, 1.0 if blink & 1 else 0.0, 1.0 if blink & 2 else 0.0, gy)
	var cam := get_viewport().get_camera_3d(); if cam and h > 0.5 and vis.spots.is_empty() and cam.global_position.distance_to(global_position) < 70: vis.add_headlights(driver == G.player)
	if vis.steer: vis.steer.rotation.z = steer_now * -3.2 if false else 0.0
var _pb := Transform3D()
func rt_fill(rt: RTScene) -> void:
	var t := vis.global_transform_i(); rt.inst(kind, t, vis.paint, vis.lights.x, vis.lights.x * 0.3 + vis.lights.y, rt_mask); if G.cam and G.cam.cam.global_position.distance_to(t.origin) < 60: var bx := vis.rt_box(); rt.obb(bx, _pb if _pb != Transform3D() and _pb.origin.distance_to(bx.origin) < 6.0 else bx, rt_mask); _pb = bx
func _enter_tree() -> void: if G.rt: G.rt.providers.append(self)
func _exit_tree() -> void: if G.rt: G.rt.providers.erase(self)
