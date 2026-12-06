import { runStorageMigrations } from '../storage/migrations';
import { LocalFocusSessionRepository } from './local/localFocusSessionRepository';
import { LocalGoalRepository } from './local/localGoalRepository';
import { LocalTaskRepository } from './local/localTaskRepository';
import { LocalTimerStateRepository } from './local/localTimerStateRepository';
import { LocalUserRepository } from './local/localUserRepository';

// Ensure safe, idempotent schema/legacy migrations run before any repository reads.
runStorageMigrations();

export const taskRepository = new LocalTaskRepository();
export const goalRepository = new LocalGoalRepository();
export const focusSessionRepository = new LocalFocusSessionRepository();
export const timerStateRepository = new LocalTimerStateRepository();
export const userRepository = new LocalUserRepository();
