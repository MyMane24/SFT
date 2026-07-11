import React, { createContext, useContext, useCallback, useEffect, useState, useMemo } from 'react';
import { User, LoginRequest, LoginResponse } from '../types';
import { apiClient } from '../services/api';
import { storage } from '../services/storage';
import { API_ENDPOINTS } from '../constants/api';

interface AuthState {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
}

interface AuthContextValue extends AuthState {
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null,
    isLoading: true,
    isAuthenticated: false,
  });

  const login = useCallback(async (email: string, password: string) => {
    const body: LoginRequest = { email, password };
    const response = await apiClient.post<LoginResponse>(
      API_ENDPOINTS.AUTH.LOGIN,
      body
    );
    const data = response.data;

    await storage.setAccessToken(data.token);

    const user: User = {
      id: data.userId,
      fullName: data.fullName,
      roleName: data.roleName,
    };

    await storage.setUserData(user);
    setState({
      user,
      isLoading: false,
      isAuthenticated: true,
    });
  }, []);

  const logout = useCallback(async () => {
    await storage.clearAuth();
    setState({
      user: null,
      isLoading: false,
      isAuthenticated: false,
    });
  }, []);

  useEffect(() => {
    async function initAuth() {
      try {
        const user = await storage.getUserData<User>();
        const token = await storage.getAccessToken();
        if (user && token) {
          setState({
            user,
            isLoading: false,
            isAuthenticated: true,
          });
        } else {
          setState((prev) => ({ ...prev, isLoading: false }));
        }
      } catch {
        setState((prev) => ({ ...prev, isLoading: false }));
      }
    }
    initAuth();
  }, []);

  const value = useMemo(
    () => ({ ...state, login, logout }),
    [state, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuthContext(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuthContext must be used within AuthProvider');
  }
  return context;
}
