import type { PersistedTimerState, TimerMode } from '../../types/focus';
import { localStorageClient, STORAGE_KEYS } from './localStorageClient';

export const CURRENT_SCHEMA_VERSION = 1;

const DURATIONS: Record<string, number> = {
  pomodoro: 25 * 60,
  shortBreak: 5 * 60,
  longBreak: 15 * 60,
};

function migrateLegacyTimerState(): void {
  const existing = localStorageClient.getRaw(STORAGE_KEYS.TIMER_STATE);
  if (existing !== null) return;

  const savedMode = localStorageClient.getRaw(STORAGE_KEYS.LEGACY_TIMER_MODE) as TimerMode | null;
  const savedRun = localStorageClient.getRaw(STORAGE_KEYS.LEGACY_TIMER_RUNNING);
  const endTime = localStorageClient.getRaw(STORAGE_KEYS.LEGACY_TIMER_END_TIME);
  const startTime = localStorageClient.getRaw(STORAGE_KEYS.LEGACY_TIMER_START_TIME);
  const savedLeft = localStorageClient.getRaw(STORAGE_KEYS.LEGACY_TIMER_TIME_LEFT);

  // Only write migrated state if legacy keys actually exist
  if (!savedMode && !savedRun && !endTime && !startTime && !savedLeft) {
    return;
  }

  const mode: TimerMode = savedMode || 'pomodoro';
  const isRunning = savedRun === 'true';
  const defaultDurSecs = DURATIONS[mode] ?? 25 * 60;

  let migrated: PersistedTimerState;

  if (mode === 'stopwatch') {
    if (isRunning && startTime) {
      const parsedStart = parseInt(startTime, 10);
      migrated = {
        mode: 'stopwatch',
        isRunning: true,
        sessionId: crypto.randomUUID(),
        sessionStartTime: Number.isFinite(parsedStart) ? parsedStart : Date.now(),
        segmentStartTime: Number.isFinite(parsedStart) ? parsedStart : Date.now(),
        accumulatedMs: 0,
        targetDurationMs: 0,
      };
    } else {
      const leftSecs = savedLeft ? Math.max(0, parseInt(savedLeft, 10) || 0) : 0;
      migrated = {
        mode: 'stopwatch',
        isRunning: false,
        sessionId: leftSecs > 0 ? crypto.randomUUID() : null,
        sessionStartTime: leftSecs > 0 ? Date.now() - leftSecs * 1000 : null,
        segmentStartTime: null,
        accumulatedMs: leftSecs * 1000,
        targetDurationMs: 0,
      };
    }
  } else {
    const durSecs = mode === 'custom' && savedLeft
      ? Math.max(60, parseInt(savedLeft, 10) || defaultDurSecs)
      : defaultDurSecs;
    const targetDurationMs = durSecs * 1000;

    if (isRunning && endTime) {
      const parsedEnd = parseInt(endTime, 10);
      const parsedStart = startTime ? parseInt(startTime, 10) : parsedEnd - targetDurationMs;
      const remainingMs = parsedEnd - Date.now();
      migrated = {
        mode,
        isRunning: true,
        sessionId: crypto.randomUUID(),
        sessionStartTime: Number.isFinite(parsedStart) ? parsedStart : Date.now(),
        segmentStartTime: Date.now(),
        accumulatedMs: Math.max(0, targetDurationMs - remainingMs),
        targetDurationMs,
      };
    } else {
      const leftSecs = savedLeft ? Math.max(0, parseInt(savedLeft, 10) || 0) : durSecs;
      migrated = {
        mode,
        isRunning: false,
        sessionId: null,
        sessionStartTime: null,
        segmentStartTime: null,
        accumulatedMs: Math.max(0, targetDurationMs - leftSecs * 1000),
        targetDurationMs,
      };
    }
  }

  localStorageClient.setJson(STORAGE_KEYS.TIMER_STATE, migrated);
}

/**
 * Safe, idempotent storage migration runner.
 * Never overwrites or deletes existing user data.
 */
export function runStorageMigrations(): void {
  const versionRaw = localStorageClient.getRaw(STORAGE_KEYS.SCHEMA_VERSION);
  const currentVersion = versionRaw ? parseInt(versionRaw, 10) : 0;

  if (Number.isFinite(currentVersion) && currentVersion >= CURRENT_SCHEMA_VERSION) {
    return;
  }

  migrateLegacyTimerState();
  localStorageClient.setRaw(STORAGE_KEYS.SCHEMA_VERSION, String(CURRENT_SCHEMA_VERSION));
}
