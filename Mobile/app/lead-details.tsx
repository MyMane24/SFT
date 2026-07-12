import React from 'react';
import { View, Text, ScrollView, ActivityIndicator } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useLead } from '../hooks/useApi';
import { Card } from '../components/ui/Card';
import { COLORS, STATUS_COLORS } from '../constants/app';
import { formatCurrency, formatDate } from '../utils/errorHandler';

export default function LeadDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const leadId = Number(id);
  const { data: lead, isLoading, error } = useLead(leadId);

  if (isLoading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.gray50 }}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  if (error || !lead) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.gray50 }}>
        <Text style={{ fontSize: 16, color: COLORS.gray500 }}>Lead not found</Text>
      </View>
    );
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: COLORS.gray50 }}>
      <View style={{ padding: 16 }}>
        <Card style={{ marginBottom: 12 }}>
          <Text style={{ fontSize: 18, fontWeight: '800', color: COLORS.gray900, marginBottom: 4 }}>
            {lead.name}
          </Text>
          <Text style={{ fontSize: 13, color: COLORS.gray400, marginBottom: 4 }}>
            {lead.leadNumber}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 }}>
            <View
              style={{
                paddingHorizontal: 10,
                paddingVertical: 4,
                borderRadius: 8,
                backgroundColor: (STATUS_COLORS[lead.status] || COLORS.gray400) + '20',
              }}
            >
              <Text style={{ fontSize: 12, fontWeight: '600', color: STATUS_COLORS[lead.status] || COLORS.gray400 }}>
                {lead.status}
              </Text>
            </View>
            {lead.quality && (
              <View
                style={{
                  paddingHorizontal: 10,
                  paddingVertical: 4,
                  borderRadius: 8,
                  backgroundColor: (STATUS_COLORS[lead.quality] || COLORS.gray400) + '20',
                }}
              >
                <Text style={{ fontSize: 12, fontWeight: '600', color: STATUS_COLORS[lead.quality] || COLORS.gray400 }}>
                  {lead.quality}
                </Text>
              </View>
            )}
          </View>
        </Card>

        <Card style={{ marginBottom: 12 }}>
          <Text style={{ fontSize: 14, fontWeight: '700', color: COLORS.gray800, marginBottom: 12 }}>Contact Information</Text>
          <InfoRow label="Phone" value={lead.mobileNumber} />
          {lead.email ? <InfoRow label="Email" value={lead.email} /> : null}
          <InfoRow label="Source" value={lead.sourceChannel || 'Direct'} />
          {lead.city ? <InfoRow label="City" value={lead.city} /> : null}
        </Card>

        <Card style={{ marginBottom: 12 }}>
          <Text style={{ fontSize: 14, fontWeight: '700', color: COLORS.gray800, marginBottom: 12 }}>Requirements</Text>
          {lead.budget ? <InfoRow label="Budget" value={formatCurrency(lead.budget)} /> : null}
          <InfoRow label="Type" value={lead.requirementType} />
          <InfoRow label="Lead Type" value={lead.leadType} />
        </Card>

        {lead.followUpDate && (
          <Card style={{ marginBottom: 12 }}>
            <Text style={{ fontSize: 14, fontWeight: '700', color: COLORS.gray800, marginBottom: 8 }}>Follow-up</Text>
            <Text style={{ fontSize: 14, color: COLORS.accent, fontWeight: '600' }}>
              {formatDate(lead.followUpDate)}
            </Text>
          </Card>
        )}

        {lead.notes && (
          <Card style={{ marginBottom: 12 }}>
            <Text style={{ fontSize: 14, fontWeight: '700', color: COLORS.gray800, marginBottom: 8 }}>Notes</Text>
            <Text style={{ fontSize: 14, color: COLORS.gray600, lineHeight: 20 }}>{lead.notes}</Text>
          </Card>
        )}

        <Card style={{ marginBottom: 12 }}>
          <Text style={{ fontSize: 14, fontWeight: '700', color: COLORS.gray800, marginBottom: 12 }}>Details</Text>
          <InfoRow label="Created" value={formatDate(lead.createdAt)} />
          <InfoRow label="Updated" value={formatDate(lead.updatedAt)} />
          {lead.campaignId ? <InfoRow label="Campaign" value={lead.campaignId} /> : null}
          {lead.adSource ? <InfoRow label="Ad Source" value={lead.adSource} /> : null}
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
