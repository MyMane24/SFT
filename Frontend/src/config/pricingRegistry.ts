import { PRICING_SECTION_SCHEMAS, FieldConfig } from "./pricingSchemas";

export interface PricingSectionDefinition {
  id: string;
  label: string;
  description?: string;
  fields: FieldConfig[];
}

const SELL_SECTIONS = ["financial", "availability", "ownerQualification"];
const RENT_SECTIONS = ["financial", "availability", "ownerQualification"];
const LEASE_SECTIONS = ["financial", "availability", "ownerQualification"];
const SELL_RENT_SECTIONS = ["financial", "availability", "ownerQualification"];

const TRANSACTION_TYPE_MAP: Record<string, string[]> = {
  sell: SELL_SECTIONS,
  rent: RENT_SECTIONS,
  lease: LEASE_SECTIONS,
  sell_rent: SELL_RENT_SECTIONS,
};

function isFieldVisible(field: FieldConfig, values: Record<string, any>): boolean {
  return !field.visibleIf || field.visibleIf(values);
}

export function getPricingSectionsForType(transactionType: string): PricingSectionDefinition[] {
  const sectionIds = TRANSACTION_TYPE_MAP[transactionType];
  if (!sectionIds) return [];
  return sectionIds
    .map((id) => PRICING_SECTION_SCHEMAS[id])
    .filter(Boolean) as PricingSectionDefinition[];
}

export function getVisiblePricingFields(sections: PricingSectionDefinition[], values: Record<string, any>): FieldConfig[] {
  return sections.flatMap((s) => s.fields.filter((f) => isFieldVisible(f, values)));
}

export function getTotalPricingFieldCount(sections: PricingSectionDefinition[], values: Record<string, any>): number {
  return getVisiblePricingFields(sections, values).length;
}

export function getFilledPricingFieldCount(sections: PricingSectionDefinition[], values: Record<string, any>): number {
  return getVisiblePricingFields(sections, values).filter((f) => {
    const v = values[f.key];
    if (v === undefined || v === null || v === "") return false;
    if (Array.isArray(v) && v.length === 0) return false;
    return true;
  }).length;
}

export function getPricingValidationErrors(sections: PricingSectionDefinition[], values: Record<string, any>): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const field of getVisiblePricingFields(sections, values)) {
    if (field.required) {
      const v = values[field.key];
      if (v === undefined || v === null || v === "" || (Array.isArray(v) && v.length === 0)) {
        errors[field.key] = `${field.label} is required`;
      }
    }
  }
  return errors;
}
