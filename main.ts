// Salt & Sigils — Chart the Drowned Coast (Node 22, standard library only).
// The game is this directory's game/ folder: plain static files a desktop
// browser loads offline (game/index.html plus its ES modules and stylesheet,
// no library, no network request). This program hands the entry in: it copies
// game/ and screenshots/ from beside this file to /output and writes
// /output/dossier.json with the vendored make.fun library.
//
// Play locally by serving the repo root (e.g. `python3 -m http.server`) and
// opening game/index.html. Outside the grader's container,
// MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { closeSync, lstatSync, openSync, readdirSync, readSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's caps: text_max_bytes shapes the dossier text; the rest refuse
// an entry the scorer would refuse, so a local run fails exactly where the
// grader would (over 4 screenshots or one over 256 KiB; over 993 entries in
// game/, over 48 MiB of game files, or a game/ path over 1000 bytes).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`dossier.json written to ${out}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at its first refusal; list every problem we can find
  // locally (paths, counts, bytes) so one run shows all the fixes needed.
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  for (const line of refusalLines(out)) console.error(`  ${line}`);
  process.exitCode = 1;
}

/** Every cap/rule problem in the copied entry, one readable line each. */
function refusalLines(dir: string): string[] {
  const found: string[] = [];
  const isDir = (p: string): boolean => {
    try { return lstatSync(p).isDirectory(); } catch { return false; }
  };

  // game/: walk the tree the way the dossier builder does.
  const gameDir = join(dir, 'game');
  if (!isDir(gameDir)) {
    found.push('dossier: game/ is missing (it holds the static game, index.html at its root)');
  } else {
    let entries = 0;
    let bytes = 0;
    let hasIndex = false;
    const stack = [''];
    while (stack.length > 0) {
      const rel = stack.pop() as string;
      let names: string[] = [];
      try { names = readdirSync(rel === '' ? gameDir : join(gameDir, rel)); }
      catch { found.push(`dossier: game/${rel} cannot be read`); continue; }
      for (const name of names) {
        const path = rel === '' ? name : `${rel}/${name}`;
        entries++;
        if (Buffer.byteLength(path) > caps.game_path_max_bytes) {
          found.push(`dossier cap: game/${path} path is ${Buffer.byteLength(path)} bytes (max ${caps.game_path_max_bytes})`);
        }
        const st = lstatSync(join(gameDir, path));
        if (st.isDirectory()) stack.push(path);
        else if (st.isFile()) {
          bytes += st.size;
          if (path === 'index.html') hasIndex = true;
        } else {
          found.push(`dossier: game/${path} is a link or special file (plain files only)`);
        }
      }
    }
    if (entries > caps.game_max_files) found.push(`dossier cap: game/ has ${entries} entries (max ${caps.game_max_files})`);
    if (bytes > caps.game_max_bytes) found.push(`dossier cap: game/ files total ${bytes} bytes (max ${caps.game_max_bytes})`);
    if (!hasIndex) found.push('dossier: game/index.html is missing');
  }

  // screenshots/: 1-4 plain PNG/JPEG files, each within the byte cap.
  const shotsDir = join(dir, 'screenshots');
  if (!isDir(shotsDir)) {
    found.push('dossier: screenshots/ is missing (3 or 4 PNG/JPEG renders, first by name is the cover)');
  } else {
    const shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) found.push('dossier: screenshots/ holds no image');
    if (shots.length > caps.screenshots.max) {
      found.push(`dossier cap: screenshots/ has ${shots.length} files (max ${caps.screenshots.max}): ${shots.join(', ')}`);
    }
    for (const name of shots) {
      const path = join(shotsDir, name);
      const size = lstatSync(path).size;
      if (size > caps.screenshots.max_bytes) {
        found.push(`dossier cap: screenshots/${name} is ${size} bytes (max ${caps.screenshots.max_bytes})`);
      }
      const head = Buffer.alloc(8);
      const fd = openSync(path, 'r');
      try { readSync(fd, head, 0, 8, 0); } finally { closeSync(fd); }
      const isPng = head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47;
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!isPng && !isJpeg) found.push(`dossier: screenshots/${name} is neither PNG nor JPEG`);
    }
  }
  return found;
}
