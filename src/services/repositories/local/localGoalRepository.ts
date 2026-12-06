import type { Goal } from '../../../types/goal';
import type { GoalRepository } from '../interfaces/goalRepository';
import { localStorageClient, STORAGE_KEYS } from '../../storage/localStorageClient';

const isGoalArray = (val: unknown): val is Goal[] => Array.isArray(val);

export class LocalGoalRepository implements GoalRepository {
  getAll(): Goal[] {
    return localStorageClient.getJson<Goal[]>(STORAGE_KEYS.GOALS, [], isGoalArray);
  }

  saveAll(goals: Goal[]): void {
    localStorageClient.setJson(STORAGE_KEYS.GOALS, goals);
  }
}
