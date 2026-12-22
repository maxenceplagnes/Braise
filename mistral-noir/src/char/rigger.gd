class_name Rigger extends SkeletonModifier3D
## Corrections procédurales après l'animation : visée, mains, tête, dos, recul, pieds.
const P := "Bip01 "
var id := {}; var lens := {}
var aim := 0.0; var aim_pitch := 0.0; var aim_yaw := 0.0; var two_hands := true; var recoil := 0.0; var long_gun := false
var look := 0.0; var look_dir := Vector3.FORWARD       # repère du squelette (avant = +Z)
var hand_l: Transform3D; var hand_r: Transform3D; var w_l := 0.0; var w_r := 0.0
var lean := Vector2.ZERO; var offset := Vector3.ZERO; var fist_r := 0.0; var fist_l := 0.0; var crouch := 0.0; var twist := 0.0
var gun: Transform3D; var punch := 0.0; var punch_left := false; var foot_l := 0.0; var foot_r := 0.0; var foot_ik := false; var breathe := 0.0
var seat := 0.0; var seat_drop := 0.22; var sk: Skeleton3D; var done: Callable
func b(n: String) -> int:
	if not id.has(n): id[n] = sk.find_bone(P + n)
	return id[n]
func gp(n: String) -> Transform3D: return sk.get_bone_global_pose(b(n))
func rot_g(n: String, q: Quaternion) -> void: # tourne un os autour de sa base, dans le repère du squelette
	var i := b(n); var g := sk.get_bone_global_pose(i); g.basis = Basis(q) * g.basis; var pa := sk.get_bone_parent(i); var pg := sk.get_bone_global_pose(pa) if pa >= 0 else Transform3D(); sk.set_bone_pose_rotation(i, (pg.basis.inverse() * g.basis).get_rotation_quaternion())
func set_g(n: String, bs: Basis, w := 1.0) -> void:
	var i := b(n); var pg := sk.get_bone_global_pose(sk.get_bone_parent(i)); var q := (pg.basis.inverse() * bs).get_rotation_quaternion(); sk.set_bone_pose_rotation(i, sk.get_bone_pose_rotation(i).slerp(q, w))
static func arc(a: Vector3, c: Vector3) -> Quaternion:
	a = a.normalized(); c = c.normalized(); var d := a.dot(c)
	if d > 0.99999: return Quaternion()
	if d < -0.9999: return Quaternion(a.cross(Vector3.UP + Vector3(0.01, 0, 0.02)).normalized(), PI)
	return Quaternion(a, c)
func limb(up: String, lo: String, en: String, target: Vector3, pole: Vector3, w: float) -> void:
	if w <= 0.001: return
	var A := gp(up).origin; var B := gp(lo).origin; var C := gp(en).origin; var T := C.lerp(target, w); var l1 := A.distance_to(B); var l2 := B.distance_to(C); var d := T - A; var L := clampf(d.length(), 0.05, (l1 + l2) * 0.999); var dir := d.normalized(); T = A + dir * L; var ca := (l1 * l1 + L * L - l2 * l2) / (2.0 * l1 * L); var h := l1 * sqrt(maxf(0.0, 1.0 - ca * ca)); var cur := (B - A).slide(dir); var pl := pole.slide(dir).normalized(); if cur.length() > 0.01: pl = cur.normalized().slerp(pl, w) if cur.normalized().dot(pl) > -0.98 else pl
	var E := A + dir * (l1 * ca) + pl * h; rot_g(up, arc(B - A, E - A)); B = gp(lo).origin; C = gp(en).origin; rot_g(lo, arc(C - B, T - B))
func curl(side: String, a: float) -> void:
	if a <= 0.01: return
	for f in ["1", "2", "3", "4"]: for s in ["", "1", "2"]: var i := b("%s Finger%s%s" % [side, f, s]); if i >= 0: sk.set_bone_pose_rotation(i, sk.get_bone_pose_rotation(i).slerp(sk.get_bone_rest(i).basis.get_rotation_quaternion() * Quaternion(Vector3(0, 0, 1), (0.75 if s == "" else 1.0)), a))
func _process_modification_with_delta(dt: float) -> void:
	sk = get_skeleton(); if sk == null: return
	recoil = move_toward(recoil, 0.0, dt * 6.0)
	if offset != Vector3.ZERO or crouch > 0.0: sk.set_bone_pose_position(0, sk.get_bone_pose_position(0) + offset + Vector3(0, -0.33 * crouch, 0))
	if crouch > 0.01: # jambes pliées, pieds au sol
		for s in ["L", "R"]: var f := gp(s + " Foot").origin; limb(s + " Thigh", s + " Calf", s + " Foot", f + Vector3(0, 0.33 * crouch, 0), Vector3(0.25 if s == "L" else -0.25, 0, 1), 1.0)
		for n in ["Spine", "Spine1"]: rot_g(n, Quaternion(Vector3.RIGHT, 0.22 * crouch))
	if foot_ik: for s in ["L", "R"]: var h := foot_l if s == "L" else foot_r; if absf(h) > 0.004: var f := gp(s + " Foot").origin; limb(s + " Thigh", s + " Calf", s + " Foot", f + Vector3(0, h, 0), Vector3(0.1 if s == "L" else -0.1, 0, 1), 1.0)
	if seat > 0.01: # assis dans une voiture : jambes allongées vers les pédales
		var hp := gp("Pelvis").origin
		for s in ["L", "R"]: var sg := 1.0 if s == "L" else -1.0; limb(s + " Thigh", s + " Calf", s + " Foot", hp + Vector3(sg * 0.13, -seat_drop, 0.72), Vector3(sg * 0.15, 1, 0.2), seat)
		for n in ["Spine", "Spine1"]: rot_g(n, Quaternion(Vector3.RIGHT, -0.10 * seat))
	if lean != Vector2.ZERO: rot_g("Spine", Quaternion(Vector3.RIGHT, lean.y) * Quaternion(Vector3.BACK, lean.x))
	if twist != 0.0: rot_g("Spine1", Quaternion(Vector3.UP, twist))
	if aim > 0.001:
		for n in ["Spine", "Spine1", "Spine2"]: rot_g(n, Quaternion(Vector3.UP, (aim_yaw - 0.25) / 3.0 * aim) * Quaternion(Vector3(cos(aim_yaw), 0, -sin(aim_yaw)), -aim_pitch / 4.5 * aim))
		var fw := Vector3(sin(aim_yaw) * cos(aim_pitch), sin(aim_pitch), cos(aim_yaw) * cos(aim_pitch)); var rt := Vector3(-cos(aim_yaw), 0, sin(aim_yaw)); var up := rt.cross(fw).normalized(); var ch := gp("Spine2").origin.lerp(gp("Head").origin, 0.55 if not long_gun else 0.42); var k := recoil
		var gpos := ch + fw * (0.50 - 0.05 * k if not long_gun else 0.24 - 0.04 * k) + rt * (0.09 if not long_gun else 0.12) + up * ((0.05 if not long_gun else 0.0) + 0.02 * k); var gb := Basis(-rt, up, -fw) # repère de l'arme : -Z = canon
		gb = Basis(rt, 0.16 * k if not long_gun else 0.05 * k) * gb; gun = Transform3D(Basis(rt, up, -fw), gpos); gun.basis = Basis(rt, (0.18 if not long_gun else 0.05) * k) * gun.basis
		limb("R UpperArm", "R Forearm", "R Hand", gpos - fw * 0.065 - up * 0.015, rt * 0.6 - up, aim); set_g("R Hand", Basis(fw, -rt, up).rotated(rt, 0.12 * k), aim); curl("R", aim)
		if two_hands: var lp := gpos + (fw * -0.035 - rt * 0.045 - up * 0.045 if not long_gun else fw * 0.30 - rt * 0.03 - up * 0.02); limb("L UpperArm", "L Forearm", "L Hand", lp, -rt * 0.7 - up, aim); var lx := (fw * 0.8 + rt * 0.45).normalized() if not long_gun else (fw * 0.7 + rt * 0.35 + up * 0.35).normalized(); var ly := (rt - lx * rt.dot(lx)).normalized() if not long_gun else (up - lx * up.dot(lx) + rt * 0.3).normalized(); ly = (ly - lx * ly.dot(lx)).normalized(); set_g("L Hand", Basis(lx, ly, lx.cross(ly)), aim); curl("L", aim * 0.85)
	if punch > 0.001:
		var s := "L" if punch_left else "R"; var sg := 1.0 if punch_left else -1.0; var c := gp("Spine2").origin; var ext := sin(clampf(punch, 0, 1) * PI); rot_g("Spine1", Quaternion(Vector3.UP, sg * -0.55 * ext)); var t := c + Vector3(sg * 0.04, 0.16, 0.28 + 0.42 * ext); limb(s + " UpperArm", s + " Forearm", s + " Hand", t, Vector3(sg, -0.7, 0), minf(1.0, ext * 2.5)); curl(s, 1.0); var o := "R" if punch_left else "L"; limb(o + " UpperArm", o + " Forearm", o + " Hand", c + Vector3(-sg * 0.12, 0.12, 0.26), Vector3(-sg, -0.8, 0), minf(1.0, ext * 2.5) * 0.9); curl(o, 1.0)
	if w_r > 0.0: limb("R UpperArm", "R Forearm", "R Hand", hand_r.origin, Vector3(-0.8, -1, -0.2), w_r); set_g("R Hand", hand_r.basis, w_r); curl("R", fist_r)
	if w_l > 0.0: limb("L UpperArm", "L Forearm", "L Hand", hand_l.origin, Vector3(0.8, -1, -0.2), w_l); set_g("L Hand", hand_l.basis, w_l); curl("L", fist_l)
	if look > 0.001: # la tête suit une cible, dans des limites humaines
		var hd := gp("Head"); var d := look_dir.normalized(); var y := clampf(atan2(d.x, d.z), -1.15, 1.15); var p := clampf(asin(clampf(d.y, -1, 1)), -0.6, 0.6); var cur := Vector3(0, 0, 1); var q := Quaternion(Vector3.UP, y) * Quaternion(Vector3.RIGHT, -p); q = Quaternion().slerp(q, look); rot_g("Neck", Quaternion().slerp(q, 0.4)); rot_g("Head", Quaternion().slerp(q, 0.6))
	if done.is_valid(): done.call()
