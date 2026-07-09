import React from "react";
import { SectionCard } from "../../form/SectionCard";
import { Input } from "../../ui/Input";
import { AREA_FIELDS } from "../../../config/propertySchemas";

interface AreaSectionProps {
  values: Record<string, any>;
  onChange: (key: string, value: any) => void;
  errors: Record<string, string>;
}

export function AreaSection({ values, onChange, errors }: AreaSectionProps) {
  const fields = AREA_FIELDS.filter((f) => !f.visibleIf || f.visibleIf(values));
  const isLand = values.propertyCategory === "land";

  return (
    <SectionCard title="Area" description="Property area details">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {fields.map((field) => {
          if (field.type === "select") {
            return (
              <div key={field.key}>
                <label className="block text-sm font-medium text-gray-900 mb-1.5">
                  {field.label}
                  {field.required && <span className="text-red-500 ml-0.5">*</span>}
                </label>
                <select
                  value={values[field.key] ?? field.defaultValue ?? ""}
                  onChange={(e) => onChange(field.key, e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent text-gray-900 bg-white"
                >
                  <option value="">Select {field.label}</option>
                  {field.options?.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>
            );
          }
          return (
            <Input
              key={field.key}
              label={`${field.label}${field.required ? " *" : ""}`}
              type="number"
              placeholder={`Enter ${field.label.toLowerCase()}`}
              value={values[field.key] ?? ""}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => onChange(field.key, e.target.value)}
              error={errors[field.key]}
            />
          );
        })}
        {!isLand && (
          <div className="md:col-span-2 text-xs text-gray-400 italic">
            All areas in {values.areaUnit === "sqm" ? "sq. mtrs." : "sq. ft."} unless specified
          </div>
        )}
      </div>
    </SectionCard>
  );
}
