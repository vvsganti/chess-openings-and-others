import type { Opening, UserProgress } from '../types';
import type { RepertoireStorage } from './types';

const CUSTOM_OPENINGS_KEY = 'ot.customOpenings.v2';
const PROGRESS_KEY = 'ot.progress.v2';

/**
 * localStorage-backed implementation of RepertoireStorage.
 *
 * Every read/write is wrapped in try/catch: localStorage can throw (quota
 * exceeded, private/incognito modes, storage disabled entirely) and stored
 * JSON can be missing, corrupt, or shaped unexpectedly (e.g. edited by hand,
 * or written by a future schema version). All failures degrade gracefully:
 * reads fall back to an empty/absent result, writes are silently dropped.
 */
export class LocalRepertoireStorage implements RepertoireStorage {
  async loadCustomOpenings(): Promise<Opening[]> {
    const raw = this.readRaw(CUSTOM_OPENINGS_KEY);
    if (raw === null) return [];

    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return [];
    }

    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isLikelyOpening);
  }

  async saveCustomOpenings(openings: Opening[]): Promise<void> {
    this.writeRaw(CUSTOM_OPENINGS_KEY, JSON.stringify(openings));
  }

  async loadProgress(): Promise<UserProgress | null> {
    const raw = this.readRaw(PROGRESS_KEY);
    if (raw === null) return null;

    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return null;
    }

    return isLikelyProgress(parsed) ? parsed : null;
  }

  async saveProgress(progress: UserProgress): Promise<void> {
    this.writeRaw(PROGRESS_KEY, JSON.stringify(progress));
  }

  async clearProgress(): Promise<void> {
    try {
      window.localStorage.removeItem(PROGRESS_KEY);
    } catch {
      // Storage unavailable/blocked: nothing to clear.
    }
  }

  /** Read a key, tolerating a missing/blocked localStorage entirely. */
  private readRaw(key: string): string | null {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  /** Write a key, swallowing quota errors, disabled storage, etc. */
  private writeRaw(key: string, value: string): void {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // Quota exceeded, private mode, or storage disabled: drop the write.
    }
  }
}

/** Recursively checks that every node in a stored move tree has the minimal shape MoveNode consumers rely on. */
function isLikelyMoveNodeTree(value: unknown): boolean {
  if (!Array.isArray(value)) return false;
  return value.every((node) => {
    if (typeof node !== 'object' || node === null) return false;
    const candidate = node as Record<string, unknown>;
    return (
      typeof candidate.id === 'string' &&
      typeof candidate.san === 'string' &&
      isLikelyMoveNodeTree(candidate.children)
    );
  });
}

/** Minimal structural check — enough to avoid crashing on garbage, not a full validator. */
function isLikelyOpening(value: unknown): value is Opening {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.name === 'string' &&
    (candidate.color === 'w' || candidate.color === 'b') &&
    isLikelyMoveNodeTree(candidate.tree)
  );
}

function isLikelyProgress(value: unknown): value is UserProgress {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.lines === 'object' &&
    candidate.lines !== null &&
    typeof candidate.totalCorrect === 'number' &&
    typeof candidate.totalWrong === 'number' &&
    typeof candidate.streak === 'number' &&
    typeof candidate.bestStreak === 'number'
  );
}
