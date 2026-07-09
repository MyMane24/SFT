import React from "react";
import { SectionCard } from "../../form/SectionCard";
import { Input } from "../../ui/Input";
import { YesNoToggle } from "../../form/YesNoToggle";
import { PLOT_FIELDS } from "../../../config/propertySchemas";

interface PlotSectionProps {
  values: Record<string, any>;
  onChange: (key: string, value: any) => void;
  errors: Record<string, string>;
}

export function PlotSection({ values, onChange, errors }: PlotSectionProps) {
  return (
    <SectionCard title="Plot Details" description="Plot dimensions and specifications">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {PLOT_FIELDS.map((field) => {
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
          if (field.type === "yesno") {
            return (
              <YesNoToggle
                key={field.key}
                label={field.label}
                value={!!values[field.key]}
                onChange={(v) => onChange(field.key, v)}
              />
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
