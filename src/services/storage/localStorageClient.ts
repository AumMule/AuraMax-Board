export const STORAGE_KEYS = {
  TASKS: 'kanban-tasks',
  LAST_RESET: 'kanban-last-reset',
  GOALS: 'nexus-goals',
  FOCUS_SESSIONS: 'focus-sessions',
  TIMER_STATE: 'nexus-timer-state',
  POMODORO_COUNT: 'pomodoro-count',
  USERNAME: 'username',
  SCHEMA_VERSION: 'nexus-schema-version',
  // Legacy timer keys (read-only migration support)
  LEGACY_TIMER_MODE: 'timer-mode',
  LEGACY_TIMER_RUNNING: 'timer-running',
  LEGACY_TIMER_END_TIME: 'timer-end-time',
  LEGACY_TIMER_START_TIME: 'timer-start-time',
  LEGACY_TIMER_TIME_LEFT: 'timer-time-left',
} as const;

export const localStorageClient = {
  getRaw(key: string): string | null {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  },

  setRaw(key: string, value: string): void {
    try {
      window.localStorage.setItem(key, value);
    } catch (error) {
      console.error(`Failed to write localStorage key "${key}":`, error);
    }
  },

  remove(key: string): void {
    try {
      window.localStorage.removeItem(key);
    } catch {
      // ignore
    }
  },

  getJson<T>(key: string, fallback: T, validate?: (value: unknown) => value is T): T {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw === null) return fallback;
      const parsed: unknown = JSON.parse(raw);
      if (validate && !validate(parsed)) {
        return fallback;
      }
      return parsed as T;
    } catch (error) {
      console.error(`Error parsing localStorage key "${key}":`, error);
      return fallback;
    }
  },

  setJson<T>(key: string, value: T): void {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      console.error(`Error serializing localStorage key "${key}":`, error);
    }
  },
};
