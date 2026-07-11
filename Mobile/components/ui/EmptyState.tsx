import React from 'react';
import { View, Text } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { COLORS } from '../../constants/app';

interface EmptyStateProps {
  icon: keyof typeof Feather.glyphMap;
  title: string;
  message?: string;
}

export function EmptyState({ icon, title, message }: EmptyStateProps) {
  return (
    <View
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 32,
        paddingVertical: 48,
      }}
    >
      <View
        style={{
          width: 72,
          height: 72,
          borderRadius: 36,
          backgroundColor: COLORS.gray100,
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 16,
        }}
      >
        <Feather name={icon} size={32} color={COLORS.gray400} />
      </View>
      <Text
        style={{
          fontSize: 17,
          fontWeight: '700',
          color: COLORS.gray700,
          textAlign: 'center',
          marginBottom: 6,
        }}
      >
        {title}
      </Text>
      {message && (
        <Text
          style={{
            fontSize: 14,
            color: COLORS.gray400,
            textAlign: 'center',
            lineHeight: 20,
          }}
        >
          {message}
        </Text>
      )}
    </View>
  );
}
