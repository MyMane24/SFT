import { FieldConfig, SectionSchema } from "./propertySchemas";

export const CUSTOMER_FIELDS: FieldConfig[] = [
  { key: "name", label: "Customer Name", type: "text", required: true, displayOrder: 1 },
  { key: "phone", label: "Mobile Number", type: "text", required: true, displayOrder: 2 },
  { key: "alternateMobile", label: "Alternate Mobile", type: "text", displayOrder: 3 },
  { key: "whatsapp", label: "WhatsApp Number", type: "text", displayOrder: 4 },
  { key: "email", label: "Email Address", type: "text", displayOrder: 5 },
  { key: "customerType", label: "Customer Type", type: "select", displayOrder: 6, options: [{label: "Owner", value: "Owner"}, {label: "Builder", value: "Builder"}, {label: "Agent", value: "Agent"}] },
  { key: "leadSource", label: "Lead Source", type: "select", displayOrder: 7 },
  { key: "preferredContact", label: "Preferred Contact", type: "chips", displayOrder: 8, options: [{label: "Phone", value: "Phone"}, {label: "WhatsApp", value: "WhatsApp"}, {label: "Email", value: "Email"}] },
  { key: "priority", label: "Priority", type: "chips", displayOrder: 9, options: [{label: "High", value: "High"}, {label: "Medium", value: "Medium"}, {label: "Low", value: "Low"}] },
  { key: "city", label: "City", type: "text", displayOrder: 10 },
  { key: "locality", label: "Locality", type: "text", displayOrder: 11 },
  { key: "timeline", label: "Timeline", type: "chips", displayOrder: 12, options: [{label: "Immediate", value: "Immediate"}, {label: "1-3 Months", value: "1-3 Months"}, {label: "3-6 Months", value: "3-6 Months"}] },
  { key: "remarks", label: "Remarks / Notes", type: "textarea", displayOrder: 13 },
];

export const REQUIREMENT_FIELDS: FieldConfig[] = [
  { key: "transactionType", label: "Transaction Type", type: "chips", required: true, displayOrder: 1, options: [{label: "Sell", value: "sell"}, {label: "Rent", value: "rent"}, {label: "Lease", value: "lease"}, {label: "Sell + Rent", value: "sell_rent"}] },
  { key: "propertyCategory", label: "Property Category", type: "chips", required: true, displayOrder: 2, options: [{label: "Residential", value: "residential"}, {label: "Commercial", value: "commercial"}, {label: "Land", value: "land"}, {label: "Industrial", value: "industrial"}] },
  { key: "propertyType", label: "Property Type", type: "chips", required: true, displayOrder: 3 },
  { key: "configuration", label: "Configuration", type: "chips", displayOrder: 4, visibleIf: (v) => v.propertyCategory === "residential" },
];

export const BASE_SECTION_SCHEMAS: Record<string, SectionSchema> = {
  customer: { id: "customer", label: "Customer Information", fields: CUSTOMER_FIELDS },
  requirement: { id: "requirement", label: "Requirement Qualification", fields: REQUIREMENT_FIELDS },
};
