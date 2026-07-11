import React, { useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, TextInput, ActivityIndicator } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useProperties } from '../hooks/useApi';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { COLORS, STATUS_COLORS } from '../constants/app';
import { formatCurrency } from '../utils/errorHandler';

const PROPERTY_TYPES = ['All', 'House', 'Flat', 'PG', 'Shop', 'Plot', 'Land'];

export default function PropertiesScreen() {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');

  const { data: properties, isLoading } = useProperties({
    search: search || undefined,
    type: filter !== 'All' ? filter : undefined,
  });

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.gray50 }}>
      <View style={{ backgroundColor: COLORS.white, paddingTop: 56, paddingBottom: 12, paddingHorizontal: 16 }}>
        <Text style={{ fontSize: 22, fontWeight: '800', color: COLORS.gray900, marginBottom: 12 }}>
          Properties
        </Text>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: COLORS.gray100,
            borderRadius: 12,
            paddingHorizontal: 12,
            height: 44,
            marginBottom: 12,
          }}
        >
          <Feather name="search" size={18} color={COLORS.gray400} />
          <TextInput
            placeholder="Search properties..."
            placeholderTextColor={COLORS.gray400}
            value={search}
            onChangeText={setSearch}
            style={{ flex: 1, marginLeft: 10, fontSize: 15, color: COLORS.gray900 }}
          />
        </View>
        <FlatList
          horizontal
          data={PROPERTY_TYPES}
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
          data={properties || []}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ padding: 16 }}
          ListEmptyComponent={
            <EmptyState icon="home" title="No properties found" message="Properties will appear here." />
          }
          renderItem={({ item }) => (
            <TouchableOpacity
              onPress={() => router.push({ pathname: '/property-details', params: { id: String(item.id) } })}
              activeOpacity={0.7}
            >
              <Card style={{ marginBottom: 12 }} padding={14}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 15, fontWeight: '700', color: COLORS.gray900 }}>
                      {item.propertyCode}
                    </Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                      <Feather name="map-pin" size={12} color={COLORS.gray400} />
                      <Text style={{ fontSize: 12, color: COLORS.gray500, marginLeft: 4 }}>
                        {item.locality}
                      </Text>
                    </View>
                    <Text style={{ fontSize: 12, color: COLORS.gray400, marginTop: 4 }}>
                      {item.type} · Owner: {item.ownerName}
                    </Text>
                    {item.areaSqFt ? (
                      <Text style={{ fontSize: 11, color: COLORS.gray400, marginTop: 2 }}>
                        {item.areaSqFt} sq.ft{item.bedrooms ? ` · ${item.bedrooms} BHK` : ''}
                      </Text>
                    ) : null}
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={{ fontSize: 15, fontWeight: '800', color: COLORS.accent }}>
                      {formatCurrency(item.price)}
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
                      <Text style={{ fontSize: 10, fontWeight: '600', color: STATUS_COLORS[item.status] || COLORS.gray400 }}>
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
