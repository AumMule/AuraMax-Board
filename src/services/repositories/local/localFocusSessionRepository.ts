import type { FocusSession } from '../../../types/focus';
import type { FocusSessionRepository } from '../interfaces/focusSessionRepository';
import { localStorageClient, STORAGE_KEYS } from '../../storage/localStorageClient';

const isSessionArray = (val: unknown): val is FocusSession[] => Array.isArray(val);

export class LocalFocusSessionRepository implements FocusSessionRepository {
  getAll(): FocusSession[] {
    return localStorageClient.getJson<FocusSession[]>(
      STORAGE_KEYS.FOCUS_SESSIONS,
      [],
      isSessionArray
    );
  }

  saveAll(sessions: FocusSession[]): void {
    localStorageClient.setJson(STORAGE_KEYS.FOCUS_SESSIONS, sessions);
  }
}
