import React from "react";
import {
  Home, Building2, FileText, Star, Zap, Clock, Calendar,
  Search, Heart, DollarSign, Briefcase, Target,
  User, Users,
} from "lucide-react";
import { SectionCard } from "./SectionCard";
import { SelectableCardGroup, SelectableOption } from "./SelectableCardGroup";

export const PROPERTY_CONDITIONS: SelectableOption[] = [
  { value: "ready", label: "Ready to Move", icon: <Home size={20} /> },
  { value: "under_construction", label: "Under Construction", icon: <Building2 size={20} /> },
  { value: "resale", label: "Resale", icon: <FileText size={20} /> },
  { value: "new_launch", label: "New Launch", icon: <Star size={20} /> },
];

export const SELL_TIMELINE: SelectableOption[] = [
  { value: "immediate", label: "Immediate", icon: <Zap size={18} /> },
  { value: "1week", label: "Within 1 Week", icon: <Clock size={18} /> },
  { value: "1month", label: "Within 1 Month", icon: <Calendar size={18} /> },
  { value: "flexible", label: "Flexible", icon: <Search size={18} /> },
];

export const SELL_PURPOSES: SelectableOption[] = [
  { value: "investment", label: "Investment", icon: <DollarSign size={20} /> },
  { value: "self_use", label: "Self Use", icon: <Heart size={20} /> },
  { value: "business", label: "Business", icon: <Briefcase size={20} /> },
  { value: "other", label: "Other", icon: <Target size={20} /> },
];

export const OWNERSHIPS: SelectableOption[] = [
  { value: "individual", label: "Individual", icon: <User size={20} /> },
  { value: "joint", label: "Joint", icon: <Users size={20} /> },
  { value: "company", label: "Company", icon: <Building2 size={20} /> },
  { value: "builder", label: "Builder", icon: <Briefcase size={20} /> },
];

interface SellingSectionProps {
  propertyCondition: string | null;
  sellTimeline: string | null;
  sellPurpose: string | null;
  ownership: string | null;
  onChange: (key: string, value: any) => void;
}

export function SellingSection({
  propertyCondition,
  sellTimeline,
  sellPurpose,
  ownership,
  onChange,
}: SellingSectionProps) {
  return (
    <div className="space-y-6 animate-fadeIn">
      <SectionCard title="Property Condition" description="Current condition of the property">
        <SelectableCardGroup
          options={PROPERTY_CONDITIONS}
          value={propertyCondition}
          onChange={(v) => onChange("propertyCondition", v)}
          layout="grid"
          size="md"
        />
      </SectionCard>

      <SectionCard title="Sell Timeline" description="When can the property be made available for sale?">
        <SelectableCardGroup
          options={SELL_TIMELINE}
          value={sellTimeline}
          onChange={(v) => onChange("sellTimeline", v)}
          layout="row"
          size="sm"
        />
      </SectionCard>

      <SectionCard title="Sell Purpose" description="Why is the customer selling?">
        <SelectableCardGroup
          options={SELL_PURPOSES}
          value={sellPurpose}
          onChange={(v) => onChange("sellPurpose", v)}
          layout="grid"
          size="md"
        />
      </SectionCard>

      <SectionCard title="Ownership" description="Type of ownership">
        <SelectableCardGroup
          options={OWNERSHIPS}
          value={ownership}
          onChange={(v) => onChange("ownership", v)}
          layout="grid"
          size="md"
        />
      </SectionCard>
    </div>
  );
}
