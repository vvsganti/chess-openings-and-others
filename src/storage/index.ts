import type { RepertoireStorage } from './types';
import { LocalRepertoireStorage } from './local';

export const storage: RepertoireStorage = new LocalRepertoireStorage();
export type { RepertoireStorage } from './types';
