import type { PersistedTimerState } from '../../../types/focus';
import type { TimerStateRepository } from '../interfaces/timerStateRepository';
import { localStorageClient, STORAGE_KEYS } from '../../storage/localStorageClient';

const isPersistedTimerState = (val: unknown): val is PersistedTimerState =>
  typeof val === 'object' &&
  val !== null &&
  typeof (val as PersistedTimerState).mode === 'string' &&
  typeof (val as PersistedTimerState).targetDurationMs === 'number';

export class LocalTimerStateRepository implements TimerStateRepository {
  getState(): PersistedTimerState | null {
    return localStorageClient.getJson<PersistedTimerState | null>(
      STORAGE_KEYS.TIMER_STATE,
      null,
      (val): val is PersistedTimerState | null => val === null || isPersistedTimerState(val)
    );
  }

  saveState(state: PersistedTimerState): void {
    localStorageClient.setJson(STORAGE_KEYS.TIMER_STATE, state);
  }

  getPomodoroCount(): number {
    const raw = localStorageClient.getRaw(STORAGE_KEYS.POMODORO_COUNT);
    if (!raw) return 0;
    const parsed = parseInt(raw, 10);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
  }

  savePomodoroCount(count: number): void {
    localStorageClient.setRaw(STORAGE_KEYS.POMODORO_COUNT, String(count));
  }
}
