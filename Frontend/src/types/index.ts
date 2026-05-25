export interface User {
  id: number;
  fullName: string;
  mobileNumber: string;
  email: string | null;
  roleName: string;
  isActive: boolean;
  createdAt: string;
}

export interface AuthContext {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (mobile: string, password: string) => Promise<void>;
  logout: () => void;
}

export interface Lead {
  id: number;
  leadNumber: string;
  name: string;
  mobileNumber: string;
  email: string | null;
  city: string | null;
  budget: number | null;
  requirementType: number;
  sourceChannel: string | null;
  campaignId: string | null;
  adSource: string | null;
  utmData: string | null;
  assignedToUserId: number | null;
  followUpDate: string | null;
  status: number;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface LeadRequest {
  name: string;
  mobileNumber: string;
  email?: string;
  city?: string;
  budget?: number;
  requirementType: number;
  sourceChannel?: string;
  campaignId?: string;
  adSource?: string;
  utmData?: string;
  notes?: string;
}

export interface Property {
  id: number;
  propertyCode: string;
  ownerName: string;
  ownerMobile: string;
  type: string;
  locality: string;
  price: number;
  bedrooms: number | null;
  areaSqFt: number | null;
  description: string | null;
  exactAddress: string | null;
  latitude: number | null;
  longitude: number | null;
  urgencyScore: number;
  isPublished: boolean;
  status: number;
  createdAt: string;
  updatedAt: string;
}

export interface PropertyRequest {
  ownerName: string;
  ownerMobile: string;
  type: string;
  locality: string;
  price: number;
  bedrooms?: number;
  areaSqFt?: number;
  description?: string;
  exactAddress?: string;
  latitude?: number;
  longitude?: number;
  urgencyScore: number;
}

export interface SiteVisit {
  id: number;
  propertyId: number | null;
  leadId: number | null;
  fieldAssociateId: number | null;
  scheduledAt: string;
  status: number;
  remarks: string | null;
  latitude: number | null;
  longitude: number | null;
  completedAt: string | null;
  property?: Property;
  lead?: Lead;
  fieldAssociate?: User;
}

export interface SiteVisitRequest {
  propertyId?: number;
  leadId?: number;
  fieldAssociateId?: number;
  scheduledAt: string;
  remarks?: string;
  latitude?: number;
  longitude?: number;
}

export interface Payment {
  id: number;
  leadId: number;
  amount: number;
  gatewayReference: string | null;
  status: number;
  creditsGranted: number;
  expiresAt: string | null;
  createdAt: string;
  lead?: Lead;
}

export interface PaymentRequest {
  leadId: number;
  amount: number;
  gatewayReference?: string;
  creditsGranted: number;
  expiresAt?: string;
  status: number;
}

export interface DashboardSummary {
  totalLeads: number;
  activeLeads: number;
  newLeadsToday: number;
  totalProperties: number;
  publishedProperties: number;
  paidLeads: number;
  closedLeads: number;
  lostLeads: number;
  activeVisits: number;
  visitsToday: number;
  visitCompletionRate: number;
  revenue: number;
  activeFollowUps: number;
  conversionRatio: number;
  sourcePerformance: { source: string; count: number }[];
}

export const LeadStatusLabels: Record<number, string> = {
  1: 'New Lead',
  2: 'Contacted',
  3: 'Interested',
  4: 'Site Visit Scheduled',
  5: 'Visit Completed',
  6: 'Negotiation',
  7: 'Payment Pending',
  8: 'Paid',
  9: 'Closed',
  10: 'Lost',
};

export const RequirementTypeLabels: Record<number, string> = {
  1: 'Rental',
  2: 'Purchase',
  3: 'Commercial',
};

export const SourceChannelLabels: Record<string, string> = {
  website: 'Website Form',
  whatsapp: 'WhatsApp Chatbot',
  telephony: 'Telephony Calls',
  meta: 'Meta Lead Ads',
  manual: 'Manual Entry',
  google: 'Google Ads',
};

export const PropertyStatusLabels: Record<number, string> = {
  1: 'Draft',
  2: 'Verification Pending',
  3: 'Verified',
  4: 'Published',
  5: 'On Hold',
  6: 'Sold/Rented',
  7: 'Archived',
};

export const PropertyTypeLabels: Record<string, string> = {
  residential: 'Residential',
  commercial: 'Commercial',
  rental: 'Rental',
  plot: 'Plot/Land',
  villa: 'Villa',
  apartment: 'Apartment',
};

export const SiteVisitStatusLabels: Record<number, string> = {
  1: 'Scheduled',
  2: 'Assigned',
  3: 'In Progress',
  4: 'Completed',
  5: 'Cancelled',
};

export const PaymentStatusLabels: Record<number, string> = {
  1: 'Pending',
  2: 'Paid',
  3: 'Failed',
  4: 'Expired',
};

export const RoleLabels: Record<string, string> = {
  OpsHead: 'Ops Head',
  SalesAssociate: 'Sales Associate',
  DocumentationTeam: 'Documentation Team',
  FieldAssociate: 'Field Associate',
};