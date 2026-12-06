import type { PersistedTimerState } from '../../../types/focus';

export interface TimerStateRepository {
  getState(): PersistedTimerState | null;
  saveState(state: PersistedTimerState): void;
  getPomodoroCount(): number;
  savePomodoroCount(count: number): void;
}
