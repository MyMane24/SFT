import React from "react";
import {
  Home, Key, FileText, Building2, Map, Briefcase, Users,
  Ban, Bike, Car, CarFront, Leaf, UtensilsCrossed, Dog, Cat, PawPrint,
  GraduationCap, Lock, SlidersHorizontal, Handshake,
  Clock, CalendarDays, CheckCircle, XCircle, Activity, Trophy, PauseCircle,
  Flame, Sun, Snowflake, Zap, Calendar, CalendarRange, CalendarClock,
  ArrowUp, ArrowDown, ArrowLeft, ArrowRight,
  ArrowUpRight, ArrowDownRight, ArrowUpLeft, ArrowDownLeft,
  Compass, Phone, MessageCircle, Globe, Heart, HeartOff,
  Shield, ArrowUpDown, Store, Tag, Layers, Search,
  Minimize, HelpCircle, User, LayoutGrid, Camera, MessageSquare, ChevronDown,
} from "lucide-react";
import { Input } from "../ui/Input";
import { ChipSelector } from "../form/ChipSelector";
import { SelectableCardGroup } from "../form/SelectableCardGroup";
import { YesNoToggle } from "../form/YesNoToggle";
import { MobileNumberInput } from "../form/MobileNumberInput";
import { AutocompleteInput } from "../form/AutocompleteInput";
import { FormLabel } from "../form/FormLabel";
import { LargeOptionCardGroup } from "../form/LargeOptionCardGroup";
import { LocalityAutocomplete } from "../form/LocalityAutocomplete";
import { OccupantsStepper } from "../form/OccupantsStepper";
import { CrsFieldConfig, FieldOption } from "../../config/crsQualificationSchema";
import { NOT_DISCLOSED } from "../../utils/completionEngine";

const REQUIREMENT_TYPE_META: Record<string, { icon: React.ReactNode; description: string }> = {
  buy: { icon: <Home size={24} />, description: "Purchase Property" },
  rent: { icon: <Key size={24} />, description: "Looking to Rent" },
  lease: { icon: <FileText size={24} />, description: "Looking for Lease" },
};

const FIELD_OPTION_ICONS: Record<string, Record<string, React.ReactNode>> = {
  propertyType: {
    apartment: <Building2 size={16} />,
    house: <Home size={16} />,
    villa: <Home size={16} />,
    plot: <Map size={16} />,
    commercial: <Briefcase size={16} />,
    pg: <Building2 size={16} />,
  },
  parkingRequired: {
    none: <Ban size={16} />,
    "2wheeler": <Bike size={16} />,
    "4wheeler": <Car size={16} />,
    both: <CarFront size={16} />,
  },
  foodPreference: {
    pure_veg: <Leaf size={16} />,
    non_veg: <UtensilsCrossed size={16} />,
  },
  pets: {
    none: <Ban size={16} />,
    dog: <Dog size={16} />,
    cat: <Cat size={16} />,
    other: <PawPrint size={16} />,
  },
  occupationType: {
    student: <GraduationCap size={16} />,
    working_professional: <Briefcase size={16} />,
    business: <Building2 size={16} />,
    family: <Users size={16} />,
  },
  budgetFlexibility: {
    fixed: <Lock size={16} />,
    slightly_flexible: <SlidersHorizontal size={16} />,
    open_to_negotiation: <Handshake size={16} />,
  },
  visitStatus: {
    pending: <Clock size={16} />,
    scheduled: <CalendarDays size={16} />,
    completed: <CheckCircle size={16} />,
    cancelled: <XCircle size={16} />,
  },
  dealStatus: {
    active: <Activity size={16} />,
    closed_won: <Trophy size={16} />,
    closed_lost: <XCircle size={16} />,
    on_hold: <PauseCircle size={16} />,
  },
  leadCategory: {
    hot: <Flame size={16} />,
    warm: <Sun size={16} />,
    cold: <Snowflake size={16} />,
  },
  expectedMoveInDate: {
    immediate: <Zap size={16} />,
    within_1month: <Calendar size={16} />,
    "1_3months": <CalendarRange size={16} />,
    "3plus_months": <CalendarClock size={16} />,
  },
  facingPreference: {
    north: <ArrowUp size={16} />,
    south: <ArrowDown size={16} />,
    east: <ArrowRight size={16} />,
    west: <ArrowLeft size={16} />,
    north_east: <ArrowUpRight size={16} />,
    north_west: <ArrowUpLeft size={16} />,
    south_east: <ArrowDownRight size={16} />,
    south_west: <ArrowDownLeft size={16} />,
    any: <Compass size={16} />,
  },
  furnishingPreference: {
    unfurnished: <Minimize size={16} />,
    semi_furnished: <SlidersHorizontal size={16} />,
    fully_furnished: <LayoutGrid size={16} />,
    any: <Search size={16} />,
  },
  liftRequired: {
    yes: <ArrowUpDown size={16} />,
    no: <Ban size={16} />,
    preferred: <HelpCircle size={16} />,
  },
  gatedCommunityPreference: {
    yes: <Shield size={16} />,
    no: <Ban size={16} />,
    no_preference: <HelpCircle size={16} />,
  },
  incomeSource: {
    salaried: <Briefcase size={16} />,
    business_owner: <Store size={16} />,
    self_employed: <User size={16} />,
    other: <Tag size={16} />,
  },
  maritalStatus: {
    single: <User size={16} />,
    married: <Heart size={16} />,
    family: <Users size={16} />,
  },
  floorPreference: {
    ground: <ChevronDown size={16} />,
    low: <ArrowDown size={16} />,
    mid: <Minimize size={16} />,
    high: <ArrowUp size={16} />,
    any: <Search size={16} />,
  },
  enquiryChannel: {
    call: <Phone size={16} />,
    whatsapp: <MessageCircle size={16} />,
    instagram: <Camera size={16} />,
    facebook: <MessageSquare size={16} />,
    website: <Globe size={16} />,
  },
  smokerInHousehold: {
    yes: <Flame size={16} />,
    no: <Ban size={16} />,
  },
  payslipAvailable: {
    yes: <CheckCircle size={16} />,
    no: <XCircle size={16} />,
  },
  bankStatementAvailable: {
    yes: <CheckCircle size={16} />,
    no: <XCircle size={16} />,
  },
};

const CIBIL_OPTIONS: FieldOption[] = [
  { value: "below_650", label: "Below 650" },
  { value: "650_700", label: "650–700" },
  { value: "700_750", label: "700–750" },
  { value: "750_800", label: "750–800" },
  { value: "800_plus", label: "800+" },
];

const INCOME_OPTIONS: FieldOption[] = [
  { value: "below_25k", label: "Below ₹25K" },
  { value: "25k_50k", label: "₹25K–50K" },
  { value: "50k_75k", label: "₹50K–75K" },
  { value: "75k_1l", label: "₹75K–1L" },
  { value: "1l_2l", label: "₹1L–2L" },
  { value: "2l_plus", label: "₹2L+" },
];

const BUDGET_SALE_OPTIONS = [
  { label: "₹25L", value: "2500000" },
  { label: "₹50L", value: "5000000" },
  { label: "₹75L", value: "7500000" },
  { label: "₹1Cr", value: "10000000" },
  { label: "₹2Cr+", value: "20000000" },
];

const MONTHLY_RENT_OPTIONS = [
  { label: "₹5K", value: "5000" },
  { label: "₹10K", value: "10000" },
  { label: "₹15K", value: "15000" },
  { label: "₹20K", value: "20000" },
  { label: "₹30K", value: "30000" },
  { label: "₹40K", value: "40000" },
  { label: "₹50K+", value: "50000" },
];

const DEPOSIT_OPTIONS = [
  { label: "₹25K", value: "25000" },
  { label: "₹50K", value: "50000" },
  { label: "₹1L", value: "100000" },
  { label: "₹2L", value: "200000" },
  { label: "₹5L", value: "500000" },
];

const FACING_OPTIONS: FieldOption[] = [
  { value: "north", label: "North" },
  { value: "north_east", label: "North-East" },
  { value: "east", label: "East" },
  { value: "south_east", label: "South-East" },
  { value: "south", label: "South" },
  { value: "south_west", label: "South-West" },
  { value: "west", label: "West" },
  { value: "north_west", label: "North-West" },
  { value: "any", label: "Any" },
];

type FieldTreatment = "input" | "mobile" | "autocomplete" | "chips" | "cards" | "yesno" | "textarea";

interface TreatmentResult {
  treatment: FieldTreatment;
  inputType?: string;
}

function getFieldTreatment(field: CrsFieldConfig, optionsOverride?: FieldOption[]): TreatmentResult {
  if (field.type === "textarea") return { treatment: "textarea" };
  if (field.type === "yesno") return { treatment: "yesno" };
  if (field.type === "chips") return { treatment: "chips" };
  if (field.type === "date") return { treatment: "input", inputType: "date" };
  if (field.type === "number") return { treatment: "input", inputType: "number" };

  if (field.type === "text") {
    if (field.key === "contactNumber" || field.key === "whatsappNumber") return { treatment: "mobile" };
    if (field.key === "currentResidenceArea" || field.key === "preferredLocalities" || field.key === "workLocation") return { treatment: "autocomplete" };
    if (field.key === "emailAddress") return { treatment: "input", inputType: "email" };
    return { treatment: "input", inputType: "text" };
  }

  if (field.type === "select") {
    const opts = optionsOverride ?? field.options;
    const count = opts?.length ?? 0;
    if (count === 6) return { treatment: "cards" };
    if (count <= 5) return { treatment: "chips" };
    return { treatment: "chips" };
  }

  return { treatment: "input", inputType: "text" };
}

function injectIcons(fieldKey: string, opts: FieldOption[]): FieldOption[] {
  const iconMap = FIELD_OPTION_ICONS[fieldKey];
  if (!iconMap) return opts;
  return opts.map((o) => ({
    ...o,
    icon: iconMap[o.value] as any,
  }));
}

function FieldBadges({ field }: { field: CrsFieldConfig }) {
  return (
    <div className="flex items-center gap-1.5 flex-shrink-0">
      {field.required && (
        <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[11px] font-semibold uppercase tracking-wider bg-orange-100 text-orange-700 leading-none">
          Required
        </span>
      )}
      {!field.required && field.priority === "low" && (
        <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[11px] font-medium text-gray-400 border border-gray-200 leading-none">
          Optional
        </span>
      )}
    </div>
  );
}

function FieldUnit({ unit }: { unit?: string }) {
  if (!unit) return null;
  return (
    <span className="text-xs text-gray-400 font-medium ml-auto flex-shrink-0">{unit}</span>
  );
}

function FieldLabel({ field }: { field: CrsFieldConfig }) {
  return (
    <div className="flex items-center gap-2 mb-2.5">
      <span className="text-[15px] font-medium text-gray-900 leading-none">{field.label}</span>
      <FieldBadges field={field} />
      <FieldUnit unit={field.unit} />
    </div>
  );
}

function UnitPrefixInput({ field, value, onChange, error, inputType }: { field: CrsFieldConfig; value: any; onChange: (v: any) => void; error?: string; inputType?: string }) {
  const hasCurrency = field.unit === "₹";
  return (
    <div className="relative">
      {hasCurrency && (
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[15px] text-gray-400 font-medium pointer-events-none z-10">
          ₹
        </span>
      )}
      <Input
        type={inputType ?? "text"}
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
        placeholder={field.placeholder}
        error={error}
        className={hasCurrency ? "pl-8" : ""}
      />
    </div>
  );
}

function NotDisclosedCheckbox({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center gap-2.5 mt-3 cursor-pointer select-none">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="w-5 h-5 rounded border-gray-300 text-orange-500 focus:ring-orange-400"
      />
      <span className="text-[15px] text-gray-500">Customer preferred not to share</span>
    </label>
  );
}

function buildOptions(field: CrsFieldConfig, optionsOverride?: FieldOption[]) {
  const base = optionsOverride ?? field.options ?? [];
  if (field.allowUndisclosed) {
    return [...base, { value: NOT_DISCLOSED, label: "Not Disclosed" }];
  }
  return base;
}

// ---------- Reusable Custom Chip Input ----------

const CUSTOM_KEY = "__custom__";

function CustomChipInput({
  options,
  value,
  onChange,
  prefix,
  placeholder,
}: {
  options: { label: string; value: string }[];
  value: any;
  onChange: (v: any) => void;
  prefix?: string;
  placeholder?: string;
}) {
  const optionValues = options.map((o) => o.value);
  const isQuickChip = value && optionValues.includes(value);
  const isCustomMode = value === CUSTOM_KEY || (value && !optionValues.includes(value) && value !== NOT_DISCLOSED);
  const isNd = value === NOT_DISCLOSED;
  const inputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (isCustomMode && inputRef.current) inputRef.current.focus();
  }, [isCustomMode]);

  return (
    <div className="flex flex-wrap gap-3">
      {options.map((opt) => (
        <button key={opt.value} type="button"
          className={`inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-[15px] font-medium border transition-all min-h-[44px] ${
            isQuickChip && value === opt.value
              ? "bg-orange-50 text-orange-700 border-orange-300 shadow-sm"
              : "bg-white text-gray-600 border-gray-200 hover:border-orange-300 hover:text-orange-600"
          }`}
          onClick={() => onChange(opt.value)}
        >
          {opt.label}
        </button>
      ))}
      {isCustomMode ? (
        <div className="relative inline-flex items-center">
          {prefix && (
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[15px] text-gray-400 font-medium pointer-events-none z-10">
              {prefix}
            </span>
          )}
          <input ref={inputRef}
            type="number"
            value={value === CUSTOM_KEY ? "" : value}
            onChange={(e) => onChange(e.target.value)}
            className={`w-[140px] px-4 py-2.5 text-base border border-orange-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 text-gray-900 min-h-[44px] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none ${
              prefix ? "pl-8" : ""
            }`}
            placeholder={placeholder ?? "Enter amount"}
          />
        </div>
      ) : (
        <button type="button"
          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-[15px] font-medium border transition-all min-h-[44px] bg-white text-gray-600 border-gray-200 hover:border-orange-300 hover:text-orange-600"
          onClick={() => onChange(CUSTOM_KEY)}
        >
          Custom
        </button>
      )}
      <button type="button"
        className={`inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-[15px] font-medium border transition-all min-h-[44px] ${
          isNd
            ? "bg-orange-50 text-orange-700 border-orange-300 shadow-sm"
            : "bg-white text-gray-600 border-gray-200 hover:border-orange-300 hover:text-orange-600"
        }`}
        onClick={() => onChange(isNd ? "" : NOT_DISCLOSED)}
      >
        Not Disclosed
      </button>
    </div>
  );
}

// ---------- Main Renderer ----------

interface CRSFieldRendererProps {
  field: CrsFieldConfig;
  value: any;
  onChange: (value: any) => void;
  error?: string;
  optionsOverride?: FieldOption[];
  lockedFields?: string[];
}

export function CRSFieldRenderer({ field, value, onChange, error, optionsOverride, lockedFields }: CRSFieldRendererProps) {
  // Occupants Stepper
  if (field.key === "numberOfOccupants") {
    return (
      <div id={`field-${field.key}`}>
        <OccupantsStepper value={value} onChange={onChange} error={error} />
      </div>
    );
  }

  // CIBIL Score — range chips
  if (field.key === "cibilScore") {
    const chipOptions = [...CIBIL_OPTIONS, { value: NOT_DISCLOSED, label: "Not Disclosed" }];
    return (
      <div id={`field-${field.key}`}>
        <FieldLabel field={field} />
        <ChipSelector
          options={chipOptions}
          value={value ? [value] : []}
          onChange={(vals) => onChange(vals.length > 0 ? vals[0] : null)}
          error={error}
        />
      </div>
    );
  }

  // Monthly Income — custom chip input
  if (field.key === "monthlyIncome") {
    return (
      <div id={`field-${field.key}`}>
        <FieldLabel field={field} />
        <CustomChipInput options={INCOME_OPTIONS} value={value} onChange={onChange} />
      </div>
    );
  }

  // Budget Sale — custom chip input
  if (field.key === "budgetSale") {
    return (
      <div id={`field-${field.key}`}>
        <FieldLabel field={field} />
        <CustomChipInput options={BUDGET_SALE_OPTIONS} value={value} onChange={onChange} prefix="₹" />
      </div>
    );
  }

  // Monthly Rent Budget — custom chip input
  if (field.key === "budgetMonthlyRent") {
    return (
      <div id={`field-${field.key}`}>
        <FieldLabel field={field} />
        <CustomChipInput options={MONTHLY_RENT_OPTIONS} value={value} onChange={onChange} prefix="₹" />
      </div>
    );
  }

  // Deposit Amount — custom chip input
  if (field.key === "depositAmount") {
    return (
      <div id={`field-${field.key}`}>
        <FieldLabel field={field} />
        <CustomChipInput options={DEPOSIT_OPTIONS} value={value} onChange={onChange} prefix="₹" />
      </div>
    );
  }

  // Date of Enquiry — quick date chips
  if (field.key === "dateOfEnquiry") {
    const todayStr = new Date().toISOString().slice(0, 10);
    const yesterdayMs = Date.now() - 86400000;
    const yesterdayStr = new Date(yesterdayMs).toISOString().slice(0, 10);
    const isToday = value === todayStr;
    const isYesterday = value === yesterdayStr;
    return (
      <div id={`field-${field.key}`}>
        <FieldLabel field={field} />
        <div className="flex flex-wrap gap-3 mb-3">
          <button type="button" onClick={() => onChange(todayStr)}
            className={`inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-[15px] font-medium border transition-all min-h-[44px] ${
              isToday
                ? "bg-orange-50 text-orange-700 border-orange-300 shadow-sm"
                : "bg-white text-gray-600 border-gray-200 hover:border-orange-300 hover:text-orange-600"
            }`}
          >
            <CalendarDays size={16} />
            Today
          </button>
          <button type="button" onClick={() => onChange(yesterdayStr)}
            className={`inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-[15px] font-medium border transition-all min-h-[44px] ${
              isYesterday
                ? "bg-orange-50 text-orange-700 border-orange-300 shadow-sm"
                : "bg-white text-gray-600 border-gray-200 hover:border-orange-300 hover:text-orange-600"
            }`}
          >
            <Calendar size={16} />
            Yesterday
          </button>
        </div>
        <UnitPrefixInput field={field} value={value ?? ""} onChange={onChange} error={error} inputType="date" />
      </div>
    );
  }

  // Facing Preference — all 8 directions + Any with compass icons
  if (field.key === "facingPreference") {
    return (
      <div id={`field-${field.key}`}>
        <FieldLabel field={field} />
        <ChipSelector
          options={injectIcons(field.key, FACING_OPTIONS)}
          value={value ? [value] : []}
          onChange={(vals) => onChange(vals.length > 0 ? vals[0] : null)}
          error={error}
        />
      </div>
    );
  }

  // Requirement Type — large card selector
  if (field.key === "requirementType") {
    const opts = optionsOverride ?? field.options ?? [];
    const isLocked = lockedFields?.includes("requirementType");
    const cardOptions = opts.map((o) => ({
      value: o.value,
      label: o.label,
      icon: REQUIREMENT_TYPE_META[o.value]?.icon,
      description: REQUIREMENT_TYPE_META[o.value]?.description,
    }));
    return (
      <div id={`field-${field.key}`}>
        <FieldLabel field={field} />
        <LargeOptionCardGroup
          options={cardOptions}
          value={value ?? null}
          onChange={(val) => onChange(val)}
          locked={isLocked}
          error={error}
          required={field.required}
        />
      </div>
    );
  }

  const { treatment, inputType } = getFieldTreatment(field, optionsOverride);
  const isNotDisclosed = value === NOT_DISCLOSED;

  const options = buildOptions(field, optionsOverride);

  const renderInput = () => (
    <div id={`field-${field.key}`}>
      <FieldLabel field={field} />
      <UnitPrefixInput field={field} value={isNotDisclosed ? "" : value} onChange={onChange} error={error} inputType={inputType} />
      {field.allowUndisclosed && (
        <NotDisclosedCheckbox
          checked={isNotDisclosed}
          onChange={(checked) => onChange(checked ? NOT_DISCLOSED : "")}
        />
      )}
    </div>
  );

  const renderChips = () => (
    <ChipSelector
      options={injectIcons(field.key, options)}
      value={value ? [value] : []}
      onChange={(vals) => onChange(vals.length > 0 ? vals[0] : null)}
      error={error}
    />
  );

  const renderCards = () => (
    <SelectableCardGroup
      options={injectIcons(field.key, options).map((o) => ({ value: o.value, label: o.label, icon: (o as any).icon }))}
      value={value ?? null}
      onChange={(val) => onChange(val)}
      error={error}
      required={field.required}
      layout="grid"
      size={field.key === "propertyType" ? "sm" : "md"}
    />
  );

  switch (treatment) {
    case "input":
      return renderInput();

    case "mobile":
      return (
        <div id={`field-${field.key}`}>
          <FieldLabel field={field} />
          <MobileNumberInput
            value={value ?? ""}
            onChange={(val) => onChange(val)}
            placeholder={field.placeholder ?? "98765 43210"}
            error={error}
          />
        </div>
      );

    case "autocomplete":
      return (
        <div id={`field-${field.key}`}>
          <FieldLabel field={field} />
          <LocalityAutocomplete
            value={value ?? ""}
            onChange={(val) => onChange(val)}
            placeholder={field.placeholder ?? "Type..."}
            error={error}
          />
        </div>
      );

    case "chips":
      return (
        <div id={`field-${field.key}`}>
          <FieldLabel field={field} />
          {renderChips()}
        </div>
      );

    case "cards":
      return (
        <div id={`field-${field.key}`}>
          <FieldLabel field={field} />
          <div className="mt-1">
            {renderCards()}
          </div>
        </div>
      );

    case "yesno":
      return (
        <div id={`field-${field.key}`}>
          <FieldLabel field={field} />
          <YesNoToggle
            value={value === true}
            onChange={(val) => onChange(val)}
          />
        </div>
      );

    case "textarea":
      return (
        <div id={`field-${field.key}`}>
          <FieldLabel field={field} />
          <textarea
            value={value ?? ""}
            onChange={(e) => onChange(e.target.value)}
            placeholder={field.placeholder}
            rows={4}
            className={`w-full px-5 py-3 text-base border rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent text-gray-900 placeholder-gray-400 resize-none min-h-[100px] ${
              error ? "border-red-500" : "border-gray-300"
            }`}
          />
          {error && <span className="text-sm text-red-600">{error}</span>}
        </div>
      );

    default:
      return (
        <div id={`field-${field.key}`}>
          <FieldLabel field={field} />
          <Input
            value={value ?? ""}
            onChange={(e) => onChange(e.target.value)}
            error={error}
          />
        </div>
      );
  }
}
