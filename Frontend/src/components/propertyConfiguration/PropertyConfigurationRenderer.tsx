import React from "react";
import { SectionDefinition } from "../../config/configurationRegistry";
import { AreaSection } from "./sections/AreaSection";
import { RoomConfigurationSection } from "./sections/RoomConfigurationSection";
import { ParkingSection } from "./sections/ParkingSection";
import { UtilitiesSection } from "./sections/UtilitiesSection";
import { AmenitiesSection } from "./sections/AmenitiesSection";
import { PropertyDetailsSection } from "./sections/PropertyDetailsSection";
import { PlotSection } from "./sections/PlotSection";
import { CommercialSection } from "./sections/CommercialSection";
import { IndustrialSection } from "./sections/IndustrialSection";

const SECTION_COMPONENTS: Record<string, React.ComponentType<any>> = {
  area: AreaSection,
  roomConfig: RoomConfigurationSection,
  parking: ParkingSection,
  utilities: UtilitiesSection,
  amenities: AmenitiesSection,
  propertyDetails: PropertyDetailsSection,
  plot: PlotSection,
  commercial: CommercialSection,
  industrial: IndustrialSection,
};

interface PropertyConfigurationRendererProps {
  values: Record<string, any>;
  onChange: (key: string, value: any) => void;
  errors: Record<string, string>;
  sections: SectionDefinition[];
}

export function PropertyConfigurationRenderer({
  values,
  onChange,
  errors,
  sections,
}: PropertyConfigurationRendererProps) {
  const totalFields = sections.reduce((sum, s) => sum + s.fields.length, 0);
  const filledFields = sections.reduce((sum, s) => {
    return sum + s.fields.filter((f) => {
      const v = values[f.key];
      if (v === undefined || v === null || v === "") return false;
      if (Array.isArray(v) && v.length === 0) return false;
      return true;
    }).length;
  }, 0);
  const progressPct = totalFields > 0 ? (filledFields / totalFields) * 100 : 0;

  if (sections.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <div className="w-16 h-16 rounded-full bg-orange-50 flex items-center justify-center mb-4">
          <span className="text-2xl">📋</span>
        </div>
        <h3 className="text-lg font-semibold text-gray-900">No Configuration Available</h3>
        <p className="text-sm text-gray-400 mt-2 max-w-sm">
          Please go back to Step 2 and select a property type first.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 bg-white px-5 py-3 rounded-lg border border-gray-200 shadow-sm">
        <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-orange-500 rounded-full transition-all duration-300"
            style={{ width: `${Math.min(progressPct, 100)}%` }}
          />
        </div>
        <span className="text-xs font-medium text-gray-500 whitespace-nowrap">
          {filledFields} / {totalFields} Parameters Completed
        </span>
      </div>

      {sections.map((section) => {
        const Component = SECTION_COMPONENTS[section.id];
        if (!Component) return null;
        return (
          <Component
            key={section.id}
            values={values}
            onChange={onChange}
            errors={errors}
          />
        );
      })}
    </div>
  );
}
