class_name Peds extends Node3D
## Passants autour du joueur : apparition, recyclage, réactions, petites phrases.
var list: Array[Npc] = []; var cd := 0.0; var density := 1.0; var last_say := 0.0; var loaded := {}; const F := ["pf01", "pf02", "pf03", "pf04", "pf05", "pf06", "pf07", "pf08", "pf09", "pf10", "pf11", "pf12", "pf13", "pf14", "pf15", "pf16", "pf17", "pf18", "pf19", "pf20", "pf21", "pf22"]; var models: Array[String] = []; var loading: Array[String] = []; var enabled := true
func _ready() -> void:
	var d := DirAccess.get_files_at("res://assets/chars"); var all := {}; for f in d: if f.begins_with("p") and f.ends_with(".json"): all[f.get_basename()] = 1
	loading.assign(all.keys()); loading.shuffle(); loading = loading.slice(0, 8 + 10 * int(G.cfg.quality))
func _load() -> void: # charge un nouveau visage à la fois, en arrière-plan
	if loading.is_empty(): return
	var m := loading[0]; var L := ["res://assets/chars/%s.glb" % m]; for x in ["body_c.jpg", "body_n.jpg", "body_s.jpg", "head_c.jpg", "head_n.jpg", "head_s.jpg", "opacity.webp"]: if ResourceLoader.exists("res://assets/chars/%s_%s" % [m, x]): L.append("res://assets/chars/%s_%s" % [m, x])
	if not loaded.has(m): loaded[m] = []; for p in L: ResourceLoader.load_threaded_request(p)
	for p in L: if ResourceLoader.load_threaded_get_status(p) == ResourceLoader.THREAD_LOAD_IN_PROGRESS: return
	for p in L: loaded[m].append(ResourceLoader.load_threaded_get(p))
	models.append(m); loading.remove_at(0)
func _physics_process(dt: float) -> void:
	_load(); cd -= dt; last_say -= dt; if cd > 0 or not enabled or models.is_empty() or G.player == null: return
	cd = 0.12; var c: Vector3 = G.player.pos(); var night: float = G.sky.night; var hr: float = G.sky.hour; var want := int(G.q().peds * density * (1.0 - 0.55 * float(hr < 6.5 or hr > 23.0)) * (1.0 - 0.5 * clampf(G.sky.rain * 1.5, 0, 1)))
	for i in range(list.size() - 1, -1, -1): var n := list[i]; if not is_instance_valid(n) or n.dead: list.remove_at(i); continue
	for n in list: if n.global_position.distance_to(c) > (125.0 if n.st != "fuit" else 90.0): list.erase(n); n.queue_free(); break
	if list.size() < want: spawn(c, night)
func spawn(c: Vector3, night: float) -> void:
	var near := list.size() < 6; var s: Array = G.game.roads.foot_spawn(c, 48.0 if not near else 30.0, 105.0); if s.is_empty(): return
	var cam: Camera3D = G.cam.cam; var p: Vector3 = s[2]; if cam.global_position.distance_to(p) < 65.0 and cam.is_position_in_frustum(p + Vector3.UP): return
	var n := Npc.new(); n.position = p; add_child(n); n.setup(models.pick_random()); n.from = s[0]; n.to = s[1]; n.st = "marche"; n.spd = randf_range(1.15, 1.65) * (1.3 if G.sky.rain > 0.3 else 1.0); n.way = PackedVector3Array([p, G.game.roads.foot[s[1]].p]); n.wi = 1; list.append(n); n.reset_physics_interpolation()
	if randf() < 0.16: n.st = "flane"; n.tm = randf_range(8, 25); n.idle_act = ["cell_phone_talk_01", "cell_phone_textmessage", "idle_look_around_01", "idle_waiting_01"].pick_random(); n.rotation.y = randf() * TAU
func scare(p: Vector3, r: float) -> void: for n in list: if is_instance_valid(n) and n.global_position.distance_to(p) < r: n.panic(p)
func clear() -> void:
	for n in list: if is_instance_valid(n): n.queue_free()
	list.clear()
func shout(p: Vector3, kind: String, h: Human = null) -> void: ## réplique d'ambiance
	if last_say > 0: return
	last_say = 2.5; Snd.bark(kind, p, h)
