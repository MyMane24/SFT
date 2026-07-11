import React from 'react';
import { View, Text, ScrollView, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { COLORS } from '../constants/app';
import { Card } from '../components/ui/Card';

export default function SettingsScreen() {
  return (
    <ScrollView style={{ flex: 1, backgroundColor: COLORS.gray50 }}>
      <View style={{ padding: 16 }}>
        <Card padding={0} style={{ marginBottom: 16 }}>
          <SettingsRow icon="user" label="Edit Profile" />
          <SettingsRow icon="bell" label="Notifications" />
          <SettingsRow icon="moon" label="Dark Mode" />
          <SettingsRow icon="shield" label="Privacy & Security" />
          <SettingsRow icon="help-circle" label="Help & Support" last />
        </Card>

        <Card padding={0}>
          <SettingsRow icon="info" label="About" />
          <SettingsRow icon="file-text" label="Terms of Service" />
          <SettingsRow icon="lock" label="Privacy Policy" last />
        </Card>
      </View>
    </ScrollView>
  );
}

function SettingsRow({ icon, label, last }: { icon: keyof typeof Feather.glyphMap; label: string; last?: boolean }) {
  return (
    <TouchableOpacity
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        borderBottomWidth: last ? 0 : 1,
        borderBottomColor: COLORS.gray100,
      }}
      activeOpacity={0.7}
    >
      <Feather name={icon} size={18} color={COLORS.gray600} style={{ marginRight: 14 }} />
      <Text style={{ flex: 1, fontSize: 15, fontWeight: '500', color: COLORS.gray800 }}>{label}</Text>
      <Feather name="chevron-right" size={18} color={COLORS.gray300} />
    </TouchableOpacity>
  );
}
