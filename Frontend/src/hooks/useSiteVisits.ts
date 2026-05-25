import { useEffect, useState, useCallback } from 'react';
import { apiService } from '../services/api';
import { useAuth } from './useAuth';
import { SiteVisit } from '../types';

export function useSiteVisits() {
  const { token } = useAuth();
  const [state, setState] = useState<{ data: SiteVisit[] | null; isLoading: boolean; error: Error | null }>({
    data: null, isLoading: true, error: null,
  });

  const refetch = useCallback(async (params?: Record<string, string>) => {
    if (!token) return;
    try {
      setState(prev => ({ ...prev, isLoading: true }));
      const data = await apiService.getSiteVisits(token, params);
      setState({ data: Array.isArray(data) ? data : [], isLoading: false, error: null });
    } catch (error) {
      setState({ data: null, isLoading: false, error: error as Error });
    }
  }, [token]);

  useEffect(() => { refetch(); }, [refetch]);
  return { ...state, refetch };
}