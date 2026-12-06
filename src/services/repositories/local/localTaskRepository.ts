import type { Task } from '../../../types/task';
import type { TaskRepository } from '../interfaces/taskRepository';
import { localStorageClient, STORAGE_KEYS } from '../../storage/localStorageClient';

const isTaskArray = (val: unknown): val is Task[] => Array.isArray(val);

export class LocalTaskRepository implements TaskRepository {
  hasStoredData(): boolean {
    return localStorageClient.getRaw(STORAGE_KEYS.TASKS) !== null;
  }

  getAll(): Task[] {
    return localStorageClient.getJson<Task[]>(STORAGE_KEYS.TASKS, [], isTaskArray);
  }

  saveAll(tasks: Task[]): void {
    localStorageClient.setJson(STORAGE_KEYS.TASKS, tasks);
  }

  getLastResetDate(): string | null {
    return localStorageClient.getRaw(STORAGE_KEYS.LAST_RESET);
  }

  setLastResetDate(dateString: string): void {
    localStorageClient.setRaw(STORAGE_KEYS.LAST_RESET, dateString);
  }
}
