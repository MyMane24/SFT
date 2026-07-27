import { useEffect, useState, useCallback } from 'react';
import { apiService } from '../services/api';
import { useAuth } from './useAuth';
import { Lead } from '../types';

interface UseLeadsState {
  data: Lead[] | null;
  isLoading: boolean;
  error: Error | null;
}

export function useLeads() {
  const { token } = useAuth();
  const [state, setState] = useState<UseLeadsState>({
    data: null,
    isLoading: true,
    error: null,
  });

  const refetch = useCallback(async (params?: Record<string, string>, signal?: AbortSignal) => {
    if (!token) return;
    try {
      setState(prev => ({ ...prev, isLoading: true }));
      const data = await apiService.getLeads(token, params, { signal });
      if (signal?.aborted) return;
      setState({ data: Array.isArray(data) ? data : [], isLoading: false, error: null });
    } catch (error: any) {
      if (error?.name !== 'AbortError') {
        setState({ data: null, isLoading: false, error: error as Error });
      }
    }
  }, [token]);

  useEffect(() => {
    const controller = new AbortController();
    refetch(undefined, controller.signal);
    return () => controller.abort();
  }, [refetch]);

  return { ...state, refetch };
}