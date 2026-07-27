import { useContext } from 'react';
import { AuthContext as AuthContextType } from '../types';
import { AuthContext } from '../contexts/AuthContext';

export function useAuth(): AuthContextType {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
