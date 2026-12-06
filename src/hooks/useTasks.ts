import { useCallback, useEffect, useMemo, useState } from 'react';
import { taskRepository } from '../services/repositories';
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

export function useTasks(options: { enableMidnightArchive?: boolean } = {}) {
  const { enableMidnightArchive = false } = options;

  const [tasks, setTasks] = useState<Task[]>(() => {
    if (taskRepository.hasStoredData()) {
      return taskRepository.getAll();
    }
    return createDefaultTasks();
  });

  const [deletedTask, setDeletedTask] = useState<Task | null>(null);
  const [undoTimer, setUndoTimer] = useState<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    taskRepository.saveAll(tasks);
  }, [tasks]);

  useEffect(() => {
    const onStorage = () => {
      if (taskRepository.hasStoredData()) {
        setTasks(taskRepository.getAll());
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // Auto-archive 'done' tasks at midnight
  useEffect(() => {
    if (!enableMidnightArchive) return;

    const archiveDone = () => {
      const today = new Date().toDateString();
      const lastReset = taskRepository.getLastResetDate();
      if (lastReset !== today) {
        const now = Date.now();
        setTasks(prev =>
          prev.map(t => (t.status === 'done' && !t.archivedAt ? { ...t, archivedAt: now } : t))
        );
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
        setTasks(prev =>
          prev.map(t => (t.status === 'done' && !t.archivedAt ? { ...t, archivedAt } : t))
        );
        taskRepository.setLastResetDate(new Date().toDateString());
        scheduleMidnight();
      }, delay);
    };

    scheduleMidnight();
    return () => clearTimeout(timeoutId);
  }, [enableMidnightArchive]);

  const activeTasks = useMemo(() => tasks.filter(t => !t.archivedAt), [tasks]);

  const archivedTasks = useMemo(
    () =>
      tasks
        .filter(t => Boolean(t.archivedAt))
        .sort((a, b) => (b.archivedAt ?? 0) - (a.archivedAt ?? 0)),
    [tasks]
  );

  const addTask = useCallback((title: string, status: TaskStatus = 'todo') => {
    const now = Date.now();
    const newTask: Task = {
      id: now.toString(),
      title,
      status,
      urgency: 3,
      impact: 3,
      createdAt: now,
      statusChangedAt: now,
      completedAt: status === 'done' ? now : undefined,
      checklists: [],
    };
    setTasks(prev => [...prev, newTask]);
  }, []);

  const updateTask = useCallback((updatedTask: Task) => {
    setTasks(prev => prev.map(t => (t.id === updatedTask.id ? updatedTask : t)));
  }, []);

  const deleteTask = useCallback(
    (id: string) => {
      const taskToDelete = tasks.find(t => t.id === id);
      if (!taskToDelete) return;

      if (undoTimer) clearTimeout(undoTimer);
      setDeletedTask(taskToDelete);
      setTasks(prev => prev.filter(task => task.id !== id));

      const timer = setTimeout(() => {
        setDeletedTask(null);
      }, 5000);
      setUndoTimer(timer);
    },
    [tasks, undoTimer]
  );

  const undoDelete = useCallback(() => {
    if (deletedTask) {
      setTasks(prev => [...prev, deletedTask]);
      setDeletedTask(null);
      if (undoTimer) clearTimeout(undoTimer);
      setUndoTimer(null);
    }
  }, [deletedTask, undoTimer]);

  const dismissUndo = useCallback(() => {
    setDeletedTask(null);
    if (undoTimer) clearTimeout(undoTimer);
    setUndoTimer(null);
  }, [undoTimer]);

  const toggleChecklist = useCallback((taskId: string, checklistId: string) => {
    setTasks(prev =>
      prev.map(task => {
        if (task.id === taskId) {
          return {
            ...task,
            checklists: (task.checklists || []).map(item =>
              item.id === checklistId ? { ...item, completed: !item.completed } : item
            ),
          };
        }
        return task;
      })
    );
  }, []);

  const addSubtask = useCallback((taskId: string, text: string) => {
    setTasks(prev =>
      prev.map(task => {
        if (task.id === taskId) {
          const newSubtask = {
            id: Date.now().toString(),
            text,
            completed: false,
          };
          return {
            ...task,
            checklists: [...(task.checklists || []), newSubtask],
          };
        }
        return task;
      })
    );
  }, []);

  const moveTask = useCallback((taskId: string, newStatus: TaskStatus) => {
    const now = Date.now();
    setTasks(prev =>
      prev.map(task =>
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
  }, []);

  const pushAllTasks = useCallback((fromStatus: TaskStatus) => {
    const nextStatus: Record<TaskStatus, TaskStatus> = {
      todo: 'doing',
      doing: 'done',
      done: 'todo',
    };
    const next = nextStatus[fromStatus];
    const now = Date.now();
    setTasks(prev =>
      prev.map(t =>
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
  }, []);

  const clearDoneTasks = useCallback(() => {
    const now = Date.now();
    setTasks(prev =>
      prev.map(t => (t.status === 'done' && !t.archivedAt ? { ...t, archivedAt: now } : t))
    );
    taskRepository.setLastResetDate(new Date().toDateString());
  }, []);

  const restoreTask = useCallback((id: string) => {
    const now = Date.now();
    setTasks(prev =>
      prev.map(t => (t.id === id ? { ...t, archivedAt: undefined, statusChangedAt: now } : t))
    );
  }, []);

  const permanentlyDeleteTask = useCallback((id: string) => {
    setTasks(prev => prev.filter(t => t.id !== id));
  }, []);

  const toggleCalendarTaskChecklistItem = useCallback((taskId: string, itemId: string) => {
    const now = Date.now();
    setTasks(prev => {
      const updated = prev.map(t => {
        if (t.id === taskId) {
          const updatedChecklist = t.checklists.map(item =>
            item.id === itemId ? { ...item, completed: !item.completed } : item
          );
          const allCompleted =
            updatedChecklist.length > 0 && updatedChecklist.every(item => item.completed);
          const nextStatus: TaskStatus = allCompleted
            ? 'done'
            : t.status === 'done'
              ? 'todo'
              : t.status;
          return {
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
          };
        }
        return t;
      });
      taskRepository.saveAll(updated);
      window.dispatchEvent(new Event('storage'));
      return updated;
    });
  }, []);

  return {
    tasks,
    activeTasks,
    archivedTasks,
    deletedTask,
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
