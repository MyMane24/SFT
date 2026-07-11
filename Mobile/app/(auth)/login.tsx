import React, { useState } from 'react';
import {
  View,
  Text,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useAuth } from '../../hooks/useAuth';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { loginSchema, type LoginFormData } from '../../utils/validation';
import { COLORS } from '../../constants/app';

export default function LoginScreen() {
  const router = useRouter();
  const { login } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onSubmit = async (data: LoginFormData) => {
    setIsSubmitting(true);
    try {
      await login(data.email, data.password);
    } catch {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.white }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={{ flexGrow: 1 }}
          keyboardShouldPersistTaps="handled"
        >
          <View
            style={{
              backgroundColor: COLORS.primary,
              padding: 24,
              paddingTop: 40,
              paddingBottom: 32,
              borderBottomLeftRadius: 32,
              borderBottomRightRadius: 32,
            }}
          >
            <View
              style={{
                backgroundColor: 'rgba(255,255,255,0.15)',
                paddingHorizontal: 16,
                paddingVertical: 10,
                borderRadius: 12,
                alignSelf: 'flex-start',
              }}
            >
              <Text style={{ color: '#fff', fontWeight: '900', fontSize: 22 }}>
                my<Text style={{ color: COLORS.accent }}>mane</Text>
              </Text>
              <Text
                style={{
                  color: '#93c5fd',
                  fontSize: 9,
                  fontWeight: '500',
                  marginTop: -2,
                }}
              >
                Your Dream Home
              </Text>
            </View>
            <Text
              style={{
                color: COLORS.white,
                fontSize: 26,
                fontWeight: '800',
                marginTop: 28,
              }}
            >
              Welcome Back
            </Text>
            <Text
              style={{
                color: '#93c5fd',
                fontSize: 14,
                marginTop: 6,
              }}
            >
              Sign in to manage your field operations
            </Text>
          </View>

          <View style={{ padding: 24, flex: 1 }}>
            <Controller
              control={control}
              name="email"
              render={({ field: { onChange, value } }) => (
                <Input
                  label="Email Address"
                  placeholder="you@mymane.com"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={value}
                  onChangeText={onChange}
                  error={errors.email?.message}
                  leftIcon={
                    <Feather name="mail" size={16} color={COLORS.gray400} />
                  }
                />
              )}
            />

            <Controller
              control={control}
              name="password"
              render={({ field: { onChange, value } }) => (
                <Input
                  label="Password"
                  placeholder="Enter your password"
                  value={value}
                  onChangeText={onChange}
                  error={errors.password?.message}
                  isPassword
                  leftIcon={
                    <Feather name="lock" size={16} color={COLORS.gray400} />
                  }
                />
              )}
            />

            <TouchableOpacity
              onPress={() => router.push('/(auth)/forgot-password')}
              style={{ alignSelf: 'flex-end', marginBottom: 20 }}
            >
              <Text
                style={{
                  color: COLORS.accent,
                  fontSize: 13,
                  fontWeight: '600',
                }}
              >
                Forgot password?
              </Text>
            </TouchableOpacity>

            <Button
              title="Sign In"
              onPress={handleSubmit(onSubmit)}
              loading={isSubmitting}
              icon={<Feather name="arrow-right" size={16} color="#ffffff" />}
            />

            <View
              style={{
                marginTop: 32,
                backgroundColor: COLORS.gray50,
                borderRadius: 16,
                borderWidth: 1,
                borderColor: COLORS.gray200,
                padding: 16,
              }}
            >
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-around',
                }}
              >
                <Feature icon="briefcase" label="Site Visits" sublabel="Plan visits" color={COLORS.primary} />
                <Feature icon="clipboard" label="Tasks" sublabel="Update reports" color={COLORS.accent} />
                <Feature icon="users" label="Leads" sublabel="Track clients" color={COLORS.success} />
              </View>
            </View>

            <Text
              style={{
                textAlign: 'center',
                fontSize: 11,
                color: COLORS.gray400,
                marginTop: 24,
                fontWeight: '500',
              }}
            >
              Secure access for authorized field teams
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Feature({
  icon,
  label,
  sublabel,
  color,
}: {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  sublabel: string;
  color: string;
}) {
  return (
    <View style={{ alignItems: 'center' }}>
      <Feather name={icon} size={20} color={color} />
      <Text
        style={{
          fontSize: 10,
          fontWeight: '700',
          color: COLORS.gray800,
          marginTop: 6,
        }}
      >
        {label}
      </Text>
      <Text
        style={{
          fontSize: 8,
          color: COLORS.gray400,
          marginTop: 2,
        }}
      >
        {sublabel}
      </Text>
    </View>
  );
}
