import React from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useNotifications, useMarkNotificationRead } from '../hooks/useApi';
import { useAuthContext } from '../context/AuthContext';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { COLORS } from '../constants/app';

const TYPE_CONFIG: Record<string, { icon: keyof typeof Feather.glyphMap; color: string; bg: string }> = {
  System: { icon: 'info', color: '#3b82f6', bg: '#eff6ff' },
  Success: { icon: 'check-circle', color: '#10b981', bg: '#ecfdf5' },
  Alert: { icon: 'alert-triangle', color: '#f59e0b', bg: '#fffbeb' },
  Info: { icon: 'bell', color: '#8b5cf6', bg: '#f5f3ff' },
};

export default function NotificationsScreen() {
  const { user } = useAuthContext();
  const { data: notifications, isLoading, refetch } = useNotifications(user?.id || 0);
  const markRead = useMarkNotificationRead();

  const handleMarkAllRead = async () => {
    const unread = (notifications || []).filter((n) => !n.isRead && n.id > 0);
    if (unread.length === 0) {
      Alert.alert('Info', 'No unread notifications');
      return;
    }
    Alert.alert('Mark All Read', `Mark ${unread.length} notifications as read?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Mark All',
        onPress: async () => {
          for (const n of unread) {
            await markRead.mutateAsync(n.id);
          }
        },
      },
    ]);
  };

  const handlePress = async (item: typeof notifications extends (infer T)[] | undefined ? T : never) => {
    if (item && !item.isRead && item.id > 0) {
      await markRead.mutateAsync(item.id);
    }
  };

  const unreadCount = (notifications || []).filter((n) => !n.isRead).length;

  if (isLoading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.gray50 }}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.gray50 }}>
      {unreadCount > 0 && (
        <View style={{ backgroundColor: COLORS.white, paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: COLORS.gray100 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ fontSize: 13, color: COLORS.accent, fontWeight: '600' }}>
              {unreadCount} unread notification{unreadCount > 1 ? 's' : ''}
            </Text>
            <TouchableOpacity onPress={handleMarkAllRead}>
              <Text style={{ fontSize: 13, color: COLORS.primary, fontWeight: '600' }}>
                Mark all read
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      <FlatList
        data={notifications || []}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={{ padding: 16 }}
        ListEmptyComponent={
          <EmptyState icon="bell" title="No notifications" message="You're all caught up!" />
        }
        renderItem={({ item }) => {
          const config = TYPE_CONFIG[item.type] || TYPE_CONFIG.Info;
          return (
            <TouchableOpacity
              onPress={() => handlePress(item)}
              activeOpacity={0.7}
            >
              <Card
                style={{
                  marginBottom: 12,
                  borderLeftWidth: item.isRead ? 0 : 3,
                  borderLeftColor: config.color,
                  opacity: item.isRead ? 0.7 : 1,
                }}
                padding={14}
              >
                <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
                  <View
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 10,
                      backgroundColor: config.bg,
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginRight: 12,
                    }}
                  >
                    <Feather name={config.icon} size={18} color={config.color} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Text
                        style={{
                          fontSize: 14,
                          fontWeight: item.isRead ? '500' : '700',
                          color: COLORS.gray900,
                          flex: 1,
                        }}
                        numberOfLines={1}
                      >
                        {item.title}
                      </Text>
                      {!item.isRead && (
                        <View
                          style={{
                            width: 8,
                            height: 8,
                            borderRadius: 4,
                            backgroundColor: COLORS.accent,
                            marginLeft: 8,
                          }}
                        />
                      )}
                    </View>
                    {item.message ? (
                      <Text
                        style={{ fontSize: 13, color: COLORS.gray500, marginTop: 4 }}
                        numberOfLines={2}
                      >
                        {item.message}
                      </Text>
                    ) : null}
                    <Text style={{ fontSize: 11, color: COLORS.gray400, marginTop: 6 }}>
                      {item.timeAgo}
                    </Text>
                  </View>
                </View>
              </Card>
            </TouchableOpacity>
          );
        }}
      />
    </View>
  );
}
