import React, { useState } from 'react';
import {
  View,
  Text,
  SafeAreaView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import {
  forgotPasswordSchema,
  type ForgotPasswordFormData,
} from '../../utils/validation';
import { COLORS } from '../../constants/app';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    control,
    handleSubmit,
  } = useForm<ForgotPasswordFormData>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { mobileNumber: '' },
  });

  const onSubmit = async (_data: ForgotPasswordFormData) => {
    setIsSubmitting(true);
    try {
      Alert.alert('OTP Sent', 'Please check your mobile number for the OTP.', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.white }}>
      <View style={{ flex: 1, padding: 24 }}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={{
            width: 40,
            height: 40,
            borderRadius: 12,
            backgroundColor: COLORS.gray100,
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 24,
          }}
        >
          <Feather name="arrow-left" size={20} color={COLORS.gray700} />
        </TouchableOpacity>

        <Text
          style={{
            fontSize: 24,
            fontWeight: '800',
            color: COLORS.gray900,
            marginBottom: 8,
          }}
        >
          Forgot Password?
        </Text>
        <Text
          style={{
            fontSize: 14,
            color: COLORS.gray500,
            lineHeight: 20,
            marginBottom: 32,
          }}
        >
          Enter your registered mobile number and we'll send you an OTP to
          reset your password.
        </Text>

        <Controller
          control={control}
          name="mobileNumber"
          render={({ field: { onChange, value } }) => (
            <Input
              label="Mobile Number"
              placeholder="Enter 10-digit mobile number"
              keyboardType="phone-pad"
              maxLength={10}
              value={value}
              onChangeText={onChange}
              leftIcon={
                <View
                  style={{
                    backgroundColor: COLORS.gray100,
                    paddingHorizontal: 10,
                    paddingVertical: 6,
                    borderRadius: 8,
                  }}
                >
                  <Text
                    style={{
                      fontWeight: '700',
                      color: COLORS.primary,
                      fontSize: 13,
                    }}
                  >
                    +91
                  </Text>
                </View>
              }
            />
          )}
        />

        <Button
          title="Send OTP"
          onPress={handleSubmit(onSubmit)}
          loading={isSubmitting}
          icon={<Feather name="send" size={16} color="#ffffff" />}
        />
      </View>
    </SafeAreaView>
  );
}
