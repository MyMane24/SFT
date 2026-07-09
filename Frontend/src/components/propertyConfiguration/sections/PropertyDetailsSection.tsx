import React from "react";
import { SectionCard } from "../../form/SectionCard";
import { Input } from "../../ui/Input";
import { PROPERTY_DETAILS_FIELDS } from "../../../config/propertySchemas";

interface PropertyDetailsSectionProps {
  values: Record<string, any>;
  onChange: (key: string, value: any) => void;
  errors: Record<string, string>;
}

export function PropertyDetailsSection({ values, onChange, errors }: PropertyDetailsSectionProps) {
  const visibleFields = PROPERTY_DETAILS_FIELDS.filter((f) => !f.visibleIf || f.visibleIf(values));

  return (
    <SectionCard title="Property Details" description="Age, facing, furnishing and more">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {visibleFields.map((field) => {
          if (field.type === "select") {
            return (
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
      </div>
    </SectionCard>
  );
}
