import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { ApiError } from '../services/api/apiClient';
import { taskRepository } from '../services/repositories';
import { apiTaskRepository } from '../services/repositories/api/apiTaskRepository';
import { migrateLocalTasksIfNeeded } from '../services/storage/taskMigration';
import type { Task, TaskStatus } from '../types/task';

function createDefaultTasks(): Task[] {
  const now = Date.now();
  return [
    {
      id: '1',
      title: 'Refactor to Glassmorphism',
      status: 'doing',
      urgency: 5,
      impact: 5,
      createdAt: now - 86400000,
      statusChangedAt: now - 3600000,
      checklists: [
        { id: 'c1', text: 'Choose color palette', completed: true },
        { id: 'c2', text: 'Apply blur filters', completed: false },
      ],
    },
    {
      id: '2',
      title: 'Implement Focus Mode',
      status: 'todo',
      urgency: 4,
      impact: 4,
      createdAt: now,
      statusChangedAt: now,
      checklists: [],
    },
    {
      id: '3',
      title: 'Add AI Sub-tasks',
      status: 'todo',
      urgency: 3,
      impact: 5,
      createdAt: now,
      statusChangedAt: now,
      checklists: [],
    },
  ];
}

function getLocalInitialTasks(): Task[] {
  if (taskRepository.hasStoredData()) {
    return taskRepository.getAll();
  }
  return createDefaultTasks();
}

function formatError(err: unknown, fallback: string): string {
  if (err instanceof ApiError) return err.message;
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

export function useTasks(options: { enableMidnightArchive?: boolean } = {}) {
  const { enableMidnightArchive = false } = options;
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();

  const [tasks, setTasks] = useState<Task[]>(() =>
    isAuthenticated ? [] : getLocalInitialTasks()
  );
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const [deletedTask, setDeletedTask] = useState<Task | null>(null);
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingDeleteIdRef = useRef<string | null>(null);
  const tasksRef = useRef<Task[]>(tasks);
  tasksRef.current = tasks;

  const retry = useCallback(() => {
    setError(null);
    setReloadTick((t) => t + 1);
  }, []);

  // Load from backend when authenticated, or from localStorage when signed out.
  useEffect(() => {
    if (authLoading) return;

    if (!isAuthenticated || !user) {
      setTasks(getLocalInitialTasks());
      setError(null);
      setIsLoading(false);
      return;
    }

    let cancelled = false;
    setIsLoading(true);
    setError(null);

    (async () => {
      try {
        const migration = await migrateLocalTasksIfNeeded(user.id);
        const serverTasks = await apiTaskRepository.list(true);
        if (!cancelled) {
          setTasks(serverTasks);
          if (migration.failedCount > 0) {
            setError(
              `Migrated ${migration.migratedCount} local task(s); ${migration.failedCount} failed and will retry on next sync.`
            );
          }
        }
      } catch (err) {
        if (!cancelled) {
          setError(formatError(err, 'Failed to load tasks from server'));
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authLoading, isAuthenticated, user, reloadTick]);

  // Persist to localStorage only in local (signed-out) mode.
  useEffect(() => {
    if (authLoading || isAuthenticated) return;
    taskRepository.saveAll(tasks);
  }, [tasks, authLoading, isAuthenticated]);

  // Cross-tab localStorage sync in local mode.
  useEffect(() => {
    if (isAuthenticated) return;
    const onStorage = () => {
      if (taskRepository.hasStoredData()) {
        setTasks(taskRepository.getAll());
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [isAuthenticated]);

  // Auto-archive 'done' tasks at midnight
  useEffect(() => {
    if (!enableMidnightArchive) return;

    const archiveDone = () => {
      const today = new Date().toDateString();
      const lastReset = taskRepository.getLastResetDate();
      if (lastReset !== today) {
        const now = Date.now();
        const toArchive = tasksRef.current.filter((t) => t.status === 'done' && !t.archivedAt);
        if (toArchive.length > 0) {
          setTasks((prev) =>
            prev.map((t) => (t.status === 'done' && !t.archivedAt ? { ...t, archivedAt: now } : t))
          );
          if (isAuthenticated) {
            Promise.all(toArchive.map((t) => apiTaskRepository.archive(t.id))).catch((err) => {
              setError(formatError(err, 'Failed to auto-archive completed tasks'));
            });
          }
        }
        taskRepository.setLastResetDate(today);
      }
    };

    archiveDone();

    let timeoutId: ReturnType<typeof setTimeout>;
    const scheduleMidnight = () => {
      const now = new Date();
      const nextMidnight = new Date();
      nextMidnight.setHours(24, 0, 0, 0);
      const delay = nextMidnight.getTime() - now.getTime();

      timeoutId = setTimeout(() => {
        const archivedAt = Date.now();
        const toArchive = tasksRef.current.filter((t) => t.status === 'done' && !t.archivedAt);
        if (toArchive.length > 0) {
          setTasks((prev) =>
            prev.map((t) =>
              t.status === 'done' && !t.archivedAt ? { ...t, archivedAt } : t
            )
          );
          if (isAuthenticated) {
            Promise.all(toArchive.map((t) => apiTaskRepository.archive(t.id))).catch((err) => {
              setError(formatError(err, 'Failed to auto-archive completed tasks'));
            });
          }
        }
        taskRepository.setLastResetDate(new Date().toDateString());
        scheduleMidnight();
      }, delay);
    };

    scheduleMidnight();
    return () => clearTimeout(timeoutId);
  }, [enableMidnightArchive, isAuthenticated]);

  const activeTasks = useMemo(() => tasks.filter((t) => !t.archivedAt), [tasks]);

  const archivedTasks = useMemo(
    () =>
      tasks
        .filter((t) => Boolean(t.archivedAt))
        .sort((a, b) => (b.archivedAt ?? 0) - (a.archivedAt ?? 0)),
    [tasks]
  );

  const addTask = useCallback(
    (title: string, status: TaskStatus = 'todo') => {
      const now = Date.now();
      const tempId = `temp-${now}`;
      const optimisticTask: Task = {
        id: tempId,
        title,
        status,
        urgency: 3,
        impact: 3,
        createdAt: now,
        statusChangedAt: now,
        completedAt: status === 'done' ? now : undefined,
        checklists: [],
      };
      setTasks((prev) => [...prev, optimisticTask]);

      if (!isAuthenticated) return;

      apiTaskRepository
        .create({ title, status, urgency: 3, impact: 3, checklists: [] })
        .then((created) => {
          setTasks((prev) => prev.map((t) => (t.id === tempId ? created : t)));
        })
        .catch((err) => {
          setTasks((prev) => prev.filter((t) => t.id !== tempId));
          setError(formatError(err, 'Failed to create task'));
        });
    },
    [isAuthenticated]
  );

  const updateTask = useCallback(
    (updatedTask: Task) => {
      const previous = tasksRef.current.find((t) => t.id === updatedTask.id);
      setTasks((prev) => prev.map((t) => (t.id === updatedTask.id ? updatedTask : t)));

      if (!isAuthenticated) return;

      apiTaskRepository
        .update(updatedTask.id, {
          title: updatedTask.title,
          status: updatedTask.status,
          urgency: updatedTask.urgency,
          impact: updatedTask.impact,
          description: updatedTask.description,
          tags: updatedTask.tags,
          coverImage: updatedTask.coverImage,
          color: updatedTask.color,
          dueDate: updatedTask.dueDate,
          clearDueDate: updatedTask.dueDate === undefined,
          checklists: updatedTask.checklists,
        })
        .then((saved) => {
          setTasks((prev) => prev.map((t) => (t.id === saved.id ? saved : t)));
        })
        .catch((err) => {
          if (previous) {
            setTasks((prev) => prev.map((t) => (t.id === previous.id ? previous : t)));
          }
          setError(formatError(err, 'Failed to update task'));
        });
    },
    [isAuthenticated]
  );

  const commitPendingDelete = useCallback(
    (taskId: string) => {
      if (!isAuthenticated) return;
      apiTaskRepository.remove(taskId).catch((err) => {
        setError(formatError(err, 'Failed to delete task'));
        setReloadTick((t) => t + 1);
      });
    },
    [isAuthenticated]
  );

  const deleteTask = useCallback(
    (id: string) => {
      const taskToDelete = tasksRef.current.find((t) => t.id === id);
      if (!taskToDelete) return;

      if (undoTimerRef.current) {
        clearTimeout(undoTimerRef.current);
        if (pendingDeleteIdRef.current) {
          commitPendingDelete(pendingDeleteIdRef.current);
        }
      }

      pendingDeleteIdRef.current = id;
      setDeletedTask(taskToDelete);
      setTasks((prev) => prev.filter((task) => task.id !== id));

      undoTimerRef.current = setTimeout(() => {
        setDeletedTask(null);
        const toDelete = pendingDeleteIdRef.current;
        pendingDeleteIdRef.current = null;
        undoTimerRef.current = null;
        if (toDelete) {
          commitPendingDelete(toDelete);
        }
      }, 5000);
    },
    [commitPendingDelete]
  );

  const undoDelete = useCallback(() => {
    if (deletedTask) {
      setTasks((prev) => [...prev, deletedTask]);
      setDeletedTask(null);
      pendingDeleteIdRef.current = null;
      if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
      undoTimerRef.current = null;
    }
  }, [deletedTask]);

  const dismissUndo = useCallback(() => {
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    undoTimerRef.current = null;
    const toDelete = pendingDeleteIdRef.current;
    pendingDeleteIdRef.current = null;
    setDeletedTask(null);
    if (toDelete) {
      commitPendingDelete(toDelete);
    }
  }, [commitPendingDelete]);

  const toggleChecklist = useCallback(
    (taskId: string, checklistId: string) => {
      const current = tasksRef.current.find((t) => t.id === taskId);
      if (!current) return;

      const updatedChecklists = (current.checklists || []).map((item) =>
        item.id === checklistId ? { ...item, completed: !item.completed } : item
      );

      setTasks((prev) =>
        prev.map((t) => (t.id === taskId ? { ...t, checklists: updatedChecklists } : t))
      );

      if (!isAuthenticated) return;

      apiTaskRepository
        .update(taskId, { checklists: updatedChecklists })
        .then((saved) => {
          setTasks((prev) => prev.map((t) => (t.id === saved.id ? saved : t)));
        })
        .catch((err) => {
          setTasks((prev) => prev.map((t) => (t.id === current.id ? current : t)));
          setError(formatError(err, 'Failed to update checklist'));
        });
    },
    [isAuthenticated]
  );

  const addSubtask = useCallback(
    (taskId: string, text: string) => {
      const current = tasksRef.current.find((t) => t.id === taskId);
      if (!current) return;

      const newSubtask = {
        id: Date.now().toString(),
        text,
        completed: false,
      };
      const updatedChecklists = [...(current.checklists || []), newSubtask];

      setTasks((prev) =>
        prev.map((t) => (t.id === taskId ? { ...t, checklists: updatedChecklists } : t))
      );

      if (!isAuthenticated) return;

      apiTaskRepository
        .update(taskId, { checklists: updatedChecklists })
        .then((saved) => {
          setTasks((prev) => prev.map((t) => (t.id === saved.id ? saved : t)));
        })
        .catch((err) => {
          setTasks((prev) => prev.map((t) => (t.id === current.id ? current : t)));
          setError(formatError(err, 'Failed to add subtask'));
        });
    },
    [isAuthenticated]
  );

  const moveTask = useCallback(
    (taskId: string, newStatus: TaskStatus) => {
      const current = tasksRef.current.find((t) => t.id === taskId);
      if (!current) return;

      const now = Date.now();
      setTasks((prev) =>
        prev.map((task) =>
          task.id === taskId
            ? {
                ...task,
                status: newStatus,
                statusChangedAt: now,
                completedAt:
                  newStatus === 'done'
                    ? task.status === 'done' && task.completedAt
                      ? task.completedAt
                      : now
                    : undefined,
              }
            : task
        )
      );

      if (!isAuthenticated) return;

      apiTaskRepository
        .updateStatus(taskId, newStatus)
        .then((saved) => {
          setTasks((prev) => prev.map((t) => (t.id === saved.id ? saved : t)));
        })
        .catch((err) => {
          setTasks((prev) => prev.map((t) => (t.id === current.id ? current : t)));
          setError(formatError(err, 'Failed to update task status'));
        });
    },
    [isAuthenticated]
  );

  const pushAllTasks = useCallback(
    (fromStatus: TaskStatus) => {
      const nextStatus: Record<TaskStatus, TaskStatus> = {
        todo: 'doing',
        doing: 'done',
        done: 'todo',
      };
      const next = nextStatus[fromStatus];
      const now = Date.now();
      const affected = tasksRef.current.filter((t) => !t.archivedAt && t.status === fromStatus);
      if (affected.length === 0) return;

      setTasks((prev) =>
        prev.map((t) =>
          !t.archivedAt && t.status === fromStatus
            ? {
                ...t,
                status: next,
                statusChangedAt: now,
                completedAt: next === 'done' ? now : undefined,
              }
            : t
        )
      );

      if (!isAuthenticated) return;

      Promise.all(affected.map((t) => apiTaskRepository.updateStatus(t.id, next)))
        .then((updated) => {
          const byId = new Map(updated.map((u) => [u.id, u]));
          setTasks((prev) => prev.map((t) => byId.get(t.id) ?? t));
        })
        .catch((err) => {
          setError(formatError(err, 'Failed to move tasks'));
          setReloadTick((tick) => tick + 1);
        });
    },
    [isAuthenticated]
  );

  const clearDoneTasks = useCallback(() => {
    const now = Date.now();
    const toArchive = tasksRef.current.filter((t) => t.status === 'done' && !t.archivedAt);
    if (toArchive.length === 0) return;

    setTasks((prev) =>
      prev.map((t) => (t.status === 'done' && !t.archivedAt ? { ...t, archivedAt: now } : t))
    );
    taskRepository.setLastResetDate(new Date().toDateString());

    if (!isAuthenticated) return;

    Promise.all(toArchive.map((t) => apiTaskRepository.archive(t.id)))
      .then((archived) => {
        const byId = new Map(archived.map((a) => [a.id, a]));
        setTasks((prev) => prev.map((t) => byId.get(t.id) ?? t));
      })
      .catch((err) => {
        setError(formatError(err, 'Failed to archive completed tasks'));
        setReloadTick((tick) => tick + 1);
      });
  }, [isAuthenticated]);

  const restoreTask = useCallback(
    (id: string) => {
      const current = tasksRef.current.find((t) => t.id === id);
      if (!current) return;

      const now = Date.now();
      setTasks((prev) =>
        prev.map((t) => (t.id === id ? { ...t, archivedAt: undefined, statusChangedAt: now } : t))
      );

      if (!isAuthenticated) return;

      apiTaskRepository
        .restore(id)
        .then((restored) => {
          setTasks((prev) => prev.map((t) => (t.id === restored.id ? restored : t)));
        })
        .catch((err) => {
          setTasks((prev) => prev.map((t) => (t.id === current.id ? current : t)));
          setError(formatError(err, 'Failed to restore task'));
        });
    },
    [isAuthenticated]
  );

  const permanentlyDeleteTask = useCallback(
    (id: string) => {
      const current = tasksRef.current.find((t) => t.id === id);
      setTasks((prev) => prev.filter((t) => t.id !== id));

      if (!isAuthenticated) return;

      apiTaskRepository.remove(id).catch((err) => {
        if (current) {
          setTasks((prev) => [...prev, current]);
        }
        setError(formatError(err, 'Failed to permanently delete task'));
      });
    },
    [isAuthenticated]
  );

  const toggleCalendarTaskChecklistItem = useCallback(
    (taskId: string, itemId: string) => {
      const current = tasksRef.current.find((t) => t.id === taskId);
      if (!current) return;

      const now = Date.now();
      const updatedChecklist = current.checklists.map((item) =>
        item.id === itemId ? { ...item, completed: !item.completed } : item
      );
      const allCompleted =
        updatedChecklist.length > 0 && updatedChecklist.every((item) => item.completed);
      const nextStatus: TaskStatus = allCompleted
        ? 'done'
        : current.status === 'done'
          ? 'todo'
          : current.status;

      setTasks((prev) => {
        const updated = prev.map((t) =>
          t.id === taskId
            ? {
                ...t,
                checklists: updatedChecklist,
                status: nextStatus,
                statusChangedAt: nextStatus !== t.status ? now : t.statusChangedAt,
                completedAt:
                  nextStatus === 'done'
                    ? t.status === 'done' && t.completedAt
                      ? t.completedAt
                      : now
                    : undefined,
              }
            : t
        );
        if (!isAuthenticated) {
          taskRepository.saveAll(updated);
          window.dispatchEvent(new Event('storage'));
        }
        return updated;
      });

      if (!isAuthenticated) return;

      apiTaskRepository
        .update(taskId, {
          checklists: updatedChecklist,
          status: nextStatus,
        })
        .then((saved) => {
          setTasks((prev) => prev.map((t) => (t.id === saved.id ? saved : t)));
        })
        .catch((err) => {
          setTasks((prev) => prev.map((t) => (t.id === current.id ? current : t)));
          setError(formatError(err, 'Failed to update task checklist'));
        });
    },
    [isAuthenticated]
  );

  return {
    tasks,
    activeTasks,
    archivedTasks,
    deletedTask,
    isLoading,
    error,
    retry,
    addTask,
    updateTask,
    deleteTask,
    undoDelete,
    dismissUndo,
    toggleChecklist,
    addSubtask,
    moveTask,
    pushAllTasks,
    clearDoneTasks,
    restoreTask,
    permanentlyDeleteTask,
    toggleCalendarTaskChecklistItem,
  };
}
