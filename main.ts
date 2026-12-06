// The Last Lantern — entry hand-in program (Node 22, stdlib only).
//
// Copies game/ and screenshots/ from this repository into the output
// directory and writes output/dossier.json with buildDossier from the
// kit's library (vendor/makefun-game.ts, copied unchanged).
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output.
// The program is deterministic: two runs write byte-identical output.
//
// The output directory itself is never removed. On the grader it is a
// mount: deleting the directory would detach the mount, and the hand-in
// would land somewhere the grader never reads. So the program only
// clears the entries inside the directory, then copies the fresh files
// in. When the directory does not exist yet, it is created first.
import { cpSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

// Create the output directory when it is missing, then empty only
// what is inside it — the directory itself always stays in place.
mkdirSync(outDir, { recursive: true });
for (const entry of readdirSync(outDir)) {
  rmSync(join(outDir, entry), { recursive: true, force: true });
}

cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });
cpSync(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'), {
  recursive: true
});

writeFileSync(
  join(outDir, 'dossier.json'),
  buildDossier(outDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000
  })
);

// A short human-readable summary of what was handed in.
const gameFiles = readdirSync(join(outDir, 'game'), { recursive: true });
console.log(`wrote ${outDir}/dossier.json (${gameFiles.length} game entries)`);
