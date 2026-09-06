/**
 * Pure chess helpers built on chess.js. No React, no store access.
 *
 * chess.js v1's `.move()` throws on illegal input, so every call site here
 * that accepts untrusted SAN/coordinates wraps it in try/catch and either
 * rethrows (documented as "throws") or converts to `null`/`false` per the
 * contract for that function.
 */
import { Chess, DEFAULT_POSITION, type Move, type Square } from 'chess.js';
import type { Color, MoveCoords, SquareName } from '../types';

export const START_FEN: string = DEFAULT_POSITION;

/**
 * Module-level memoization caches, keyed by `sans.join('|')`. `verboseLine`
 * is called on every render tick in practice mode, so results are cached and
 * capped to avoid unbounded growth across a long session.
 */
const CACHE_CAP = 500;
const verboseLineCache = new Map<string, Move[]>();

function cacheSet<T>(cache: Map<string, T>, key: string, value: T): void {
  if (cache.size >= CACHE_CAP && !cache.has(key)) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey !== undefined) cache.delete(oldestKey);
  }
  cache.set(key, value);
}

/** Replay a SAN line from startpos. Returns null if any move is illegal. */
export function replayLine(sans: string[]): { fen: string; moves: Move[] } | null {
  try {
    const moves = verboseLine(sans);
    return { fen: sans.length === 0 ? START_FEN : moves[moves.length - 1].after, moves };
  } catch {
    return null;
  }
}

/** FEN after the first `sans.length` plies. Returns START_FEN for []. Throws on illegal SAN. */
export function fenAfter(sans: string[]): string {
  if (sans.length === 0) return START_FEN;
  const moves = verboseLine(sans);
  return moves[moves.length - 1].after;
}

/** Verbose chess.js Move objects for a (legal) SAN line. Throws on illegal SAN. Memoized by joined SAN key. */
export function verboseLine(sans: string[]): Move[] {
  const key = sans.join('|');
  const cached = verboseLineCache.get(key);
  if (cached) return cached;

  const chess = new Chess();
  const moves: Move[] = [];
  for (const san of sans) {
    moves.push(chess.move(san));
  }
  cacheSet(verboseLineCache, key, moves);
  return moves;
}

/** Side to move in a FEN. */
export function turnOf(fen: string): Color {
  return new Chess(fen).turn();
}

/** Legal destination squares for the piece on `square` (empty array if none/empty square). */
export function legalTargets(fen: string, square: SquareName): SquareName[] {
  try {
    const chess = new Chess(fen);
    const moves = chess.moves({ square: square as Square, verbose: true });
    return moves.map((m) => m.to);
  } catch {
    return [];
  }
}

/** True if moving from→to in this position is a pawn promotion. */
export function isPromotion(fen: string, from: SquareName, to: SquareName): boolean {
  try {
    const chess = new Chess(fen);
    const moves = chess.moves({ square: from as Square, verbose: true });
    return moves.some((m) => m.to === to && m.isPromotion());
  } catch {
    return false;
  }
}

/** Try a coordinate move; returns the SAN + resulting FEN + verbose move, or null if illegal. */
export function tryMove(
  fen: string,
  move: MoveCoords
): { san: string; fen: string; move: Move } | null {
  try {
    const chess = new Chess(fen);
    const result = chess.move({ from: move.from, to: move.to, promotion: move.promotion });
    return { san: result.san, fen: chess.fen(), move: result };
  } catch {
    return null;
  }
}

/** Strip trailing check/mate/annotation glyphs and normalize castling notation for tolerant comparison. */
function normalizeSan(san: string): string {
  return san.replace(/0-0-0/g, 'O-O-O').replace(/0-0/g, 'O-O').replace(/[+#!?]/g, '');
}

/** Compare two SANs tolerantly: exact match, or match after stripping +/#/!? suffixes and normalizing 0-0→O-O. */
export function sanEquals(a: string, b: string): boolean {
  return a === b || normalizeSan(a) === normalizeSan(b);
}

/** {from,to} of the last move of a SAN line, or null for []. */
export function lastMoveOf(sans: string[]): { from: SquareName; to: SquareName } | null {
  if (sans.length === 0) return null;
  const moves = verboseLine(sans);
  const last = moves[moves.length - 1];
  return { from: last.from, to: last.to };
}

/** "1. e4 e5 2. Nf3 …" — numbered PGN-ish movetext for a SAN line (no headers). */
export function movetext(sans: string[]): string {
  const parts: string[] = [];
  for (let i = 0; i < sans.length; i++) {
    if (i % 2 === 0) parts.push(`${i / 2 + 1}.`);
    parts.push(sans[i]);
  }
  return parts.join(' ');
}

/**
 * Tokenize PGN-ish movetext into bare SAN tokens: strips [header] tags,
 * {comments}, ;line-comments, $NAGs, move numbers (glued or not), game
 * results, and !?-style annotation suffixes; normalizes 0-0 castling to O-O.
 * Purely lexical — legality is checked separately (see canonicalizeLine).
 */
export function movetextToSans(text: string): string[] {
  const stripped = text
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/\{[^}]*\}/g, ' ')
    .replace(/;[^\n]*/g, ' ')
    .replace(/\$\d+/g, ' ');
  const sans: string[] = [];
  for (const raw of stripped.split(/\s+/)) {
    if (!raw) continue;
    let token = raw.replace(/^\d+\.+/, '').replace(/[!?]+$/, '');
    if (!token || /^\.+$/.test(token)) continue;
    if (token === '1-0' || token === '0-1' || token === '1/2-1/2' || token === '*') continue;
    token = token.replace(/^0-0-0/, 'O-O-O').replace(/^0-0/, 'O-O');
    sans.push(token);
  }
  return sans;
}

/**
 * Replay `sans` from the position reached by `prefix` (which must be legal),
 * canonicalizing each move to the SAN chess.js produces. Returns the
 * canonical line, or the index and token of the first illegal move.
 */
export function canonicalizeLine(
  prefix: string[],
  sans: string[]
): { ok: true; sans: string[] } | { ok: false; index: number; token: string } {
  const chess = new Chess(fenAfter(prefix));
  const canonical: string[] = [];
  for (let i = 0; i < sans.length; i++) {
    try {
      canonical.push(chess.move(sans[i]).san);
    } catch {
      return { ok: false, index: i, token: sans[i] };
    }
  }
  return { ok: true, sans: canonical };
}
