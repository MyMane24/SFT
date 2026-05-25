import { useEffect, useState, useCallback } from 'react';
import { apiService } from '../services/api';
import { useAuth } from './useAuth';
import { Payment } from '../types';

export function usePayments() {
  const { token } = useAuth();
  const [state, setState] = useState<{ data: Payment[] | null; isLoading: boolean; error: Error | null }>({
    data: null, isLoading: true, error: null,
  });

  const refetch = useCallback(async () => {
    if (!token) return;
    try {
      setState(prev => ({ ...prev, isLoading: true }));
      const data = await apiService.getPayments(token);
      setState({ data: Array.isArray(data) ? data : [], isLoading: false, error: null });
    } catch (error) {
      setState({ data: null, isLoading: false, error: error as Error });
    }
  }, [token]);

  useEffect(() => { refetch(); }, [refetch]);
  return { ...state, refetch };
}