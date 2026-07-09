import { SECTION_SCHEMAS, FieldConfig } from "./propertySchemas";

export interface SectionDefinition {
  id: string;
  label: string;
  description?: string;
  fields: FieldConfig[];
}

const RESIDENTIAL_SECTIONS = ["area", "roomConfig", "parking", "utilities", "amenities", "propertyDetails"];
const COMMERCIAL_SECTIONS = ["area", "commercial", "parking", "utilities"];
const LAND_SECTIONS = ["plot"];
const INDUSTRIAL_SECTIONS = ["area", "industrial", "parking", "utilities"];

const PROPERTY_TYPE_MAP: Record<string, string[]> = {
  apartment: RESIDENTIAL_SECTIONS,
  villa: RESIDENTIAL_SECTIONS,
  independent_house: RESIDENTIAL_SECTIONS,
  row_house: RESIDENTIAL_SECTIONS,
  studio: RESIDENTIAL_SECTIONS,
  penthouse: RESIDENTIAL_SECTIONS,
  office: COMMERCIAL_SECTIONS,
  shop: COMMERCIAL_SECTIONS,
  showroom: COMMERCIAL_SECTIONS,
  warehouse: COMMERCIAL_SECTIONS,
  coworking: COMMERCIAL_SECTIONS,
  building: COMMERCIAL_SECTIONS,
  residential_plot: LAND_SECTIONS,
  commercial_plot: LAND_SECTIONS,
  agricultural_land: LAND_SECTIONS,
  factory: INDUSTRIAL_SECTIONS,
  industrial_shed: INDUSTRIAL_SECTIONS,
};

function isFieldVisible(field: FieldConfig, values: Record<string, any>): boolean {
  return !field.visibleIf || field.visibleIf(values);
}

export function getSectionsForType(propertyType: string): SectionDefinition[] {
  const sectionIds = PROPERTY_TYPE_MAP[propertyType];
  if (!sectionIds) return [];
  return sectionIds
    .map((id) => SECTION_SCHEMAS[id])
    .filter(Boolean) as SectionDefinition[];
}

export function getVisibleFields(sections: SectionDefinition[], values: Record<string, any>): FieldConfig[] {
  return sections.flatMap((s) => s.fields.filter((f) => isFieldVisible(f, values)));
}

export function getTotalFieldCount(sections: SectionDefinition[], values: Record<string, any>): number {
  return getVisibleFields(sections, values).length;
}

export function getFilledFieldCount(sections: SectionDefinition[], values: Record<string, any>): number {
  return getVisibleFields(sections, values).filter((f) => {
    const v = values[f.key];
    if (v === undefined || v === null || v === "") return false;
    if (Array.isArray(v) && v.length === 0) return false;
    return true;
  }).length;
}

export function getValidationErrors(sections: SectionDefinition[], values: Record<string, any>): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const field of getVisibleFields(sections, values)) {
    if (field.required) {
      const v = values[field.key];
      if (v === undefined || v === null || v === "" || (Array.isArray(v) && v.length === 0)) {
        errors[field.key] = `${field.label} is required`;
      }
    }
  }
  return errors;
}
