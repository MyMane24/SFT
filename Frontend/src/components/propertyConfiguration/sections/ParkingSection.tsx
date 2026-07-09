import React from "react";
import { SectionCard } from "../../form/SectionCard";
import { ChipSelector } from "../../form/ChipSelector";
import { PARKING_FIELDS } from "../../../config/propertySchemas";

interface ParkingSectionProps {
  values: Record<string, any>;
  onChange: (key: string, value: any) => void;
  errors: Record<string, string>;
}

export function ParkingSection({ values, onChange, errors }: ParkingSectionProps) {
  return (
    <SectionCard title="Parking" description="Parking availability">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {PARKING_FIELDS.map((field) => (
          <div key={field.key}>
            <ChipSelector
              label={field.label}
              options={field.options ?? []}
              value={Array.isArray(values[field.key]) ? values[field.key] : []}
              onChange={(v) => onChange(field.key, v)}
            />
            {errors[field.key] && <span className="text-sm text-red-600 mt-1 block">{errors[field.key]}</span>}
          </div>
        ))}
      </div>
    </SectionCard>
  );
}
