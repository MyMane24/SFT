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
  leadType: number;
  quality: number | null;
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
  leadType: number;
  quality?: number;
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
  isCrystalClearTitle: boolean;
  listingFee: number | null;
  listingFeePaid: boolean;
  ownerOfficeVisitScheduledAt: string | null;
  ownerOfficeVisitCompletedAt: string | null;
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

export interface PropertyEvaluation {
  id: number;
  propertyId: number;
  property?: Property;
  evaluatedById: number;
  evaluatedBy?: User;
  locationConnectivityScore: number;
  localityDemandScore: number;
  propertyTypeMarketFitScore: number;
  pricingVsMarketRateScore: number;
  constructionQualityScore: number;
  floorFacingScore: number;
  configurationScore: number;
  amenitiesFacilitiesScore: number;
  legalStatusPotentialScore: number;
  rentalYieldPotentialScore: number;
  neighbourhoodProfileScore: number;
  dealSpeedPotentialScore: number;
  uniqueSellingPointsScore: number;
  competitionInAreaScore: number;
  notes: string | null;
  recommendation: number;
  reviewedById: number | null;
  reviewedBy?: User | null;
  reviewedAt: string | null;
  reviewNotes: string | null;
  createdAt: string;
}

export interface DocumentSubmission {
  id: number;
  propertyId: number;
  property?: Property;
  saleDeedCollected: boolean;
  khataCertificateCollected: boolean;
  taxReceiptsCollected: boolean;
  otherDocumentsCollected: boolean;
  otherDocumentNotes: string | null;
  status: number;
  collectedById: number | null;
  collectedBy?: User | null;
  collectedAt: string | null;
  verifiedById: number | null;
  verifiedBy?: User | null;
  verifiedAt: string | null;
  verificationNotes: string | null;
  createdAt: string;
}

export interface Escalation {
  id: number;
  title: string;
  description: string | null;
  entityType: string | null;
  entityId: string | null;
  raisedById: number;
  raisedBy?: User;
  assignedToId: number | null;
  assignedTo?: User | null;
  priority: number;
  status: number;
  resolution: string | null;
  resolvedAt: string | null;
  createdAt: string;
}

export interface SiteVisitProperty {
  siteVisitId: number;
  propertyId: number;
  property: Property;
}

export interface SiteVisit {
  id: number;
  leadId: number | null;
  fieldAssociateId: number | null;
  scheduledAt: string;
  meetingPoint: string | null;
  assignedById: number | null;
  assignedAt: string | null;
  status: number | string;
  remarks: string | null;
  latitude: number | null;
  longitude: number | null;
  completedAt: string | null;
  siteVisitProperties: SiteVisitProperty[];
  lead?: Lead;
  fieldAssociate?: User;
  assignedBy?: User;
}

export interface SiteVisitAssignRequest {
  leadId: number;
  fieldAssociateId: number;
  scheduledAt: string;
  meetingPoint: string;
  propertyIds: number[];
  remarks?: string;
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
  razorpayPaymentLinkId: string | null;
  razorpayPaymentId: string | null;
  razorpayPaymentLinkUrl: string | null;
  razorpayQrCodeUrl: string | null;
  paidAt: string | null;
}

export interface PaymentRequest {
  leadId: number;
  amount: number;
  gatewayReference?: string;
  creditsGranted: number;
  expiresAt?: string;
  status: number;
}

export interface PendingPaymentLead {
  leadId: number;
  leadNumber: string;
  name: string;
  mobileNumber: string;
  feeAmount: number;
  hasActivePaymentLink: boolean;
  existingPaymentId: number | null;
}

export interface GeneratePaymentLinkResponse {
  paymentId: number;
  leadId: number;
  leadName: string;
  leadMobile: string;
  amount: number;
  razorpayPaymentLinkId: string;
  paymentLinkUrl: string;
  qrCodeUrl: string | null;
  status: string;
  createdAt: string;
}

export interface VerifyPaymentResponse {
  paymentId: number;
  leadId: number;
  amount: number;
  status: number;
  razorpayPaymentLinkId: string | null;
  razorpayPaymentId: string | null;
  paidAt: string | null;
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
  1: "New Lead",
  2: "Contacted",
  3: "Interested",
  4: "Site Visit Scheduled",
  5: "Visit Completed",
  6: "Negotiation",
  7: "Payment Pending",
  8: "Paid",
  9: "Closed",
  10: "Lost",
};

export const RequirementTypeLabels: Record<number, string> = {
  1: "Rental",
  2: "Purchase",
  3: "Commercial",
};

export const LeadTypeLabels: Record<number, string> = {
  1: "Owner",
  2: "Buyer",
  3: "Tenant",
};

export const LeadQualityLabels: Record<number, string> = {
  1: "Cold",
  2: "Warm",
  3: "Hot",
};

export const SourceChannelLabels: Record<string, string> = {
  website: "Website Form",
  whatsapp: "WhatsApp Chatbot",
  telephony: "Telephony Calls",
  meta: "Meta Lead Ads",
  manual: "Manual Entry",
  google: "Google Ads",
};

export const PropertyStatusLabels: Record<number, string> = {
  1: "Draft",
  2: "Verification Pending",
  3: "Verified",
  4: "Published",
  5: "On Hold",
  6: "Sold/Rented",
  7: "Archived",
};

export const PropertyTypeLabels: Record<string, string> = {
  residential: "Residential",
  commercial: "Commercial",
  rental: "Rental",
  plot: "Plot/Land",
  villa: "Villa",
  apartment: "Apartment",
};

export const SiteVisitStatusLabels: Record<number | string, string> = {
  1: "Scheduled",
  2: "Assigned",
  3: "In Progress",
  4: "Completed",
  5: "Cancelled",
  Scheduled: "Scheduled",
  Assigned: "Assigned",
  InProgress: "In Progress",
  Completed: "Completed",
  Cancelled: "Cancelled",
};

export const PaymentStatusLabels: Record<number, string> = {
  1: "Pending",
  2: "Paid",
  3: "Failed",
  4: "Expired",
};

export const RoleLabels: Record<string, string> = {
  OpsHead: "Ops Head",
  SalesAssociate: "Sales Associate",
  DocumentationTeam: "Documentation Team",
  FieldAssociate: "Field Associate",
  CRS: "CRS",
  CoreTeam: "CORE TEAM",
  DocExecutive: "Doc Executive",
  Founder: "Founder / CEO",
};

export const EvaluationRecommendationLabels: Record<number, string> = {
  1: "Proceed",
  2: "On Hold",
  3: "Decline",
};

export const DocumentStatusLabels: Record<number, string> = {
  1: "Pending",
  2: "Collected",
  3: "Verified",
  4: "Rejected",
};

export const EscalationPriorityLabels: Record<number, string> = {
  1: "Normal",
  2: "High",
  3: "Critical",
};

export const EscalationStatusLabels: Record<number, string> = {
  1: "Open",
  2: "In Progress",
  3: "Resolved",
  4: "Closed",
};
