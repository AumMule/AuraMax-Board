import { taskRepository } from '../repositories';
import { apiTaskRepository } from '../repositories/api/apiTaskRepository';
import { localStorageClient } from './localStorageClient';

interface TaskMigrationState {
  completed: boolean;
  migratedIds: Record<string, string>;
}

const MIGRATION_KEY_PREFIX = 'nexus-task-migration-';

function getMigrationState(userId: string): TaskMigrationState {
  return localStorageClient.getJson<TaskMigrationState>(`${MIGRATION_KEY_PREFIX}${userId}`, {
    completed: false,
    migratedIds: {},
  });
}

function saveMigrationState(userId: string, state: TaskMigrationState): void {
  localStorageClient.setJson(`${MIGRATION_KEY_PREFIX}${userId}`, state);
}

export function getMigratedTaskIdMap(userId: string): Record<string, string> {
  return getMigrationState(userId).migratedIds;
}

/**
 * Safely migrates localStorage tasks to the authenticated user's PostgreSQL account.
 * - Generates fresh backend UUIDs (never sends legacy IDs).
 * - Persists old->new ID mapping after each task so partial failures are safely resumable.
 * - Idempotent across repeated logins; preserves localStorage data.
 */
export async function migrateLocalTasksIfNeeded(userId: string): Promise<{
  migratedCount: number;
  failedCount: number;
}> {
  const state = getMigrationState(userId);
  if (state.completed) {
    return { migratedCount: 0, failedCount: 0 };
  }

  if (!taskRepository.hasStoredData()) {
    saveMigrationState(userId, { ...state, completed: true });
    return { migratedCount: 0, failedCount: 0 };
  }

  const localTasks = taskRepository.getAll();
  if (localTasks.length === 0) {
    saveMigrationState(userId, { ...state, completed: true });
    return { migratedCount: 0, failedCount: 0 };
  }

  let migratedCount = 0;
  let failedCount = 0;
  const nextMigratedIds: Record<string, string> = { ...state.migratedIds };

  for (const task of localTasks) {
    if (nextMigratedIds[task.id]) {
      continue;
    }

    try {
      const created = await apiTaskRepository.create({
        title: task.title.trim() || 'Untitled Task',
        status: task.status,
        urgency: task.urgency,
        impact: task.impact,
        description: task.description,
        tags: task.tags,
        coverImage: task.coverImage,
        color: task.color,
        dueDate: task.dueDate,
        checklists: (task.checklists ?? []).map((item) => ({
          text: item.text,
          completed: item.completed,
        })),
      });

      if (task.archivedAt) {
        await apiTaskRepository.archive(created.id);
      }

      nextMigratedIds[task.id] = created.id;
      migratedCount++;
      saveMigrationState(userId, { completed: false, migratedIds: nextMigratedIds });
    } catch {
      failedCount++;
    }
  }

  if (failedCount === 0) {
    saveMigrationState(userId, { completed: true, migratedIds: nextMigratedIds });
  }

  return { migratedCount, failedCount };
}
