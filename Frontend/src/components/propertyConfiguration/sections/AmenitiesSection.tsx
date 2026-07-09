import React from "react";
import { SectionCard } from "../../form/SectionCard";
import { YesNoToggle } from "../../form/YesNoToggle";
import { AMENITIES_FIELDS } from "../../../config/propertySchemas";

interface AmenitiesSectionProps {
  values: Record<string, any>;
  onChange: (key: string, value: any) => void;
  errors: Record<string, string>;
}

export function AmenitiesSection({ values, onChange, errors }: AmenitiesSectionProps) {
  return (
    <SectionCard title="Amenities" description="Amenities and facilities available">
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {AMENITIES_FIELDS.map((field) => (
          <div key={field.key}>
            <YesNoToggle
              label={field.label}
              value={!!values[field.key]}
              onChange={(v) => onChange(field.key, v)}
            />
          </div>
        ))}
      </div>
    </SectionCard>
  );
}
