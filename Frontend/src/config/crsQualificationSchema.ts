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
  { key: "fullName", label: "Full Name", type: "text", required: true, priority: "mandatory" },
  { key: "contactNumber", label: "Contact Number", type: "text", required: true, priority: "mandatory" },
  { key: "whatsappNumber", label: "WhatsApp Number", type: "text", required: true, priority: "mandatory" },
  { key: "emailAddress", label: "Email Address", type: "text", priority: "high" },
  { key: "currentResidenceArea", label: "Current Residence Area", type: "text", priority: "high" },
  {
    key: "enquiryChannel", label: "Enquiry Channel", type: "select", required: true, priority: "mandatory",
    options: [
      { value: "call", label: "Call" },
      { value: "whatsapp", label: "WhatsApp" },
      { value: "instagram", label: "Instagram" },
      { value: "facebook", label: "Facebook" },
      { value: "website", label: "Website" },
    ],
  },
  { key: "dateOfEnquiry", label: "Date of Enquiry", type: "date", required: true, priority: "mandatory" },
  {
    key: "leadCategory", label: "Lead Category", type: "chips", required: true, priority: "mandatory",
    options: [
      { value: "hot", label: "HOT" },
      { value: "warm", label: "WARM" },
      { value: "cold", label: "COLD" },
    ],
  },
];

export const PROPERTY_REQUIREMENT_FIELDS: CrsFieldConfig[] = [
  {
    key: "requirementType", label: "Requirement Type", type: "select", required: true, priority: "mandatory",
    options: [
      { value: "buy", label: "Buy" },
      { value: "rent", label: "Rent" },
      { value: "lease", label: "Lease" },
    ],
  },
  {
    key: "propertyType", label: "Property Type", type: "select", required: true, priority: "mandatory",
    options: [
      { value: "apartment", label: "Apartment" },
      { value: "house", label: "House" },
      { value: "villa", label: "Villa" },
      { value: "plot", label: "Plot" },
      { value: "commercial", label: "Commercial" },
      { value: "pg", label: "PG" },
    ],
  },
  {
    key: "bhkConfiguration", label: "BHK Configuration", type: "select", required: true, priority: "mandatory",
    options: [
      { value: "1bhk", label: "1BHK" },
      { value: "2bhk", label: "2BHK" },
      { value: "3bhk", label: "3BHK" },
      { value: "4bhk_plus", label: "4BHK+" },
      { value: "studio", label: "Studio" },
    ],
  },
  { key: "preferredLocalities", label: "Preferred Locality / Area", type: "text", required: true, placeholder: "List up to 3 preferred areas", priority: "mandatory" },
  {
    key: "floorPreference", label: "Floor Preference", type: "select", priority: "high",
    options: [
      { value: "ground", label: "Ground" },
      { value: "low", label: "Low" },
      { value: "mid", label: "Mid" },
      { value: "high", label: "High" },
      { value: "any", label: "Any" },
    ],
  },
  {
    key: "facingPreference", label: "Facing Preference", type: "select", priority: "low",
    options: [
      { value: "north", label: "North" },
      { value: "south", label: "South" },
      { value: "east", label: "East" },
      { value: "west", label: "West" },
      { value: "any", label: "Any" },
    ],
  },
  {
    key: "furnishingPreference", label: "Furnishing Preference", type: "select", required: true, priority: "mandatory",
    options: [
      { value: "unfurnished", label: "Unfurnished" },
      { value: "semi_furnished", label: "Semi-Furnished" },
      { value: "fully_furnished", label: "Fully Furnished" },
      { value: "any", label: "Any" },
    ],
  },
  {
    key: "parkingRequired", label: "Parking Required", type: "select", priority: "high",
    options: [
      { value: "none", label: "None" },
      { value: "2wheeler", label: "2-Wheeler" },
      { value: "4wheeler", label: "4-Wheeler" },
      { value: "both", label: "Both" },
    ],
  },
  {
    key: "liftRequired", label: "Lift Required", type: "select", priority: "high",
    options: [
      { value: "yes", label: "Yes" },
      { value: "no", label: "No" },
      { value: "preferred", label: "Preferred" },
    ],
  },
  {
    key: "gatedCommunityPreference", label: "Gated Community Preference", type: "select", priority: "low",
    options: [
      { value: "yes", label: "Yes" },
      { value: "no", label: "No" },
      { value: "no_preference", label: "No Preference" },
    ],
  },
];

export const BUDGET_FINANCIAL_FIELDS: CrsFieldConfig[] = [
  { key: "budgetSale", label: "Budget — Sale (if buying)", type: "number", unit: "₹", required: true, priority: "mandatory", visibleIf: (v) => !v.requirementType || v.requirementType === "buy" },
  { key: "budgetMonthlyRent", label: "Budget — Monthly Rent (if renting)", type: "number", unit: "₹", required: true, priority: "mandatory", visibleIf: (v) => !v.requirementType || v.requirementType === "rent" },
  { key: "depositAmount", label: "Deposit Amount Acceptable", type: "number", unit: "₹", required: true, priority: "mandatory", visibleIf: (v) => !v.requirementType || v.requirementType === "rent" || v.requirementType === "lease" },
  {
    key: "budgetFlexibility", label: "Budget Flexibility", type: "select", priority: "high",
    options: [
      { value: "fixed", label: "Fixed" },
      { value: "slightly_flexible", label: "Slightly Flexible" },
      { value: "open_to_negotiation", label: "Open to negotiation" },
    ],
  },
  { key: "cibilScore", label: "CIBIL Score (if buying)", type: "number", required: true, priority: "mandatory", allowUndisclosed: true, visibleIf: (v) => !v.requirementType || v.requirementType === "buy" },
  {
    key: "incomeSource", label: "Income Source (if buying)", type: "select", required: true, priority: "mandatory", visibleIf: (v) => !v.requirementType || v.requirementType === "buy",
    options: [
      { value: "salaried", label: "Salaried" },
      { value: "self_employed", label: "Self-Employed" },
      { value: "business_owner", label: "Business Owner" },
      { value: "other", label: "Other" },
    ],
  },
  { key: "monthlyIncome", label: "Monthly Income (approx.)", type: "number", unit: "₹", required: true, priority: "mandatory", allowUndisclosed: true, visibleIf: (v) => !v.requirementType || v.requirementType === "buy" },
  { key: "employerBusinessName", label: "Employer / Business Name", type: "text", priority: "high", allowUndisclosed: true, visibleIf: (v) => !v.requirementType || v.requirementType === "buy" },
  {
    key: "payslipAvailable", label: "Payslip Available (if buying)", type: "select", required: true, priority: "mandatory", allowUndisclosed: true, visibleIf: (v) => !v.requirementType || v.requirementType === "buy",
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
    key: "foodPreference", label: "Food Preference", type: "select", required: true, priority: "mandatory", visibleIf: (v) => !v.requirementType || v.requirementType === "rent" || v.requirementType === "lease",
    options: [
      { value: "pure_veg", label: "Pure Veg" },
      { value: "non_veg", label: "Non-Veg" },
    ],
  },
  { key: "numberOfOccupants", label: "Number of Occupants", type: "text", required: true, placeholder: "Adults + Children (e.g. 2+1)", priority: "mandatory", allowUndisclosed: true, visibleIf: (v) => !v.requirementType || v.requirementType === "rent" || v.requirementType === "lease" },
  {
    key: "pets", label: "Pets", type: "select", required: true, priority: "mandatory", visibleIf: (v) => !v.requirementType || v.requirementType === "rent" || v.requirementType === "lease",
    options: [
      { value: "none", label: "None" },
      { value: "dog", label: "Dog" },
      { value: "cat", label: "Cat" },
      { value: "other", label: "Other" },
    ],
  },
  {
    key: "smokerInHousehold", label: "Smoker in household", type: "select", priority: "high", visibleIf: (v) => !v.requirementType || v.requirementType === "rent" || v.requirementType === "lease",
    options: [
      { value: "yes", label: "Yes" },
      { value: "no", label: "No" },
    ],
  },
  {
    key: "maritalStatus", label: "Marital Status", type: "select", required: true, priority: "mandatory", allowUndisclosed: true, visibleIf: (v) => !v.requirementType || v.requirementType === "rent" || v.requirementType === "lease",
    options: [
      { value: "single", label: "Single" },
      { value: "married", label: "Married" },
      { value: "family", label: "Family" },
    ],
  },
  {
    key: "occupationType", label: "Occupation Type", type: "select", required: true, priority: "mandatory", allowUndisclosed: true, visibleIf: (v) => !v.requirementType || v.requirementType === "rent" || v.requirementType === "lease",
    options: [
      { value: "student", label: "Student" },
      { value: "working_professional", label: "Working Professional" },
      { value: "family", label: "Family" },
      { value: "business", label: "Business" },
    ],
  },
  { key: "workLocation", label: "Work Location / Office Area", type: "text", priority: "high", visibleIf: (v) => !v.requirementType || v.requirementType === "rent" || v.requirementType === "lease" },
];

export const VISIT_DEAL_FIELDS: CrsFieldConfig[] = [
  {
    key: "expectedMoveInDate", label: "Expected Move-In / Possession Date", type: "select", required: true, priority: "mandatory",
    options: [
      { value: "immediate", label: "Immediate" },
      { value: "within_1month", label: "Within 1 month" },
      { value: "1_3months", label: "1–3 months" },
      { value: "3plus_months", label: "3+ months" },
    ],
  },
  { key: "propertiesShown", label: "Properties Shown (CRM IDs)", type: "text", required: true, placeholder: "List property IDs shared", priority: "mandatory" },
  {
    key: "visitStatus", label: "Visit Status", type: "select", required: true, priority: "mandatory",
    options: [
      { value: "pending", label: "Pending" },
      { value: "scheduled", label: "Scheduled" },
      { value: "completed", label: "Completed" },
      { value: "cancelled", label: "Cancelled" },
    ],
  },
  {
    key: "postVisitFeedback", label: "Post-Visit Feedback", type: "select", required: true, priority: "mandatory",
    options: [
      { value: "interested", label: "Interested" },
      { value: "not_interested", label: "Not Interested" },
      { value: "need_more_options", label: "Need more options" },
    ],
  },
  {
    key: "dealStatus", label: "Deal Status", type: "select", required: true, priority: "mandatory",
    options: [
      { value: "active", label: "Active" },
      { value: "closed_won", label: "Closed-Won" },
      { value: "closed_lost", label: "Closed-Lost" },
      { value: "on_hold", label: "On Hold" },
    ],
  },
  { key: "remarks", label: "Remarks / Notes", type: "textarea", placeholder: "Any specific conditions or CRS observations", priority: "high" },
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
