import React from "react";
import { SectionCard } from "../../form/SectionCard";
import { YesNoToggle } from "../../form/YesNoToggle";
import { UTILITIES_FIELDS } from "../../../config/propertySchemas";

interface UtilitiesSectionProps {
  values: Record<string, any>;
  onChange: (key: string, value: any) => void;
  errors: Record<string, string>;
}

export function UtilitiesSection({ values, onChange, errors }: UtilitiesSectionProps) {
  const selectFields = UTILITIES_FIELDS.filter((f) => f.type === "select");
  const yesNoFields = UTILITIES_FIELDS.filter((f) => f.type === "yesno");

  return (
    <SectionCard title="Utilities" description="Water, electricity and other utilities">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        {selectFields.map((field) => (
          <div key={field.key}>
            <label className="block text-sm font-medium text-gray-900 mb-1.5">{field.label}</label>
            <select
              value={values[field.key] ?? ""}
              onChange={(e) => onChange(field.key, e.target.value)}
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent text-gray-900 bg-white"
            >
              <option value="">Select {field.label}</option>
              {field.options?.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
            {errors[field.key] && <span className="text-sm text-red-600 mt-1 block">{errors[field.key]}</span>}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {yesNoFields.map((field) => (
          <YesNoToggle
            key={field.key}
            label={field.label}
            value={!!values[field.key]}
            onChange={(v) => onChange(field.key, v)}
          />
        ))}
      </div>
    </SectionCard>
  );
}
