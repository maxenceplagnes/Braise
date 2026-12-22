extends Node3D
# banc d'essai physique : accélération, freinage, virage, frein à main, stabilité
func _ready() -> void:
	G.test = true; var sb := StaticBody3D.new(); sb.collision_layer = 1; var cs := CollisionShape3D.new(); var b := BoxShape3D.new(); b.size = Vector3(4000, 1, 4000); cs.shape = b; cs.position.y = -0.5; sb.add_child(cs); add_child(sb); Engine.time_scale = 8.0; Engine.physics_ticks_per_second = 480; Engine.max_physics_steps_per_frame = 64
	Engine.time_scale = 1.0; Engine.physics_ticks_per_second = 60
	for k in Car.SPEC:
		var c := Car.new(); add_child(c); c.setup(k); c.position = Vector3(0, 0.6, 0); c.driver = self; await steps(90); var rest := c.position.y; var g := c.grounded
		c.throttle = 1.0; var t100 := 0.0; var t := 0.0
		while t < 14.0 and t100 == 0.0: await steps(1); t += 1 / 60.0; if c.fwd_speed > 27.78: t100 = t
		await steps(600); var vtop := c.fwd_speed * 3.6; c.throttle = 0; c.brake = 1.0; var v0 := c.fwd_speed; var p0 := c.position; t = 0
		while c.fwd_speed > 0.5 and t < 12: await steps(1); t += 1 / 60.0
		var bd := c.position.distance_to(p0); c.brake = 0; c.throttle = 1.0; await steps(150); c.throttle = 0.6; c.steer = 1.0; await steps(90); var yaw := c.angular_velocity.y; var lat := c.speed * absf(yaw) / 9.81; var up := c.global_basis.y.y; c.hand = true; c.throttle = 0; await steps(45); var sl := maxf(c.slip[2], c.slip[3]); c.hand = false; c.steer = 0; await steps(120)
		print("%-9s repos y=%.3f roues=%d 0-100 %.1fs vmax %.0f km/h arrêt depuis %.0f: %.0f m virage yaw %.2f %.2fg up %.2f dérapage %.2f final up %.2f v %.1f" % [k, rest, g, t100, vtop, v0 * 3.6, bd, yaw, lat, up, sl, c.global_basis.y.y, c.fwd_speed]); c.queue_free(); await steps(3)
	get_tree().quit()
func steps(n: int) -> void: for i in n: await get_tree().physics_frame
