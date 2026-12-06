import { useMemo } from 'react';
import { focusSessionRepository, taskRepository } from '../services/repositories';
import type { FocusSession } from '../types/focus';
import type { Task } from '../types/task';

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const DAILY_FOCUS_GOAL_SECONDS = 4 * 3600;

function getLast7Days(): { label: string; date: Date; ts: number }[] {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    d.setHours(0, 0, 0, 0);
    return { label: DAY_LABELS[d.getDay()], date: d, ts: d.getTime() };
  });
}

export function useAnalytics() {
  const sessions: FocusSession[] = useMemo(() => focusSessionRepository.getAll(), []);
  const tasks: Task[] = useMemo(() => taskRepository.getAll(), []);

  const days = useMemo(() => getLast7Days(), []);
  const todayStart = days[6].ts;

  const dailyFocus = useMemo(
    () =>
      days.map(({ ts }) => {
        const next = ts + 86400000;
        return sessions
          .filter(
            s =>
              s.startTime >= ts &&
              s.startTime < next &&
              (s.type === 'pomodoro' || s.type === 'custom' || s.type === 'stopwatch')
          )
          .reduce((a, c) => a + c.duration, 0);
      }),
    [sessions, days]
  );

  const maxDaily = Math.max(...dailyFocus, 1);
  const todayFocus = dailyFocus[6];
  const weekTotal = dailyFocus.reduce((a, b) => a + b, 0);

  const todaySessions = useMemo(
    () => sessions.filter(s => s.startTime >= todayStart),
    [sessions, todayStart]
  );
  const pomodoroCount = useMemo(
    () => sessions.filter(s => s.type === 'pomodoro' && s.completed).length,
    [sessions]
  );
  const breakCount = useMemo(
    () =>
      sessions.filter(
        s => (s.type === 'shortBreak' || s.type === 'longBreak') && s.completed
      ).length,
    [sessions]
  );

  const done = tasks.filter(t => t.status === 'done').length;
  const archivedDone = tasks.filter(t => t.status === 'done' && Boolean(t.archivedAt)).length;
  const doing = tasks.filter(t => !t.archivedAt && t.status === 'doing').length;
  const todo = tasks.filter(t => !t.archivedAt && t.status === 'todo').length;
  const total = tasks.length;
  const completionRate = total > 0 ? Math.round((done / total) * 100) : 0;

  const focusSessions = useMemo(
    () =>
      sessions.filter(
        s => s.type === 'pomodoro' || s.type === 'custom' || s.type === 'stopwatch'
      ),
    [sessions]
  );
  const avgSession =
    focusSessions.length > 0
      ? Math.round(
          focusSessions.reduce((a, c) => a + c.duration, 0) / focusSessions.length / 60
        )
      : 0;

  const urgencyBuckets = [5, 4, 3, 1].map(u => ({
    label: u === 5 ? 'Critical' : u === 4 ? 'High' : u === 3 ? 'Medium' : 'Low',
    count: tasks.filter(t => t.urgency === u || (u === 1 && t.urgency < 3)).length,
    color:
      u === 5
        ? 'bg-red-500'
        : u === 4
          ? 'bg-orange-500'
          : u === 3
            ? 'bg-amber-500'
            : 'bg-zinc-600',
    text:
      u === 5
        ? 'text-red-400'
        : u === 4
          ? 'text-orange-400'
          : u === 3
            ? 'text-amber-500'
            : 'text-zinc-500',
  }));

  const streak = useMemo(() => {
    const toDayKey = (d: Date) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

    const dailyTotals = new Map<string, number>();
    for (const s of focusSessions) {
      const key = toDayKey(new Date(s.startTime));
      dailyTotals.set(key, (dailyTotals.get(key) ?? 0) + s.duration);
    }

    const cursor = new Date();
    cursor.setHours(0, 0, 0, 0);
    if ((dailyTotals.get(toDayKey(cursor)) ?? 0) < 1800) {
      cursor.setDate(cursor.getDate() - 1);
    }

    let count = 0;
    while ((dailyTotals.get(toDayKey(cursor)) ?? 0) >= 1800) {
      count++;
      cursor.setDate(cursor.getDate() - 1);
    }
    return count;
  }, [focusSessions]);

  return {
    days,
    todayStart,
    dailyFocus,
    maxDaily,
    todayFocus,
    weekTotal,
    todaySessions,
    pomodoroCount,
    breakCount,
    done,
    archivedDone,
    doing,
    todo,
    total,
    completionRate,
    focusSessions,
    avgSession,
    urgencyBuckets,
    streak,
  };
}
