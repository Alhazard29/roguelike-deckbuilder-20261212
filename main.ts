// Emberfall hand-in program (Node 22, standard library only).
//
// The game itself is the static site under game/ (index.html plus ES
// modules, no build step, no network). This program copies game/ and
// screenshots/ from beside itself into the output directory and writes
// dossier.json there with the kit's vendored buildDossier, under the
// scorer's caps. Outside the grader, MAKEFUN_OUTPUT_DIR stands in for
// /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play locally by serving game/ with any static server, e.g.
//   npx serve game        (or python3 -m http.server -d game 8080)
//
// It only creates directories and writes files inside the output
// directory; it never chmods or chowns anything, because the grader's
// output directory is writable but not owned by the running user.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const here: string = fileURLToPath(new URL('.', import.meta.url));
const out: string = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function handIn(): void {
  mkdirSync(out, { recursive: true });
  cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  if (existsSync(join(here, 'screenshots'))) {
    cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
  }
  try {
    writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
    console.log('Emberfall: game/, screenshots/ and dossier.json written to ' + out);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error('Emberfall: dossier refused: ' + err.message);
      process.exitCode = 1;
      return;
    }
    throw err;
  }
}

handIn();
