import React from "react";
import { SectionCard } from "../../form/SectionCard";
import { ChipSelector } from "../../form/ChipSelector";
import { YesNoToggle } from "../../form/YesNoToggle";
import { ROOM_CONFIG_FIELDS } from "../../../config/propertySchemas";

interface RoomConfigSectionProps {
  values: Record<string, any>;
  onChange: (key: string, value: any) => void;
  errors: Record<string, string>;
}

export function RoomConfigurationSection({ values, onChange, errors }: RoomConfigSectionProps) {
  const chipFields = ROOM_CONFIG_FIELDS.filter((f) => f.type === "chips");
  const yesNoFields = ROOM_CONFIG_FIELDS.filter((f) => f.type === "yesno");

  return (
    <SectionCard title="Room Configuration" description="Bedrooms, bathrooms and room layout">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {chipFields.map((field) => (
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
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 pt-2">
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
