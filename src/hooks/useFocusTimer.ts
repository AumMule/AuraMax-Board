import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  focusSessionRepository,
  taskRepository,
  timerStateRepository,
} from '../services/repositories';
import type { FocusSession, PersistedTimerState, TimerMode } from '../types/focus';

export const TIMER_DURATIONS: Record<string, number> = {
  pomodoro: 25 * 60,
  shortBreak: 5 * 60,
  longBreak: 15 * 60,
};

const DEFAULT_TIMER_STATE: PersistedTimerState = {
  mode: 'pomodoro',
  isRunning: false,
  sessionId: null,
  sessionStartTime: null,
  segmentStartTime: null,
  accumulatedMs: 0,
  targetDurationMs: TIMER_DURATIONS.pomodoro * 1000,
};

export function computeActiveMs(state: PersistedTimerState, now = Date.now()): number {
  return (
    state.accumulatedMs +
    (state.isRunning && state.segmentStartTime !== null
      ? Math.max(0, now - state.segmentStartTime)
      : 0)
  );
}

export function computeDisplaySeconds(state: PersistedTimerState, now = Date.now()): number {
  const activeMs = computeActiveMs(state, now);
  if (state.mode === 'stopwatch') {
    return Math.floor(activeMs / 1000);
  }
  return Math.max(0, Math.ceil((state.targetDurationMs - activeMs) / 1000));
}

export function useFocusTimer(onCompleteChime?: () => void) {
  const [timerState, setTimerState] = useState<PersistedTimerState>(
    () => timerStateRepository.getState() ?? DEFAULT_TIMER_STATE
  );
  const [timeLeft, setTimeLeft] = useState<number>(() =>
    computeDisplaySeconds(timerStateRepository.getState() ?? DEFAULT_TIMER_STATE)
  );
  const [pomCount, setPomCount] = useState<number>(() =>
    timerStateRepository.getPomodoroCount()
  );
  const [sessions, setSessions] = useState<FocusSession[]>(() =>
    focusSessionRepository.getAll()
  );
  const completedOnMountRef = useRef(false);

  const saveSessions = useCallback((next: FocusSession[]) => {
    setSessions(next);
    focusSessionRepository.saveAll(next);
  }, []);

  const updateTimerState = useCallback((next: PersistedTimerState) => {
    setTimerState(next);
    timerStateRepository.saveState(next);
    setTimeLeft(computeDisplaySeconds(next));
  }, []);

  const addSession = useCallback(
    (id: string, type: TimerMode, startTime: number, duration: number, completed: boolean) => {
      const cleanDur = Math.max(Math.round(duration), 0);
      if (cleanDur < 30) return;
      setSessions(prev => {
        if (prev.some(existing => existing.id === id)) return prev;
        const session: FocusSession = {
          id,
          type,
          startTime,
          duration: cleanDur,
          completed,
        };
        const updated = [...prev, session];
        focusSessionRepository.saveAll(updated);
        return updated;
      });
    },
    []
  );

  const handleComplete = useCallback(
    (stateToComplete: PersistedTimerState) => {
      const durSecs = Math.round(stateToComplete.targetDurationMs / 1000);
      const sessionId = stateToComplete.sessionId || crypto.randomUUID();
      const startTime =
        stateToComplete.sessionStartTime ?? Date.now() - stateToComplete.targetDurationMs;

      addSession(sessionId, stateToComplete.mode, startTime, durSecs, true);
      if (stateToComplete.mode === 'pomodoro') {
        setPomCount(prev => {
          const next = prev + 1;
          timerStateRepository.savePomodoroCount(next);
          return next;
        });
      }
      onCompleteChime?.();

      updateTimerState({
        ...stateToComplete,
        isRunning: false,
        sessionId: null,
        sessionStartTime: null,
        segmentStartTime: null,
        accumulatedMs: stateToComplete.targetDurationMs,
      });
    },
    [addSession, onCompleteChime, updateTimerState]
  );

  useEffect(() => {
    if (completedOnMountRef.current) return;
    if (
      timerState.isRunning &&
      timerState.mode !== 'stopwatch' &&
      computeActiveMs(timerState, Date.now()) >= timerState.targetDurationMs
    ) {
      completedOnMountRef.current = true;
      const id = setTimeout(() => handleComplete(timerState), 0);
      return () => clearTimeout(id);
    }
  }, [timerState, handleComplete]);

  useEffect(() => {
    if (!timerState.isRunning) return;

    const sync = () => {
      const now = Date.now();
      const activeMs = computeActiveMs(timerState, now);
      if (timerState.mode !== 'stopwatch' && activeMs >= timerState.targetDurationMs) {
        handleComplete(timerState);
        return;
      }
      setTimeLeft(computeDisplaySeconds(timerState, now));
    };

    sync();
    const interval = setInterval(sync, 250);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') sync();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [timerState, handleComplete]);

  const toggleTimer = useCallback(() => {
    const now = Date.now();
    if (timerState.isRunning) {
      const activeMs = computeActiveMs(timerState, now);
      updateTimerState({
        ...timerState,
        isRunning: false,
        segmentStartTime: null,
        accumulatedMs: activeMs,
      });
      return;
    }

    const isFinishedCountdown =
      timerState.mode !== 'stopwatch' &&
      timerState.accumulatedMs >= timerState.targetDurationMs;

    const nextAccumulatedMs = isFinishedCountdown ? 0 : timerState.accumulatedMs;
    const nextSessionId =
      isFinishedCountdown || !timerState.sessionId
        ? crypto.randomUUID()
        : timerState.sessionId;
    const nextSessionStart =
      isFinishedCountdown || !timerState.sessionStartTime
        ? now
        : timerState.sessionStartTime;

    updateTimerState({
      ...timerState,
      isRunning: true,
      sessionId: nextSessionId,
      sessionStartTime: nextSessionStart,
      segmentStartTime: now,
      accumulatedMs: nextAccumulatedMs,
    });
  }, [timerState, updateTimerState]);

  const recordStopwatchIfActive = useCallback(
    (state: PersistedTimerState, now: number) => {
      if (state.mode === 'stopwatch' && state.sessionId) {
        const activeMs = computeActiveMs(state, now);
        const durSecs = Math.floor(activeMs / 1000);
        if (durSecs >= 30) {
          addSession(
            state.sessionId,
            'stopwatch',
            state.sessionStartTime ?? now - activeMs,
            durSecs,
            false
          );
        }
      }
    },
    [addSession]
  );

  const resetTimer = useCallback(() => {
    const now = Date.now();
    recordStopwatchIfActive(timerState, now);
    const durMs =
      timerState.mode === 'stopwatch'
        ? 0
        : TIMER_DURATIONS[timerState.mode]
          ? TIMER_DURATIONS[timerState.mode] * 1000
          : timerState.targetDurationMs;

    updateTimerState({
      ...timerState,
      isRunning: false,
      sessionId: null,
      sessionStartTime: null,
      segmentStartTime: null,
      accumulatedMs: 0,
      targetDurationMs: durMs,
    });
  }, [recordStopwatchIfActive, timerState, updateTimerState]);

  const switchMode = useCallback(
    (m: TimerMode) => {
      if (timerState.isRunning && !confirm('Timer is running. Switch mode?')) return;
      const now = Date.now();
      recordStopwatchIfActive(timerState, now);
      const durMs = m === 'stopwatch' ? 0 : (TIMER_DURATIONS[m] ?? 25 * 60) * 1000;
      updateTimerState({
        mode: m,
        isRunning: false,
        sessionId: null,
        sessionStartTime: null,
        segmentStartTime: null,
        accumulatedMs: 0,
        targetDurationMs: durMs,
      });
    },
    [recordStopwatchIfActive, timerState, updateTimerState]
  );

  const adjustTime = useCallback(
    (deltaMins: number) => {
      if (timerState.isRunning) return;
      const nextSecs = Math.max(60, timeLeft + deltaMins * 60);
      updateTimerState({
        mode: 'custom',
        isRunning: false,
        sessionId: null,
        sessionStartTime: null,
        segmentStartTime: null,
        accumulatedMs: 0,
        targetDurationMs: nextSecs * 1000,
      });
    },
    [timeLeft, timerState.isRunning, updateTimerState]
  );

  const setCustomDuration = useCallback(
    (secs: number) => {
      if (secs <= 0) return;
      updateTimerState({
        mode: 'custom',
        isRunning: false,
        sessionId: null,
        sessionStartTime: null,
        segmentStartTime: null,
        accumulatedMs: 0,
        targetDurationMs: secs * 1000,
      });
    },
    [updateTimerState]
  );

  const applyPreset = useCallback(
    (mins: number) => {
      if (timerState.isRunning && !confirm('Reset timer?')) return;
      updateTimerState({
        mode: 'custom',
        isRunning: false,
        sessionId: null,
        sessionStartTime: null,
        segmentStartTime: null,
        accumulatedMs: 0,
        targetDurationMs: mins * 60 * 1000,
      });
    },
    [timerState.isRunning, updateTimerState]
  );

  const orbitTasks = useMemo(
    () =>
      taskRepository
        .getAll()
        .filter(t => t.status === 'doing' && !t.archivedAt),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [timerState.isRunning]
  );

  return {
    mode: timerState.mode,
    isRunning: timerState.isRunning,
    timeLeft,
    totalDur:
      timerState.mode === 'stopwatch'
        ? Math.max(1, timeLeft)
        : Math.max(1, Math.round(timerState.targetDurationMs / 1000)),
    pomCount,
    sessions,
    orbitTasks,
    saveSessions,
    toggleTimer,
    resetTimer,
    switchMode,
    adjustTime,
    setCustomDuration,
    applyPreset,
  };
}
