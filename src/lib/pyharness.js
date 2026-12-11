// Code Python chargé une fois dans le moteur (Pyodide) : exécute le programme de l'élève dans un
// espace de noms neuf, puis les tests de l'exercice ; exécute aussi les requêtes SQL (sqlite3).
// Tout reste sur l'appareil.
export const HARNESS = String.raw`
import ast, math, json, sqlite3, traceback

def _epsi_repr(x):
    r = repr(x)
    return r if len(r) <= 300 else r[:297] + '...'

def _epsi_eq(a, b):
    if isinstance(b, bool) or isinstance(a, bool):
        return a is b
    if isinstance(a, (int, float)) and isinstance(b, (int, float)) and (isinstance(a, float) or isinstance(b, float)):
        if math.isinf(a) or math.isinf(b) or math.isnan(a) or math.isnan(b):
            return a == b
        return math.isclose(a, b, rel_tol=1e-6, abs_tol=1e-9)
    if isinstance(a, (list, tuple)) and isinstance(b, (list, tuple)):
        return type(a) is type(b) and len(a) == len(b) and all(_epsi_eq(x, y) for x, y in zip(a, b))
    if isinstance(a, dict) and isinstance(b, dict):
        return a.keys() == b.keys() and all(_epsi_eq(a[k], b[k]) for k in a)
    return a == b

def _epsi_err(e):
    if isinstance(e, SyntaxError):
        where = ' (ligne %s)' % e.lineno if e.lineno else ''
        return 'SyntaxError: %s%s' % (e.msg, where)
    lines = [f.lineno for f in traceback.extract_tb(e.__traceback__) if f.filename == '<eleve>']
    where = ' (ligne %d)' % lines[-1] if lines else ''
    msg = str(e)
    return '%s%s%s' % (type(e).__name__, ': ' + msg if msg else '', where)

def _epsi_case(expr, ns):
    tree = ast.parse(expr, mode='exec')
    env = dict(ns)
    body, last = tree.body[:-1], tree.body[-1]
    if body:
        exec(compile(ast.Module(body, []), '<test>', 'exec'), env)
    if isinstance(last, ast.Expr):
        return eval(compile(ast.Expression(last.value), '<test>', 'eval'), env)
    exec(compile(ast.Module([last], []), '<test>', 'exec'), env)
    return None

def _epsi_used(src):
    used = set()
    for n in ast.walk(ast.parse(src)):
        if isinstance(n, ast.Name):
            used.add(n.id)
        elif isinstance(n, ast.Attribute):
            used.add('.' + n.attr)
        elif isinstance(n, ast.Subscript) and isinstance(n.slice, ast.Slice) and n.slice.step is not None:
            used.add('[::-1]')
    return used

def _epsi_recursive(src, name):
    for n in ast.walk(ast.parse(src)):
        if isinstance(n, ast.FunctionDef) and n.name == name:
            return any(isinstance(c, ast.Call) and isinstance(c.func, ast.Name) and c.func.id == name for c in ast.walk(n))
    return False

def _epsi_exec(src):
    ns = {'__name__': '__main__'}
    exec(compile(src, '<eleve>', 'exec'), ns)
    return ns

def _epsi_run(src):
    try:
        _epsi_exec(src)
        return json.dumps({'error': None})
    except BaseException as e:
        return json.dumps({'error': _epsi_err(e)})

def _epsi_test(src, cases_json, forbid_json, rec):
    out = {'error': None, 'cases': [], 'forbidden': [], 'norec': False}
    try:
        used = _epsi_used(src)
    except SyntaxError as e:
        out['error'] = _epsi_err(e)
        return json.dumps(out)
    out['forbidden'] = [f for f in json.loads(forbid_json) if f in used]
    if rec and not _epsi_recursive(src, rec):
        out['norec'] = True
    try:
        ns = _epsi_exec(src)
    except BaseException as e:
        out['error'] = _epsi_err(e)
        return json.dumps(out)
    for expr, exp in json.loads(cases_json):
        try:
            got = _epsi_case(expr, ns)
            want = eval(exp, {'inf': math.inf})
            out['cases'].append({'expr': expr, 'ok': _epsi_eq(got, want), 'got': _epsi_repr(got), 'want': _epsi_repr(want)})
        except BaseException as e:
            out['cases'].append({'expr': expr, 'ok': False, 'err': _epsi_err(e)})
    return json.dumps(out)

def _epsi_sqlrun(schema, q):
    con = sqlite3.connect(':memory:')
    con.executescript(schema)
    cur = con.execute(q.strip().rstrip(';'))
    cols = [d[0] for d in cur.description] if cur.description else []
    rows = [list(r) for r in cur.fetchall()]
    con.close()
    return cols, rows

def _epsi_sql(schema, query, expected, ordered):
    try:
        cols, rows = _epsi_sqlrun(schema, query)
    except Exception as e:
        return json.dumps({'error': '%s: %s' % (type(e).__name__, e)})
    res = {'cols': cols, 'rows': rows[:200], 'n': len(rows)}
    if expected:
        wcols, want = _epsi_sqlrun(schema, expected)
        norm = lambda R: [[round(x, 6) if isinstance(x, float) else x for x in r] for r in R]
        a, b = norm(rows), norm(want)
        if not ordered:
            a, b = sorted(a, key=repr), sorted(b, key=repr)
        res['ok'] = a == b
        res['wantN'] = len(want)
        res['wantCols'] = len(wcols)
        if not res['ok'] and ordered and sorted(a, key=repr) == sorted(b, key=repr):
            res['order'] = True
    return json.dumps(res)
`;
