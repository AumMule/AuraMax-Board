import { apiClient } from '../../api/apiClient';
import {
  API_ENDPOINTS,
  type CreateTaskRequest,
  type TaskDto,
  type UpdateTaskRequest,
  type UpdateTaskStatusRequest,
} from '../../api/contracts';
import type { Task, TaskStatus } from '../../../types/task';
import type { AsyncTaskRepository } from '../interfaces/taskRepository';

function toTask(dto: TaskDto): Task {
  return {
    id: dto.id,
    title: dto.title,
    status: dto.status,
    urgency: dto.urgency,
    impact: dto.impact,
    createdAt: dto.createdAt,
    statusChangedAt: dto.statusChangedAt,
    checklists: dto.checklists ?? [],
    description: dto.description ?? undefined,
    tags: dto.tags ?? [],
    coverImage: dto.coverImage ?? undefined,
    color: dto.color ?? undefined,
    dueDate: dto.dueDate ?? undefined,
    completedAt: dto.completedAt ?? undefined,
    archivedAt: dto.archivedAt ?? undefined,
  };
}

export class ApiTaskRepository implements AsyncTaskRepository {
  async list(includeArchived = true): Promise<Task[]> {
    const dtos = await apiClient.get<TaskDto[]>(
      `${API_ENDPOINTS.TASKS}?includeArchived=${includeArchived}`
    );
    return dtos.map(toTask);
  }

  async getById(id: string): Promise<Task> {
    const dto = await apiClient.get<TaskDto>(`${API_ENDPOINTS.TASKS}/${id}`);
    return toTask(dto);
  }

  async create(request: CreateTaskRequest): Promise<Task> {
    const dto = await apiClient.post<TaskDto>(API_ENDPOINTS.TASKS, request);
    return toTask(dto);
  }

  async update(id: string, request: UpdateTaskRequest): Promise<Task> {
    const dto = await apiClient.put<TaskDto>(`${API_ENDPOINTS.TASKS}/${id}`, request);
    return toTask(dto);
  }

  async updateStatus(id: string, status: TaskStatus): Promise<Task> {
    const body: UpdateTaskStatusRequest = { status };
    const dto = await apiClient.patch<TaskDto>(`${API_ENDPOINTS.TASKS}/${id}/status`, body);
    return toTask(dto);
  }

  async archive(id: string): Promise<Task> {
    const dto = await apiClient.patch<TaskDto>(`${API_ENDPOINTS.TASKS}/${id}/archive`);
    return toTask(dto);
  }

  async restore(id: string): Promise<Task> {
    const dto = await apiClient.patch<TaskDto>(`${API_ENDPOINTS.TASKS}/${id}/restore`);
    return toTask(dto);
  }

  async remove(id: string): Promise<void> {
    await apiClient.delete<void>(`${API_ENDPOINTS.TASKS}/${id}`);
  }
}

export const apiTaskRepository = new ApiTaskRepository();
