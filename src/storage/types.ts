import type { Opening, UserProgress } from '../types';

/**
 * Persistence abstraction. The app only ever talks to this interface, so the
 * LocalStorage implementation can later be swapped for Supabase/Prisma without
 * touching the store or components. All methods are async for that reason.
 */
export interface RepertoireStorage {
  /** Custom (user-created) openings only — presets ship with the bundle. */
  loadCustomOpenings(): Promise<Opening[]>;
  saveCustomOpenings(openings: Opening[]): Promise<void>;
  loadProgress(): Promise<UserProgress | null>;
  saveProgress(progress: UserProgress): Promise<void>;
  clearProgress(): Promise<void>;
}
