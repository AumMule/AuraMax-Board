import { useEffect, useState } from 'react';
import { goalRepository } from '../services/repositories';
import type { Goal } from '../types/goal';

export function useGoals() {
  const [goals, setGoals] = useState<Goal[]>(() => goalRepository.getAll());

  useEffect(() => {
    goalRepository.saveAll(goals);
  }, [goals]);

  return { goals, setGoals };
}
