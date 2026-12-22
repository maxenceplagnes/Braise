extends SceneTree
func _init() -> void: scan.call_deferred()
func scan() -> void:
	var st := ["res://src"]; var n := 0; var bad := 0
	while st.size():
		var d: String = st.pop_back()
		for f in DirAccess.get_directories_at(d): st.append(d + "/" + f)
		for f in DirAccess.get_files_at(d):
			if f.ends_with(".gd"): n += 1; var s = load(d + "/" + f); if s == null or not s.can_instantiate(): bad += 1; print("KO ", d, "/", f)
	print("vérif : ", n, " scripts, ", bad, " en erreur"); quit(bad)
