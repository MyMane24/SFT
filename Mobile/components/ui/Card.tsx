import React from 'react';
import { View, TouchableOpacity, ViewStyle } from 'react-native';
import { COLORS } from '../../constants/app';

interface CardProps {
  children: React.ReactNode;
  onPress?: () => void;
  style?: ViewStyle;
  padding?: number;
  borderRadius?: number;
}

export function Card({
  children,
  onPress,
  style,
  padding = 16,
  borderRadius = 16,
}: CardProps) {
  const containerStyle: ViewStyle = {
    backgroundColor: COLORS.white,
    borderRadius,
    padding,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  };

  if (onPress) {
    return (
      <TouchableOpacity
        onPress={onPress}
        activeOpacity={0.7}
        style={[containerStyle, style]}
      >
        {children}
      </TouchableOpacity>
    );
  }

  return <View style={[containerStyle, style]}>{children}</View>;
}
