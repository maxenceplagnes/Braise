extends SceneTree
func _init() -> void: go.call_deferred()
func go() -> void:
	var n := 0
	for f in DirAccess.get_files_at("res://src/render"):
		if f.ends_with(".gdshader"): var m := ShaderMaterial.new(); m.shader = load("res://src/render/" + f); RenderingServer.get_shader_parameter_list(m.shader.get_rid()); n += 1; print("== ", f)
	print("shaders ", n); await process_frame; quit()
