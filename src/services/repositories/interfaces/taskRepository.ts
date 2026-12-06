import type { Task } from '../../../types/task';

export interface TaskRepository {
  hasStoredData(): boolean;
  getAll(): Task[];
  saveAll(tasks: Task[]): void;
  getLastResetDate(): string | null;
  setLastResetDate(dateString: string): void;
}
