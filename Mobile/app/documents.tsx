import React from 'react';
import { View, Text, FlatList, ActivityIndicator } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useDocumentSubmissions } from '../hooks/useApi';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { COLORS, STATUS_COLORS } from '../constants/app';

export default function DocumentsScreen() {
  const { data: documents, isLoading } = useDocumentSubmissions();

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
        data={documents || []}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={{ padding: 16 }}
        ListEmptyComponent={
          <EmptyState icon="file-text" title="No documents" message="Document submissions will appear here." />
        }
        renderItem={({ item }) => (
          <Card style={{ marginBottom: 12 }} padding={14}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <View
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 10,
                  backgroundColor: '#ef444415',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: 12,
                }}
              >
                <Feather name="file" size={18} color="#ef4444" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 14, fontWeight: '600', color: COLORS.gray900 }}>
                  Property #{item.propertyId}
                </Text>
                <Text style={{ fontSize: 12, color: COLORS.gray400, marginTop: 2 }}>
                  Sale Deed: {item.saleDeedCollected ? '✓' : '✗'} · Khata: {item.khataCertificateCollected ? '✓' : '✗'} · Tax: {item.taxReceiptsCollected ? '✓' : '✗'}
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
          </Card>
        )}
      />
    </View>
  );
}
