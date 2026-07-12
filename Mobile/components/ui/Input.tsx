import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  TextInputProps,
  ViewStyle,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { COLORS } from '../../constants/app';

interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
  isPassword?: boolean;
  leftIcon?: React.ReactNode;
}

export function Input({
  label,
  error,
  isPassword = false,
  leftIcon,
  style,
  ...props
}: InputProps) {
  const [isFocused, setIsFocused] = useState(false);
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);

  const borderColor = error
    ? COLORS.error
    : isFocused
      ? COLORS.primary
      : COLORS.gray200;

  return (
    <View style={{ marginBottom: 16 }}>
      {label && (
        <Text
          style={{
            fontSize: 13,
            fontWeight: '600',
            color: COLORS.gray700,
            marginBottom: 6,
          }}
        >
          {label}
        </Text>
      )}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          borderWidth: 1.5,
          borderColor,
          borderRadius: 12,
          backgroundColor: COLORS.white,
          paddingHorizontal: 14,
          minHeight: 48,
        }}
      >
        {leftIcon && (
          <View style={{ marginRight: 10 }}>{leftIcon}</View>
        )}
        <TextInput
          {...props}
          style={[
            {
              flex: 1,
              fontSize: 15,
              color: COLORS.gray900,
              paddingVertical: 12,
            },
            style,
          ]}
          placeholderTextColor={COLORS.gray400}
          onFocus={(e) => {
            setIsFocused(true);
            props.onFocus?.(e);
          }}
          onBlur={(e) => {
            setIsFocused(false);
            props.onBlur?.(e);
          }}
          secureTextEntry={isPassword && !isPasswordVisible}
        />
        {isPassword && (
          <TouchableOpacity
            onPress={() => setIsPasswordVisible(!isPasswordVisible)}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Feather
              name={isPasswordVisible ? 'eye' : 'eye-off'}
              size={18}
              color={COLORS.gray400}
            />
          </TouchableOpacity>
        )}
      </View>
      {error && (
        <Text style={{ fontSize: 12, color: COLORS.error, marginTop: 4 }}>
          {error}
        </Text>
      )}
    </View>
  );
}
