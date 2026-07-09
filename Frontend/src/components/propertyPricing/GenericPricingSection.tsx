import React from "react";
import { SectionCard } from "../form/SectionCard";
import { Input } from "../ui/Input";
import { ChipSelector } from "../form/ChipSelector";
import { YesNoToggle } from "../form/YesNoToggle";
import { PricingSectionDefinition } from "../../config/pricingRegistry";

interface GenericPricingSectionProps {
  section: PricingSectionDefinition;
  values: Record<string, any>;
  onChange: (key: string, value: any) => void;
  errors: Record<string, string>;
}

export function GenericPricingSection({ section, values, onChange, errors }: GenericPricingSectionProps) {
  const fields = section.fields.filter((f) => !f.visibleIf || f.visibleIf(values));

  if (fields.length === 0) return null;

  return (
    <SectionCard title={section.label} description={section.description}>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {fields.map((field) => {
          if (field.type === "chips") {
            return (
              <div key={field.key} className="md:col-span-2">
                <ChipSelector
                  label={field.label}
                  options={field.options ?? []}
                  value={Array.isArray(values[field.key]) ? values[field.key] : []}
                  onChange={(v) => onChange(field.key, v)}
                  multiple={false} // Depending on config, but mostly single select in pricing
                />
                {errors[field.key] && <span className="text-sm text-red-600 mt-1 block">{errors[field.key]}</span>}
              </div>
            );
          }
          if (field.type === "select") {
            return (
              <div key={field.key} className="md:col-span-2 flex flex-col gap-1">
                <label className="text-sm font-medium text-gray-700">
                  {field.label} {field.required && <span className="text-red-500">*</span>}
                </label>
                <select
                  value={values[field.key] || ""}
                  onChange={(e) => onChange(field.key, e.target.value)}
                  className={`border rounded-lg px-3 py-2 outline-none transition-all ${
                    errors[field.key] ? "border-red-500 focus:ring-1 focus:ring-red-500" : "border-gray-300 focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
                  }`}
                >
                  <option value="" disabled>Select {field.label}</option>
                  {field.options?.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
                {errors[field.key] && <span className="text-sm text-red-600">{errors[field.key]}</span>}
              </div>
            );
          }
          if (field.type === "yesno") {
            return (
              <div key={field.key} className="md:col-span-2 pt-2">
                <YesNoToggle
                  label={field.label}
                  value={!!values[field.key]}
                  onChange={(v) => onChange(field.key, v)}
                />
              </div>
            );
          }
          if (field.type === "textarea") {
            return (
              <div key={field.key} className="md:col-span-2 flex flex-col gap-1">
                <label className="text-sm font-medium text-gray-700">{field.label}</label>
                <textarea
                  placeholder={field.placeholder || `Enter ${field.label.toLowerCase()}`}
                  value={values[field.key] ?? ""}
                  onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => onChange(field.key, e.target.value)}
                  rows={4}
                  className="w-full px-4 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent text-gray-900 placeholder-gray-400 resize-none"
                />
              </div>
            );
          }
          if (field.type === "date") {
            return (
              <Input
                key={field.key}
                label={`${field.label}${field.required ? " *" : ""}`}
                type="date"
                value={values[field.key] ?? ""}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => onChange(field.key, e.target.value)}
                error={errors[field.key]}
              />
            );
          }
          return (
            <Input
              key={field.key}
              label={`${field.label}${field.unit ? ` (${field.unit})` : ""}${field.required ? " *" : ""}`}
              type={field.type === "number" ? "number" : "text"}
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
