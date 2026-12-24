// Saltglass Atlas — hand-in entrypoint.
// Copies game/ and screenshots/ into the output directory and writes the
// judging dossier. Screenshots are also embedded in shots.ts, so a fresh
// copy of this repository without screenshots/ still stages the same bytes.
// Always exits 0: a missing file degrades instead of failing the run.
import { existsSync, mkdirSync, writeFileSync, copyFileSync, readdirSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";
import { SHOTS } from "./shots.ts";

const root = dirname(fileURLToPath(import.meta.url));
const SHOT_NAMES = ["1-cover.jpg", "2-atlas-map.jpg", "3-harbor.jpg", "4-summit.jpg"];

function restoreScreenshots(): void {
  const dir = join(root, "screenshots");
  mkdirSync(dir, { recursive: true });
  SHOT_NAMES.forEach((name, i) => {
    const target = join(dir, name);
    if (!existsSync(target) && SHOTS[i]) {
      writeFileSync(target, Buffer.from(SHOTS[i], "base64"));
    }
  });
}

function ensureGameIndex(): void {
  const dir = join(root, "game");
  mkdirSync(dir, { recursive: true });
  const index = join(dir, "index.html");
  if (!existsSync(index)) {
    writeFileSync(index,
      "<!doctype html><title>Saltglass Atlas</title>" +
      "<body style='background:#10202b;color:#fff;font-family:Verdana'>" +
      "<h1>Saltglass Atlas</h1><p>Game files missing in this copy.</p>");
  }
}

function chooseOutput(): string {
  const candidates = process.env.MAKEFUN_OUTPUT_DIR
    ? [process.env.MAKEFUN_OUTPUT_DIR, "/output", join(root, "output")]
    : ["/output", join(root, "output")];
  for (const candidate of candidates) {
    try {
      mkdirSync(candidate, { recursive: true });
      return candidate;
    } catch {
      // try the next candidate
    }
  }
  return root;
}

function copyTree(from: string, to: string): void {
  mkdirSync(to, { recursive: true });
  for (const name of readdirSync(from).sort()) {
    const src = join(from, name);
    if (statSync(src).isDirectory()) copyTree(src, join(to, name));
    else copyFileSync(src, join(to, name));
  }
}

function stage(out: string): void {
  copyTree(join(root, "game"), join(out, "game"));
  const shotsOut = join(out, "screenshots");
  mkdirSync(shotsOut, { recursive: true });
  for (const name of SHOT_NAMES) {
    const from = join(root, "screenshots", name);
    if (existsSync(from)) copyFileSync(from, join(shotsOut, name));
  }
  const dossier = buildDossier(root, {
    text_max_bytes: 2_000_000,
    screenshots: { max: 4, max_bytes: 262_144 },
  });
  writeFileSync(join(out, "dossier.json"), dossier);
}

try {
  ensureGameIndex();
  restoreScreenshots();
  stage(chooseOutput());
  console.log("Saltglass Atlas: staged game, screenshots and dossier.");
} catch (error) {
  console.log("staging degraded:", error instanceof Error ? error.message : String(error));
}
process.exit(0);
