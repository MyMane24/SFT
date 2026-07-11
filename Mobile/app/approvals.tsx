import React from 'react';
import { View, Text, FlatList, ActivityIndicator } from 'react-native';
import { useDocumentSubmissions } from '../hooks/useApi';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { COLORS, STATUS_COLORS } from '../constants/app';
import { formatDate } from '../utils/errorHandler';

export default function ApprovalsScreen() {
  const { data: submissions, isLoading } = useDocumentSubmissions({ status: 'Collected' });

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
        data={submissions || []}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={{ padding: 16 }}
        ListEmptyComponent={
          <EmptyState icon="check-circle" title="No pending approvals" message="Approval requests will appear here." />
        }
        renderItem={({ item }) => (
          <Card style={{ marginBottom: 12 }} padding={14}>
            <Text style={{ fontSize: 14, fontWeight: '700', color: COLORS.gray900 }}>
              Document Submission #{item.id}
            </Text>
            <Text style={{ fontSize: 12, color: COLORS.gray500, marginTop: 4 }}>
              Property #{item.propertyId}
            </Text>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}>
              <Text style={{ fontSize: 12, color: COLORS.gray400 }}>
                {item.collectedAt ? formatDate(item.collectedAt) : 'N/A'}
              </Text>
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
          </Card>
        )}
      />
    </View>
  );
}
