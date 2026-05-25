import { useEffect, useState, useCallback } from 'react';
import { apiService } from '../services/api';
import { useAuth } from './useAuth';
import { Property } from '../types';

export function useProperties() {
  const { token } = useAuth();
  const [state, setState] = useState<{ data: Property[] | null; isLoading: boolean; error: Error | null }>({
    data: null, isLoading: true, error: null,
  });

  const refetch = useCallback(async (params?: Record<string, string>) => {
    if (!token) return;
    try {
      setState(prev => ({ ...prev, isLoading: true }));
      const data = await apiService.getProperties(token, params);
      setState({ data: Array.isArray(data) ? data : [], isLoading: false, error: null });
    } catch (error) {
      setState({ data: null, isLoading: false, error: error as Error });
    }
  }, [token]);

  useEffect(() => { refetch(); }, [refetch]);
  return { ...state, refetch };
}