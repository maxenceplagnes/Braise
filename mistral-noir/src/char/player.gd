class_name Player extends CharacterBody3D
## Elias Moreau : à pied, au volant, armé.
signal entered(c: Car); signal left(c: Car); signal killed
var h: Human; var role := "joueur"; var car: Car; var aiming := false; var crouch_k := 0.0; var speed_k := 0.0; var weapon := "poings"; var ammo := {}; var mags := {}; var hp := 100.0; var armor := 0.0; var control := true; var dead := false; var god := false; var busy := false; var crouched := false
var fire_cd := 0.0; var reload_t := 0.0; var regen := 0.0; var air := 0.0; var fall_v := 0.0; var focus := 1.0; var focus_on := false; var punch_n := 0; var last_shot := 0.0; var steer_in := 0.0; var step_d := 0.0; var cs: CollisionShape3D; var bloom := 0.0; var stats_near := 0.0; var wet_t := 0.0; var forced := Vector3.INF; var prompt_car: Car; var allowed_guns := true
func setup() -> Player:
	h = Human.new(); add_child(h); h.setup("elias"); collision_layer = 4; collision_mask = 1 | 2; floor_max_angle = 1.05; floor_snap_length = 0.4; cs = CollisionShape3D.new(); var c := CapsuleShape3D.new(); c.radius = 0.28; c.height = 1.76; cs.shape = c; cs.position.y = 0.89; add_child(cs); add_to_group("personnes"); h.mesh.visibility_range_end = 0; return self
func _enter_tree() -> void: if G.rt and h and not h in G.rt.providers: G.rt.providers.append(h)
func _exit_tree() -> void: if G.rt and h: G.rt.providers.erase(h)
func inventory() -> Dictionary: return {ammo = ammo, mags = mags}
func load_inv(d: Dictionary) -> void: ammo = d.get("ammo", {}); mags = d.get("mags", {}); for k in ammo: ammo[k] = int(ammo[k]); mags[k] = int(mags.get(k, 0))
func add_weapon(w: String, n: int) -> void:
	if not ammo.has(w): ammo[w] = 0; mags[w] = Combat.W[w].mag; n = maxi(0, n - Combat.W[w].mag)
	ammo[w] += n
func owned() -> Array: return ["poings"] + ["pistolet", "smg", "pompe", "fusil"].filter(func(k: String) -> bool: return ammo.has(k))
func equip(w: String) -> void:
	if w == weapon or not (w == "poings" or ammo.has(w)): return
	weapon = w; reload_t = 0; h.give("" if w == "poings" else w); Snd.ui("arme"); if G.hud: G.hud.weapon_flash()
func holster() -> void: equip("poings")
func pos() -> Vector3: return car.global_position if car else global_position
func act_p(a: String) -> bool: return control and not busy and Input.is_action_just_pressed(a)
func act_h(a: String) -> bool: return control and not busy and Input.is_action_pressed(a)
func _physics_process(dt: float) -> void:
	if dead: return
	regen += dt; var cap: float = [100.0, 65.0, 40.0][clampi(int(G.cfg.dif), 0, 2)]; if regen > 5.0 and hp < cap: hp = minf(cap, hp + dt * 6.0)
	fire_cd -= dt; bloom = move_toward(bloom, 0.0, dt * 2.2); if reload_t > 0: reload_t -= dt; if reload_t <= 0: _reloaded()
	_focus(dt)
	if car: _drive(dt)
	else: _foot(dt)
func _focus(dt: float) -> void: ## « sang-froid » : le temps ralentit
	var rd := dt / maxf(Engine.time_scale, 0.05)
	if act_p("ralenti"): focus_on = not focus_on and focus > 0.15; Snd.ui("focus" if focus_on else "focus_fin")
	if focus_on:
		focus -= rd / 6.0; if focus <= 0.0 or not control: focus_on = false
	else: focus = minf(1.0, focus + rd / 45.0)
	if G.game and not G.game.slow_lock: Engine.time_scale = move_toward(Engine.time_scale, 0.35 if focus_on else 1.0, rd * 3.0)
# --- à pied ---
func _foot(dt: float) -> void:
	var cam: CamRig = G.cam; var iv := Input.get_vector("gauche", "droite", "avancer", "reculer") if control and not busy else Vector2.ZERO; var fb := cam.flat(); var wish := fb.x * iv.x + fb.z * iv.y; var auto := false
	if forced != Vector3.INF: var d := forced - global_position; d.y = 0; wish = d.normalized() if d.length() > 0.25 else Vector3.ZERO; auto = true; if d.length() <= 0.25: forced = Vector3.INF
	aiming = act_h("viser") and allowed_guns and weapon != "poings"; if act_p("accroupir"): crouched = not crouched
	var run := act_h("courir") and iv.length() > 0.1 and not aiming; if run: crouched = false
	crouch_k = move_toward(crouch_k, 1.0 if crouched else 0.0, dt * 5.0); h.rig.crouch = crouch_k; var top := 1.9 if aiming else (1.5 if crouched else (6.0 if run else 3.3)); if auto: top = 1.5
	if G.pad and not run and iv.length() < 0.6: top = minf(top, 1.6)
	var v2 := wish.limit_length(1.0) * top; var cur := Vector3(velocity.x, 0, velocity.z); var ctl := 10.0 if is_on_floor() else 1.6; cur = cur.lerp(v2, 1.0 - exp(-dt * ctl)); var sp := cur.length()
	if is_on_floor():
		if fall_v < -9.5: hurt((-fall_v - 9.5) * 13.0, null, Vector3.DOWN, global_position)
		fall_v = 0.0; air = 0.0; velocity.y = -0.6; if act_p("sauter") and not aiming: velocity.y = 4.6 if not _ledge() else 5.6; crouched = false
	else: velocity.y -= 13.5 * dt; fall_v = velocity.y; air += dt
	velocity = Vector3(cur.x, velocity.y, cur.z); move_and_slide(); var real := Vector3(get_real_velocity().x, 0, get_real_velocity().z).length(); speed_k = move_toward(speed_k, clampf((real - 3.5) / 2.5, 0, 1), dt * 3)
	# orientation du corps et visée
	var ad := cam.dir(); var dsh := aiming or (act_h("tirer") and weapon != "poings" and allowed_guns) or Time.get_ticks_msec() - last_shot < 900; h.rig.aim = move_toward(h.rig.aim, 1.0 if dsh and reload_t <= 0.0 else (0.45 if reload_t > 0 else 0.0), dt * 6.0); var f := cur
	if dsh: f = Vector3(ad.x, 0, ad.z); if sp > 0.5: var m := cur.normalized(); f = m if m.dot(f.normalized()) > -0.25 else -m
	if f.length() > 0.2: rotation.y = lerp_angle(rotation.y, atan2(-f.x, -f.z), 1.0 - exp(-dt * (12.0 if dsh else 9.0)))
	h.speed = lerpf(h.speed, minf(sp, real + 0.6) * (1.0 if cur.dot(-global_basis.z) > -0.2 * sp or sp < 0.3 else -1.0), 1.0 - exp(-dt * 14.0)); var l: Vector3 = h.skel.global_basis.inverse() * ad; if dsh: h.rig.aim_yaw = clampf(atan2(l.x, l.z), -1.5, 1.5); h.rig.aim_pitch = asin(clampf(l.y, -1, 1))
	h.rig.look = move_toward(h.rig.look, 0.0 if dsh else 0.55, dt * 2.0); h.rig.look_dir = l; step_d += real * dt
	if step_d > (1.0 if real < 2.5 else 1.55) and is_on_floor(): step_d = 0.0; Snd.at("pas%d" % (1 + randi() % 4), global_position, -14.0 if crouched else (-9.0 if real < 4 else -5.0), randf_range(0.9, 1.1)); if real > 4.0 and G.game: G.game.noise(global_position, 9.0, self)
	if global_position.y < -2.6: _water(dt)
	if control and not busy: _weapons(); _interact()
	for c in G.game.near_cars(global_position): # renversé
		if c.speed > 3.0 and not god: var q: Vector3 = c.global_transform.affine_inverse() * global_position; if absf(q.x) < c.info.W + 0.2 and absf(q.z) < c.info.L * 0.5 + 0.2 and absf(q.y) < 1.4: hurt(c.speed * 3.2, c.driver, c.linear_velocity.normalized(), global_position + Vector3.UP, false); velocity = c.linear_velocity * 0.8 + Vector3.UP * 2.5 + c.global_basis.x * signf(q.x) * 3.0; move_and_slide(); Snd.at("corps", global_position)
func _ledge() -> bool: var f := -global_basis.z; return not Combat.ray(global_position + Vector3.UP * 0.6, global_position + Vector3.UP * 0.6 + f * 1.1, [get_rid()], 1).is_empty() and Combat.ray(global_position + Vector3.UP * 1.7, global_position + Vector3.UP * 1.7 + f * 1.3, [get_rid()], 1).is_empty()
func _water(dt: float) -> void:
	velocity.y = lerpf(velocity.y, (-3.1 - global_position.y) * 3.0, 1.0 - exp(-dt * 6)); fall_v = 0; if wet_t == 0.0: Snd.at("plouf", global_position, 2); if G.fx: G.fx.burst("eau", global_position + Vector3.UP * 0.8)
	wet_t += dt; if wet_t > 2.2 and not busy: busy = true; await G.game.fade(true, 0.5); var p: Vector3 = G.game.dry_spot(global_position); teleport(p); wet_t = 0.0; busy = false; G.game.fade(false, 0.6)
func teleport(p: Vector3, yaw := INF) -> void:
	velocity = Vector3.ZERO; fall_v = 0; if car: car.linear_velocity = Vector3.ZERO; car.angular_velocity = Vector3.ZERO; car.global_transform = Transform3D(Basis(Vector3.UP, yaw if yaw != INF else car.rotation.y), p + Vector3.UP * 0.1); car.reset_physics_interpolation(); global_position = p
	else: global_position = p; if yaw != INF: rotation.y = yaw
	reset_physics_interpolation(); if G.cam: G.cam.pos_s = Vector3(); if yaw != INF: G.cam.yaw = yaw; G.cam.pitch = -0.1; G.cam.idle = 0.0
# --- armes ---
func _weapons() -> void:
	for i in 5: if Input.is_action_just_pressed("arme%d" % (i + 1)): equip(["poings", "pistolet", "smg", "pompe", "fusil"][i])
	if Input.is_action_just_pressed("arme_suiv") or Input.is_action_just_pressed("arme_prec"): var L := owned(); equip(L[(L.find(weapon) + (1 if Input.is_action_just_pressed("arme_suiv") else -1) + L.size()) % L.size()])
	if Input.is_action_just_pressed("frapper") or (weapon == "poings" and Input.is_action_just_pressed("tirer")): _punch(); return
	if weapon == "poings" or not allowed_guns: return
	if Input.is_action_just_pressed("recharger"): reload()
	var w: Dictionary = Combat.W[weapon]; if (Input.is_action_pressed("tirer") if w.auto else Input.is_action_just_pressed("tirer")) and fire_cd <= 0.0 and reload_t <= 0.0: _shoot(w)
func _shoot(w: Dictionary) -> void:
	if mags.get(weapon, 0) <= 0:
		if ammo.get(weapon, 0) > 0: reload()
		else: Snd.ui("vide"); fire_cd = 0.25
		return
	last_shot = Time.get_ticks_msec(); if h.rig.aim < 0.6 and car == null: h.rig.aim = 0.6
	var c: Camera3D = G.cam.cam; var from := c.global_position; var dir := -c.global_basis.z; if G.pad and G.cfg.aim_assist: dir = _assist(from, dir)
	var skip := from.distance_to(global_position + Vector3.UP * 1.5) * 0.85; var a := from + dir * skip; var mz := h.muzzle(); if car: mz = global_position + car.global_basis.y * 0.65 + dir * 0.7
	fire_cd = w.rate; mags[weapon] -= 1; var hit := Combat.fire(weapon, mz, a, dir, self, 1.0, (0.55 if aiming else 1.7) + bloom + (0.6 if crouch_k < 0.5 else 0.0) * (1.0 if velocity.length() > 2 else 0.2)); bloom = minf(1.4, bloom + 0.25); h.rig.recoil = 1.0; G.cam.recoil += w.kick * 0.7; G.cam.pitch += w.kick * 0.35; G.cam.yaw += randf_range(-1, 1) * w.kick * 0.25; G.cam.kick(w.kick * 2.4); if hit and G.hud: G.hud.hitmark(false)
	Input.start_joy_vibration(0, 0.3, 0.5, 0.08); if G.police: G.police.shots(global_position)
	if mags[weapon] == 0 and ammo.get(weapon, 0) > 0: get_tree().create_timer(0.25).timeout.connect(reload)
func _assist(from: Vector3, dir: Vector3) -> Vector3:
	var best := dir; var bd := 0.995; for n in get_tree().get_nodes_in_group("personnes"): if n is Npc and n.role in ["goon", "cop"] and not n.dead: var d: Vector3 = (n.global_position + Vector3.UP * (1.2 - 0.4 * n.crouch_k) - from).normalized(); if d.dot(dir) > bd: bd = d.dot(dir); best = d
	return dir.slerp(best, 0.7)
func reload() -> void: if weapon != "poings" and reload_t <= 0 and mags[weapon] < Combat.W[weapon].mag and ammo[weapon] > 0: reload_t = Combat.W[weapon].reload; Snd.at("recharge", global_position + Vector3.UP, -3)
func _reloaded() -> void: var n := mini(Combat.W[weapon].mag - mags[weapon], ammo[weapon]) if weapon != "poings" else 0; if n > 0: mags[weapon] += n; ammo[weapon] -= n
func _punch() -> void:
	if fire_cd > 0: return
	fire_cd = 0.42; punch_n += 1; h.rig.punch_left = punch_n % 2 == 0; Snd.at("souffle", global_position + Vector3.UP * 1.4, -8); var tgt: Npc = null; var bd := 2.4; for n in get_tree().get_nodes_in_group("personnes"): if n is Npc and not n.dead and n.car == null and n.role != "ally": var d: float = n.global_position.distance_to(global_position); if d < bd and (-G.cam.flat().z).dot((n.global_position - global_position).normalized()) > 0.2: bd = d; tgt = n
	if tgt: var d := tgt.global_position - global_position; rotation.y = atan2(-d.x, -d.z); if bd > 1.2: velocity += d.normalized() * 5.0
	var stealth := tgt != null and not tgt.aware and tgt.role in ["goon", "cop"] and (-tgt.global_basis.z).dot((global_position - tgt.global_position).normalized()) < 0.1; var tw := create_tween(); tw.tween_property(h.rig, "punch", 0.5, 0.11)
	tw.tween_callback(func() -> void:
		if is_instance_valid(tgt) and tgt.global_position.distance_to(global_position) < 1.75: Snd.at("coup", tgt.global_position + Vector3.UP * 1.4, 0, randf_range(0.9, 1.1)); G.cam.kick(0.22); tgt.hurt(500.0 if stealth else 26.0, self, tgt.global_position - global_position, tgt.global_position + Vector3.UP * 1.5); if G.police and tgt.role != "goon": G.police.crime(0.6, global_position))
	tw.tween_property(h.rig, "punch", 0.0, 0.22)
func hurt(d: float, who: Node, dir: Vector3, at: Vector3, _head := false) -> void:
	if dead or god: return
	d *= [0.4, 0.75, 1.2][clampi(int(G.cfg.dif), 0, 2)]
	regen = 0.0; if armor > 0: var a := minf(armor, d * 0.7); armor -= a; d -= a
	hp -= d; G.cam.kick(clampf(d / 40.0, 0.1, 0.7)); Input.start_joy_vibration(0, 0.5, 0.8, 0.15); if G.hud: G.hud.damage(who.global_position if who is Node3D else at - dir)
	if hp <= 0: die(dir, at)
	elif d > 6: Snd.voice_fx("aie_m", at)
func die(dir := Vector3.ZERO, at := Vector3.ZERO) -> void:
	if dead: return
	dead = true; hp = 0; focus_on = false; if car: _drop_out(true)
	h.ragdoll(velocity, dir.normalized() * 24.0, at); cs.disabled = true; killed.emit()
func revive() -> void: ## remplace le corps
	var was := h; h = Human.new(); add_child(h); h.setup("elias"); h.mesh.visibility_range_end = 0; if G.rt: G.rt.providers.erase(was); G.rt.providers.append(h)
	was.queue_free(); dead = false; hp = 100.0; cs.disabled = false; weapon = "poings"; busy = false; velocity = Vector3.ZERO; crouched = false; fall_v = 0
# --- voiture ---
func _interact() -> void:
	prompt_car = null; var bd := 3.4
	for c in get_tree().get_nodes_in_group("autos"): if not c.wreck and not c.locked and c.health > 0: var d: float = minf(c.door(0).distance_to(global_position), c.door(1).distance_to(global_position) + 0.4); if d < bd: bd = d; prompt_car = c
	if prompt_car and Input.is_action_just_pressed("entrer"): enter(prompt_car)
static func pose_seat(hu: Human, c: Car, driver: bool) -> void: ## assise, pieds aux pédales, mains sur le volant
	hu.rig.seat = 1.0; hu.rig.seat_drop = {"suv": 0.34, "fourgon": 0.42, "heros": 0.10}.get(c.kind, 0.26); if not driver: hu.rig.w_l = 0.0; hu.rig.w_r = 0.0; return
	var piv: Vector3 = {"heros": Vector3(0, 0.33, -0.60), "suv": Vector3(0, 0.36, -0.50), "fourgon": Vector3(0, 0.30, -0.50)}.get(c.kind, Vector3(0, 0.34, -0.50)); var a := c.steer_now * 2.6; var r := 0.175; var k := Basis(Vector3.RIGHT, -0.42 if c.kind != "fourgon" else -0.9); var inv := hu.skel.global_transform.affine_inverse() * hu.global_transform
	for sd in [-1, 1]:
		var g := clampf(a, -1.3, 1.3); var p := piv + k * Vector3(sd * r * cos(g) + 0.0, -sd * r * sin(g) * 1.0 + 0.02, 0); var fd := (inv.basis * (k * Vector3(-sd * 0.25, 0.35, -0.9))).normalized(); var pd := (inv.basis * (k * Vector3(-sd * 1.0, 0.0, 0.0))).normalized(); pd = (pd - fd * pd.dot(fd)).normalized(); var T := Transform3D(Basis(fd, pd, fd.cross(pd)), inv * p - fd * 0.09)
		if sd < 0: hu.rig.hand_l = T; hu.rig.w_l = 1.0; hu.rig.fist_l = 0.8
		else: hu.rig.hand_r = T; hu.rig.w_r = 1.0; hu.rig.fist_r = 0.8
func enter(c: Car, instant := false) -> void:
	if busy or car: return
	busy = true; crouched = false; aiming = false; h.rig.aim = 0; var occ := c.driver as Npc; var stolen := occ != null or (not c.persistent and c.owner_tag != "elias")
	if c.rail: c.set_rail(false); c.linear_velocity *= 0.2
	if not instant:
		var d := c.door(0); cs.disabled = true; var t0 := 0.0; var a := global_position
		while t0 < 0.42: t0 += get_physics_process_delta_time(); global_position = a.lerp(c.door(0), smoothstep(0, 1, t0 / 0.42)); var f := c.global_position - global_position; rotation.y = lerp_angle(rotation.y, atan2(-f.x, -f.z), 0.25); h.speed = 2.0; await get_tree().physics_frame
		Snd.at("portiere", c.global_position, -2)
	if occ: G.game.eject(occ, c)
	c.driver = self; c.ai = null; c.engine_on = c.health > 0; c.hold_release(); car = c; cs.disabled = true; h.sitting = true; h.act("sit_chair_idle_neutral_01"); velocity = Vector3.ZERO; h.give("" if weapon == "poings" else ""); h.gun_kind = ""; steer_in = 0; c.sleeping = false
	if stolen and not instant: if G.police: G.police.crime(0.8 if occ else 0.25, c.global_position)
	G.cam.pos_s = Vector3(); G.cam.idle = 5.0; busy = false; entered.emit(c); if not instant: Snd.at("demarrage", c.global_position, -3)
	Snd.enter_car(c); if G.hud: G.hud.car_name(c)
func exit_car() -> void:
	if car == null or busy: return
	if car.speed > 7.0: car.brake = 1.0; return
	Snd.at("portiere", car.global_position, -2); _drop_out(false)
func _drop_out(dying: bool) -> void:
	var c := car; car = null; c.driver = null; c.throttle = 0; c.brake = 0; c.steer = 0; c.hand = true; c.boost = 0; c.siren = false; c.owner_tag = "elias"; h.sitting = false; h.stop_act(); h.root.position = Vector3.ZERO; h.rig.seat = 0; h.rig.w_l = 0; h.rig.w_r = 0; h.rig.aim = 0; if weapon != "poings": h.gun_kind = ""; h.give(weapon)
	var spot: Vector3 = c.global_position + Vector3.UP * (c.info.H + 0.1); for i in [0, 1]: var p := c.door(i) + Vector3.UP * 0.35; var q := PhysicsShapeQueryParameters3D.new(); var s := SphereShape3D.new(); s.radius = 0.3; q.shape = s; q.transform.origin = p + Vector3.UP * 0.6; q.collision_mask = 1 | 2; q.exclude = [c.get_rid()]; if get_world_3d().direct_space_state.intersect_shape(q, 1).is_empty(): spot = p; break
	global_position = spot; rotation = Vector3(0, c.rotation.y, 0); velocity = c.linear_velocity * 0.4; fall_v = 0.0; cs.disabled = dying; reset_physics_interpolation(); G.cam.pos_s = Vector3(); left.emit(c); Snd.leave_car(c)
func _drive(dt: float) -> void:
	var c := car; global_transform = c.global_transform * c.seat(0); h.speed = 0.0; var on := control and not busy
	var thr := Input.get_action_strength("accel") if on else 0.0; var brk := Input.get_action_strength("frein") if on else 0.0; aiming = on and Input.is_action_pressed("viser") and weapon in ["pistolet", "smg"] and not G.pad and allowed_guns; if aiming and G.pad: aiming = false
	if c.ai == null: c.throttle = thr; c.brake = brk; c.hand = on and Input.is_action_pressed("frein_main"); var si := (Input.get_action_strength("droite") - Input.get_action_strength("gauche")) if on else 0.0; steer_in = move_toward(steer_in, si, dt * (3.6 if absf(si) > absf(steer_in) or si * steer_in < 0 else 5.5)) if not G.pad else signf(si) * pow(absf(si), 1.4); c.steer = steer_in
	if not on and c.ai == null: c.brake = 0.35 if c.speed > 1 else 0.0; c.hand = c.speed < 1
	c.grip_mul = 1.12
	if on:
		if Input.is_action_just_pressed("entrer"): exit_car(); if car == null: return
		if Input.is_action_just_pressed("phares"): c.head_on = not c.head_on
		if Input.is_action_just_pressed("radio"): Snd.next_station()
		if Input.is_action_just_pressed("camera"): G.cam.view = (G.cam.view + 1) % 3
		Snd.horn(c, Input.is_action_pressed("klaxon")); if c.police and Input.is_action_just_pressed("klaxon"): c.siren = not c.siren
		if not G.pad: _weapons_car()
		elif Input.is_action_just_pressed("arme_prec"): _shoot_car()
	pose_seat(h, c, true); var dsh := aiming or Time.get_ticks_msec() - last_shot < 700; h.rig.aim = move_toward(h.rig.aim, 1.0 if dsh and weapon != "poings" else 0.0, dt * 6); h.rig.two_hands = false; 
	if h.rig.aim > 0.01: h.give(weapon if weapon != "poings" else ""); var l: Vector3 = h.skel.global_basis.inverse() * G.cam.dir(); h.rig.aim_yaw = clampf(atan2(l.x, l.z), -1.9, 1.9); h.rig.aim_pitch = asin(clampf(l.y, -1, 1)); h.rig.w_r = 1.0 - h.rig.aim
	elif h.gun_kind != "": h.give("")
	h.rig.look = 0.4; h.rig.look_dir = h.skel.global_basis.inverse() * (c.linear_velocity.normalized() if c.speed > 6 and c.fwd_speed > 0 else c.forward()); h.rig.lean = h.rig.lean.lerp(Vector2(clampf(c.angular_velocity.y * c.speed * 0.012, -0.12, 0.12), 0), 1.0 - exp(-dt * 5))
	if c.wreck: var p := c.global_position; _drop_out(false); hurt(400, null, Vector3.UP, p)
	elif c.global_position.y < -4.5: exit_forced()
	elif c.speed > 14: _near_miss(c, dt)
func exit_forced() -> void: _drop_out(false); velocity = Vector3.ZERO; wet_t = 0.01
func _near_miss(c: Car, dt: float) -> void: ## frôler le trafic et déraper recharge le sang-froid
	stats_near -= dt; if maxf(c.slip[2], c.slip[3]) > 0.5 and absf(c.linear_velocity.normalized().dot(c.global_basis.x)) > 0.25: focus = minf(1.0, focus + dt * 0.10)
	if stats_near > 0: return
	for o in get_tree().get_nodes_in_group("autos"): if o != c and o.speed > 2.0 and o.global_position.distance_to(c.global_position) < 4.2 and Time.get_ticks_msec() / 1000.0 - c.last_hit > 1.0: focus = minf(1.0, focus + 0.08); stats_near = 1.2; Snd.at("frole", o.global_position, 0); if G.hud: G.hud.tick_msg("Frôlement"); return
func _weapons_car() -> void:
	for i in 3: if Input.is_action_just_pressed("arme%d" % (i + 1)): weapon = ["poings", "pistolet", "smg"][i] if i == 0 or ammo.has(["", "pistolet", "smg"][i]) else weapon
	if weapon in ["pompe", "fusil"]: weapon = "smg" if ammo.has("smg") else ("pistolet" if ammo.has("pistolet") else "poings")
	if weapon == "poings" and Input.is_action_just_pressed("tirer") and ammo.has("pistolet") and allowed_guns: weapon = "pistolet"
	if weapon == "poings" or not allowed_guns: return
	if Input.is_action_just_pressed("recharger"): reload()
	var w: Dictionary = Combat.W[weapon]; if (Input.is_action_pressed("tirer") if w.auto else Input.is_action_just_pressed("tirer")) and fire_cd <= 0 and reload_t <= 0: _shoot(w)
func _shoot_car() -> void: if weapon in ["pistolet", "smg"] and fire_cd <= 0 and reload_t <= 0: _shoot(Combat.W[weapon])
