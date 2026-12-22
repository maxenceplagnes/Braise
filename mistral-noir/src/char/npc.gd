class_name Npc extends CharacterBody3D
## Personnage non joueur : passant, malfrat, policier, allié, acteur de cinématique.
signal died(n: Npc); signal spotted
var h: Human; var role := "ped"; var model := ""; var hp := 100.0; var max_hp := 100.0; var weapon := ""; var mag := 0; var crouch_k := 0.0; var car: Car; var dead := false; var st := "flane"; var tm := 0.0; var god := false
static var tireurs := {} # ennemis en train de tirer sur le joueur
var from := -1; var to := -1; var goal := Vector3.INF; var way := PackedVector3Array(); var wi := 0; var spd := 1.35; var want := 0.0; var face := Vector3.ZERO; var threat := Vector3(); var target: Node3D; var seen := 0.0; var aware := false; var last_seen := Vector3(); var think := 0.0; var burst := 0; var fire_cd := 0.0; var acc := 1.0; var strafe := 0.0; var react := 0.4; var detect := 0.0; var patrol: Array[Vector3] = []; var pi := 0; var arrest := false; var brave := 0.0; var leader: Node3D; var post := Vector3.INF; var sees := false; var hurt_t := 0.0; var idle_act := ""; var cs: CollisionShape3D; var bark_cd := 0.0; var phys := false; var talk_t := 0.0; var actor := false; var loot := 0; var seat_i := 0; var reload_t := 0.0; var dmg_mul := 1.0; var adv := false; var spawn_p := Vector3()
func setup(m: String, r := "ped", w := "") -> Npc:
	model = m; role = r; h = Human.new(); add_child(h); h.setup(m); collision_layer = 4; collision_mask = 1 | 2; floor_max_angle = 1.05; floor_snap_length = 0.35; cs = CollisionShape3D.new(); var c := CapsuleShape3D.new(); c.radius = 0.29; c.height = 1.74; cs.shape = c; cs.position.y = 0.88; add_child(cs); add_to_group("personnes"); set_weapon(w); brave = randf(); think = randf() * 0.4; bark_cd = randf_range(4, 20); return self
func set_weapon(w: String) -> void: weapon = w; h.give(w); if w != "": mag = Combat.W[w].mag
func _enter_tree() -> void: if G.rt and h: G.rt.providers.append(h)
func _exit_tree() -> void: if G.rt and h: G.rt.providers.erase(h)
func _ready() -> void: if G.rt and not h in G.rt.providers: G.rt.providers.append(h)
func walk_to(p: Vector3, run := false) -> void: goal = p; way = G.game.nav.path(global_position, p) if G.game and G.game.nav else PackedVector3Array([global_position, p]); wi = 1; spd = 3.3 if run else 1.4; st = "va"
func arrived() -> bool: return st != "va"
func look_at_p(p: Vector3) -> void: face = p - global_position; face.y = 0
func gaze(p: Vector3, k := 1.0) -> void: var d: Vector3 = h.skel.global_basis.inverse() * (p - (global_position + Vector3.UP * 1.62)); h.rig.look = k; h.rig.look_dir = d
# --- boucle ---
func _physics_process(dt: float) -> void:
	if dead: return
	hurt_t = maxf(0.0, hurt_t - dt); fire_cd -= dt; tm -= dt; think -= dt; bark_cd -= dt
	if car: _in_car(dt); return
	match role:
		"ped": _ped(dt)
		"goon", "cop": _fighter(dt)
		"ally": _ally(dt)
		_: _actor(dt)
	_move(dt); _cars()
func _move(dt: float) -> void:
	var v := Vector3.ZERO
	if st in ["va", "fuit", "marche"] and way.size() > wi:
		var d := way[wi] - global_position; d.y = 0
		if d.length() < 0.35 + want * 0.06:
			wi += 1; if wi >= way.size() and st == "va": st = "pose"; want = 0
		else: v = d.normalized() * want
	elif strafe != 0.0 and target: var d := (target.global_position - global_position); d.y = 0; v = d.normalized().cross(Vector3.UP) * strafe
	var cur := Vector3(velocity.x, 0, velocity.z).lerp(v, 1.0 - exp(-dt * 8.0)); var sp := cur.length(); var f := face if face != Vector3.ZERO and (h.rig.aim > 0.1 or sp < 0.4) else cur
	if f.length() > 0.15: var y := atan2(-f.x, -f.z); rotation.y = lerp_angle(rotation.y, y, 1.0 - exp(-dt * (9.0 if role != "ped" else 6.0)))
	var fw := -global_basis.z; h.speed = sp * (1.0 if cur.dot(fw) > -0.3 * sp or sp < 0.3 else -1.0)
	if role == "ped" and st in ["marche", "flane"] and not phys: # passants : au sol, sans moteur physique
		velocity = cur; var np := global_position + cur * dt; np.y = move_toward(global_position.y, _ground(np), dt * 1.6); global_position = np; return
	velocity = Vector3(cur.x, velocity.y - 14.0 * dt if not is_on_floor() else -0.5, cur.z); move_and_slide(); if global_position.y < -3.0: hurt(200, null, Vector3.DOWN, global_position, false)
func _ground(p: Vector3) -> float: # trottoir ou chaussée selon la proximité d'un axe de rue
	return 0.15 if not G.game or G.game.on_sidewalk(p) else 0.0
func _cars() -> void: # choc avec un véhicule
	for c in G.game.near_cars(global_position):
		if c.speed < 1.2: continue
		var l: Vector3 = c.global_transform.affine_inverse() * global_position; if absf(l.x) < c.info.W + 0.22 and absf(l.z) < c.info.L * 0.5 + 0.25 and l.y > -1.2 and l.y < c.info.H:
			var hard: bool = c.speed > 4.2; if c.speed < 2.2 or god: global_position += c.global_basis.x * signf(l.x) * 0.12; continue
			Snd.at("corps", global_position, 2.0); if c.driver == G.player and role == "ped" and G.police: G.police.crime(1.4 if hard else 0.5, global_position)
			if c.driver == G.player and role == "cop" and G.police: G.police.crime(3.0, global_position)
			hurt(c.speed * (13.0 if hard else 3.0), c.driver, c.linear_velocity.normalized() + Vector3.UP * 0.35, global_position + Vector3.UP * 0.7, false, c.linear_velocity * 0.85 + Vector3.UP * c.speed * 0.16); if hard and not c.rail: c.apply_central_impulse(-c.linear_velocity * 60.0); c.vis.hit(l, 0.18)
			return
func hurt(d: float, who: Node, dir: Vector3, at: Vector3, head := false, vel := Vector3.INF) -> void:
	if dead or god: return
	hp -= d * dmg_mul; hurt_t = 0.35; aware = true; if who is Node3D: last_seen = who.global_position; threat = who.global_position; if role in ["goon", "cop"] and target == null and (who == G.player or who is Npc): target = who
	if role == "ped": panic(at - dir * 4.0)
	if hp <= 0.0: die(who, dir, at, vel, head)
	else: Snd.voice_fx("aie_f" if h.female else "aie_m", at)
func die(who: Node, dir := Vector3.ZERO, at := Vector3.ZERO, vel := Vector3.INF, head := false) -> void:
	if dead: return
	dead = true; cs.disabled = true; remove_from_group("personnes"); if car: car.driver = null if car.driver == self else car.driver; car = null
	h.ragdoll(vel if vel != Vector3.INF else velocity, dir.normalized() * (38.0 if head else 26.0) if vel == Vector3.INF else Vector3.ZERO, at); if weapon != "" and G.game: G.game.drop(weapon, global_position, randi_range(8, 24)); Snd.voice_fx("mort_f" if h.female else "mort_m", global_position + Vector3.UP)
	if who == G.player and G.police and role in ["ped", "cop"]: G.police.crime(2.2 if role == "ped" else 4.0, global_position)
	if who == G.player and G.hud: G.hud.hitmark(true)
	died.emit(self); get_tree().create_timer(25.0).timeout.connect(func() -> void: if is_instance_valid(self) and not actor: queue_free())
# --- passant ---
func panic(p: Vector3) -> void:
	if role != "ped" or dead or st == "fuit": return
	h.stop_act(); h.upper(""); h.prop(""); threat = p; st = "fuit"; tm = randf_range(9, 16); _flee(); if randf() < 0.55: Snd.voice_fx("cri_f" if h.female else "cri_m", global_position + Vector3.UP * 1.5)
func _flee() -> void:
	var R: Roads = G.game.roads; var best := Vector3.INF; var bs := -1e9; var c := Vector2i(floori(global_position.x / Roads.CELL), floori(global_position.z / Roads.CELL))
	for dx in range(-1, 2): for dz in range(-1, 2):
		for i in R.foot_cells.get(c + Vector2i(dx, dz), []): var p: Vector3 = R.foot[i].p; var a := (p - global_position); var sc := p.distance_to(threat) - a.length() * 0.6; if a.length() > 8 and sc > bs: bs = sc; best = p; to = i
	if best == Vector3.INF: best = global_position + (global_position - threat).normalized() * 30
	way = PackedVector3Array([global_position, R.near_foot(global_position.lerp(best, 0.12)), best]); wi = 1; from = to
func _next_corner() -> void:
	var F: Array = G.game.roads.foot; if from < 0: return
	var o := from; from = to; var cr: Array = F[from].cross; var opts: Array = F[from].adj.filter(func(q: int) -> bool: return q != o); if cr.size() and randf() < 0.45 and G.game.can_cross(F[from].p, F[cr.pick_random()].p): opts = cr
	to = opts.pick_random() if opts.size() else o; var off := Vector3(randf_range(-0.55, 0.55), 0, randf_range(-0.55, 0.55)); way = PackedVector3Array([global_position, F[to].p + off]); wi = 1
func _ped(dt: float) -> void:
	match st:
		"marche":
			want = spd; if wi >= way.size(): _next_corner()
			if think < 0:
				think = randf_range(0.3, 0.5); var fw := -global_basis.z; var pl: Node3D = G.player
				for c in G.game.near_cars(global_position): # recule devant une voiture qui arrive
					if c.speed > 5.0: var d: Vector3 = global_position - c.global_position; var a: float = d.dot(c.linear_velocity.normalized()); if a > 0 and a < c.speed * 1.1 and (d - c.linear_velocity.normalized() * a).length() < 1.8: var sd := signf(c.global_basis.x.dot(d)); way = PackedVector3Array([global_position, global_position + c.global_basis.x * sd * 3.5]); wi = 1; want = 4.5; st = "va"; phys = true; tm = 1.2; if randf() < 0.3: Snd.voice_fx("cri_f" if h.female else "cri_m", global_position)
				if pl and pl.global_position.distance_to(global_position) < 3.2 and pl.car == null:
					gaze(pl.global_position + Vector3.UP * 1.6, 0.8); if bark_cd < 0: bark_cd = randf_range(18, 40); if G.peds: G.peds.shout(global_position + Vector3.UP * 1.6, "salut", h)
				else: h.rig.look = move_toward(h.rig.look, 0.0, 0.3)
				if randf() < 0.006: st = "flane"; tm = randf_range(6, 16); want = 0; idle_act = ["cell_phone_talk_01", "cell_phone_textmessage", "idle_look_around_01", "idle_waiting_01", "gestic_thoughtful_01", "take_picture"].pick_random()
		"flane":
			want = 0; if idle_act != "" and h.act_name == "" and h.has_a(idle_act): h.act(idle_act); if idle_act.begins_with("cell"): h.prop("telephone", "R Hand", Transform3D(Basis(Vector3(0, 0, 1), Vector3(1, 0, 0), Vector3(0, 1, 0)), Vector3(0.09, 0.035, 0)))
			if tm < 0: h.stop_act(); h.prop(""); st = "marche"; phys = false; if way.size() <= wi: _next_corner()
		"va": if tm < 0: st = "marche"; phys = false; way = PackedVector3Array([global_position, G.game.roads.foot[to].p]) if to >= 0 else way; wi = 1
		"fuit":
			want = 4.9 if hp > 50 else 3.2; phys = true
			if wi >= way.size(): if tm > 0: threat = threat; _flee()
			if tm < 0: st = "marche"; phys = false; want = spd; way = PackedVector3Array([global_position, G.game.roads.foot[to].p]) if to >= 0 else way; wi = 1
		"peur": want = 0; crouch_k = 1.0; h.rig.crouch = 0.9; if tm < 0: h.rig.crouch = 0; crouch_k = 0; st = "marche"
# --- combattants ---
func _los(t: Node3D) -> bool:
	var a := global_position + Vector3.UP * (1.55 - 0.5 * crouch_k); var b: Vector3 = t.global_position + Vector3.UP * (1.35 - 0.45 * t.get("crouch_k") if t.get("crouch_k") != null else 1.0); var ex: Array[RID] = [get_rid()]; if t.get("car") and t.car: ex.append(t.car.get_rid())
	return Combat.ray(a, b, ex, 1 | 2).is_empty()
func _perceive() -> void:
	if target == null or not is_instance_valid(target) or (target.get("dead") and target.dead): target = _pick(); if target == null: sees = false; return
	var d := target.global_position - global_position; var L := d.length(); var rng := 75.0 if aware else (24.0 - 11.0 * float(target.get("crouch_k") if target.get("crouch_k") != null else 0.0)); var fw := -global_basis.z; sees = L < rng and (aware or fw.dot(d / maxf(L, 0.01)) > 0.42 or L < 2.2) and _los(target)
	if sees:
		last_seen = target.global_position
		if not aware:
			detect += (1.6 if L < 7 else 0.85) * 0.25 / (0.35 + L / 26.0) * (0.5 if target.get("crouch_k") and target.crouch_k > 0.5 else 1.0)
			if detect >= 1.0: alert()
	elif not aware: detect = maxf(0.0, detect - 0.08)
	elif randf() < 0.05: last_seen = target.global_position + Vector3(randf_range(-6, 6), 0, randf_range(-6, 6)) # ils se rapprochent au bruit
func alert(spread := true) -> void:
	if aware: return
	aware = true; detect = 1.0; react = randf_range(0.35, 0.8); if target == null: target = _pick()
	if target and last_seen == Vector3.ZERO: last_seen = target.global_position
	spotted.emit(); if G.peds and role == "goon": G.peds.shout(global_position + Vector3.UP * 1.6, "alerte", h)
	if spread: for n in get_tree().get_nodes_in_group("personnes"): if n is Npc and n.role == role and n != self and n.global_position.distance_to(global_position) < 26: n.last_seen = last_seen; n.target = target; n.alert(false)
func _pick() -> Node3D:
	if role == "cop": return G.player if G.police and G.police.level > 0 else null
	var best: Node3D = null; var bd := 1e9
	for n in get_tree().get_nodes_in_group("personnes"):
		if n == self or n.dead: continue
		var foe: bool = (role == "goon" and (n is Player or n.role == "ally")) or (role == "ally" and n is Npc and n.role == "goon" and n.aware); if foe: var d: float = n.global_position.distance_to(global_position) * (0.8 if n is Player else 1.0); if d < bd: bd = d; best = n
	return best
func _fighter(dt: float) -> void:
	if think < 0: think = 0.25; _perceive()
	if not aware or target == null:
		h.rig.aim = move_toward(h.rig.aim, 0.0, dt * 3); h.rig.crouch = move_toward(h.rig.crouch, 0, dt * 3); crouch_k = h.rig.crouch; face = Vector3.ZERO
		if role == "cop" and G.police and G.police.level > 0: return
		if patrol.size() and st != "va": if tm < 0: pi = (pi + 1) % patrol.size(); walk_to(patrol[pi]); tm = randf_range(2.5, 6.0)
		if st == "va": want = spd; tm = maxf(tm, 2.0)
		else: want = 0; if idle_act != "" and h.act_name == "" and h.has_a(idle_act): h.act(idle_act)
		return
	if h.act_name != "": h.stop_act()
	_combat(dt)
func _combat(dt: float) -> void:
	react -= dt; reload_t -= dt; var tp := target.global_position; var d := tp - global_position; var L := d.length(); if weapon == "": _brawl(dt, L, d); return
	var w: Dictionary = Combat.W[weapon]; var aimp := (tp if sees else last_seen) + Vector3.UP * (1.25 - 0.45 * float(target.get("crouch_k") if target.get("crouch_k") != null else 0.0)); if target.get("car") and target.car: aimp = target.car.global_position + Vector3.UP * 0.9
	face = aimp - global_position; face.y = 0; var run := st == "va" and way.size() > wi and wi < way.size(); h.rig.aim = move_toward(h.rig.aim, 1.0 if react < 0.3 and not (run and want > 2.5) else 0.0, dt * 4.5); var ad: Vector3 = h.skel.global_basis.inverse() * (aimp - (global_position + Vector3.UP * 1.45)); h.rig.aim_yaw = clampf(atan2(ad.x, ad.z), -1.4, 1.4); h.rig.aim_pitch = clampf(asin(clampf(ad.normalized().y, -1, 1)), -1.0, 1.0)
	h.rig.crouch = move_toward(h.rig.crouch, 1.0 if st == "couvert" and (reload_t > 0 or fire_cd > 0.45) else 0.0, dt * 4.0); crouch_k = h.rig.crouch; strafe = 0.0
	if tm < 0: # choisit une nouvelle position
		tm = randf_range(4.0, 7.0); post = Vector3.INF; if role == "cop" and arrest and L < 9.0 and target is Player and target.car == null: st = "pose"
		elif not sees: walk_to(last_seen + Vector3(randf_range(-3, 3), 0, randf_range(-3, 3)), true)
		else:
			var c := _cover(tp); if c != Vector3.INF and randf() < 0.75 and c.distance_to(global_position) > 0.8: walk_to(c, true); post = c
			elif L > w.rng * 0.45 or L > 32: walk_to(global_position + d.normalized() * 8.0, true)
			else: st = "tir"; tm = randf_range(1.4, 2.8)
	if st == "va":
		want = spd; adv = true; if sees and react < 0.0 and post == Vector3.INF: want = 1.9
	else:
		want = 0.0; if adv: adv = false; tm = randf_range(3.0, 6.5); fire_cd = minf(fire_cd, 0.3)
		if post != Vector3.INF and post.distance_to(global_position) < 1.6: st = "couvert"
	if not sees or react > 0 or reload_t > 0 or h.rig.aim < 0.9 or fire_cd > 0: return
	if role == "cop" and arrest: return
	var from_p := h.muzzle(); var dir := (aimp - from_p).normalized(); var tv: Vector3 = target.velocity if target is CharacterBody3D else Vector3.ZERO; if target.get("car") and target.car: tv = target.car.linear_velocity
	if target is Player: # peu de tireurs à la fois : les autres se déplacent ou couvrent
		var now: float = Time.get_ticks_msec() * 0.001 if not G.test else Engine.get_physics_frames() / 60.0
		for k in tireurs.keys(): if now - tireurs[k] > 0.7: tireurs.erase(k)
		if not tireurs.has(get_instance_id()) and tireurs.size() >= [2, 3, 4][clampi(int(G.cfg.dif), 0, 2)]: fire_cd = randf_range(0.25, 0.6); return
		tireurs[get_instance_id()] = now
	var err := (0.030 + 0.0011 * L + 0.0035 * tv.length()) / acc * (1.4 if want > 0.5 else 1.0); dir = (dir + Vector3(randf_range(-err, err), randf_range(-err, err) * 0.8, randf_range(-err, err))).normalized(); Combat.fire(weapon, from_p, from_p - dir * 0.2, dir, self, 0.30 if target is Player else 0.7); h.rig.recoil = 1.0; mag -= 1; burst -= 1; fire_cd = w.rate * randf_range(1.0, 1.35)
	if burst <= 0: burst = randi_range(3, 7) if w.auto else randi_range(1, 3); fire_cd = randf_range(0.55, 1.5)
	if mag <= 0: reload_t = w.reload + 0.5; mag = w.mag; Snd.at("recharge", from_p, -6)
func _cover(threat_p: Vector3) -> Vector3:
	var best := Vector3.INF; var bs := 1e9; var eye := threat_p + Vector3.UP * 1.5; var nav: Nav = G.game.nav
	for i in 10:
		var a := TAU * i / 10.0 + randf() * 0.5; var p := nav.snap(global_position + Vector3(cos(a), 0, sin(a)) * randf_range(2.5, 11.0)); var d := p.distance_to(threat_p); if d < 6.0 or d > 45.0: continue
		if Combat.ray(eye, p + Vector3.UP * 0.75, [], 1).is_empty(): continue
		var sc := p.distance_to(global_position) + absf(d - 17.0) * 0.5 + (6.0 if not Combat.ray(eye, p + Vector3.UP * 1.6, [], 1).is_empty() else 0.0); if sc < bs: bs = sc; best = p
	return best
func _brawl(_dt: float, L: float, d: Vector3) -> void:
	face = d; face.y = 0; if L > 1.25: if think < 0.02 or st != "va": walk_to(target.global_position, true)
	if st == "va": want = 3.4 if L > 2 else 1.6
	if L < 1.45: want = 0; st = "pose"; if fire_cd < 0: fire_cd = randf_range(0.8, 1.5); punch(target, 9.0)
func punch(t: Node3D, dmg: float) -> void:
	h.rig.punch_left = not h.rig.punch_left; var tw := create_tween(); tw.tween_property(h.rig, "punch", 0.5, 0.13); tw.tween_callback(func() -> void: if is_instance_valid(t) and t.global_position.distance_to(global_position) < 1.8: t.hurt(dmg, self, t.global_position - global_position, t.global_position + Vector3.UP * 1.5); Snd.at("coup", t.global_position + Vector3.UP * 1.4, -2)); tw.tween_property(h.rig, "punch", 0.0, 0.25)
# --- allié : suit le joueur et le couvre ---
func _ally(dt: float) -> void:
	if think < 0: think = 0.3; target = _pick(); aware = target != null; if target: _perceive()
	if target and weapon != "" and target.global_position.distance_to(global_position) < 45.0: _combat(dt); if leader and leader.global_position.distance_to(global_position) < 22.0: return
	h.rig.aim = move_toward(h.rig.aim, 0.0, dt * 3) if target == null else h.rig.aim; h.rig.crouch = move_toward(h.rig.crouch, 0.0, dt * 3); crouch_k = h.rig.crouch
	if leader == null: want = 0 if st != "va" else spd; return
	var d := leader.global_position.distance_to(global_position); if d > 3.6 and tm < 0:
		tm = 0.45; walk_to(leader.global_position + (global_position - leader.global_position).normalized() * 2.2, d > 6.0); if d > 9: spd = 5.2
	elif d < 2.4 and st == "va": st = "pose"
	want = spd if st == "va" else 0.0; face = Vector3.ZERO; if want == 0.0 and h.rig.look < 0.5: gaze(leader.global_position + Vector3.UP * 1.6, 0.6)
func _actor(_dt: float) -> void: want = spd if st == "va" else 0.0
# --- véhicule ---
func board(c: Car, i := 0) -> void: car = c; seat_i = i; cs.disabled = true; h.sitting = true; h.rig.look = 0; h.stop_act(); h.act("sit_chair_idle_neutral_01"); if i == 0: c.driver = self
func alight(p := Vector3.INF) -> void:
	if car == null: return
	var c := car; car = null; cs.disabled = false; h.sitting = false; h.stop_act(); h.root.position = Vector3.ZERO; h.rig.seat = 0.0; h.rig.w_l = 0; h.rig.w_r = 0; if c.driver == self: c.driver = null
	global_position = p if p != Vector3.INF else c.door(seat_i % 2); global_position.y = c.global_position.y + 0.1; rotation = Vector3(0, c.rotation.y, 0); velocity = Vector3.ZERO; reset_physics_interpolation()
func _in_car(_dt: float) -> void:
	if not is_instance_valid(car): car = null; hurt(500, null, Vector3.UP, global_position); return
	global_transform = car.global_transform * car.seat(seat_i); h.speed = 0; Player.pose_seat(h, car, seat_i == 0); if car.wreck: var c := car; alight(); hurt(500, null, Vector3.UP, global_position); c.driver = null
	if role in ["cop", "goon"] and seat_i != 0 and aware and weapon != "": # tire par la fenêtre
		if think < 0: think = 0.25; _perceive()
		if sees and fire_cd < 0 and target: var a := h.bone_world("Head").origin + car.global_basis.x * 0.5 * signf(car.seat(seat_i).origin.x); var tp := target.global_position + Vector3.UP * 0.9; var dir := (tp - a).normalized(); dir = (dir + Vector3(randf_range(-1, 1), randf_range(-1, 1), randf_range(-1, 1)) * 0.06).normalized(); Combat.fire(weapon, a, a, dir, self, 0.25); burst -= 1; fire_cd = Combat.W[weapon].rate * 1.3; if burst <= 0: burst = randi_range(3, 6); fire_cd = randf_range(0.8, 1.8)
