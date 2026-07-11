import React from 'react';
import { View, Text, FlatList, ActivityIndicator } from 'react-native';
import { useUsers } from '../hooks/useApi';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { COLORS } from '../constants/app';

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

export default function UsersScreen() {
  const { data: users, isLoading } = useUsers();

  if (isLoading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.gray50 }}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.gray50 }}>
      <FlatList
        data={users || []}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={{ padding: 16 }}
        ListEmptyComponent={
          <EmptyState icon="users" title="No users" message="User records will appear here." />
        }
        renderItem={({ item }) => {
          const initials = item.fullName
            .split(' ')
            .map((n) => n[0])
            .join('')
            .toUpperCase()
            .slice(0, 2);
          return (
            <Card style={{ marginBottom: 12 }} padding={14}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <View
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 22,
                    backgroundColor: COLORS.primary + '20',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginRight: 12,
                  }}
                >
                  <Text style={{ fontSize: 16, fontWeight: '800', color: COLORS.primary }}>
                    {initials}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 14, fontWeight: '700', color: COLORS.gray900 }}>
                    {item.fullName}
                  </Text>
                  <Text style={{ fontSize: 12, color: COLORS.gray400, marginTop: 2 }}>
                    {item.email || item.mobileNumber || 'No contact'}
                  </Text>
                </View>
                <View
                  style={{
                    paddingHorizontal: 8,
                    paddingVertical: 3,
                    borderRadius: 6,
                    backgroundColor: item.isActive ? '#10b98120' : '#ef444420',
                  }}
                >
                  <Text
                    style={{
                      fontSize: 10,
                      fontWeight: '600',
                      color: item.isActive ? '#10b981' : '#ef4444',
                    }}
                  >
                    {ROLE_LABELS[item.roleName] || item.roleName}
                  </Text>
                </View>
              </View>
            </Card>
          );
        }}
      />
    </View>
  );
}
