import React, { createContext, useReducer, ReactNode, useCallback, useEffect, useState } from 'react';
import { User, AuthContext as AuthContextType } from '../types';
import { apiService } from '../services/api';

interface AuthState {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  error: string | null;
}

type AuthAction =
  | { type: 'LOGIN_START' }
  | { type: 'LOGIN_SUCCESS'; payload: { user: User; token: string } }
  | { type: 'LOGIN_ERROR'; payload: string }
  | { type: 'LOGOUT' }
  | { type: 'RESTORE_USER'; payload: User }
  | { type: 'INIT_DONE' };

const CLAIM_NAME = 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name';
const CLAIM_ROLE = 'http://schemas.microsoft.com/ws/2008/06/identity/claims/role';

function decodeJwtPayload(token: string): Record<string, any> | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const payload = parts[1];
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    const decoded = atob(base64.padEnd(base64.length + (4 - (base64.length % 4)) % 4, '='));
    return JSON.parse(decoded);
  } catch {
    return null;
  }
}

function userFromToken(token: string): User | null {
  const claims = decodeJwtPayload(token);
  if (!claims) return null;
  return {
    id: Number(claims.sub) || 0,
    fullName: claims[CLAIM_NAME] || claims.name || '',
    mobileNumber: claims.unique_name || '',
    email: claims.email || null,
    roleName: claims[CLAIM_ROLE] || claims.role || '',
    isActive: true,
    createdAt: '',
  };
}

function isTokenExpired(token: string): boolean {
  const claims = decodeJwtPayload(token);
  if (!claims || !claims.exp) return true;
  return Date.now() / 1000 >= claims.exp;
}

const initialState: AuthState = {
  user: null,
  token: localStorage.getItem('token'),
  isLoading: false,
  error: null,
};

function authReducer(state: AuthState, action: AuthAction): AuthState {
  switch (action.type) {
    case 'LOGIN_START':
      return { ...state, isLoading: true, error: null };
    case 'LOGIN_SUCCESS':
      const { user, token } = action.payload;
      localStorage.setItem('token', token);
      return { ...state, user, token, isLoading: false, error: null };
    case 'LOGIN_ERROR':
      return { ...state, isLoading: false, error: action.payload };
    case 'LOGOUT':
      localStorage.removeItem('token');
      return { ...state, user: null, token: null };
    case 'RESTORE_USER':
      return { ...state, user: action.payload };
    case 'INIT_DONE':
      return state;
    default:
      return state;
  }
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(authReducer, initialState);
  const [isRestoring, setIsRestoring] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      const user = userFromToken(token);
      if (user && user.id && !isTokenExpired(token)) {
        dispatch({ type: 'RESTORE_USER', payload: user });
      } else {
        localStorage.removeItem('token');
      }
    }
    setIsRestoring(false);
  }, []);

  useEffect(() => {
    const onSessionExpired = () => dispatch({ type: 'LOGOUT' });
    window.addEventListener('auth:session-expired', onSessionExpired);
    return () => window.removeEventListener('auth:session-expired', onSessionExpired);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    dispatch({ type: 'LOGIN_START' });
    try {
      const response: any = await apiService.login(email, password);
      const user: User = {
        id: response.userId,
        fullName: response.fullName,
        mobileNumber: response.mobileNumber ?? "",
        email: response.email || null,
        roleName: response.roleName,
        isActive: true,
        createdAt: new Date().toISOString(),
      };
      dispatch({
        type: 'LOGIN_SUCCESS',
        payload: { user, token: response.token },
      });
      return user;
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Login failed. Check your credentials.';
      dispatch({ type: 'LOGIN_ERROR', payload: message });
      throw error;
    }
  }, []);

  const logout = useCallback(() => {
    dispatch({ type: 'LOGOUT' });
  }, []);

  const value: AuthContextType = {
    user: state.user,
    token: state.token,
    isLoading: state.isLoading || isRestoring,
    login,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
