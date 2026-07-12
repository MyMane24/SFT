import React from 'react';
import { View, Text, FlatList, ActivityIndicator } from 'react-native';
import { useEscalations } from '../hooks/useApi';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { COLORS, STATUS_COLORS } from '../constants/app';
import { formatDate } from '../utils/errorHandler';

export default function EscalationsScreen() {
  const { data: escalations, isLoading } = useEscalations();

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
        data={escalations || []}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={{ padding: 16 }}
        ListEmptyComponent={
          <EmptyState icon="alert-triangle" title="No escalations" message="Escalation records will appear here." />
        }
        renderItem={({ item }) => (
          <Card style={{ marginBottom: 12 }} padding={14}>
            <Text style={{ fontSize: 14, fontWeight: '700', color: COLORS.gray900 }}>{item.title}</Text>
            {item.description && (
              <Text style={{ fontSize: 12, color: COLORS.gray500, marginTop: 4 }}>{item.description}</Text>
            )}
            <Text style={{ fontSize: 12, color: COLORS.gray400, marginTop: 4 }}>
              Assigned: {item.assignedTo?.fullName || 'Unassigned'}
            </Text>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}>
              <Text style={{ fontSize: 12, color: COLORS.gray400 }}>{formatDate(item.createdAt)}</Text>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                <View
                  style={{
                    paddingHorizontal: 8,
                    paddingVertical: 3,
                    borderRadius: 6,
                    backgroundColor: (STATUS_COLORS[item.priority] || COLORS.gray400) + '18',
                  }}
                >
                  <Text style={{ fontSize: 10, fontWeight: '600', color: STATUS_COLORS[item.priority] || COLORS.gray400 }}>
                    {item.priority}
                  </Text>
                </View>
                <View
                  style={{
                    paddingHorizontal: 8,
                    paddingVertical: 3,
                    borderRadius: 6,
                    backgroundColor: (STATUS_COLORS[item.status] || COLORS.gray400) + '18',
                  }}
                >
                  <Text style={{ fontSize: 10, fontWeight: '600', color: STATUS_COLORS[item.status] || COLORS.gray400 }}>
                    {item.status}
                  </Text>
                </View>
              </View>
            </View>
          </Card>
        )}
      />
    </View>
  );
}
