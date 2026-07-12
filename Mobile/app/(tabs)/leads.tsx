import React, { useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useLeads } from '../../hooks/useApi';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { COLORS, STATUS_COLORS } from '../../constants/app';
import { formatCurrency } from '../../utils/errorHandler';
import type { Lead } from '../../types';

const FILTERS = ['All', 'NewLead', 'Contacted', 'Qualified', 'VisitScheduled', 'Interested', 'Negotiation'];

const FILTER_LABELS: Record<string, string> = {
  All: 'All',
  NewLead: 'New',
  Contacted: 'Contacted',
  Qualified: 'Qualified',
  VisitScheduled: 'Visit Scheduled',
  Interested: 'Interested',
  Negotiation: 'Negotiation',
};

export default function LeadsScreen() {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');

  const { data: leads, isLoading, refetch } = useLeads({
    search: search || undefined,
    status: filter !== 'All' ? filter : undefined,
  });

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.gray50 }}>
      <View style={{ backgroundColor: COLORS.white, paddingTop: 56, paddingBottom: 12, paddingHorizontal: 16 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <Text style={{ fontSize: 22, fontWeight: '800', color: COLORS.gray900 }}>
            Leads
          </Text>
          <TouchableOpacity
            onPress={() => router.push('/create-lead')}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              backgroundColor: COLORS.accent,
              paddingHorizontal: 12,
              paddingVertical: 8,
              borderRadius: 8,
              gap: 4,
            }}
          >
            <Feather name="plus" size={14} color="#fff" />
            <Text style={{ fontSize: 12, fontWeight: '700', color: '#fff' }}>New Lead</Text>
          </TouchableOpacity>
        </View>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: COLORS.gray100,
            borderRadius: 12,
            paddingHorizontal: 12,
            height: 44,
          }}
        >
          <Feather name="search" size={18} color={COLORS.gray400} />
          <TextInput
            placeholder="Search leads..."
            placeholderTextColor={COLORS.gray400}
            value={search}
            onChangeText={setSearch}
            style={{ flex: 1, marginLeft: 10, fontSize: 15, color: COLORS.gray900 }}
          />
        </View>
        <FlatList
          horizontal
          data={FILTERS}
          keyExtractor={(item) => item}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ marginTop: 12, gap: 8 }}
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
                {FILTER_LABELS[item] || item}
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
          data={leads || []}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ padding: 16 }}
          ListEmptyComponent={
            <EmptyState icon="users" title="No leads found" message="Try adjusting your search or filter." />
          }
          renderItem={({ item }) => (
            <TouchableOpacity
              onPress={() => router.push({ pathname: '/lead-details', params: { id: String(item.id) } })}
              activeOpacity={0.7}
            >
              <Card style={{ marginBottom: 12 }} padding={14}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 15, fontWeight: '700', color: COLORS.gray900 }}>
                      {item.name}
                    </Text>
                    <Text style={{ fontSize: 13, color: COLORS.gray500, marginTop: 2 }}>
                      {item.mobileNumber} · {item.sourceChannel || 'Direct'}
                    </Text>
                    <Text style={{ fontSize: 12, color: COLORS.gray400, marginTop: 4 }}>
                      {item.requirementType} · {item.city || 'N/A'}
                    </Text>
                    {item.budget ? (
                      <Text style={{ fontSize: 12, color: COLORS.accent, fontWeight: '600', marginTop: 2 }}>
                        Budget: {formatCurrency(item.budget)}
                      </Text>
                    ) : null}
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
                    {item.quality && (
                      <View
                        style={{
                          paddingHorizontal: 8,
                          paddingVertical: 2,
                          borderRadius: 6,
                          backgroundColor: (STATUS_COLORS[item.quality] || COLORS.gray400) + '18',
                        }}
                      >
                        <Text style={{ fontSize: 10, fontWeight: '600', color: STATUS_COLORS[item.quality] || COLORS.gray400 }}>
                          {item.quality}
                        </Text>
                      </View>
                    )}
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
