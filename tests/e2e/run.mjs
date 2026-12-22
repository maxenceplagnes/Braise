// Lance les tests dans un vrai navigateur : npm run test:e2e [nom…]
// Démarre le serveur de développement s'il ne tourne pas ; 3 suites à la fois.
// Il faut Playwright (pas dans les dépendances de l'appli) : npm i --no-save playwright && npx playwright install chromium
import { spawn } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const dir = fileURLToPath(new URL('.', import.meta.url)), root = fileURLToPath(new URL('../../', import.meta.url));
const HELPERS = ['fakefs.cjs', 'out.cjs', 'pdf.cjs'];
const want = process.argv.slice(2);
const suites = readdirSync(dir).filter((f) => f.endsWith('.cjs') && !HELPERS.includes(f) && (!want.length || want.includes(f.replace('.cjs', ''))));
const up = () => fetch('http://localhost:5173/').then((r) => r.ok, () => false);
let server = null;
if (!(await up())) {
  server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--port', '5173', '--strictPort'], { cwd: root, stdio: 'ignore' });
  for (let i = 0; i < 60 && !(await up()); i++) await new Promise((r) => setTimeout(r, 500));
}
let failed = 0;
const run = (f) => new Promise((done) => {
  let out = '';
  const p = spawn(process.execPath, [f], { cwd: dir });
  const t = setTimeout(() => { out += '\nFAIL trop long'; p.kill(); }, 600_000);
  p.stdout.on('data', (d) => { out += d; }); p.stderr.on('data', (d) => { out += d; });
  p.on('close', (code) => {
    clearTimeout(t);
    const bad = out.split('\n').filter((l) => /^(FAIL|PAGEERROR)/.test(l));
    if (code || bad.length) { failed++; console.log(`✖ ${f}\n   ${(bad.length ? bad : out.trim().split('\n').slice(-8)).join('\n   ')}`); } else console.log(`✔ ${f}`);
    done();
  });
});
const queue = [...suites];
await Promise.all([1, 2, 3].map(async () => { while (queue.length) await run(queue.shift()); }));
server?.kill();
console.log(failed ? `${failed} suite(s) en échec sur ${suites.length}` : `${suites.length} suites réussies`);
process.exit(failed ? 1 : 0);
