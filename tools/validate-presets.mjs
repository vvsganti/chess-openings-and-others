#!/usr/bin/env node
/**
 * Validates src/data/presets.ts without compiling TypeScript: it reads the
 * file as text, pulls out each authored line's `name` + `san` array, and
 * replays every SAN through chess.js to confirm it is legal AND canonical
 * (the SAN chess.js echoes back matches the authored string exactly).
 *
 * Usage: node tools/validate-presets.mjs
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Chess } from 'chess.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const presetsPath = join(__dirname, '..', 'src', 'data', 'presets.ts');

let source;
try {
  source = readFileSync(presetsPath, 'utf8');
} catch (err) {
  console.error(`Could not read ${presetsPath}: ${err.message}`);
  process.exit(1);
}

// Restrict the scan to the PRESET_LINES declaration: that is the only region
// containing raw `san: [...]` array literals (PRESET_OPENINGS builds trees
// from those lines via linesToTree, it has no san arrays of its own).
const startMarker = 'export const PRESET_LINES';
const endMarker = 'export const PRESET_OPENINGS';
const startIdx = source.indexOf(startMarker);
const endIdx = source.indexOf(endMarker);
if (startIdx === -1 || endIdx === -1 || endIdx <= startIdx) {
  console.error(
    'Could not locate the "export const PRESET_LINES" / "export const PRESET_OPENINGS" markers in src/data/presets.ts.'
  );
  process.exit(1);
}
const linesSection = source.slice(startIdx, endIdx);

// Each authored line is `{ name: '...', eco: '...', san: [...], ... }` with
// `name` always preceding its own `san` array and no other `name:` field in
// between, so pairing the first `name:` with the next `san:` is safe.
const lineRe = /name:\s*(['"])((?:\\.|(?!\1).)*)\1[\s\S]*?san:\s*(\[[^\]]*\])/g;

let match;
let count = 0;
const errors = [];

while ((match = lineRe.exec(linesSection)) !== null) {
  const lineName = match[2];
  const arrayLiteral = match[3];

  let sans;
  try {
    // The literal is plain JS array syntax (quoted strings); evaluate it
    // directly rather than re-implementing a parser.
    sans = new Function(`"use strict"; return (${arrayLiteral});`)();
  } catch (err) {
    errors.push(`Line "${lineName}": could not parse its san array (${err.message}).`);
    continue;
  }

  if (!Array.isArray(sans) || sans.length === 0 || !sans.every((s) => typeof s === 'string')) {
    errors.push(`Line "${lineName}": san array is empty or not an array of strings.`);
    continue;
  }

  const chess = new Chess();
  for (let ply = 0; ply < sans.length; ply++) {
    const san = sans[ply];
    let move = null;
    try {
      move = chess.move(san);
    } catch {
      move = null;
    }
    if (!move) {
      errors.push(`Line "${lineName}", ply ${ply}: "${san}" is illegal in this position.`);
      break;
    }
    if (move.san !== san) {
      errors.push(
        `Line "${lineName}", ply ${ply}: "${san}" is not canonical — chess.js returned "${move.san}".`
      );
      break;
    }
  }

  count++;
}

if (count === 0) {
  console.error(
    'No preset lines were found in src/data/presets.ts — the file format may have drifted from what this validator expects.'
  );
  process.exit(1);
}

if (errors.length > 0) {
  for (const message of errors) console.error(message);
  process.exit(1);
}

console.log(`ok — ${count} lines validated`);
