import React from 'react';
import { View, Text, FlatList, ActivityIndicator } from 'react-native';
import { usePropertyEvaluations } from '../hooks/useApi';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { COLORS, STATUS_COLORS } from '../constants/app';
import { formatDate } from '../utils/errorHandler';

export default function EvaluationsScreen() {
  const { data: evaluations, isLoading } = usePropertyEvaluations();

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
        data={evaluations || []}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={{ padding: 16 }}
        ListEmptyComponent={
          <EmptyState icon="star" title="No evaluations" message="Evaluation records will appear here." />
        }
        renderItem={({ item }) => {
          const totalScore = item.locationConnectivityScore + item.localityDemandScore +
            item.pricingVsMarketRateScore + item.constructionQualityScore;
          return (
            <Card style={{ marginBottom: 12 }} padding={14}>
              <Text style={{ fontSize: 14, fontWeight: '700', color: COLORS.gray900 }}>
                Property #{item.propertyId}
              </Text>
              <View
                style={{
                  marginTop: 4,
                  paddingHorizontal: 8,
                  paddingVertical: 3,
                  borderRadius: 6,
                  backgroundColor: (STATUS_COLORS[item.recommendation] || COLORS.gray400) + '18',
                  alignSelf: 'flex-start',
                }}
              >
                <Text
                  style={{
                    fontSize: 10,
                    fontWeight: '600',
                    color: STATUS_COLORS[item.recommendation] || COLORS.gray400,
                  }}
                >
                  {item.recommendation}
                </Text>
              </View>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}>
                <Text style={{ fontSize: 12, color: COLORS.gray400 }}>{formatDate(item.createdAt)}</Text>
                <Text style={{ fontSize: 12, fontWeight: '600', color: '#f59e0b' }}>
                  Score: {totalScore}/40
                </Text>
              </View>
              {item.reviewNotes && (
                <Text style={{ fontSize: 12, color: COLORS.gray500, marginTop: 6 }}>
                  Review: {item.reviewNotes}
                </Text>
              )}
            </Card>
          );
        }}
      />
    </View>
  );
}
