import { useEffect, useState } from 'react';
import { apiService } from '../services/api';
import { useAuth } from './useAuth';

export function useDashboard() {
  const { token } = useAuth();
  const [state, setState] = useState<{ data: any; isLoading: boolean; error: Error | null }>({
    data: null, isLoading: true, error: null,
  });

  useEffect(() => {
    if (!token) return;
    const fetch = async () => {
      try {
        setState({ data: null, isLoading: true, error: null });
        const data = await apiService.getDashboard(token);
        setState({ data, isLoading: false, error: null });
      } catch (error) {
        setState({ data: null, isLoading: false, error: error as Error });
      }
    };
    fetch();
  }, [token]);

  return state;
}