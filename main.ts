// Chain-Reaction Physics Lab: entrypoint.
// Copies game/ and screenshots/ to the output directory and writes
// /output/dossier.json with buildDossier from vendor/makefun-game.ts.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output.
// Node 22 standard library only. Deterministic: same repo, same bytes.
import { buildDossier } from './vendor/makefun-game.ts';
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = resolve(join(fileURLToPath(import.meta.url), '..'));
const outEnv = process.env.MAKEFUN_OUTPUT_DIR;
const outDir = outEnv === undefined || outEnv === '' ? '/output' : resolve(outEnv);

function copyTree(src, dest) {
  const present = existsSync(src);
  if (present === false) return 0;
  cpSync(src, dest, { recursive: true });
  return 1;
}

function main() {
  mkdirSync(outDir, { recursive: true });
  const gameDest = join(outDir, 'game');
  const shotsDest = join(outDir, 'screenshots');
  rmSync(gameDest, { recursive: true, force: true });
  rmSync(shotsDest, { recursive: true, force: true });
  const gameCopied = copyTree(join(repoRoot, 'game'), gameDest);
  const shotsCopied = copyTree(join(repoRoot, 'screenshots'), shotsDest);
  const dossier = buildDossier(outDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
  });
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  const report = {
    output: outDir,
    game: gameCopied,
    screenshots: shotsCopied,
    dossierBytes: dossier.length,
  };
  console.log(JSON.stringify(report));
  return report;
}

const ran = main();
export default ran;
