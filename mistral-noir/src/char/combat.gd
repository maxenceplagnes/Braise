class_name Combat
## Armes à impact instantané : dégâts, dispersion, traçantes.
const W := {
	poings = {n = "Poings", dmg = 22, rate = 0.42, mag = 0, spread = 0.0, auto = false, pel = 1, rng = 1.7, snd = "coup", kick = 0.0},
	pistolet = {n = "Pistolet 9 mm", dmg = 27, rate = 0.16, mag = 15, spread = 0.010, auto = false, pel = 1, rng = 140.0, snd = "pistolet", kick = 0.022, reload = 1.35, price = 0},
	smg = {n = "Mitraillette", dmg = 17, rate = 0.072, mag = 32, spread = 0.024, auto = true, pel = 1, rng = 110.0, snd = "smg", kick = 0.011, reload = 1.7, price = 1800},
	pompe = {n = "Fusil à pompe", dmg = 15, rate = 0.78, mag = 7, spread = 0.055, auto = false, pel = 9, rng = 42.0, snd = "pompe", kick = 0.075, reload = 2.3, price = 2600},
	fusil = {n = "Fusil d'assaut", dmg = 31, rate = 0.098, mag = 30, spread = 0.009, auto = true, pel = 1, rng = 260.0, snd = "fusil", kick = 0.014, reload = 1.9, price = 5200}}
static func ray(a: Vector3, b: Vector3, ex: Array[RID], mask := 1 | 2 | 4) -> Dictionary:
	var q := PhysicsRayQueryParameters3D.create(a, b, mask, ex); q.collide_with_areas = false; return G.world.get_world_3d().direct_space_state.intersect_ray(q)
static func fire(w: String, muzzle: Vector3, aim_from: Vector3, dir: Vector3, who: Node, mult := 1.0, spread_mul := 1.0) -> bool:
	var d: Dictionary = W[w]; var ex: Array[RID] = [who.get_rid()]; if who.get("car") and who.car: ex.append(who.car.get_rid())
	var hit_any := false; Snd.at(d.snd, muzzle, 0.0 if who == G.player else -3.0, randf_range(0.95, 1.05)); if G.fx: G.fx.muzzle(muzzle, dir, w)
	var b := Basis.looking_at(dir, Vector3.UP if absf(dir.y) < 0.98 else Vector3.RIGHT)
	for i in d.pel:
		var a := randf() * TAU; var r: float = sqrt(randf()) * d.spread * spread_mul; var dd := (dir + b.x * cos(a) * r + b.y * sin(a) * r).normalized(); var h := ray(aim_from, aim_from + dd * d.rng, ex); var end: Vector3 = h.position if h else aim_from + dd * d.rng
		if h and aim_from.distance_to(muzzle) > 0.6: var h2 := ray(muzzle, end + dd * 0.05, ex); if h2: h = h2; end = h.position # l'arme peut être masquée par un angle
		if G.fx and (i < 3): G.fx.tracer(muzzle, end)
		if h: if impact(h, dd, d.dmg * mult, who): hit_any = true
	if who == G.player or who.get("role") == "goon": G.game.noise(muzzle, 60.0, who)
	return hit_any
static func impact(h: Dictionary, dir: Vector3, dmg: float, who: Node) -> bool:
	var c = h.collider
	if c is Npc or c is Player:
		if G.fx: G.fx.blood(h.position, dir)
		var hd: bool = h.position.y > c.global_position.y + 1.50 - 0.35 * c.crouch_k; c.hurt(dmg * (3.2 if hd else 1.0), who, dir, h.position, hd); return true
	if c is Car:
		if G.fx: G.fx.spark(h.position, h.normal, 6)
		c.damage(dmg * 0.34, who, h.position); Snd.at("impact_metal", h.position, -6, randf_range(0.8, 1.2)); if c.ai and c.ai.has_method("shot_at"): c.ai.shot_at(who)
		if c.police and who == G.player and G.police: G.police.crime(2.0, h.position)
		return true
	if G.fx: G.fx.hole(h.position, h.normal)
	return false
static func blast(p: Vector3, r: float, dmg: float, who: Node) -> void: ## explosion
	for n in G.get_tree().get_nodes_in_group("personnes"): var d: float = n.global_position.distance_to(p); if d < r: n.hurt(dmg * (1.0 - d / r) * 2.0, who, (n.global_position - p).normalized() + Vector3.UP * 0.6, n.global_position + Vector3.UP, false)
	for c in G.get_tree().get_nodes_in_group("autos"): var d: float = c.global_position.distance_to(p); if d < r and d > 0.1: if c.rail: c.set_rail(false)
		c.apply_impulse((c.global_position - p).normalized() * c.mass * 6.0 * (1.0 - d / r) + Vector3.UP * c.mass * 2.5 * (1.0 - d / r)) if d < r and d > 0.1 else null; if d < r and d > 0.1: c.damage(dmg * (1.0 - d / r), who)
	if G.cam: G.cam.kick(clampf(1.4 - G.cam.cam.global_position.distance_to(p) / 45.0, 0, 1.2))
