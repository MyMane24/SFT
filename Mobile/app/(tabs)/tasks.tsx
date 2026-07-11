import React, { useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useLeads } from '../../hooks/useApi';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { COLORS, STATUS_COLORS } from '../../constants/app';
import { formatDate } from '../../utils/errorHandler';

export default function TasksScreen() {
  const router = useRouter();
  const [filter, setFilter] = useState<'all' | 'followup'>('all');

  const { data: allLeads, isLoading } = useLeads();
  const followUpLeads = (allLeads || []).filter((l) => l.followUpDate);
  const displayLeads = filter === 'followup' ? followUpLeads : allLeads || [];

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.gray50 }}>
      <View style={{ backgroundColor: COLORS.white, paddingTop: 56, paddingBottom: 12, paddingHorizontal: 16 }}>
        <Text style={{ fontSize: 22, fontWeight: '800', color: COLORS.gray900, marginBottom: 12 }}>
          Follow-ups & Tasks
        </Text>
        <FlatList
          horizontal
          data={[{ key: 'all', label: 'All Leads' }, { key: 'followup', label: 'Follow-ups' }]}
          keyExtractor={(item) => item.key}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8 }}
          renderItem={({ item }) => (
            <TouchableOpacity
              onPress={() => setFilter(item.key as 'all' | 'followup')}
              style={{
                paddingHorizontal: 14,
                paddingVertical: 6,
                borderRadius: 20,
                backgroundColor: filter === item.key ? COLORS.primary : COLORS.gray100,
              }}
            >
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: '600',
                  color: filter === item.key ? COLORS.white : COLORS.gray600,
                }}
              >
                {item.label}
              </Text>
            </TouchableOpacity>
          )}
        />
      </View>

      {isLoading ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <FlatList
          data={displayLeads}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ padding: 16 }}
          ListEmptyComponent={
            <EmptyState icon="check-square" title="No tasks found" message="Leads with follow-ups will appear here." />
          }
          renderItem={({ item }) => (
            <TouchableOpacity
              onPress={() => router.push({ pathname: '/lead-details', params: { id: String(item.id) } })}
              activeOpacity={0.7}
            >
              <Card style={{ marginBottom: 12 }} padding={14}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Text style={{ fontSize: 15, fontWeight: '700', color: COLORS.gray900 }}>
                        {item.name}
                      </Text>
                    </View>
                    <Text style={{ fontSize: 12, color: COLORS.gray500, marginTop: 4 }}>
                      {item.mobileNumber} · {item.sourceChannel || 'Direct'}
                    </Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 8 }}>
                      {item.followUpDate && (
                        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                          <Feather name="calendar" size={11} color={COLORS.accent} />
                          <Text style={{ fontSize: 11, color: COLORS.accent, fontWeight: '600', marginLeft: 3 }}>
                            Follow-up: {formatDate(item.followUpDate)}
                          </Text>
                        </View>
                      )}
                      {item.budget ? (
                        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                          <Feather name="credit-card" size={11} color={COLORS.gray400} />
                          <Text style={{ fontSize: 11, color: COLORS.gray400, marginLeft: 3 }}>
                            ₹{(item.budget / 100000).toFixed(1)}L
                          </Text>
                        </View>
                      ) : null}
                    </View>
                  </View>
                  <View style={{ alignItems: 'flex-end', gap: 4 }}>
                    <View
                      style={{
                        paddingHorizontal: 10,
                        paddingVertical: 4,
                        borderRadius: 8,
                        backgroundColor: (STATUS_COLORS[item.status] || COLORS.gray400) + '18',
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 11,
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
            </TouchableOpacity>
          )}
        />
      )}
    </View>
  );
}
