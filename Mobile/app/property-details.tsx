import React from 'react';
import { View, Text, ScrollView, ActivityIndicator } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useProperty } from '../hooks/useApi';
import { Card } from '../components/ui/Card';
import { COLORS, STATUS_COLORS } from '../constants/app';
import { formatCurrency, formatDate } from '../utils/errorHandler';

export default function PropertyDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const propertyId = Number(id);
  const { data: property, isLoading, error } = useProperty(propertyId);

  if (isLoading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.gray50 }}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  if (error || !property) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.gray50 }}>
        <Text style={{ fontSize: 16, color: COLORS.gray500 }}>Property not found</Text>
      </View>
    );
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: COLORS.gray50 }}>
      <View style={{ padding: 16 }}>
        <Card style={{ marginBottom: 12 }}>
          <Text style={{ fontSize: 18, fontWeight: '800', color: COLORS.gray900, marginBottom: 4 }}>
            {property.propertyCode}
          </Text>
          <Text style={{ fontSize: 14, color: COLORS.gray500 }}>{property.locality}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 }}>
            <View
              style={{
                paddingHorizontal: 10,
                paddingVertical: 4,
                borderRadius: 8,
                backgroundColor: (STATUS_COLORS[property.status] || COLORS.gray400) + '20',
              }}
            >
              <Text style={{ fontSize: 12, fontWeight: '600', color: STATUS_COLORS[property.status] || COLORS.gray400 }}>
                {property.status}
              </Text>
            </View>
            {property.isPublished && (
              <View style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, backgroundColor: '#10b98120' }}>
                <Text style={{ fontSize: 12, fontWeight: '600', color: '#10b981' }}>Published</Text>
              </View>
            )}
          </View>
        </Card>

        <Card style={{ marginBottom: 12 }}>
          <Text style={{ fontSize: 14, fontWeight: '700', color: COLORS.gray800, marginBottom: 12 }}>Property Details</Text>
          <InfoRow label="Type" value={property.type} />
          <InfoRow label="Price" value={formatCurrency(property.price)} />
          {property.areaSqFt ? <InfoRow label="Area" value={`${property.areaSqFt} sq.ft`} /> : null}
          {property.bedrooms ? <InfoRow label="Bedrooms" value={String(property.bedrooms)} /> : null}
          <InfoRow label="Urgency Score" value={`${property.urgencyScore}/10`} />
          <InfoRow label="Crystal Clear Title" value={property.isCrystalClearTitle ? 'Yes' : 'No'} />
        </Card>

        <Card style={{ marginBottom: 12 }}>
          <Text style={{ fontSize: 14, fontWeight: '700', color: COLORS.gray800, marginBottom: 12 }}>Owner Information</Text>
          <InfoRow label="Owner" value={property.ownerName} />
          <InfoRow label="Mobile" value={property.ownerMobile} />
        </Card>

        {property.listingFee ? (
          <Card style={{ marginBottom: 12 }}>
            <Text style={{ fontSize: 14, fontWeight: '700', color: COLORS.gray800, marginBottom: 12 }}>Listing Fee</Text>
            <InfoRow label="Fee" value={formatCurrency(property.listingFee)} />
            <InfoRow label="Paid" value={property.listingFeePaid ? 'Yes' : 'No'} />
          </Card>
        ) : null}

        {property.description && (
          <Card>
            <Text style={{ fontSize: 14, fontWeight: '700', color: COLORS.gray800, marginBottom: 8 }}>Description</Text>
            <Text style={{ fontSize: 14, color: COLORS.gray600, lineHeight: 20 }}>
              {property.description}
            </Text>
          </Card>
        )}

        <Card style={{ marginTop: 12 }}>
          <Text style={{ fontSize: 14, fontWeight: '700', color: COLORS.gray800, marginBottom: 12 }}>Timeline</Text>
          <InfoRow label="Created" value={formatDate(property.createdAt)} />
          <InfoRow label="Updated" value={formatDate(property.updatedAt)} />
        </Card>
      </View>
    </ScrollView>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: COLORS.gray100 }}>
      <Text style={{ fontSize: 13, color: COLORS.gray500 }}>{label}</Text>
      <Text style={{ fontSize: 13, fontWeight: '600', color: COLORS.gray800 }}>{value}</Text>
    </View>
  );
}
