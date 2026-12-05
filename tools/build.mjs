// Build the static site into dist/ (git-ignored) for the Worker's ASSETS binding (server/wrangler.jsonc).
// Copies only what the site serves: the page, the shell scripts, the four games, their art and the sounds.
// Leaves out art sources (src/ folders), Python cutters and notes (*.py, *.md).
// Run from the repo root: node tools/build.mjs   then: cd server && npx wrangler deploy
import { cpSync, rmSync, mkdirSync, existsSync, statSync, readdirSync } from 'node:fs';
import { join, dirname, basename, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'dist');
const GAMES = ['brew', 'zingers', 'oddone', 'palette'];
const FILES = ['index.html', 'app.js', 'style.css', 'demo.js', 'games/index.js'];
const DIRS = GAMES.map(g => 'games/' + g)
  .concat(['brew', 'brewcards', 'emoji', 'icons', 'zingers', 'oddone', 'palette'].map(a => 'art/' + a), ['sounds']);
const SKIP_EXT = new Set(['.py', '.md', '.psd', '.xcf', '.kra']);
const keep = src => {
  const b = basename(src);
  if (statSync(src).isDirectory()) return b !== 'src' && !b.startsWith('.') && b !== '__pycache__';
  return !SKIP_EXT.has(extname(b).toLowerCase()) && !b.startsWith('.') && !b.startsWith('_');
};

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
let n = 0, bytes = 0;
const count = p => { if (statSync(p).isDirectory()) readdirSync(p).forEach(f => count(join(p, f))); else { n++; bytes += statSync(p).size; } };
for (const f of FILES) { mkdirSync(dirname(join(OUT, f)), { recursive: true }); cpSync(join(ROOT, f), join(OUT, f)); }
for (const d of DIRS) { if (existsSync(join(ROOT, d))) cpSync(join(ROOT, d), join(OUT, d), { recursive: true, filter: keep }); }
count(OUT);
console.log('dist/: ' + n + ' files, ' + (bytes / 1048576).toFixed(1) + ' MB');
