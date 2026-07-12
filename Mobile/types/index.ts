export interface User {
  id: number;
  fullName: string;
  roleName: string;
}

export type UserRole =
  | 'OpsHead'
  | 'SalesAssociate'
  | 'DocumentationTeam'
  | 'FieldAssociate'
  | 'CRS'
  | 'CoreTeam'
  | 'DocExecutive'
  | 'Founder';

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  userId: number;
  fullName: string;
  roleName: string;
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
  sourcePerformance: SourcePerformance[];
}

export interface SourcePerformance {
  source: string;
  count: number;
}

export interface Lead {
  id: number;
  leadNumber: string;
  name: string;
  mobileNumber: string;
  email?: string;
  city?: string;
  budget?: number;
  requirementType: 'Rental' | 'Purchase' | 'Commercial';
  leadType: 'Owner' | 'Buyer' | 'Tenant';
  quality?: 'Cold' | 'Warm' | 'Hot';
  sourceChannel?: string;
  campaignId?: string;
  adSource?: string;
  utmData?: string;
  assignedToUserId?: number;
  status: LeadStatus;
  followUpDate?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export type LeadStatus =
  | 'NewLead'
  | 'Contacted'
  | 'Qualified'
  | 'VisitScheduled'
  | 'Visited'
  | 'Interested'
  | 'Negotiation'
  | 'Booked'
  | 'Paid'
  | 'Lost'
  | 'NotInterested';

export interface LeadRequest {
  name: string;
  mobileNumber: string;
  email?: string;
  city?: string;
  budget?: number;
  requirementType: 'Rental' | 'Purchase' | 'Commercial';
  leadType: 'Owner' | 'Buyer' | 'Tenant';
  quality?: 'Cold' | 'Warm' | 'Hot';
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
  bedrooms?: number;
  areaSqFt?: number;
  description?: string;
  exactAddress?: string;
  latitude?: number;
  longitude?: number;
  urgencyScore: number;
  isPublished: boolean;
  isCrystalClearTitle: boolean;
  listingFee?: number;
  listingFeePaid: boolean;
  status: PropertyStatus;
  createdAt: string;
  updatedAt: string;
}

export type PropertyStatus =
  | 'Draft'
  | 'VerificationPending'
  | 'Verified'
  | 'Published'
  | 'OnHold'
  | 'SoldRented'
  | 'Archived';

export interface SiteVisit {
  id: number;
  leadId?: number;
  fieldAssociateId?: number;
  scheduledAt: string;
  meetingPoint?: string;
  assignedById?: number;
  assignedAt?: string;
  status: SiteVisitStatus;
  remarks?: string;
  latitude?: number;
  longitude?: number;
  completedAt?: string;
  lead?: {
    id: number;
    name: string;
    mobileNumber: string;
  };
  fieldAssociate?: {
    id: number;
    fullName: string;
  };
  assignedBy?: {
    id: number;
    fullName: string;
  };
}

export type SiteVisitStatus =
  | 'Scheduled'
  | 'Assigned'
  | 'InProgress'
  | 'Completed'
  | 'Cancelled';

export interface SiteVisitAssignRequest {
  leadId: number;
  fieldAssociateId: number;
  scheduledAt: string;
  meetingPoint?: string;
  propertyIds: number[];
  remarks?: string;
}

export interface SiteVisitCompleteRequest {
  remarks?: string;
  latitude?: number;
  longitude?: number;
}

export interface Escalation {
  id: number;
  title: string;
  description?: string;
  entityType?: string;
  entityId?: number;
  raisedById: number;
  assignedToId?: number;
  priority: 'Normal' | 'High' | 'Critical';
  status: 'Open' | 'InProgress' | 'Resolved' | 'Closed';
  resolution?: string;
  resolvedAt?: string;
  raisedBy?: { id: number; fullName: string };
  assignedTo?: { id: number; fullName: string };
  createdAt: string;
}

export interface DocumentSubmission {
  id: number;
  propertyId: number;
  saleDeedCollected: boolean;
  khataCertificateCollected: boolean;
  taxReceiptsCollected: boolean;
  otherDocumentsCollected: boolean;
  otherDocumentNotes?: string;
  status: 'Pending' | 'Collected' | 'Verified' | 'Rejected';
  collectedById?: number;
  collectedAt?: string;
  verifiedById?: number;
  verifiedAt?: string;
  verificationNotes?: string;
  property?: Property;
}

export interface Payment {
  id: number;
  leadId: number;
  amount: number;
  gatewayReference?: string;
  status: 'Pending' | 'Paid' | 'Failed' | 'Expired';
  creditsGranted: number;
  expiresAt?: string;
  lead?: Lead;
}

export interface PropertyEvaluation {
  id: number;
  propertyId: number;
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
  notes?: string;
  recommendation: 'Proceed' | 'OnHold' | 'Decline';
  reviewedById?: number;
  reviewNotes?: string;
  property?: Property;
  createdAt: string;
}

export interface Notification {
  id: number;
  title: string;
  message: string;
  type: string;
  referenceId?: number;
  isRead: boolean;
  createdAt: string;
  timeAgo: string;
}

export interface AppUser {
  id: number;
  fullName: string;
  mobileNumber?: string;
  email?: string;
  roleName: string;
  isActive: boolean;
}
