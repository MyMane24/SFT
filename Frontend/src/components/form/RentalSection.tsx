import React from "react";
import {
  Home, User, Users, DollarSign, Heart, Target,
  Calendar, Clock, Sofa,
} from "lucide-react";
import { SectionCard } from "./SectionCard";
import { SelectableCardGroup, SelectableOption } from "./SelectableCardGroup";

export const RENTAL_PURPOSES: SelectableOption[] = [
  { value: "rental_income", label: "Rental Income", icon: <DollarSign size={20} /> },
  { value: "investment", label: "Investment", icon: <DollarSign size={20} /> },
  { value: "self_use", label: "Self Use", icon: <Heart size={20} /> },
  { value: "other", label: "Other", icon: <Target size={20} /> },
];

export const OCCUPANCIES: SelectableOption[] = [
  { value: "vacant", label: "Vacant", description: "No one currently living", icon: <Home size={20} /> },
  { value: "owner_occupied", label: "Owner Occupied", description: "Owner lives here", icon: <User size={20} /> },
  { value: "tenant_occupied", label: "Tenant Occupied", description: "Rented to tenants", icon: <Users size={20} /> },
];

export const LEASE_DURATIONS: SelectableOption[] = [
  { value: "6months", label: "6 Months", icon: <Calendar size={18} /> },
  { value: "1year", label: "1 Year", icon: <Calendar size={18} /> },
  { value: "2years", label: "2 Years", icon: <Calendar size={18} /> },
  { value: "flexible", label: "Flexible", icon: <Clock size={18} /> },
];

export const FURNISHING_OPTIONS: SelectableOption[] = [
  { value: "fully", label: "Fully Furnished", icon: <Sofa size={20} /> },
  { value: "semi", label: "Semi Furnished", icon: <Sofa size={20} /> },
  { value: "unfurnished", label: "Unfurnished", icon: <Home size={20} /> },
];

interface RentalSectionProps {
  rentalPurpose: string | null;
  occupancy: string | null;
  leaseDuration: string | null;
  furnishing: string | null;
  onChange: (key: string, value: any) => void;
}

export function RentalSection({
  rentalPurpose,
  occupancy,
  leaseDuration,
  furnishing,
  onChange,
}: RentalSectionProps) {
  return (
    <div className="space-y-6 animate-fadeIn">
      <SectionCard title="Rental Purpose" description="Why is the customer renting out?">
        <SelectableCardGroup
          options={RENTAL_PURPOSES}
          value={rentalPurpose}
          onChange={(v) => onChange("rentalPurpose", v)}
          layout="grid"
          size="md"
        />
      </SectionCard>

      <SectionCard title="Occupancy" description="Current occupancy status of the property">
        <SelectableCardGroup
          options={OCCUPANCIES}
          value={occupancy}
          onChange={(v) => onChange("occupancy", v)}
          layout="grid"
          size="md"
        />
      </SectionCard>

      <SectionCard title="Lease Duration" description="Preferred lease/rental term">
        <SelectableCardGroup
          options={LEASE_DURATIONS}
          value={leaseDuration}
          onChange={(v) => onChange("leaseDuration", v)}
          layout="row"
          size="sm"
        />
      </SectionCard>

      <SectionCard title="Furnishing" description="Furnishing status of the property">
        <SelectableCardGroup
          options={FURNISHING_OPTIONS}
          value={furnishing}
          onChange={(v) => onChange("furnishing", v)}
          layout="grid"
          size="md"
        />
      </SectionCard>
    </div>
  );
}
