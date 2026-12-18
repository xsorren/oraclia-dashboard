'use client';

import { adminApi, type ReactionStats } from '@/lib/api/admin';
import { STALE_TIMES } from '@/lib/constants';
import { useQuery } from '@tanstack/react-query';

/** Resumen de reacciones del muro flash. days = 7, 30, 90 o 0 (desde siempre). */
export function useReactionStats(days: number) {
  return useQuery<ReactionStats>({
    queryKey: ['admin', 'reactions', days],
    queryFn: () => adminApi.getReactionStats({ days }),
    staleTime: STALE_TIMES.NORMAL,
    refetchOnMount: true,
  });
}
