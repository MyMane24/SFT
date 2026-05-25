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

  const refetch = useCallback(async (params?: Record<string, string>) => {
    if (!token) return;
    try {
      setState(prev => ({ ...prev, isLoading: true }));
      const data = await apiService.getLeads(token, params);
      setState({ data: Array.isArray(data) ? data : [], isLoading: false, error: null });
    } catch (error) {
      setState({ data: null, isLoading: false, error: error as Error });
    }
  }, [token]);

  useEffect(() => {
    refetch();
  }, [refetch]);

  return { ...state, refetch };
}