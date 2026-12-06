import type { FocusSession } from '../../../types/focus';

export interface FocusSessionRepository {
  getAll(): FocusSession[];
  saveAll(sessions: FocusSession[]): void;
}
