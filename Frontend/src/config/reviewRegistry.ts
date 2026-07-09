import { CUSTOMER_FIELDS, REQUIREMENT_FIELDS } from "./baseSchemas";
import { getSectionsForType, getValidationErrors as getConfigErrors, getVisibleFields as getConfigVisibleFields } from "./configurationRegistry";
import { getPricingSectionsForType, getPricingValidationErrors, getVisiblePricingFields } from "./pricingRegistry";
import { FieldConfig } from "./propertySchemas";

export interface ReviewField {
  key: string;
  label: string;
  value: any;
  formattedValue: any;
  isMissing: boolean;
  reviewGroup?: string;
  displayOrder: number;
}

export interface ReviewSectionData {
  id: string;
  title: string;
  fields: ReviewField[];
  isValid: boolean;
  missingCount: number;
}

function processFields(fields: any[], values: Record<string, any>, errors: Record<string, string>): ReviewField[] {
  return fields.map((f, i) => {
    const rawValue = values[f.key];
    const isMissing = !!errors[f.key];
    
    let formattedValue = rawValue;
    if (rawValue === undefined || rawValue === null || rawValue === "") {
      formattedValue = "-";
    } else if (f.formatter) {
      formattedValue = f.formatter(rawValue);
    } else if (f.type === "yesno") {
      formattedValue = rawValue ? "Yes" : "No";
    } else if (Array.isArray(rawValue)) {
      formattedValue = rawValue.join(", ");
    } else if (f.unit) {
      formattedValue = `${rawValue} ${f.unit}`;
    }

    return {
      key: f.key,
      label: f.label,
      value: rawValue,
      formattedValue,
      isMissing,
      reviewGroup: f.reviewGroup,
      displayOrder: f.displayOrder ?? i,
    };
  }).sort((a, b) => a.displayOrder - b.displayOrder);
}

export function getReviewSections(values: Record<string, any>): ReviewSectionData[] {
  const sections: ReviewSectionData[] = [];

  // 1. Customer
  const customerErrors: Record<string, string> = {};
  CUSTOMER_FIELDS.forEach(f => {
    if (f.required && !values[f.key]) customerErrors[f.key] = "Required";
  });
  sections.push({
    id: "customer",
    title: "Customer Information",
    fields: processFields(CUSTOMER_FIELDS, values, customerErrors),
    isValid: Object.keys(customerErrors).length === 0,
    missingCount: Object.keys(customerErrors).length,
  });

  // 2. Requirement
  const reqErrors: Record<string, string> = {};
  const visibleReqFields = REQUIREMENT_FIELDS.filter(f => !f.visibleIf || f.visibleIf(values));
  visibleReqFields.forEach(f => {
    if (f.required && !values[f.key]) reqErrors[f.key] = "Required";
  });
  sections.push({
    id: "requirement",
    title: "Requirement Qualification",
    fields: processFields(visibleReqFields, values, reqErrors),
    isValid: Object.keys(reqErrors).length === 0,
    missingCount: Object.keys(reqErrors).length,
  });

  // 3. Configuration
  const propertyType = values.propertyType;
  if (propertyType) {
    const configSections = getSectionsForType(propertyType);
    const configErrors = getConfigErrors(configSections, values);
    const configFields = getConfigVisibleFields(configSections, values);
    sections.push({
      id: "configuration",
      title: "Property Configuration",
      fields: processFields(configFields, values, configErrors),
      isValid: Object.keys(configErrors).length === 0,
      missingCount: Object.keys(configErrors).length,
    });
  } else {
    sections.push({ id: "configuration", title: "Property Configuration", fields: [], isValid: false, missingCount: 1 });
  }

  // 4. Pricing
  const transactionType = values.transactionType;
  if (transactionType) {
    const pricingSectionsList = getPricingSectionsForType(transactionType);
    const pricingErrors = getPricingValidationErrors(pricingSectionsList, values);
    const pricingFields = getVisiblePricingFields(pricingSectionsList, values);
    sections.push({
      id: "pricing",
      title: "Pricing & Commercial Details",
      fields: processFields(pricingFields, values, pricingErrors),
      isValid: Object.keys(pricingErrors).length === 0,
      missingCount: Object.keys(pricingErrors).length,
    });
  } else {
    sections.push({ id: "pricing", title: "Pricing & Commercial Details", fields: [], isValid: false, missingCount: 1 });
  }

  return sections;
}

export function getReviewValidationStatus(sections: ReviewSectionData[]) {
  const totalRequired = sections.reduce((sum, s) => sum + s.missingCount + s.fields.filter(f => !f.isMissing && (CUSTOMER_FIELDS.find(c => c.key === f.key)?.required || false)).length, 0); // rough estimate
  
  let totalVisible = 0;
  let totalFilled = 0;
  let totalMissingRequired = 0;

  sections.forEach(s => {
    totalMissingRequired += s.missingCount;
    s.fields.forEach(f => {
      totalVisible++;
      if (f.value !== undefined && f.value !== null && f.value !== "" && !(Array.isArray(f.value) && f.value.length === 0)) {
        totalFilled++;
      }
    });
  });

  const completionPercentage = totalVisible > 0 ? Math.round((totalFilled / totalVisible) * 100) : 0;

  return {
    isFullyValid: totalMissingRequired === 0,
    completionPercentage,
    totalMissingRequired,
  };
}
