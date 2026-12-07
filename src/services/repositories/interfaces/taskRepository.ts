import type { CreateTaskRequest, UpdateTaskRequest } from '../../api/contracts';
import type { Task, TaskStatus } from '../../../types/task';

export interface TaskRepository {
  hasStoredData(): boolean;
  getAll(): Task[];
  saveAll(tasks: Task[]): void;
  getLastResetDate(): string | null;
  setLastResetDate(dateString: string): void;
}

export interface AsyncTaskRepository {
  list(includeArchived?: boolean): Promise<Task[]>;
  getById(id: string): Promise<Task>;
  create(request: CreateTaskRequest): Promise<Task>;
  update(id: string, request: UpdateTaskRequest): Promise<Task>;
  updateStatus(id: string, status: TaskStatus): Promise<Task>;
  archive(id: string): Promise<Task>;
  restore(id: string): Promise<Task>;
  remove(id: string): Promise<void>;
}
