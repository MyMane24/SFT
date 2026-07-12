import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAuth } from '../../hooks/useAuth';
import { Card } from '../../components/ui/Card';
import { COLORS } from '../../constants/app';

const MENU_ITEMS = [
  { label: 'Notifications', icon: 'bell' as const, route: '/notifications', color: '#f59e0b' },
  { label: 'Properties', icon: 'home' as const, route: '/properties', color: '#8b5cf6' },
  { label: 'Payments', icon: 'credit-card' as const, route: '/payments', color: '#10b981' },
  { label: 'Evaluations', icon: 'star' as const, route: '/evaluations', color: '#f59e0b' },
  { label: 'Documents', icon: 'file-text' as const, route: '/documents', color: '#ef4444' },
  { label: 'Escalations', icon: 'alert-triangle' as const, route: '/escalations', color: '#f97316' },
  { label: 'Users', icon: 'users' as const, route: '/users', color: '#06b6d4' },
  { label: 'Settings', icon: 'settings' as const, route: '/settings', color: '#64748b' },
];

const ROLE_LABELS: Record<string, string> = {
  OpsHead: 'Operations Head',
  SalesAssociate: 'Sales Associate',
  DocumentationTeam: 'Documentation Team',
  FieldAssociate: 'Field Associate',
  CRS: 'Customer Relations',
  CoreTeam: 'Core Team',
  DocExecutive: 'Document Executive',
  Founder: 'Founder',
};

export default function ProfileScreen() {
  const { user, logout } = useAuth();
  const router = useRouter();

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Logout', style: 'destructive', onPress: () => logout() },
    ]);
  };

  const initials = user?.fullName
    ? user.fullName.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)
    : 'U';

  return (
    <ScrollView style={{ flex: 1, backgroundColor: COLORS.gray50 }}>
      <View style={{ backgroundColor: COLORS.primary, paddingTop: 56, paddingBottom: 24, paddingHorizontal: 20, borderBottomLeftRadius: 24, borderBottomRightRadius: 24 }}>
        <Text style={{ fontSize: 22, fontWeight: '800', color: COLORS.white, marginBottom: 16 }}>
          Profile
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View
            style={{
              width: 60,
              height: 60,
              borderRadius: 30,
              backgroundColor: 'rgba(255,255,255,0.2)',
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: 14,
            }}
          >
            <Text style={{ fontSize: 24, fontWeight: '800', color: COLORS.white }}>
              {initials}
            </Text>
          </View>
          <View>
            <Text style={{ fontSize: 18, fontWeight: '700', color: COLORS.white }}>
              {user?.fullName || 'User'}
            </Text>
            <View
              style={{
                marginTop: 6,
                paddingHorizontal: 10,
                paddingVertical: 3,
                borderRadius: 8,
                backgroundColor: 'rgba(255,255,255,0.15)',
                alignSelf: 'flex-start',
              }}
            >
              <Text style={{ fontSize: 11, fontWeight: '600', color: COLORS.white }}>
                {ROLE_LABELS[user?.roleName || ''] || user?.roleName || 'Team Member'}
              </Text>
            </View>
          </View>
        </View>
      </View>

      <View style={{ padding: 16 }}>
        <Text style={{ fontSize: 14, fontWeight: '700', color: COLORS.gray800, marginBottom: 12 }}>
          Menu
        </Text>
        <Card padding={0}>
          {MENU_ITEMS.map((item, index) => (
            <TouchableOpacity
              key={item.label}
              onPress={() => router.push(item.route as any)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                padding: 16,
                borderBottomWidth: index < MENU_ITEMS.length - 1 ? 1 : 0,
                borderBottomColor: COLORS.gray100,
              }}
              activeOpacity={0.7}
            >
              <View
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 10,
                  backgroundColor: item.color + '15',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: 14,
                }}
              >
                <Feather name={item.icon} size={18} color={item.color} />
              </View>
              <Text style={{ flex: 1, fontSize: 15, fontWeight: '600', color: COLORS.gray800 }}>
                {item.label}
              </Text>
              <Feather name="chevron-right" size={18} color={COLORS.gray300} />
            </TouchableOpacity>
          ))}
        </Card>

        <TouchableOpacity
          onPress={handleLogout}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
            marginTop: 24,
            backgroundColor: COLORS.white,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: COLORS.error + '30',
          }}
          activeOpacity={0.7}
        >
          <Feather name="log-out" size={18} color={COLORS.error} />
          <Text style={{ fontSize: 15, fontWeight: '700', color: COLORS.error, marginLeft: 8 }}>
            Logout
          </Text>
        </TouchableOpacity>

        <Text style={{ textAlign: 'center', fontSize: 11, color: COLORS.gray400, marginTop: 16 }}>
          MyMane CRM v1.0.0
        </Text>
      </View>
    </ScrollView>
  );
}
