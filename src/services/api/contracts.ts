import type { FocusSession, TimerMode } from '../../types/focus';
import type { Goal, Milestone } from '../../types/goal';
import type { ChecklistItem, Task, TaskStatus } from '../../types/task';

export const API_ENDPOINTS = {
  TASKS: '/api/tasks',
  GOALS: '/api/goals',
  FOCUS_SESSIONS: '/api/focus-sessions',
  ANALYTICS: '/api/analytics',
  USER_PROFILE: '/api/users/me',
} as const;

export type TaskDto = Task;

export interface CreateTaskRequest {
  title: string;
  status: TaskStatus;
  urgency: number;
  impact: number;
  description?: string;
  tags?: string[];
  dueDate?: number;
}

export interface UpdateTaskRequest {
  title?: string;
  status?: TaskStatus;
  urgency?: number;
  impact?: number;
  description?: string;
  tags?: string[];
  coverImage?: string;
  color?: string;
  dueDate?: number;
  completedAt?: number | null;
  archivedAt?: number | null;
  checklists?: ChecklistItem[];
}

export type GoalDto = Goal;

export interface CreateGoalRequest {
  title: string;
  description?: string;
  referenceLink?: string;
  dateKey: string;
  color: string;
  milestones: Omit<Milestone, 'id'>[];
}

export type FocusSessionDto = FocusSession;

export interface CreateFocusSessionRequest {
  id: string;
  type: TimerMode;
  startTime: number;
  duration: number;
  completed: boolean;
}

export interface AnalyticsSummaryDto {
  todayFocusSeconds: number;
  weekTotalSeconds: number;
  pomodoroCount: number;
  breakCount: number;
  averageSessionMinutes: number;
  streakDays: number;
  completionRatePercent: number;
}
