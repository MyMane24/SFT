export type FieldType = "number" | "text" | "chips" | "cards" | "select" | "autocomplete" | "yesno" | "textarea" | "date";

export interface FieldOption {
  value: string;
  label: string;
}

export interface FieldConfig {
  key: string;
  label: string;
  type: FieldType;
  required?: boolean;
  options?: FieldOption[];
  unit?: string;
  placeholder?: string;
  defaultValue?: any;
  visibleIf?: (values: Record<string, any>) => boolean;
  reviewGroup?: string;
  displayOrder?: number;
  formatter?: (value: any) => string | any;
  allowUndisclosed?: boolean;
}

export interface SectionSchema {
  id: string;
  label: string;
  description?: string;
  fields: FieldConfig[];
}

export const FINANCIAL_FIELDS: FieldConfig[] = [
  { key: "expectedSalePrice", label: "Expected Sale Price", type: "number", required: true, unit: "₹", visibleIf: (v) => v.transactionType === "sell" || v.transactionType === "sell_rent" },
  { key: "minimumAcceptablePrice", label: "Minimum Acceptable Price", type: "number", unit: "₹", visibleIf: (v) => v.transactionType === "sell" || v.transactionType === "sell_rent" },
  { key: "negotiable", label: "Negotiable", type: "yesno", visibleIf: (v) => v.transactionType === "sell" || v.transactionType === "sell_rent" },
  { key: "monthlyRent", label: "Monthly Rent", type: "number", required: true, unit: "₹", visibleIf: (v) => v.transactionType === "rent" || v.transactionType === "sell_rent" },
  { key: "securityDeposit", label: "Security Deposit", type: "number", unit: "₹", visibleIf: (v) => v.transactionType === "rent" || v.transactionType === "sell_rent" },
  { key: "maintenanceCharges", label: "Maintenance Charges", type: "number", unit: "₹", visibleIf: (v) => v.transactionType === "rent" || v.transactionType === "sell_rent" },
  { key: "leaseAmount", label: "Lease Amount", type: "number", required: true, unit: "₹", visibleIf: (v) => v.transactionType === "lease" },
];

export const AVAILABILITY_FIELDS: FieldConfig[] = [
  { key: "availableFrom", label: "Available From", type: "date", required: true },
  { key: "currentStatus", label: "Current Status", type: "select", options: [{ value: "vacant", label: "Vacant" }, { value: "owner_occupied", label: "Owner Occupied" }, { value: "tenant_occupied", label: "Tenant Occupied" }] },
  { key: "noticePeriod", label: "Notice Period", type: "select", options: [{ value: "none", label: "None" }, { value: "1month", label: "1 Month" }, { value: "2months", label: "2 Months" }, { value: "3months", label: "3+ Months" }], visibleIf: (v) => v.currentStatus === "tenant_occupied" },
  { key: "preferredVisitTime", label: "Preferred Visit Time", type: "chips", options: [{ value: "morning", label: "Morning" }, { value: "afternoon", label: "Afternoon" }, { value: "evening", label: "Evening" }, { value: "anytime", label: "Anytime" }] },
];

export const OWNER_QUALIFICATION_FIELDS: FieldConfig[] = [
  { key: "ownershipType", label: "Ownership Type", type: "select", options: [{ value: "individual", label: "Individual" }, { value: "joint", label: "Joint" }, { value: "company", label: "Company" }, { value: "builder", label: "Builder" }], required: true },
  { key: "propertyOccupied", label: "Property Occupied", type: "yesno" },
  { key: "ownershipDocumentsAvailable", label: "Ownership Documents Available", type: "yesno" },
  { key: "ownerReadyForCoreTeamVisit", label: "Owner Ready For CORE TEAM Visit", type: "yesno" },
  { key: "preferredVisitSlot", label: "Preferred Visit Slot", type: "date" },
  { key: "followUpRequired", label: "Follow-up Required", type: "yesno" },
  { key: "followUpDate", label: "Follow-up Date", type: "date", visibleIf: (v) => v.followUpRequired === true },
  { key: "crsNotes", label: "CRS Notes", type: "textarea", placeholder: "Additional qualification notes..." },
];

export const PRICING_SECTION_SCHEMAS: Record<string, SectionSchema> = {
  financial: { id: "financial", label: "Financial Details", description: "Pricing and commercial terms", fields: FINANCIAL_FIELDS },
  availability: { id: "availability", label: "Availability", description: "Possession and visit timings", fields: AVAILABILITY_FIELDS },
  ownerQualification: { id: "ownerQualification", label: "Owner Qualification", description: "Readiness and property status", fields: OWNER_QUALIFICATION_FIELDS },
};
