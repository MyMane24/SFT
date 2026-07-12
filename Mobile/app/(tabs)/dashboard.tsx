import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAuth } from '../../hooks/useAuth';
import { useDashboardSummary, useLeads, useNotifications } from '../../hooks/useApi';
import { useAuthContext } from '../../context/AuthContext';
import { Card } from '../../components/ui/Card';
import { COLORS } from '../../constants/app';
import { formatCurrency } from '../../utils/errorHandler';

export default function DashboardScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const { data: summary, isLoading, refetch } = useDashboardSummary();
  const { data: followUpLeads } = useLeads({ hasFollowUp: true });
  const { data: notifications } = useNotifications(user?.id || 0);
  const unreadCount = (notifications || []).filter((n) => !n.isRead).length;

  const stats = summary
    ? [
        { label: 'Total Leads', value: String(summary.totalLeads), icon: 'users' as const, color: '#3b82f6', bg: '#eff6ff' },
        { label: 'Active Leads', value: String(summary.activeLeads), icon: 'user-check' as const, color: '#10b981', bg: '#ecfdf5' },
        { label: 'Today\'s Visits', value: String(summary.visitsToday), icon: 'map-pin' as const, color: '#f59e0b', bg: '#fffbeb' },
        { label: 'Properties', value: String(summary.totalProperties), icon: 'home' as const, color: '#8b5cf6', bg: '#f5f3ff' },
        { label: 'Revenue', value: formatCurrency(summary.revenue), icon: 'trending-up' as const, color: COLORS.accent, bg: '#fff7ed' },
        { label: 'Follow-ups', value: String(summary.activeFollowUps), icon: 'clock' as const, color: '#ef4444', bg: '#fef2f2' },
      ]
    : [];

  const quickActions = [
    { label: 'New Lead', icon: 'user-plus' as const, color: '#3b82f6', route: '/create-lead' },
    { label: 'Schedule Visit', icon: 'calendar' as const, color: '#10b981', route: null },
    { label: 'Properties', icon: 'home' as const, color: '#8b5cf6', route: '/properties' },
    { label: 'Escalate', icon: 'alert-triangle' as const, color: '#f97316', route: '/escalations' },
  ];

  if (isLoading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.gray50 }}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: COLORS.gray50 }}
      refreshControl={
        <RefreshControl refreshing={false} onRefresh={refetch} tintColor={COLORS.primary} />
      }
    >
      <View style={{ backgroundColor: COLORS.primary, paddingTop: 56, paddingBottom: 24, paddingHorizontal: 20 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View>
            <Text style={{ fontSize: 13, color: '#93c5fd', fontWeight: '500' }}>Welcome back,</Text>
            <Text style={{ fontSize: 22, color: COLORS.white, fontWeight: '800', marginTop: 2 }}>
              {user?.fullName?.split(' ')[0] || 'Executive'}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <TouchableOpacity
              onPress={() => router.push('/notifications')}
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                backgroundColor: 'rgba(255,255,255,0.15)',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Feather name="bell" size={20} color={COLORS.white} />
              {unreadCount > 0 && (
                <View
                  style={{
                    position: 'absolute',
                    top: 6,
                    right: 6,
                    width: 18,
                    height: 18,
                    borderRadius: 9,
                    backgroundColor: '#ef4444',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Text style={{ fontSize: 10, color: COLORS.white, fontWeight: '800' }}>
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => router.push('/settings')}
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                backgroundColor: 'rgba(255,255,255,0.15)',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Feather name="settings" size={20} color={COLORS.white} />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <View style={{ padding: 16 }}>
        <Text style={{ fontSize: 16, fontWeight: '700', color: COLORS.gray800, marginBottom: 12 }}>
          Overview
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
          {stats.map((stat) => (
            <Card key={stat.label} style={{ width: '47%', flexShrink: 0 }} padding={14}>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                <View
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 10,
                    backgroundColor: stat.bg,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Feather name={stat.icon} size={16} color={stat.color} />
                </View>
              </View>
              <Text style={{ fontSize: 22, fontWeight: '800', color: COLORS.gray900 }}>
                {stat.value}
              </Text>
              <Text style={{ fontSize: 12, color: COLORS.gray500, marginTop: 2 }}>
                {stat.label}
              </Text>
            </Card>
          ))}
        </View>

        <Text style={{ fontSize: 16, fontWeight: '700', color: COLORS.gray800, marginTop: 24, marginBottom: 12 }}>
          Quick Actions
        </Text>
        <Card padding={12}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-around' }}>
            {quickActions.map((action) => (
              <TouchableOpacity
                key={action.label}
                style={{ alignItems: 'center', padding: 8 }}
                activeOpacity={0.7}
                onPress={() => action.route && router.push(action.route as any)}
              >
                <View
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 14,
                    backgroundColor: action.color + '15',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: 6,
                  }}
                >
                  <Feather name={action.icon} size={20} color={action.color} />
                </View>
                <Text style={{ fontSize: 11, fontWeight: '600', color: COLORS.gray700 }}>
                  {action.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </Card>

        {summary && (
          <>
            <Text style={{ fontSize: 16, fontWeight: '700', color: COLORS.gray800, marginTop: 24, marginBottom: 12 }}>
              Conversion Funnel
            </Text>
            <Card padding={14}>
              <FunnelRow label="New Leads" value={summary.totalLeads - summary.closedLeads - summary.lostLeads} color="#3b82f6" />
              <FunnelRow label="Closed Deals" value={summary.closedLeads} color="#10b981" />
              <FunnelRow label="Lost Leads" value={summary.lostLeads} color="#ef4444" />
              <FunnelRow label="Conversion Rate" value={`${summary.conversionRatio.toFixed(1)}%`} color={COLORS.accent} isString />
              <FunnelRow label="Visit Completion" value={`${summary.visitCompletionRate.toFixed(1)}%`} color="#8b5cf6" isString />
            </Card>
          </>
        )}

        {followUpLeads && followUpLeads.length > 0 && (
          <>
            <Text style={{ fontSize: 16, fontWeight: '700', color: COLORS.gray800, marginTop: 24, marginBottom: 12 }}>
              Upcoming Follow-ups
            </Text>
            <Card padding={0}>
              {followUpLeads.slice(0, 5).map((lead, index) => (
                <TouchableOpacity
                  key={lead.id}
                  onPress={() => router.push({ pathname: '/lead-details', params: { id: String(lead.id) } })}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    padding: 14,
                    borderBottomWidth: index < Math.min(followUpLeads.length, 5) - 1 ? 1 : 0,
                    borderBottomColor: COLORS.gray100,
                  }}
                  activeOpacity={0.7}
                >
                  <View
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 10,
                      backgroundColor: '#3b82f615',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginRight: 12,
                    }}
                  >
                    <Feather name="user" size={16} color="#3b82f6" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 13, fontWeight: '600', color: COLORS.gray800 }}>
                      {lead.name}
                    </Text>
                    <Text style={{ fontSize: 11, color: COLORS.gray400, marginTop: 2 }}>
                      Follow-up: {lead.followUpDate ? new Date(lead.followUpDate).toLocaleDateString('en-IN') : 'Not set'}
                    </Text>
                  </View>
                  <Feather name="chevron-right" size={16} color={COLORS.gray300} />
                </TouchableOpacity>
              ))}
            </Card>
          </>
        )}

        <View style={{ height: 24 }} />
      </View>
    </ScrollView>
  );
}

function FunnelRow({
  label,
  value,
  color,
  isString,
}: {
  label: string;
  value: number | string;
  color: string;
  isString?: boolean;
}) {
  const numValue = isString ? 0 : Number(value);
  const maxVal = 100;
  const width = isString ? '100%' : `${Math.min((numValue / maxVal) * 100, 100)}%`;

  return (
    <View style={{ marginBottom: 12 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
        <Text style={{ fontSize: 12, color: COLORS.gray600, fontWeight: '500' }}>{label}</Text>
        <Text style={{ fontSize: 12, fontWeight: '700', color: COLORS.gray800 }}>
          {isString ? value : String(value)}
        </Text>
      </View>
      {!isString && (
        <View style={{ height: 6, backgroundColor: COLORS.gray100, borderRadius: 3 }}>
          <View style={{ height: 6, backgroundColor: color, borderRadius: 3, width } as any} />
        </View>
      )}
    </View>
  );
}
