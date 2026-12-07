import type { TimerMode } from '../../types/focus';
import type { Goal, GoalStatus, Milestone } from '../../types/goal';
import type { ChecklistItem, Task, TaskStatus } from '../../types/task';

export const API_ENDPOINTS = {
  HEALTH: '/api/health',
  AUTH_REGISTER: '/api/auth/register',
  AUTH_LOGIN: '/api/auth/login',
  AUTH_ME: '/api/auth/me',
  TASKS: '/api/tasks',
  GOALS: '/api/goals',
  FOCUS_SESSIONS: '/api/focus-sessions',
  CALENDAR_EVENTS: '/api/calendar-events',
  ANALYTICS_OVERVIEW: '/api/analytics/overview',
  ANALYTICS_DAILY: '/api/analytics/daily',
  ANALYTICS_WEEKLY: '/api/analytics/weekly',
} as const;

export interface ApiErrorResponse {
  timestamp: string;
  status: number;
  error: string;
  message: string;
  path: string;
  fieldErrors?: Record<string, string>;
}

// Auth
export interface RegisterRequest {
  username: string;
  email: string;
  password: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface UserResponse {
  id: string;
  username: string;
  email: string;
  createdAt: number;
}

export interface AuthResponse {
  accessToken: string;
  tokenType: string;
  user: UserResponse;
}

// Tasks
export type TaskDto = Task;

export interface CreateTaskRequest {
  title: string;
  status?: TaskStatus;
  urgency?: number;
  impact?: number;
  description?: string;
  tags?: string[];
  coverImage?: string;
  color?: string;
  dueDate?: number;
  checklists?: Omit<ChecklistItem, 'id'>[] | ChecklistItem[];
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
  clearDueDate?: boolean;
  checklists?: ChecklistItem[];
}

export interface UpdateTaskStatusRequest {
  status: TaskStatus;
}

// Goals & Milestones
export type GoalDto = Goal;

export interface CreateGoalRequest {
  title: string;
  description?: string;
  referenceLink?: string;
  dateKey: string;
  color?: string;
  status?: GoalStatus;
  milestones?: Omit<Milestone, 'id'>[] | Milestone[];
}

export interface UpdateGoalRequest {
  title?: string;
  description?: string;
  referenceLink?: string;
  dateKey?: string;
  color?: string;
  status?: GoalStatus;
  milestones?: Milestone[];
}

export interface MilestoneRequest {
  text: string;
  done?: boolean;
}

// Focus Sessions
export interface FocusSessionDto {
  id: string;
  taskId: string | null;
  type: TimerMode;
  startTime: number;
  endTime: number;
  duration: number;
  completed: boolean;
  createdAt: number;
}

export interface CreateFocusSessionRequest {
  type: TimerMode;
  startTime: number;
  endTime?: number;
  duration: number;
  completed?: boolean;
  taskId?: string | null;
}

export interface UpdateFocusSessionRequest {
  type?: TimerMode;
  startTime?: number;
  endTime?: number;
  duration?: number;
  completed?: boolean;
  taskId?: string;
  clearTaskId?: boolean;
}

// Calendar Events
export interface CalendarEventDto {
  id: string;
  title: string;
  description: string | null;
  startAt: number;
  endAt: number;
  color: string;
  createdAt: number;
  updatedAt: number;
}

export interface CreateCalendarEventRequest {
  title: string;
  description?: string;
  startAt: number;
  endAt: number;
  color?: string;
}

export interface UpdateCalendarEventRequest {
  title?: string;
  description?: string;
  startAt?: number;
  endAt?: number;
  color?: string;
}

// Analytics
export interface UrgencyBreakdownDto {
  critical: number;
  high: number;
  medium: number;
  low: number;
}

export interface AnalyticsOverviewDto {
  todayFocusSeconds: number;
  weekTotalSeconds: number;
  totalFocusSeconds: number;
  pomodoroCount: number;
  breakCount: number;
  averageSessionMinutes: number;
  streakDays: number;
  totalTasks: number;
  todoTasks: number;
  doingTasks: number;
  doneTasks: number;
  archivedTasks: number;
  archivedDoneTasks: number;
  completionRatePercent: number;
  urgencyBreakdown: UrgencyBreakdownDto;
}

export interface DailyAnalyticsDto {
  date: string;
  focusSeconds: number;
  breakSeconds: number;
  sessionCount: number;
  completedSessions: number;
  tasksCreated: number;
  tasksCompleted: number;
}

export interface WeeklyAnalyticsDto {
  weekStart: string;
  weekEnd: string;
  focusSeconds: number;
  sessionCount: number;
  completedSessions: number;
  tasksCreated: number;
  tasksCompleted: number;
  averageDailyFocusMinutes: number;
}

export interface WeeklyAnalyticsResponse {
  weeks: WeeklyAnalyticsDto[];
  currentWeekFocusSeconds: number;
  previousWeekFocusSeconds: number;
  focusTrendPercent: number;
}
