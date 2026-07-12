import React, { useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSiteVisits } from '../../hooks/useApi';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { COLORS, STATUS_COLORS } from '../../constants/app';

const FILTERS = ['All', 'Scheduled', 'Assigned', 'InProgress', 'Completed', 'Cancelled'];

export default function VisitsScreen() {
  const router = useRouter();
  const [filter, setFilter] = useState('All');

  const { data: visits, isLoading } = useSiteVisits({
    status: filter !== 'All' ? filter : undefined,
  });

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.gray50 }}>
      <View style={{ backgroundColor: COLORS.white, paddingTop: 56, paddingBottom: 12, paddingHorizontal: 16 }}>
        <Text style={{ fontSize: 22, fontWeight: '800', color: COLORS.gray900, marginBottom: 12 }}>
          Site Visits
        </Text>
        <FlatList
          horizontal
          data={FILTERS}
          keyExtractor={(item) => item}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8 }}
          renderItem={({ item }) => (
            <TouchableOpacity
              onPress={() => setFilter(item)}
              style={{
                paddingHorizontal: 14,
                paddingVertical: 6,
                borderRadius: 20,
                backgroundColor: filter === item ? COLORS.primary : COLORS.gray100,
              }}
            >
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: '600',
                  color: filter === item ? COLORS.white : COLORS.gray600,
                }}
              >
                {item}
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
          data={visits || []}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ padding: 16 }}
          ListEmptyComponent={
            <EmptyState icon="map-pin" title="No visits found" message="No visits match your filter." />
          }
          renderItem={({ item }) => {
            const date = new Date(item.scheduledAt);
            const timeStr = date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
            const dateStr = date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
            return (
              <TouchableOpacity
                onPress={() => router.push({ pathname: '/visit-details', params: { id: String(item.id) } })}
                activeOpacity={0.7}
              >
                <Card style={{ marginBottom: 12 }} padding={14}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 15, fontWeight: '700', color: COLORS.gray900 }}>
                        {item.lead?.name || `Lead #${item.leadId}`}
                      </Text>
                      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                        <Feather name="user" size={12} color={COLORS.gray400} />
                        <Text style={{ fontSize: 12, color: COLORS.gray500, marginLeft: 4 }}>
                          {item.fieldAssociate?.fullName || 'Not assigned'}
                        </Text>
                      </View>
                      {item.meetingPoint ? (
                        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                          <Feather name="map-pin" size={12} color={COLORS.gray400} />
                          <Text style={{ fontSize: 12, color: COLORS.gray500, marginLeft: 4 }}>
                            {item.meetingPoint}
                          </Text>
                        </View>
                      ) : null}
                      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                        <Feather name="clock" size={12} color={COLORS.gray400} />
                        <Text style={{ fontSize: 12, color: COLORS.gray400, marginLeft: 4 }}>
                          {dateStr} at {timeStr}
                        </Text>
                      </View>
                    </View>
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
                </Card>
              </TouchableOpacity>
            );
          }}
        />
      )}
    </View>
  );
}
