export interface TemplateParam {
  key: string;
  label: string;
  type: "text" | "datetime" | "auto";
  defaultValue?: string;
}

export interface WhatsAppTemplate {
  name: string;
  label: string;
  category: "reminder" | "document" | "followup" | "promotion";
  params: TemplateParam[];
  description: string;
}

export const WHATSAPP_TEMPLATES: WhatsAppTemplate[] = [
  {
    name: "sendmessage_lead",
    label: "Site Visit Reminder",
    category: "reminder",
    description: "Remind lead about upcoming site visit with date, time & location",
    params: [
      { key: "date_time", label: "Date & Time", type: "datetime" },
      { key: "location", label: "Location", type: "text", defaultValue: "SF Towers" },
    ],
  },
  {
    name: "sendmessage_fe",
    label: "FE Notification",
    category: "reminder",
    description: "Notify field executive about site visit schedule",
    params: [
      { key: "date_time", label: "Date & Time", type: "datetime" },
      { key: "location", label: "Location", type: "text", defaultValue: "SF Towers" },
    ],
  },
  {
    name: "send_brochure",
    label: "Send Brochure",
    category: "document",
    description: "Share SF Towers brochure document with lead",
    params: [
      { key: "customer_name", label: "Customer Name", type: "auto" },
    ],
  },
  {
    name: "send_rera1",
    label: "Send RERA Document",
    category: "document",
    description: "Share RERA registration document with lead",
    params: [
      { key: "customer_name", label: "Customer Name", type: "auto" },
    ],
  },
  {
    name: "send_location",
    label: "Send Location",
    category: "document",
    description: "Share site location with lead",
    params: [
      { key: "customer_name", label: "Customer Name", type: "auto" },
    ],
  },
];

export const TEMPLATE_CATEGORIES = [
  { key: "all", label: "All Templates" },
  { key: "reminder", label: "Reminders" },
  { key: "document", label: "Documents" },
  { key: "followup", label: "Follow-ups" },
  { key: "promotion", label: "Promotions" },
] as const;

export function getTemplateByName(name: string): WhatsAppTemplate | undefined {
  return WHATSAPP_TEMPLATES.find((t) => t.name === name);
}

export function resolveTemplateParams(
  template: WhatsAppTemplate,
  overrides: Record<string, string>,
  leadName: string
): Array<{ Name: string; Value: string }> {
  return template.params.map((p) => {
    if (p.type === "auto") {
      return { Name: p.key, Value: leadName };
    }
    const val = overrides[p.key] ?? p.defaultValue ?? "";
    return { Name: p.key, Value: val };
  });
}
