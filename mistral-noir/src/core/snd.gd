extends Node
## Son : bruitages, moteurs, ambiances, radio, musique de mission, voix.
var cache := {}; var pool: Array[AudioStreamPlayer3D] = []; var pi := 0; var flat: Array[AudioStreamPlayer] = []; var fi := 0; var amb := {}; var eng: Array[AudioStreamPlayer3D] = []; var eng_t: Array[AudioStreamPlayer3D] = []; var skid: AudioStreamPlayer3D; var roll: AudioStreamPlayer; var air: AudioStreamPlayer; var sir: Array[AudioStreamPlayer3D] = []; var hornp: AudioStreamPlayer3D
var car: Car; var eng_k := ""; var radio := AudioStreamPlayer.new(); var mus := AudioStreamPlayer.new(); var mus2 := AudioStreamPlayer.new(); var mus_name := ""; var station := 0; var show_radio := 0.0; var voice := AudioStreamPlayer.new(); var voice3 := AudioStreamPlayer3D.new(); var duck := 0.0; var tk := 0; var gull := 8.0; var near_t := 0.0; var near: Array = []; var lines := {}; var barks := {}; var fxv := {}; var radio_off := false; var last_at := {}; var st_pos := {}
const ST := [{n = "Radio Mistral", t = ["neon", "minuit", "horizon"]}, {n = "Sud FM", t = ["bitume", "calanque", "quartier"]}, {n = "Grand Large", t = ["valse", "ressac"]}, {n = "Radio coupée", t = []}]
const RPM := [950.0, 2600.0, 4600.0, 7000.0]
func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	for i in 40: var p := AudioStreamPlayer3D.new(); p.bus = "Effets"; p.unit_size = 9.0; p.max_distance = 170; p.attenuation_filter_cutoff_hz = 6000; p.panning_strength = 0.8; add_child(p); pool.append(p)
	for i in 8: var p := AudioStreamPlayer.new(); p.bus = "Effets"; add_child(p); flat.append(p)
	for i in 4: eng.append(_l3(7.0))
	for i in 4: eng_t.append(_l3(4.0))
	for i in 3: sir.append(_l3(16.0, 400.0))
	skid = _l3(9.0); hornp = _l3(12.0); roll = _l2("roule"); air = _l2("air"); for k in ["ville", "mer", "vent", "pluie", "cigales", "grillons"]: amb[k] = _l2(k)
	for p in [radio, mus, mus2]: p.bus = "Musique"; add_child(p)
	radio.finished.connect(_radio_next); voice.bus = "Voix"; add_child(voice); voice3.bus = "Voix"; voice3.unit_size = 7; voice3.max_distance = 90; add_child(voice3)
	if FileAccess.file_exists("res://assets/voice/lignes.json"): lines = JSON.parse_string(FileAccess.get_file_as_string("res://assets/voice/lignes.json"))
	for id in lines: var L: Dictionary = lines[id]; if L.has("k"): (barks if L.k == "bark" else fxv).get_or_add(L.g, []).append(id)
func _l3(u: float, m := 130.0) -> AudioStreamPlayer3D: var p := AudioStreamPlayer3D.new(); p.bus = "Effets"; p.unit_size = u; p.max_distance = m; p.volume_db = -80; p.doppler_tracking = AudioStreamPlayer3D.DOPPLER_TRACKING_IDLE_STEP; add_child(p); return p
func _l2(k: String) -> AudioStreamPlayer: var p := AudioStreamPlayer.new(); p.bus = "Effets"; p.volume_db = -80; p.stream = st("loops/" + k, true); add_child(p); return p
func st(path: String, lp := false) -> AudioStream:
	if cache.has(path): return cache[path]
	var f := "res://assets/audio/%s.ogg" % path if not path.begins_with("voice/") else "res://assets/%s.ogg" % path; var s: AudioStream = load(f) if ResourceLoader.exists(f) else null
	if s is AudioStreamOggVorbis: s.loop = lp
	cache[path] = s; return s
func at(n: String, p: Vector3, db := 0.0, pitch := 1.0) -> void:
	var c := get_viewport().get_camera_3d(); var big := n in ["pistolet", "smg", "pompe", "fusil", "explosion", "choc", "klaxon"]; if c and c.global_position.distance_to(p) > (380.0 if big else 70.0): return
	var now := Time.get_ticks_msec(); if now - last_at.get(n, -999) < 25 and not big: return
	last_at[n] = now; var s := st("sfx/" + n); if s == null: return
	var a := pool[pi]; pi = (pi + 1) % pool.size(); a.stream = s; a.global_position = p; a.volume_db = db; a.pitch_scale = pitch * lerpf(1.0, Engine.time_scale, 0.45); a.unit_size = 22.0 if big else 7.0; a.max_distance = 420 if big else 80; a.play()
func ui(n: String, db := 0.0) -> void: var s := st("sfx/" + n); if s: var a := flat[fi]; fi = (fi + 1) % flat.size(); a.stream = s; a.volume_db = db - 4.0; a.pitch_scale = 1.0; a.play()
func thunder(d: float) -> void: ui("tonnerre1" if d < 900 else "tonnerre2", lerpf(8.0, -3.0, clampf(d / 1800.0, 0, 1)))
func voice_fx(n: String, p: Vector3) -> void: var L: Array = fxv.get(n, []); if L.size(): var s := st("voice/" + L.pick_random()); if s: var a := pool[pi]; pi = (pi + 1) % pool.size(); a.stream = s; a.global_position = p; a.volume_db = -2; a.pitch_scale = randf_range(0.94, 1.07); a.unit_size = 7; a.max_distance = 70; a.play()
func bark(k: String, p: Vector3, h: Human = null) -> void:
	var sx := "_f" if h and h.female else "_m"; var L: Array = barks.get(k + sx, barks.get(k, [])); if L.is_empty() or voice.playing: return
	var id: String = L.pick_random(); if p == Vector3.INF: ui_voice(id); return
	voice3.stream = st("voice/" + id); voice3.global_position = p; voice3.pitch_scale = randf_range(0.95, 1.05); voice3.volume_db = 0; voice3.play(); if h: h.speak(lines[id].get("v", []))
func ui_voice(id: String) -> void: voice.stream = st("voice/" + id); voice.volume_db = -3; voice.play()
func say(id: String) -> float: ## réplique de scène ; renvoie sa durée
	var s := st("voice/" + id); if s == null: return 0.0
	voice3.stop(); voice.stream = s; voice.volume_db = 2.0; voice.play(); duck = s.get_length() + 0.3; return s.get_length()
func hush() -> void: voice.stop(); voice3.stop(); duck = 0.0
func loop3d(n: String, on: Node3D, db := 0.0, r := 40.0) -> AudioStreamPlayer3D: var p := AudioStreamPlayer3D.new(); p.bus = "Effets"; p.stream = st("loops/" + n, true); p.unit_size = r * 0.5; p.max_distance = r * 7; p.volume_db = db; p.autoplay = true; on.add_child(p); return p
func pause(on: bool) -> void:
	for p in flat: p.stream_paused = false
	for p in pool + eng + eng_t + sir + [skid, hornp, voice3]: p.stream_paused = on
	for p in [roll, air, voice]: p.stream_paused = on
# --- voiture ---
func family(k: String) -> String: return {"heros": "heros", "coupe": "heros", "suv": "diesel", "fourgon": "diesel"}.get(k, "normal")
func enter_car(c: Car) -> void: car = c; _eng(family(c.kind)); if not radio_off and mus_name == "": _radio_play()
func leave_car(_c: Car) -> void: car = null; for p in eng: p.stop()
func _eng(f: String) -> void: for i in 4: eng[i].stream = st("loops/moteur_%s_%d" % [f, i], true); eng[i].volume_db = -80; eng[i].play()
func horn(c: Car, on: bool) -> void:
	if c.police: return
	if on and not hornp.playing: hornp.stream = st("sfx/klaxon"); hornp.volume_db = 0; hornp.play()
	hornp.global_position = c.global_position
func _engine(dt: float) -> void:
	if car == null or not is_instance_valid(car): return
	var r := clampf(car.rpm, 700, 8200); var load := clampf(car.throttle, 0, 1); var base := 1.0 if car.kind != "coupe" else 0.86; var pos := car.global_position
	for i in 4:
		var w := 0.0; var x := r; if i == 0: w = 1.0 - clampf((x - RPM[0]) / (RPM[1] - RPM[0]), 0, 1)
		elif i == 3: w = clampf((x - RPM[2]) / (RPM[3] - RPM[2]), 0, 1)
		else: w = clampf((x - RPM[i - 1]) / (RPM[i] - RPM[i - 1]), 0, 1) * (1.0 - clampf((x - RPM[i]) / (RPM[i + 1] - RPM[i]), 0, 1))
		eng[i].global_position = pos; eng[i].pitch_scale = clampf(r / RPM[i] * base, 0.3, 3.0) * lerpf(1.0, Engine.time_scale, 0.4); eng[i].volume_db = linear_to_db(maxf(0.0001, sqrt(w) * (0.34 + 0.55 * load) * (1.0 if car.engine_on else 0.0)))
	var sl := 0.0; for s in car.slip: sl = maxf(sl, s)
	_set3(skid, "pneus", pos, clampf(sl * 1.1 - 0.25, 0, 0.8) * clampf(car.speed / 6.0, 0, 1) * (1.0 - G.sky.wet * 0.6), 0.85 + car.speed * 0.006)
	_set2(roll, clampf(car.speed / 40.0, 0, 1) * 0.42 * float(car.grounded > 0), 0.7 + car.speed * 0.012); _set2(air, pow(clampf(car.speed / 60.0, 0, 1), 1.6) * 0.65, 0.8 + car.speed * 0.008)
func _set3(p: AudioStreamPlayer3D, n: String, pos: Vector3, v: float, pitch := 1.0) -> void:
	p.global_position = pos; if v < 0.01: if p.playing: p.stop()
	if v < 0.01: return
	if not p.playing or p.get_meta("n", "") != n: p.stream = st("loops/" + n, true); p.set_meta("n", n); p.play(randf() * 0.5)
	p.volume_db = linear_to_db(v); p.pitch_scale = clampf(pitch, 0.3, 3.0)
func _set2(p: AudioStreamPlayer, v: float, pitch := 1.0) -> void:
	if v < 0.008: if p.playing: p.stop()
	if v < 0.008: return
	if not p.playing: p.play(randf() * 2.0)
	p.volume_db = linear_to_db(v); p.pitch_scale = clampf(pitch, 0.4, 2.5)
func _others(cam: Vector3) -> void: ## moteurs et sirènes du voisinage
	near_t -= 1; if near_t <= 0:
		near_t = 12; near = get_tree().get_nodes_in_group("autos").filter(func(c: Car) -> bool: return c != car and c.engine_on and not c.wreck and (c.speed > 0.6 or c.siren) and c.global_position.distance_to(cam) < 260); near.sort_custom(func(a: Car, b: Car) -> bool: return a.global_position.distance_squared_to(cam) < b.global_position.distance_squared_to(cam))
	var e := 0; var s := 0
	for c in near:
		if not is_instance_valid(c): continue
		if e < 4 and c.global_position.distance_to(cam) < 60: _set3(eng_t[e], "moteur_%s_1" % family(c.kind), c.global_position, 0.32, 0.5 + c.speed * 0.035); e += 1
		if c.siren and s < 3: _set3(sir[s], "sirene", c.global_position, 0.75, 1.0 + 0.01 * s); s += 1
	while e < 4: eng_t[e].stop(); e += 1
	while s < 3: sir[s].stop(); s += 1
# --- ambiance ---
func _ambience(dt: float) -> void:
	var c := get_viewport().get_camera_3d(); if c == null or G.sky == null or G.world == null or not G.playing: for k in amb: _set2(amb[k], 0.0)
	if c == null or G.sky == null or G.world == null or not G.playing: return
	var p := c.global_position; var town := clampf((560.0 - p.x) / 60.0, 0, 1) * clampf(1.0 - p.y / 90.0, 0.2, 1); var coast := clampf(1.0 - absf(p.z - 300.0) / 130.0, 0, 1) if p.x < 540 else clampf(1.0 - p.y / 120.0, 0.25, 0.9); var ins := 0.4 if car else 1.0; var day: float = 1.0 - G.sky.night; var hot := clampf(1.0 - G.sky.rain * 4.0, 0, 1)
	_set2(amb.ville, 0.30 * town * ins * (0.55 + 0.45 * day)); _set2(amb.mer, 0.42 * coast * ins); _set2(amb.vent, clampf(G.sky.wind * 0.35 + clampf(p.y / 200.0, 0, 0.3), 0, 0.6) * (0.5 + 0.5 * coast) * ins); _set2(amb.pluie, sqrt(G.sky.rain) * 0.55 * (0.7 if car else 1.0)); _set2(amb.cigales, 0.16 * day * hot * ins * (1.0 if p.x > 540 else 0.12) * float(G.sky.hour > 9 and G.sky.hour < 20)); _set2(amb.grillons, 0.14 * G.sky.night * hot * ins * (1.0 if p.x > 540 else 0.25))
	gull -= dt; if gull < 0: gull = randf_range(7, 22); if coast > 0.3 and day > 0.5: at("mouette%d" % randi_range(1, 3), p + Vector3(randf_range(-30, 30), 18, randf_range(-30, 30)), -2)
# --- radio et musique ---
func station_name() -> String: return ST[station].n
func next_station() -> void: st_pos[station] = [radio.stream, radio.get_playback_position()]; station = (station + 1) % ST.size(); show_radio = 3.5; ui("menu"); _radio_play()
func _radio_play() -> void:
	show_radio = 3.5; var T: Array = ST[station].t; if T.is_empty() or mus_name != "": radio.stop(); return
	if st_pos.has(station) and st_pos[station][0]: radio.stream = st_pos[station][0]; radio.play(st_pos[station][1]); return
	radio.stream = st("music/" + T.pick_random()); if radio.stream: radio.play(randf_range(0, 60) if randf() < 0.8 else 0.0)
func _radio_next() -> void: ## un morceau, puis une fois sur deux l'animateur
	var T: Array = ST[station].t; if T.is_empty() or car == null: return
	var dj := range(1, 4).map(func(i: int) -> String: return "dj%d_%d" % [station + 1, i]).filter(func(k: String) -> bool: return lines.has(k) and k != dj_last)
	if not on_dj and dj.size() and randf() < 0.55: on_dj = true; dj_last = dj.pick_random(); radio.stream = st("voice/" + dj_last)
	else: on_dj = false; var N := T.filter(func(k: String) -> bool: return k != song); song = (N if N.size() else T).pick_random(); radio.stream = st("music/" + song)
	if radio.stream: radio.play()
var on_dj := false; var dj_last := ""; var song := ""
func music(n: String, fade := 1.5, lp := true) -> void: ## musique de mission ; "" pour arrêter
	if n == mus_name: return
	mus_name = n; var old := mus; mus = mus2; mus2 = old; if old.playing: var tw := create_tween(); tw.tween_property(old, "volume_db", -60.0, fade); tw.tween_callback(old.stop)
	if n != "": mus.stream = st("music/" + n, lp); if mus.stream: mus.volume_db = -40; mus.play(); create_tween().tween_property(mus, "volume_db", 0.0, fade)
	if n != "": radio.stop()
	elif car and not radio_off: _radio_play()
func _process(dt: float) -> void:
	show_radio -= dt; duck = maxf(0.0, duck - dt); if get_tree().paused: return
	var b := AudioServer.get_bus_index("Musique"); var tgt: float = linear_to_db(maxf(0.0001, G.cfg.music * (0.42 if duck > 0 else 1.0))) - 5.0; AudioServer.set_bus_volume_db(b, move_toward(AudioServer.get_bus_volume_db(b), tgt, dt * 40.0))
	var c := get_viewport().get_camera_3d(); if c: _others(c.global_position)
	_engine(dt); if car == null: _set3(skid, "pneus", Vector3.ZERO, 0.0); _set2(roll, 0); _set2(air, 0)
	_ambience(dt); if radio.playing and car == null: radio.stop()
