export type GoalStatus = 'active' | 'done' | 'overdue';

export interface Milestone {
  id: string;
  text: string;
  done: boolean;
}

export interface Goal {
  id: string;
  title: string;
  description?: string;
  referenceLink?: string;
  dateKey: string; // 'YYYY-MM-DD'
  color: string;
  status: GoalStatus;
  createdAt: number;
  milestones: Milestone[];
}
