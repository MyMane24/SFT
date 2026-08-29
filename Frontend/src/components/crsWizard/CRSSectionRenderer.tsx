import React from "react";
import { SectionCard } from "../form/SectionCard";
import { CRSFieldRenderer } from "./CRSFieldRenderer";
import { CrsSectionSchema, FieldOption, getParkingOptions } from "../../config/crsQualificationSchema";
import { User, Building2, Users, CalendarCheck } from "lucide-react";

const SECTION_ICONS: Record<string, React.ReactNode> = {
  personalContact: <User size={16} />,
  propertyRequirement: <Building2 size={16} />,
  lifestyleOccupancy: <Users size={16} />,
  timelineStatus: <CalendarCheck size={16} />,
};

const RESIDENTIAL_OPTIONS: FieldOption[] = [
  { value: "2bhk", label: "2BHK" },
  { value: "3bhk", label: "3BHK" },
  { value: "4bhk", label: "4BHK" },
];

const COMMERCIAL_OPTIONS: FieldOption[] = [];

const RESIDENTIAL_FLOOR_OPTIONS: FieldOption[] = [
  { value: "ground", label: "Ground" },
  { value: "1st", label: "1st" },
  { value: "2nd", label: "2nd" },
  { value: "3rd", label: "3rd" },
  { value: "4th", label: "4th" },
  { value: "5th", label: "5th" },
  { value: "6th", label: "6th" },
  { value: "any", label: "Any" },
];

const COMMERCIAL_FLOOR_OPTIONS: FieldOption[] = [
  { value: "ground", label: "Ground" },
  { value: "1st", label: "1st" },
];

const FIELD_CONFIG: Record<string, { colSpan?: "half" | "full" }> = {
  firstName: { colSpan: "half" },
  lastName: { colSpan: "half" },
  contactNumber: { colSpan: "half" },
  whatsappNumber: { colSpan: "half" },
  emailAddress: { colSpan: "half" },
  currentResidenceArea: { colSpan: "half" },
  enquiryChannel: { colSpan: "full" },
  dateOfEnquiry: { colSpan: "half" },
  leadCategory: { colSpan: "full" },
  propertyCategory: { colSpan: "full" },
  bhkConfiguration: { colSpan: "half" },
  requiredTower: { colSpan: "half" },
  floorPreference: { colSpan: "half" },
  facingPreference: { colSpan: "half" },
  parkingRequired: { colSpan: "half" },
  occupationType: { colSpan: "half" },
  expectedMoveInDate: { colSpan: "full" },
  visitStatus: { colSpan: "half" },
  dealStatus: { colSpan: "half" },
  remarks: { colSpan: "full" },
};

interface CRSSectionRendererProps {
  section: CrsSectionSchema;
  values: Record<string, any>;
  onChange: (key: string, value: any) => void;
  errors?: Record<string, string>;
  fieldOptionsOverrides?: Record<string, FieldOption[]>;
  lockedFields?: string[];
  onScheduleClick?: () => void;
  onReminderDateChange?: (date: string) => void;
  availableInventoryOptions?: Record<string, string[]>;
  onLookupResult?: (result: { type: "found" | "new" | null; lead?: any }) => void;
}

export function CRSSectionRenderer({ section, values, onChange, errors, fieldOptionsOverrides, lockedFields, onScheduleClick, onReminderDateChange, availableInventoryOptions, onLookupResult }: CRSSectionRendererProps) {
  const visibleFields = section.fields.filter((f) => !f.visibleIf || f.visibleIf(values));

  const dynamicOverrides: Record<string, FieldOption[]> = { ...fieldOptionsOverrides };
  if (values.propertyCategory && !dynamicOverrides.bhkConfiguration) {
    dynamicOverrides.bhkConfiguration = values.propertyCategory === "commercial" ? COMMERCIAL_OPTIONS : RESIDENTIAL_OPTIONS;
  }
  if (values.propertyCategory && !dynamicOverrides.floorPreference) {
    dynamicOverrides.floorPreference = values.propertyCategory === "commercial" ? COMMERCIAL_FLOOR_OPTIONS : RESIDENTIAL_FLOOR_OPTIONS;
  }
  if (values.propertyCategory && values.propertyCategory !== "commercial" && !dynamicOverrides.parkingRequired) {
    dynamicOverrides.parkingRequired = getParkingOptions(values.propertyCategory, values.bhkConfiguration);
  }

  const visibleCountFields = visibleFields;
  const requiredCount = visibleCountFields.filter((f) => f.required).length;
  const filledCount = visibleCountFields.filter((f) => {
    const v = values[f.key];
    return v !== null && v !== undefined && v !== "";
  }).length;

  return (
    <SectionCard title={section.label} description={section.description} icon={SECTION_ICONS[section.id]}>
      <div className="flex items-center gap-1.5 text-[10px] text-gray-400 -mt-0.5 mb-0.5">
        <span>{visibleCountFields.length} fields</span>
        <span className="w-px h-2.5 bg-gray-200" />
        <span>{requiredCount} required</span>
        {filledCount > 0 && (
          <>
            <span className="w-px h-2.5 bg-gray-200" />
            <span className="text-orange-500 font-semibold">{filledCount} filled</span>
          </>
        )}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-5 gap-y-2.5">
        {visibleFields.map((field, idx) => {
          const cfg = FIELD_CONFIG[field.key];
          const isFull = cfg?.colSpan === "full";
          return (
            <div key={field.key} className={isFull ? "md:col-span-2" : ""}>
              <CRSFieldRenderer
                  field={field}
                  value={values[field.key]}
                  onChange={(val) => onChange(field.key, val)}
                  error={errors?.[field.key]}
                  optionsOverride={dynamicOverrides[field.key]}
                  lockedFields={lockedFields}
                  allValues={values}
                  onScheduleClick={onScheduleClick}
                  onReminderDateChange={onReminderDateChange}
                  disabledOptions={availableInventoryOptions?.[field.key]}
                  onLookupResult={onLookupResult}
                />
            </div>
          );
        })}
      </div>
    </SectionCard>
  );
}
