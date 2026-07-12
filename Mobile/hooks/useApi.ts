import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../services/api';
import { API_ENDPOINTS } from '../constants/api';
import { useAuthContext } from '../context/AuthContext';
import type {
  DashboardSummary,
  Lead,
  LeadRequest,
  Property,
  SiteVisit,
  SiteVisitAssignRequest,
  SiteVisitCompleteRequest,
  Escalation,
  DocumentSubmission,
  Payment,
  PropertyEvaluation,
  Notification,
  AppUser,
} from '../types';
import { QUERY_KEYS } from '../constants/app';

export function useDashboardSummary() {
  const { user } = useAuthContext();
  return useQuery({
    queryKey: [...QUERY_KEYS.DASHBOARD.STATS],
    queryFn: async () => {
      const res = await apiClient.get<DashboardSummary>(API_ENDPOINTS.DASHBOARD.SUMMARY);
      return res.data;
    },
    enabled: !!user,
  });
}

export function useLeads(params?: {
  search?: string;
  status?: string;
  sourceChannel?: string;
  assignedToUserId?: number;
  hasFollowUp?: boolean;
  leadType?: string;
  quality?: string;
}) {
  const { user } = useAuthContext();
  return useQuery({
    queryKey: [...QUERY_KEYS.LEADS.LIST, params],
    queryFn: async () => {
      const queryParams: Record<string, string> = {};
      if (params?.search) queryParams.search = params.search;
      if (params?.status) queryParams.status = params.status;
      if (params?.sourceChannel) queryParams.sourceChannel = params.sourceChannel;
      if (params?.assignedToUserId) queryParams.assignedToUserId = String(params.assignedToUserId);
      if (params?.hasFollowUp !== undefined) queryParams.hasFollowUp = String(params.hasFollowUp);
      if (params?.leadType) queryParams.leadType = params.leadType;
      if (params?.quality) queryParams.quality = params.quality;
      const res = await apiClient.get<Lead[]>(API_ENDPOINTS.LEADS.BASE, { params: queryParams });
      return res.data;
    },
    enabled: !!user,
  });
}

export function useLead(id: number) {
  return useQuery({
    queryKey: QUERY_KEYS.LEADS.DETAILS(String(id)),
    queryFn: async () => {
      const res = await apiClient.get<Lead>(API_ENDPOINTS.LEADS.BY_ID(id));
      return res.data;
    },
    enabled: !!id,
  });
}

export function useCreateLead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: LeadRequest) => {
      const res = await apiClient.post<Lead>(API_ENDPOINTS.LEADS.BASE, data);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.LEADS.LIST });
    },
  });
}

export function useUpdateLeadStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, status }: { id: number; status: string }) => {
      await apiClient.patch(API_ENDPOINTS.LEADS.STATUS(id), { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.LEADS.LIST });
    },
  });
}

export function useUpdateLeadFollowUp() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, followUpDate }: { id: number; followUpDate: string | null }) => {
      await apiClient.patch(API_ENDPOINTS.LEADS.FOLLOW_UP(id), { followUpDate });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.LEADS.LIST });
    },
  });
}

export function useSiteVisits(params?: {
  fieldAssociateId?: number;
  status?: string;
  dateFrom?: string;
  dateTo?: string;
}) {
  const { user } = useAuthContext();
  return useQuery({
    queryKey: [...QUERY_KEYS.VISITS.LIST, params],
    queryFn: async () => {
      const queryParams: Record<string, string> = {};
      if (params?.fieldAssociateId) queryParams.fieldAssociateId = String(params.fieldAssociateId);
      if (params?.status) queryParams.status = params.status;
      if (params?.dateFrom) queryParams.dateFrom = params.dateFrom;
      if (params?.dateTo) queryParams.dateTo = params.dateTo;
      const res = await apiClient.get<SiteVisit[]>(API_ENDPOINTS.SITE_VISITS.BASE, {
        params: queryParams,
      });
      return res.data;
    },
    enabled: !!user,
  });
}

export function useAssignSiteVisit() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: SiteVisitAssignRequest) => {
      const res = await apiClient.post<SiteVisit>(API_ENDPOINTS.SITE_VISITS.ASSIGN, data);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.VISITS.LIST });
    },
  });
}

export function useStartSiteVisit() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      await apiClient.patch(API_ENDPOINTS.SITE_VISITS.START(id));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.VISITS.LIST });
    },
  });
}

export function useCompleteSiteVisit() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: number; data?: SiteVisitCompleteRequest }) => {
      await apiClient.patch(API_ENDPOINTS.SITE_VISITS.COMPLETE(id), data || {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.VISITS.LIST });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.DASHBOARD.STATS });
    },
  });
}

export function useProperties(params?: { search?: string; status?: string; type?: string }) {
  const { user } = useAuthContext();
  return useQuery({
    queryKey: [...QUERY_KEYS.PROPERTIES.LIST, params],
    queryFn: async () => {
      const queryParams: Record<string, string> = {};
      if (params?.search) queryParams.search = params.search;
      if (params?.status) queryParams.status = params.status;
      if (params?.type) queryParams.type = params.type;
      const res = await apiClient.get<Property[]>(API_ENDPOINTS.PROPERTIES.BASE, {
        params: queryParams,
      });
      return res.data;
    },
    enabled: !!user,
  });
}

export function useProperty(id: number) {
  return useQuery({
    queryKey: QUERY_KEYS.PROPERTIES.DETAILS(String(id)),
    queryFn: async () => {
      const res = await apiClient.get<Property>(API_ENDPOINTS.PROPERTIES.BY_ID(id));
      return res.data;
    },
    enabled: !!id,
  });
}

export function useEscalations(params?: { status?: string; priority?: string; assignedToId?: number }) {
  const { user } = useAuthContext();
  return useQuery({
    queryKey: ['escalations', params],
    queryFn: async () => {
      const queryParams: Record<string, string> = {};
      if (params?.status) queryParams.status = params.status;
      if (params?.priority) queryParams.priority = params.priority;
      if (params?.assignedToId) queryParams.assignedToId = String(params.assignedToId);
      const res = await apiClient.get<Escalation[]>(API_ENDPOINTS.ESCALATIONS.BASE, {
        params: queryParams,
      });
      return res.data;
    },
    enabled: !!user,
  });
}

export function useCreateEscalation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: { title: string; description?: string; entityType?: string; entityId?: number; priority: string }) => {
      const res = await apiClient.post<Escalation>(API_ENDPOINTS.ESCALATIONS.BASE, data);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['escalations'] });
    },
  });
}

export function useDocumentSubmissions(params?: { propertyId?: number; status?: string }) {
  const { user } = useAuthContext();
  return useQuery({
    queryKey: ['documentSubmissions', params],
    queryFn: async () => {
      const queryParams: Record<string, string> = {};
      if (params?.propertyId) queryParams.propertyId = String(params.propertyId);
      if (params?.status) queryParams.status = params.status;
      const res = await apiClient.get<DocumentSubmission[]>(API_ENDPOINTS.DOCUMENT_SUBMISSIONS.BASE, {
        params: queryParams,
      });
      return res.data;
    },
    enabled: !!user,
  });
}

export function usePayments() {
  const { user } = useAuthContext();
  return useQuery({
    queryKey: ['payments'],
    queryFn: async () => {
      const res = await apiClient.get<Payment[]>(API_ENDPOINTS.PAYMENTS.BASE);
      return res.data;
    },
    enabled: !!user,
  });
}

export function usePropertyEvaluations(params?: { propertyId?: number; recommendation?: string }) {
  const { user } = useAuthContext();
  return useQuery({
    queryKey: ['propertyEvaluations', params],
    queryFn: async () => {
      const queryParams: Record<string, string> = {};
      if (params?.propertyId) queryParams.propertyId = String(params.propertyId);
      if (params?.recommendation) queryParams.recommendation = params.recommendation;
      const res = await apiClient.get<PropertyEvaluation[]>(API_ENDPOINTS.PROPERTY_EVALUATIONS.BASE, {
        params: queryParams,
      });
      return res.data;
    },
    enabled: !!user,
  });
}

export function useNotifications(userId: number) {
  return useQuery({
    queryKey: [...QUERY_KEYS.NOTIFICATIONS.LIST, userId],
    queryFn: async () => {
      const res = await apiClient.get<Notification[]>(API_ENDPOINTS.NOTIFICATIONS.BY_USER(userId));
      return res.data;
    },
    enabled: !!userId,
  });
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      await apiClient.put(API_ENDPOINTS.NOTIFICATIONS.MARK_READ(id));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.NOTIFICATIONS.LIST });
    },
  });
}

export function useUsers() {
  const { user } = useAuthContext();
  return useQuery({
    queryKey: ['users'],
    queryFn: async () => {
      const res = await apiClient.get<AppUser[]>(API_ENDPOINTS.USERS.BASE);
      return res.data;
    },
    enabled: !!user,
  });
}
