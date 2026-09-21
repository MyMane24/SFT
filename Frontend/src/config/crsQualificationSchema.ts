import { FieldConfig, FieldOption as FieldOptionBase, SectionSchema } from "./pricingSchemas";

export type FieldOption = FieldOptionBase;

export interface CrsFieldConfig extends FieldConfig {
  priority: "mandatory" | "high" | "low";
}

export interface CrsSectionSchema {
  id: string;
  label: string;
  description?: string;
  priority: "mandatory" | "high" | "low";
  fields: CrsFieldConfig[];
}

export const ENQUIRY_CONTACT_FIELDS: CrsFieldConfig[] = [
  { key: "firstName", label: "First Name", type: "text", required: true, priority: "mandatory" },
  { key: "lastName", label: "Last Name", type: "text", required: false, priority: "mandatory" },
  { key: "contactNumber", label: "Contact Number", type: "text", required: true, priority: "mandatory" },
  { key: "whatsappNumber", label: "WhatsApp Number", type: "text", required: false, priority: "mandatory" },
  { key: "emailAddress", label: "Email Address", type: "text", required: false, priority: "low" },
  { key: "currentResidenceArea", label: "Current Residence Area", type: "text", required: false, priority: "high" },
  {
    key: "enquiryChannel", label: "Enquiry Channel", type: "select", required: false, priority: "mandatory",
    options: [
      { value: "call", label: "Call" },
      { value: "whatsapp", label: "WhatsApp" },
      { value: "instagram", label: "Instagram" },
      { value: "facebook", label: "Facebook" },
      { value: "website", label: "Website" },
      { value: "walkin", label: "Walk-in" },
      { value: "past_walkin", label: "Past Walk-in" },
    ],
  },
  { key: "dateOfEnquiry", label: "Date of Enquiry", type: "date", required: false, priority: "mandatory" },
];

export const PARKING_FULL_OPTIONS: FieldOption[] = [
  { value: "none", label: "None" },
  { value: "1slot", label: "1 Slot" },
  { value: "2slot", label: "2 Slot" },
  { value: "3slot", label: "3 Slot" },
];

export const PARKING_2_3_BHK_OPTIONS: FieldOption[] = [
  { value: "none", label: "None" },
  { value: "1slot", label: "1 Slot" },
];

export const PARKING_4_BHK_OPTIONS: FieldOption[] = [
  { value: "none", label: "None" },
  { value: "1slot", label: "1 Slot" },
  { value: "2slot", label: "2 Slot" },
];

export function getParkingOptions(propertyCategory?: string, bhkConfiguration?: unknown): FieldOption[] {
  if (propertyCategory === "commercial") return PARKING_FULL_OPTIONS;
  if (bhkConfiguration === "4bhk") return PARKING_4_BHK_OPTIONS;
  if (bhkConfiguration === "2bhk" || bhkConfiguration === "3bhk") return PARKING_2_3_BHK_OPTIONS;
  return PARKING_FULL_OPTIONS;
}

export const PROPERTY_REQUIREMENT_FIELDS: CrsFieldConfig[] = [
  {
    key: "propertyCategory", label: "Property Category", type: "select", required: false, priority: "mandatory",
    options: [
      { value: "residential", label: "Residential" },
      { value: "commercial", label: "Commercial" },
    ],
  },
  {
    key: "bhkConfiguration", label: "Configuration", type: "select", required: false, priority: "mandatory",
    visibleIf: (v) => !!v.propertyCategory,
    options: [],
  },
  {
    key: "floorPreference", label: "Floor Preference", type: "select", required: false, priority: "high",
    visibleIf: (v) => !!v.propertyCategory,
    options: [],
  },
  {
    key: "facingPreference", label: "Facing Preference", type: "select", required: false, priority: "low",
    options: [
      { value: "north", label: "North" },
      { value: "south", label: "South" },
      { value: "east", label: "East" },
      { value: "west", label: "West" },
      { value: "any", label: "Any" },
    ],
  },
  {
    key: "requiredTower", label: "Required Tower", type: "chips", required: false, priority: "mandatory",
    visibleIf: (v) => !!v.propertyCategory,
    options: [
      { value: "A", label: "A" },
      { value: "B", label: "B" },
      { value: "C", label: "C" },
      { value: "D", label: "D" },
      { value: "E", label: "E" },
      { value: "any", label: "Any" },
    ],
  },
  {
    key: "parkingRequired", label: "Parking Required", type: "select", required: false, priority: "high",
    options: [
      { value: "none", label: "None" },
      { value: "1slot", label: "1 Slot" },
      { value: "2slot", label: "2 Slot" },
      { value: "3slot", label: "3 Slot" },
      { value: "custom", label: "Custom" },
    ],
  },
];

export const BUDGET_FINANCIAL_FIELDS: CrsFieldConfig[] = [
  { key: "budgetSale", label: "Budget — Sale (if buying)", type: "number", unit: "₹", required: false, priority: "mandatory", visibleIf: (v) => !v.requirementType || v.requirementType === "buy" },
  { key: "budgetMonthlyRent", label: "Budget — Monthly Rent (if renting)", type: "number", unit: "₹", required: false, priority: "mandatory", visibleIf: (v) => !v.requirementType || v.requirementType === "rent" },
  { key: "depositAmount", label: "Deposit Amount Acceptable", type: "number", unit: "₹", required: false, priority: "mandatory", visibleIf: (v) => !v.requirementType || v.requirementType === "rent" || v.requirementType === "lease" },
  {
    key: "budgetFlexibility", label: "Budget Flexibility", type: "select", priority: "high",
    options: [
      { value: "fixed", label: "Fixed" },
      { value: "slightly_flexible", label: "Slightly Flexible" },
      { value: "open_to_negotiation", label: "Open to negotiation" },
    ],
  },
  { key: "cibilScore", label: "CIBIL Score (if buying)", type: "number", required: false, priority: "mandatory", allowUndisclosed: true, visibleIf: (v) => !v.requirementType || v.requirementType === "buy" },
  {
    key: "incomeSource", label: "Income Source (if buying)", type: "select", required: false, priority: "mandatory", visibleIf: (v) => !v.requirementType || v.requirementType === "buy",
    options: [
      { value: "salaried", label: "Salaried" },
      { value: "self_employed", label: "Self-Employed" },
      { value: "business_owner", label: "Business Owner" },
      { value: "other", label: "Other" },
    ],
  },
  { key: "monthlyIncome", label: "Monthly Income (approx.)", type: "number", unit: "₹", required: false, priority: "mandatory", allowUndisclosed: true, visibleIf: (v) => !v.requirementType || v.requirementType === "buy" },
  { key: "employerBusinessName", label: "Employer / Business Name", type: "text", priority: "high", allowUndisclosed: true, visibleIf: (v) => !v.requirementType || v.requirementType === "buy" },
  {
    key: "payslipAvailable", label: "Payslip Available (if buying)", type: "select", required: false, priority: "mandatory", allowUndisclosed: true, visibleIf: (v) => !v.requirementType || v.requirementType === "buy",
    options: [
      { value: "yes", label: "Yes" },
      { value: "no", label: "No" },
    ],
  },
  {
    key: "bankStatementAvailable", label: "Bank Statement Available (3 months)", type: "select", priority: "high", allowUndisclosed: true, visibleIf: (v) => !v.requirementType || v.requirementType === "buy",
    options: [
      { value: "yes", label: "Yes" },
      { value: "no", label: "No" },
    ],
  },
];

export const LIFESTYLE_PERSONAL_FIELDS: CrsFieldConfig[] = [
  {
    key: "occupationType", label: "Occupation Type", type: "select", required: false, priority: "mandatory", allowUndisclosed: true,
    options: [
      { value: "working_professional", label: "Working Professional" },
      { value: "business", label: "Business" },
      { value: "doctor", label: "Doctor" },
      { value: "engineer", label: "Engineer" },
      { value: "lawyer", label: "Lawyer" },
      { value: "govt_employee", label: "Govt Employee" },
      { value: "it_sector", label: "IT Sector" },
      { value: "other", label: "Other" },
    ],
  },
];

export const VISIT_DEAL_FIELDS: CrsFieldConfig[] = [
  {
    key: "expectedMoveInDate", label: "Expected Move-In / Possession Date", type: "select", required: false, priority: "mandatory",
    options: [
      { value: "immediate", label: "Immediate" },
      { value: "within_1month", label: "Within 1 month" },
      { value: "1_3months", label: "1–3 months" },
      { value: "3plus_months", label: "3+ months" },
    ],
  },
  {
    key: "visitStatus", label: "Visit Status", type: "select", required: false, priority: "mandatory",
    options: [
      { value: "scheduled", label: "Schedule" },
      { value: "visit", label: "Site Visit" },
      { value: "visited", label: "Visited" },
      { value: "not_required", label: "Not Required" },
    ],
  },
  {
    key: "dealStatus", label: "Deal Status", type: "select", required: false, priority: "mandatory",
    options: [
      { value: "active", label: "Active" },
      { value: "closed_won", label: "Closed-Won" },
      { value: "closed_lost", label: "Closed-Lost" },
      { value: "on_hold", label: "On Hold" },
    ],
  },
  {
    key: "leadCategory", label: "Lead Category", type: "chips", required: false, priority: "mandatory",
    options: [
      { value: "hot", label: "HOT" },
      { value: "warm", label: "WARM" },
      { value: "cold", label: "COLD" },
    ],
  },
  { key: "remarks", label: "Remarks / Notes", type: "textarea", required: false, placeholder: "Any specific conditions or CRS observations", priority: "low" },
];

export const CRS_SECTION_SCHEMAS: CrsSectionSchema[] = [
  {
    id: "personalContact",
    label: "Personal & Contact Details",
    description: "Basic contact and enquiry information",
    priority: "mandatory",
    fields: ENQUIRY_CONTACT_FIELDS,
  },
  {
    id: "propertyRequirement",
    label: "Property Requirement",
    description: "Property type, size, and preferences",
    priority: "mandatory",
    fields: PROPERTY_REQUIREMENT_FIELDS,
  },
  {
    id: "budgetFinancial",
    label: "Budget & Financial Details",
    description: "Budget range, income, and financial documents",
    priority: "mandatory",
    fields: BUDGET_FINANCIAL_FIELDS,
  },
  {
    id: "lifestyleOccupancy",
    label: "Lifestyle & Occupancy Details",
    description: "Lifestyle preferences and personal background",
    priority: "mandatory",
    fields: LIFESTYLE_PERSONAL_FIELDS,
  },
  {
    id: "timelineStatus",
    label: "Timeline & Status",
    description: "Visit scheduling, feedback, and deal tracking",
    priority: "mandatory",
    fields: VISIT_DEAL_FIELDS,
  },
];

export function getTotalFieldCount(): number {
  return CRS_SECTION_SCHEMAS.reduce((sum, s) => sum + s.fields.length, 0);
}
