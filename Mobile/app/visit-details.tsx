import React from 'react';
import { View, Text, ScrollView, ActivityIndicator, Alert } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { useSiteVisits, useStartSiteVisit, useCompleteSiteVisit } from '../hooks/useApi';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { COLORS, STATUS_COLORS } from '../constants/app';
import { formatDate, formatDateTime } from '../utils/errorHandler';
import { QUERY_KEYS } from '../constants/app';
import { Feather } from '@expo/vector-icons';

export default function VisitDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const visitId = Number(id);
  const queryClient = useQueryClient();

  const { data: visits, isLoading } = useSiteVisits();
  const visit = visits?.find((v) => v.id === visitId);

  const startVisit = useStartSiteVisit();
  const completeVisit = useCompleteSiteVisit();

  if (isLoading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.gray50 }}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  if (!visit) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.gray50 }}>
        <Text style={{ fontSize: 16, color: COLORS.gray500 }}>Visit not found</Text>
      </View>
    );
  }

  const scheduledDate = new Date(visit.scheduledAt);

  const handleStart = async () => {
    try {
      await startVisit.mutateAsync(visitId);
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.VISITS.LIST });
    } catch {
      Alert.alert('Error', 'Failed to start visit');
    }
  };

  const handleComplete = async () => {
    Alert.alert('Complete Visit', 'Mark this visit as completed?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Complete',
        onPress: async () => {
          try {
            await completeVisit.mutateAsync({ id: visitId });
            queryClient.invalidateQueries({ queryKey: QUERY_KEYS.VISITS.LIST });
            queryClient.invalidateQueries({ queryKey: QUERY_KEYS.DASHBOARD.STATS });
          } catch {
            Alert.alert('Error', 'Failed to complete visit');
          }
        },
      },
    ]);
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: COLORS.gray50 }}>
      <View style={{ padding: 16 }}>
        <Card style={{ marginBottom: 12 }}>
          <Text style={{ fontSize: 18, fontWeight: '800', color: COLORS.gray900, marginBottom: 4 }}>
            Visit to {visit.meetingPoint || 'Location'}
          </Text>
          <Text style={{ fontSize: 14, color: COLORS.gray500 }}>
            Lead: {visit.lead?.name || `Lead #${visit.leadId}`}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 }}>
            <View
              style={{
                paddingHorizontal: 10,
                paddingVertical: 4,
                borderRadius: 8,
                backgroundColor: (STATUS_COLORS[visit.status] || COLORS.gray400) + '20',
              }}
            >
              <Text style={{ fontSize: 12, fontWeight: '600', color: STATUS_COLORS[visit.status] || COLORS.gray400 }}>
                {visit.status}
              </Text>
            </View>
          </View>
        </Card>

        <Card style={{ marginBottom: 12 }}>
          <Text style={{ fontSize: 14, fontWeight: '700', color: COLORS.gray800, marginBottom: 12 }}>Visit Details</Text>
          <InfoRow label="Date" value={formatDate(visit.scheduledAt)} />
          <InfoRow label="Time" value={scheduledDate.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })} />
          <InfoRow label="Meeting Point" value={visit.meetingPoint || 'Not specified'} />
          {visit.fieldAssociate && <InfoRow label="Field Associate" value={visit.fieldAssociate.fullName} />}
          {visit.assignedAt && <InfoRow label="Assigned At" value={formatDateTime(visit.assignedAt)} />}
          {visit.completedAt && <InfoRow label="Completed At" value={formatDateTime(visit.completedAt)} />}
        </Card>

        {visit.remarks && (
          <Card style={{ marginBottom: 12 }}>
            <Text style={{ fontSize: 14, fontWeight: '700', color: COLORS.gray800, marginBottom: 8 }}>Remarks</Text>
            <Text style={{ fontSize: 14, color: COLORS.gray600, lineHeight: 20 }}>{visit.remarks}</Text>
          </Card>
        )}

        <Card style={{ marginBottom: 12 }}>
          <Text style={{ fontSize: 14, fontWeight: '700', color: COLORS.gray800, marginBottom: 12 }}>Actions</Text>
          {visit.status === 'Assigned' && (
            <Button
              title="Start Visit"
              size="sm"
              onPress={handleStart}
              loading={startVisit.isPending}
              icon={<Feather name="play" size={14} color="#fff" />}
            />
          )}
          {visit.status === 'InProgress' && (
            <>
              <Button
                title="Mark Complete"
                size="sm"
                onPress={handleComplete}
                loading={completeVisit.isPending}
                icon={<Feather name="check" size={14} color="#fff" />}
              />
              <View style={{ height: 8 }} />
              <Button
                title="Capture Photo"
                variant="outline"
                size="sm"
                onPress={() => {}}
                icon={<Feather name="camera" size={14} color={COLORS.primary} />}
              />
              <View style={{ height: 8 }} />
              <Button
                title="Upload Documents"
                variant="outline"
                size="sm"
                onPress={() => {}}
                icon={<Feather name="file-text" size={14} color={COLORS.primary} />}
              />
            </>
          )}
          {(visit.status === 'Scheduled' || visit.status === 'Completed' || visit.status === 'Cancelled') && (
            <Text style={{ fontSize: 13, color: COLORS.gray400, textAlign: 'center', paddingVertical: 8 }}>
              No actions available for this visit status.
            </Text>
          )}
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
