const API_BASE = process.env.EXPO_PUBLIC_API_BASE_URL || 'http://192.168.29.229:5080/api';

export const API_BASE_URL = API_BASE;

export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: '/Auth/login',
    RESET_PASSWORD: '/Auth/reset-password',
  },
  LEADS: {
    BASE: '/Leads',
    BY_ID: (id: number) => `/Leads/${id}`,
    STATUS: (id: number) => `/Leads/${id}/status`,
    ASSIGN: (id: number) => `/Leads/${id}/assign`,
    FOLLOW_UP: (id: number) => `/Leads/${id}/follow-up`,
  },
  SITE_VISITS: {
    BASE: '/SiteVisits',
    ASSIGN: '/SiteVisits/assign',
    START: (id: number) => `/SiteVisits/${id}/start`,
    COMPLETE: (id: number) => `/SiteVisits/${id}/complete`,
    OUTCOME: (id: number) => `/SiteVisits/${id}/outcome`,
  },
  PROPERTIES: {
    BASE: '/Properties',
    BY_ID: (id: number) => `/Properties/${id}`,
    PUBLISH: (id: number) => `/Properties/${id}/publish`,
    VERIFY: (id: number) => `/Properties/${id}/verify`,
    STATUS: (id: number) => `/Properties/${id}/status`,
  },
  DASHBOARD: {
    SUMMARY: '/Dashboard/summary',
  },
  USERS: {
    BASE: '/Users',
    ROLES: '/Users/roles',
    ASSIGN_ROLE: (id: number) => `/Users/${id}/assign-role`,
    TOGGLE_STATUS: (id: number) => `/Users/${id}/toggle-status`,
  },
  ESCALATIONS: {
    BASE: '/escalations',
    BY_ID: (id: number) => `/escalations/${id}`,
    ASSIGN: (id: number) => `/escalations/${id}/assign`,
    RESOLVE: (id: number) => `/escalations/${id}/resolve`,
    CLOSE: (id: number) => `/escalations/${id}/close`,
  },
  DOCUMENT_SUBMISSIONS: {
    BASE: '/document-submissions',
    BY_ID: (id: number) => `/document-submissions/${id}`,
    COLLECT: (id: number) => `/document-submissions/${id}/collect`,
    VERIFY: (id: number) => `/document-submissions/${id}/verify`,
  },
  PAYMENTS: {
    BASE: '/Payments',
    BY_ID: (id: number) => `/Payments/${id}`,
    GENERATE_LINK: '/Payments/generate-link',
  },
  PROPERTY_EVALUATIONS: {
    BASE: '/property-evaluations',
    BY_ID: (id: number) => `/property-evaluations/${id}`,
    REVIEW: (id: number) => `/property-evaluations/${id}/review`,
  },
  NOTIFICATIONS: {
    BY_USER: (userId: number) => `/notifications/${userId}`,
    MARK_READ: (id: number) => `/notifications/${id}/read`,
    DELETE: (id: number) => `/notifications/${id}`,
  },
  MEDIA: {
    UPLOAD: '/media/upload',
    UPLOAD_PDF: '/media/upload-pdf',
    BY_PROPERTY: (propertyId: number) => `/media/property/${propertyId}`,
    BY_ID: (id: number) => `/media/${id}`,
  },
} as const;

export const API_TIMEOUT = 30000;
export const UPLOAD_TIMEOUT = 120000;
