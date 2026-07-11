import React from 'react';
import { View, Text, FlatList, ActivityIndicator } from 'react-native';
import { usePayments } from '../hooks/useApi';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { COLORS, STATUS_COLORS } from '../constants/app';
import { formatCurrency, formatDate } from '../utils/errorHandler';

export default function PaymentsScreen() {
  const { data: payments, isLoading } = usePayments();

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
        data={payments || []}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={{ padding: 16 }}
        ListEmptyComponent={
          <EmptyState icon="credit-card" title="No payments yet" message="Payment records will appear here." />
        }
        renderItem={({ item }) => (
          <Card style={{ marginBottom: 12 }} padding={14}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <View>
                <Text style={{ fontSize: 14, fontWeight: '700', color: COLORS.gray900 }}>
                  Payment #{item.id}
                </Text>
                <Text style={{ fontSize: 12, color: COLORS.gray400, marginTop: 4 }}>
                  Lead #{item.leadId} · {item.creditsGranted} credits
                </Text>
                {item.gatewayReference && (
                  <Text style={{ fontSize: 11, color: COLORS.gray400, marginTop: 2 }}>
                    Ref: {item.gatewayReference}
                  </Text>
                )}
                {item.expiresAt && (
                  <Text style={{ fontSize: 11, color: COLORS.gray400, marginTop: 2 }}>
                    Expires: {formatDate(item.expiresAt)}
                  </Text>
                )}
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={{ fontSize: 15, fontWeight: '800', color: COLORS.accent }}>
                  {formatCurrency(item.amount)}
                </Text>
                <View
                  style={{
                    marginTop: 4,
                    paddingHorizontal: 8,
                    paddingVertical: 3,
                    borderRadius: 6,
                    backgroundColor: (STATUS_COLORS[item.status] || COLORS.gray400) + '18',
                  }}
                >
                  <Text
                    style={{
                      fontSize: 10,
                      fontWeight: '600',
                      color: STATUS_COLORS[item.status] || COLORS.gray400,
                    }}
                  >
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
