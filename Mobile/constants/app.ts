export const APP_NAME = 'MyMane CRM';
export const APP_VERSION = '1.0.0';

export const STORAGE_KEYS = {
  ACCESS_TOKEN: 'access_token',
  REFRESH_TOKEN: 'refresh_token',
  USER_DATA: 'user_data',
  THEME_MODE: 'theme_mode',
} as const;

export const QUERY_KEYS = {
  AUTH: {
    PROFILE: ['auth', 'profile'] as const,
  },
  LEADS: {
    LIST: ['leads', 'list'] as const,
    DETAILS: (id: string) => ['leads', 'details', id] as const,
  },
  VISITS: {
    LIST: ['visits', 'list'] as const,
    DETAILS: (id: string) => ['visits', 'details', id] as const,
  },
  PROPERTIES: {
    LIST: ['properties', 'list'] as const,
    DETAILS: (id: string) => ['properties', 'details', id] as const,
  },
  NOTIFICATIONS: {
    LIST: ['notifications', 'list'] as const,
    UNREAD_COUNT: ['notifications', 'unreadCount'] as const,
  },
  DASHBOARD: {
    STATS: ['dashboard', 'stats'] as const,
  },
  USERS: {
    LIST: ['users', 'list'] as const,
  },
} as const;

export const COLORS = {
  primary: '#032e61',
  primaryLight: '#1a4a8a',
  primaryDark: '#011c3a',
  accent: '#ff6b00',
  accentLight: '#ff8533',
  accentDark: '#e05e00',
  success: '#10b981',
  warning: '#f59e0b',
  error: '#ef4444',
  info: '#3b82f6',
  white: '#ffffff',
  black: '#000000',
  gray50: '#f8fafc',
  gray100: '#f1f5f9',
  gray200: '#e2e8f0',
  gray300: '#cbd5e1',
  gray400: '#94a3b8',
  gray500: '#64748b',
  gray600: '#475569',
  gray700: '#334155',
  gray800: '#1e293b',
  gray900: '#0f172a',
} as const;

export const STATUS_COLORS: Record<string, string> = {
  NewLead: '#3b82f6',
  Contacted: '#f59e0b',
  Qualified: '#8b5cf6',
  VisitScheduled: '#06b6d4',
  Visited: '#10b981',
  Interested: '#22c55e',
  Negotiation: '#f97316',
  Booked: '#16a34a',
  Paid: '#10b981',
  Lost: '#ef4444',
  NotInterested: '#94a3b8',
  Scheduled: '#3b82f6',
  Assigned: '#8b5cf6',
  InProgress: '#f59e0b',
  Completed: '#10b981',
  Cancelled: '#ef4444',
  Pending: '#f59e0b',
  Active: '#3b82f6',
  Draft: '#94a3b8',
  VerificationPending: '#f59e0b',
  Verified: '#3b82f6',
  Published: '#10b981',
  OnHold: '#f97316',
  SoldRented: '#16a34a',
  Archived: '#64748b',
  Cold: '#3b82f6',
  Warm: '#f59e0b',
  Hot: '#ef4444',
  Normal: '#3b82f6',
  High: '#f59e0b',
  Critical: '#ef4444',
  Open: '#3b82f6',
  Resolved: '#10b981',
  Closed: '#64748b',
  Collected: '#f59e0b',
  Rejected: '#ef4444',
  Paid2: '#10b981',
  Failed: '#ef4444',
  Expired: '#64748b',
  Proceed: '#10b981',
  OnHold2: '#f59e0b',
  Decline: '#ef4444',
};
