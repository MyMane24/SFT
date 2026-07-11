import { useCallback } from 'react';
import { useRouter, useSegments, useRootNavigationState } from 'expo-router';
import { useAuthContext } from '../context/AuthContext';
import { getErrorMessage } from '../utils/errorHandler';
import { Alert } from 'react-native';

export function useAuth() {
  const { user, isLoading, isAuthenticated, login: contextLogin, logout: contextLogout } =
    useAuthContext();
  const router = useRouter();
  const segments = useSegments();
  const navigationState = useRootNavigationState();

  const login = useCallback(
    async (email: string, password: string) => {
      try {
        await contextLogin(email, password);
        router.replace('/(tabs)/dashboard');
      } catch (error) {
        const message = getErrorMessage(error);
        Alert.alert('Login Failed', message);
        throw error;
      }
    },
    [contextLogin, router]
  );

  const logout = useCallback(async () => {
    try {
      await contextLogout();
      router.replace('/(auth)/login');
    } catch (error) {
      const message = getErrorMessage(error);
      Alert.alert('Logout Failed', message);
    }
  }, [contextLogout, router]);

  const isReady = navigationState?.key != null;

  return {
    user,
    isLoading,
    isAuthenticated,
    isReady,
    login,
    logout,
    segments,
  };
}
