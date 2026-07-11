import React, { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { AuthProvider, useAuthContext } from '../context/AuthContext';
import * as SplashScreen from 'expo-splash-screen';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { COLORS } from '../constants/app';

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 2 * 60 * 1000,
      gcTime: 10 * 60 * 1000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
    mutations: {
      retry: 0,
    },
  },
});

function AuthGate() {
  const { isAuthenticated, isLoading } = useAuthContext();
  const router = useRouter();
  const segments = useSegments();

  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = segments[0] === '(auth)';

    if (!isAuthenticated && !inAuthGroup) {
      router.replace('/(auth)/login');
    } else if (isAuthenticated && inAuthGroup) {
      router.replace('/(tabs)/dashboard');
    }
  }, [isAuthenticated, isLoading, segments]);

  useEffect(() => {
    if (!isLoading) {
      SplashScreen.hideAsync();
    }
  }, [isLoading]);

  if (isLoading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(auth)" />
      <Stack.Screen name="(tabs)" />
      <Stack.Screen
        name="lead-details"
        options={{
          headerShown: true,
          title: 'Lead Details',
          headerBackTitle: 'Back',
          headerTintColor: COLORS.primary,
        }}
      />
      <Stack.Screen
        name="property-details"
        options={{
          headerShown: true,
          title: 'Property Details',
          headerBackTitle: 'Back',
          headerTintColor: COLORS.primary,
        }}
      />
      <Stack.Screen
        name="visit-details"
        options={{
          headerShown: true,
          title: 'Visit Details',
          headerBackTitle: 'Back',
          headerTintColor: COLORS.primary,
        }}
      />
      <Stack.Screen
        name="create-lead"
        options={{
          headerShown: true,
          title: 'New Lead',
          headerBackTitle: 'Back',
          headerTintColor: COLORS.primary,
        }}
      />
      <Stack.Screen
        name="notifications"
        options={{
          headerShown: true,
          title: 'Notifications',
          headerBackTitle: 'Back',
          headerTintColor: COLORS.primary,
        }}
      />
      <Stack.Screen
        name="properties"
        options={{
          headerShown: true,
          title: 'Properties',
          headerBackTitle: 'Back',
          headerTintColor: COLORS.primary,
        }}
      />
      <Stack.Screen
        name="payments"
        options={{
          headerShown: true,
          title: 'Payments',
          headerBackTitle: 'Back',
          headerTintColor: COLORS.primary,
        }}
      />
      <Stack.Screen
        name="evaluations"
        options={{
          headerShown: true,
          title: 'Evaluations',
          headerBackTitle: 'Back',
          headerTintColor: COLORS.primary,
        }}
      />
      <Stack.Screen
        name="approvals"
        options={{
          headerShown: true,
          title: 'Approvals',
          headerBackTitle: 'Back',
          headerTintColor: COLORS.primary,
        }}
      />
      <Stack.Screen
        name="documents"
        options={{
          headerShown: true,
          title: 'Documents',
          headerBackTitle: 'Back',
          headerTintColor: COLORS.primary,
        }}
      />
      <Stack.Screen
        name="escalations"
        options={{
          headerShown: true,
          title: 'Escalations',
          headerBackTitle: 'Back',
          headerTintColor: COLORS.primary,
        }}
      />
      <Stack.Screen
        name="users"
        options={{
          headerShown: true,
          title: 'Users',
          headerBackTitle: 'Back',
          headerTintColor: COLORS.primary,
        }}
      />
      <Stack.Screen
        name="settings"
        options={{
          headerShown: true,
          title: 'Settings',
          headerBackTitle: 'Back',
          headerTintColor: COLORS.primary,
        }}
      />
    </Stack>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.white,
  },
});

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <StatusBar style="light" />
          <AuthGate />
        </AuthProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}
