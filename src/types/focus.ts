export type TimerMode = 'pomodoro' | 'shortBreak' | 'longBreak' | 'custom' | 'stopwatch';

export interface FocusSession {
  id: string;
  type: TimerMode;
  startTime: number;
  duration: number;
  completed: boolean;
}

export interface PersistedTimerState {
  mode: TimerMode;
  isRunning: boolean;
  sessionId: string | null;
  sessionStartTime: number | null;
  segmentStartTime: number | null;
  accumulatedMs: number;
  targetDurationMs: number;
}
