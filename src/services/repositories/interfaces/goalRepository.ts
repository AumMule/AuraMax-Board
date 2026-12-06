import type { Goal } from '../../../types/goal';

export interface GoalRepository {
  getAll(): Goal[];
  saveAll(goals: Goal[]): void;
}
