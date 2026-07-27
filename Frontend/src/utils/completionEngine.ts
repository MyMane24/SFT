import { CRS_SECTION_SCHEMAS, CrsFieldConfig } from "../config/crsQualificationSchema";

export const NOT_DISCLOSED = "not_disclosed";

export type FieldStatus = "completed" | "missing" | "not_disclosed";

export interface FieldResult {
  key: string;
  label: string;
  status: FieldStatus;
  required: boolean;
}

export interface SectionResult {
  id: string;
  label: string;
  fields: FieldResult[];
  completed: number;
  missing: number;
  notDisclosed: number;
  total: number;
}

export interface CompletionResult {
  total: number;
  completed: number;
  mandatory: { total: number; completed: number };
  optional: { total: number; completed: number };
  percentage: number;
  sections: SectionResult[];
  isReady: boolean;
  blockReasons: string[];
}

export function getFieldStatus(field: CrsFieldConfig, value: any): FieldStatus {
  if (value === NOT_DISCLOSED) return "not_disclosed";
  if (value === null || value === undefined || value === "") return "missing";
  return "completed";
}

export function calculateCompletion(values: Record<string, any>): CompletionResult {
  let total = 0, completed = 0;
  let mandatoryTotal = 0, mandatoryCompleted = 0;
  let optionalTotal = 0, optionalCompleted = 0;
  const sections: SectionResult[] = [];
  const blockReasons: string[] = [];

  for (const section of CRS_SECTION_SCHEMAS) {
    if (section.id === "budgetFinancial") continue;

    let secCompleted = 0, secMissing = 0, secNotDisclosed = 0;
    const fieldResults: FieldResult[] = [];

    for (const field of section.fields) {
      if (field.visibleIf && !field.visibleIf(values)) {
        continue;
      }
      total++;
      if (field.required) mandatoryTotal++;
      else optionalTotal++;

      const value = values[field.key];
      const status = getFieldStatus(field, value);

      fieldResults.push({ key: field.key, label: field.label, status, required: field.required ?? false });

      if (status === "completed" || status === "not_disclosed") {
        completed++;
        if (field.required) mandatoryCompleted++;
        else optionalCompleted++;
      }

      if (status === "completed") secCompleted++;
      else if (status === "not_disclosed") secNotDisclosed++;
      else secMissing++;
    }

    sections.push({
      id: section.id,
      label: section.label,
      fields: fieldResults,
      completed: secCompleted,
      missing: secMissing,
      notDisclosed: secNotDisclosed,
      total: section.fields.length,
    });
  }

  const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;

  if (mandatoryCompleted < mandatoryTotal) {
    const diff = mandatoryTotal - mandatoryCompleted;
    blockReasons.push(`${diff} mandatory field${diff > 1 ? "s are" : " is"} still incomplete.`);
  }
  if (percentage < 80) {
    blockReasons.push("You need at least 80% completion.");
  }

  return {
    total,
    completed,
    mandatory: { total: mandatoryTotal, completed: mandatoryCompleted },
    optional: { total: optionalTotal, completed: optionalCompleted },
    percentage,
    sections,
    isReady: mandatoryCompleted === mandatoryTotal && percentage >= 80,
    blockReasons,
  };
}
