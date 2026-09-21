import React, { useState } from "react";
import {
  Home, Key, FileText, Building2, Map, Briefcase,
  Ban, Bike, Car, CarFront, Leaf, UtensilsCrossed, Dog, Cat, PawPrint,
  GraduationCap, Lock, SlidersHorizontal, Handshake,
  Clock, CalendarDays, CheckCircle, XCircle, Activity, Trophy, PauseCircle,
  CalendarCheck,
  Flame, Sun, Snowflake, Zap, Calendar, CalendarRange, CalendarClock,
  ArrowUp, ArrowDown, ArrowLeft, ArrowRight,
  ArrowUpRight, ArrowDownRight, ArrowUpLeft, ArrowDownLeft,
   Compass, Phone, MessageCircle, Globe, Heart, HeartOff, Footprints,
  Shield, ArrowUpDown, Store, Tag, Layers, Search,
  Minimize, HelpCircle, User, LayoutGrid, Camera, MessageSquare, ChevronDown,
} from "lucide-react";
import { Input } from "../ui/Input";
import { ChipSelector } from "../form/ChipSelector";
import { SelectableCardGroup } from "../form/SelectableCardGroup";
import { YesNoToggle } from "../form/YesNoToggle";
import { MobileNumberInput } from "../form/MobileNumberInput";
import { LocalityAutocomplete } from "../form/LocalityAutocomplete";
import { MiniCalendar } from "./MiniCalendar";
import { CrsFieldConfig, FieldOption } from "../../config/crsQualificationSchema";
import { NOT_DISCLOSED } from "../../utils/completionEngine";

const FIELD_OPTION_ICONS: Record<string, Record<string, React.ReactNode>> = {
  enquiryChannel: { call: <Phone size={14} />, whatsapp: <MessageCircle size={14} />, instagram: <Camera size={14} />, facebook: <MessageSquare size={14} />, website: <Globe size={14} />, walkin: <Footprints size={14} />, past_walkin: <Footprints size={14} /> },
  leadCategory: { hot: <Flame size={14} />, warm: <Sun size={14} />, cold: <Snowflake size={14} /> },
  facingPreference: { north: <ArrowUp size={14} />, south: <ArrowDown size={14} />, east: <ArrowRight size={14} />, west: <ArrowLeft size={14} />, any: <Compass size={14} /> },
  expectedMoveInDate: { immediate: <Zap size={14} />, within_1month: <Calendar size={14} />, "1_3months": <CalendarRange size={14} />, "3plus_months": <CalendarClock size={14} /> },
  occupationType: { working_professional: <Briefcase size={14} />, business: <Building2 size={14} /> },
  visitStatus: { scheduled: <CalendarDays size={14} />, visit: <CalendarCheck size={14} />, visited: <CheckCircle size={14} />, not_required: <Ban size={14} /> },
  dealStatus: { active: <Activity size={14} />, closed_won: <Trophy size={14} />, closed_lost: <XCircle size={14} />, on_hold: <PauseCircle size={14} /> },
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

const PARKING_OPTIONS = [
  { label: "None", value: "none" },
  { label: "1 Slot", value: "1slot" },
  { label: "2 Slot", value: "2slot" },
  { label: "3 Slot", value: "3slot" },
];

const FACING_OPTIONS: FieldOption[] = [
  { value: "north", label: "North" },
  { value: "east", label: "East" },
  { value: "south", label: "South" },
  { value: "west", label: "West" },
  { value: "any", label: "Any" },
];

type FieldTreatment = "input" | "mobile" | "autocomplete" | "chips" | "dropdown" | "cards" | "yesno" | "textarea";

function getFieldTreatment(field: CrsFieldConfig, optionsOverride?: FieldOption[]): { treatment: FieldTreatment; inputType?: string } {
  if (field.type === "textarea") return { treatment: "textarea" };
  if (field.type === "yesno") return { treatment: "yesno" };
  if (field.type === "chips") return { treatment: "chips" };
  if (field.type === "date") return { treatment: "input", inputType: "date" };
  if (field.type === "number") return { treatment: "input", inputType: "number" };

  if (field.type === "text") {
    if (field.key === "contactNumber" || field.key === "whatsappNumber") return { treatment: "mobile" };
    if (field.key === "currentResidenceArea" || field.key === "workLocation") return { treatment: "autocomplete" };
    if (field.key === "emailAddress") return { treatment: "input", inputType: "email" };
    return { treatment: "input", inputType: "text" };
  }

  if (field.type === "select") {
    if (field.key === "enquiryChannel" || field.key === "floorPreference") return { treatment: "chips" };
    const opts = optionsOverride ?? field.options ?? [];
    const count = opts.length;
    if (count <= 3) return { treatment: "chips" };
    if (count <= 6) return { treatment: "chips" };
    return { treatment: "dropdown" };
  }

  return { treatment: "input", inputType: "text" };
}

function injectIcons(fieldKey: string, opts: FieldOption[]): FieldOption[] {
  const iconMap = FIELD_OPTION_ICONS[fieldKey];
  if (!iconMap) return opts;
  return opts.map((o) => ({ ...o, icon: iconMap[o.value] as any }));
}

function FieldLabel({ field }: { field: CrsFieldConfig }) {
  return (
    <div className="flex items-center gap-1.5 mb-1.5">
      <span className="text-[13px] font-medium text-gray-900 leading-none">{field.label}</span>
      {field.required && (
        <span className="text-orange-500 font-bold leading-none">*</span>
      )}
      {field.unit && <span className="text-[11px] text-gray-400 font-medium ml-auto flex-shrink-0">{field.unit}</span>}
    </div>
  );
}

function UnitPrefixInput({ field, value, onChange, error, inputType }: { field: CrsFieldConfig; value: any; onChange: (v: any) => void; error?: string; inputType?: string }) {
  const hasCurrency = field.unit === "₹";
  return (
    <div className="relative">
      {hasCurrency && (
        <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-sm text-gray-400 font-medium pointer-events-none z-10">₹</span>
      )}
      <Input
        type={inputType ?? "text"}
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
        placeholder={field.placeholder}
        error={error}
        className={hasCurrency ? "pl-7 text-sm py-2" : "text-sm py-2"}
      />
    </div>
  );
}

function buildOptions(field: CrsFieldConfig, optionsOverride?: FieldOption[]) {
  const base = optionsOverride ?? field.options ?? [];
  if (field.allowUndisclosed) return [...base, { value: NOT_DISCLOSED, label: "Not Disclosed" }];
  return base;
}

// ─── Compact Custom Chip Input ────────────────────────────────────
const CUSTOM_KEY = "__custom__";

function CustomChipInput({ options, value, onChange, prefix, placeholder }: {
  options: { label: string; value: string }[]; value: any; onChange: (v: any) => void; prefix?: string; placeholder?: string;
}) {
  const optionValues = options.map((o) => o.value);
  const isQuickChip = value && optionValues.includes(value);
  const isCustomMode = value === CUSTOM_KEY || (value && !optionValues.includes(value) && value !== NOT_DISCLOSED);
  const isNd = value === NOT_DISCLOSED;
  const inputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => { if (isCustomMode && inputRef.current) inputRef.current.focus(); }, [isCustomMode]);

  const chipClass = (active: boolean) =>
    `inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-[13px] font-medium border transition-all ${
      active ? "bg-orange-50 text-orange-700 border-orange-300 shadow-sm" : "bg-white text-gray-600 border-gray-200 hover:border-orange-300 hover:text-orange-600"
    }`;

  return (
    <div className="flex flex-wrap gap-2">
      {options.map((opt) => (
        <button key={opt.value} type="button" className={chipClass(isQuickChip && value === opt.value)} onClick={() => onChange(opt.value)}>{opt.label}</button>
      ))}
      {isCustomMode ? (
        <div className="relative inline-flex items-center">
          {prefix && <span className="absolute left-2 top-1/2 -translate-y-1/2 text-sm text-gray-400 font-medium pointer-events-none z-10">{prefix}</span>}
          <input ref={inputRef} type="number" value={value === CUSTOM_KEY ? "" : value}
            onChange={(e) => onChange(e.target.value)}
            className={`w-[120px] px-3 py-1.5 text-sm border border-orange-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400 text-gray-900 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none ${prefix ? "pl-6" : ""}`}
            placeholder={placeholder ?? "Enter"}
          />
        </div>
      ) : (
        <button type="button" className={chipClass(false)} onClick={() => onChange(CUSTOM_KEY)}>Custom</button>
      )}
      <button type="button" className={chipClass(isNd)} onClick={() => onChange(isNd ? "" : NOT_DISCLOSED)}>Not Disclosed</button>
    </div>
  );
}

// ─── Compact Dropdown Select ──────────────────────────────────────
function DropdownSelect({ options, value, onChange, placeholder }: { options: FieldOption[]; value: any; onChange: (v: any) => void; placeholder?: string }) {
  return (
    <div className="relative">
      <select
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value || null)}
        className="w-full appearance-none px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-400 pr-8 cursor-pointer"
      >
        <option value="">{placeholder ?? "Select..."}</option>
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>{opt.label}</option>
        ))}
      </select>
      <ChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
    </div>
  );
}

// ─── Main Renderer ────────────────────────────────────────────────
interface CRSFieldRendererProps {
  field: CrsFieldConfig;
  value: any;
  onChange: (value: any) => void;
  error?: string;
  optionsOverride?: FieldOption[];
  lockedFields?: string[];
  allValues?: Record<string, any>;
  onScheduleClick?: () => void;
  onReminderClick?: () => void;
  onReminderDateChange?: (date: string) => void;
  disabledOptions?: string[];
  onLookupResult?: (result: { type: "found" | "new" | null; lead?: any }) => void;
}

export function CRSFieldRenderer({ field, value, onChange, error, optionsOverride, lockedFields, allValues, onScheduleClick, onReminderClick, onReminderDateChange, disabledOptions, onLookupResult }: CRSFieldRendererProps) {
  // bhkConfiguration — commercial shows sqft/sqmt input
  if (field.key === "bhkConfiguration") {
    const opts = optionsOverride ?? field.options ?? [];
    if (opts.length === 0) {
      return (
        <div id={`field-${field.key}`}>
          <FieldLabel field={{ ...field, label: "Required Area" }} />
          <div className="flex gap-2">
            <input type="number" value={typeof value === "object" ? value?.area ?? "" : value ?? ""}
              onChange={(e) => { const unit = typeof value === "object" ? value?.unit ?? "sqft" : "sqft"; onChange({ area: e.target.value, unit }); }}
              onWheel={(e) => e.currentTarget.blur()}
              placeholder="Area"
              className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400 text-gray-900 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
            />
            <select value={typeof value === "object" ? value?.unit ?? "sqft" : "sqft"}
              onChange={(e) => { const area = typeof value === "object" ? value?.area ?? "" : value ?? ""; onChange({ area, unit: e.target.value }); }}
              className="px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400 text-gray-900 bg-white"
            >
              <option value="sqft">sqft</option>
              <option value="sqmt">sqmt</option>
            </select>
          </div>
        </div>
      );
    }
  }

  // CIBIL Score — range chips
  if (field.key === "cibilScore") {
    const chipOptions = [...CIBIL_OPTIONS, { value: NOT_DISCLOSED, label: "Not Disclosed" }];
    return (
      <div id={`field-${field.key}`}>
        <FieldLabel field={field} />
        <ChipSelector options={chipOptions} value={value ? [value] : []} onChange={(vals) => onChange(vals.length > 0 ? vals[0] : null)} error={error} />
      </div>
    );
  }

  // Monthly Income
  if (field.key === "monthlyIncome") {
    return (
      <div id={`field-${field.key}`}>
        <FieldLabel field={field} />
        <CustomChipInput options={INCOME_OPTIONS} value={value} onChange={onChange} />
      </div>
    );
  }

  // Budget Sale
  if (field.key === "budgetSale") {
    return (
      <div id={`field-${field.key}`}>
        <FieldLabel field={field} />
        <CustomChipInput options={BUDGET_SALE_OPTIONS} value={value} onChange={onChange} prefix="₹" />
      </div>
    );
  }

  // Monthly Rent
  if (field.key === "budgetMonthlyRent") {
    return (
      <div id={`field-${field.key}`}>
        <FieldLabel field={field} />
        <CustomChipInput options={MONTHLY_RENT_OPTIONS} value={value} onChange={onChange} prefix="₹" />
      </div>
    );
  }

  // Deposit
  if (field.key === "depositAmount") {
    return (
      <div id={`field-${field.key}`}>
        <FieldLabel field={field} />
        <CustomChipInput options={DEPOSIT_OPTIONS} value={value} onChange={onChange} prefix="₹" />
      </div>
    );
  }

  // Occupation Type — compact chips with "Other" input box
  if (field.key === "occupationType") {
    const baseOptions: FieldOption[] = [
      { value: "working_professional", label: "Working Professional" },
      { value: "business", label: "Business" },
      { value: "doctor", label: "Doctor" },
      { value: "engineer", label: "Engineer" },
      { value: "lawyer", label: "Lawyer" },
      { value: "govt_employee", label: "Govt Employee" },
      { value: "it_sector", label: "IT Sector" },
      { value: "other", label: "Other" },
    ];
    const isNd = value === NOT_DISCLOSED;
    const isOther = !isNd && (value === "other" || (value && !baseOptions.some((o) => o.value === value)));
    const chipClass = (active: boolean) =>
      `inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-[13px] font-medium border transition-all ${
        active ? "bg-orange-50 text-orange-700 border-orange-300 shadow-sm" : "bg-white text-gray-600 border-gray-200 hover:border-orange-300 hover:text-orange-600"
      }`;
    return (
      <div id={`field-${field.key}`}>
        <FieldLabel field={field} />
        <div className="flex flex-wrap gap-2">
          {baseOptions.map((opt) => (
            <button key={opt.value} type="button"
              className={chipClass(opt.value === "other" ? isOther : value === opt.value)}
              onClick={() => onChange(opt.value)}>
              {opt.label}
            </button>
          ))}
          <button type="button" className={chipClass(isNd)} onClick={() => onChange(isNd ? "" : NOT_DISCLOSED)}>Not Disclosed</button>
        </div>
        {isOther && (
          <input
            type="text"
            value={value === "other" ? "" : value}
            onChange={(e) => onChange(e.target.value)}
            autoFocus
            placeholder="Enter occupation"
            className="mt-2 w-full px-3 py-2 text-sm border border-orange-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400 text-gray-900 placeholder-gray-400"
          />
        )}
        {error && <span className="text-xs text-red-600">{error}</span>}
      </div>
    );
  }

  // Parking — compact chips (residential options narrow based on BHK)
  if (field.key === "parkingRequired") {
    if (optionsOverride && optionsOverride.length > 0) {
      return (
        <div id={`field-${field.key}`}>
          <FieldLabel field={field} />
          <ChipSelector options={optionsOverride} value={value ? [value] : []} onChange={(vals) => onChange(vals.length > 0 ? vals[0] : null)} error={error} />
        </div>
      );
    }
    return (
      <div id={`field-${field.key}`}>
        <FieldLabel field={field} />
        <CustomChipInput options={PARKING_OPTIONS} value={value} onChange={onChange} />
      </div>
    );
  }

  // Date of Enquiry — quick date chips
  if (field.key === "dateOfEnquiry") {
    const todayStr = new Date().toISOString().slice(0, 10);
    const yesterdayStr = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    const isToday = value === todayStr;
    const isYesterday = value === yesterdayStr;
    return (
      <div id={`field-${field.key}`}>
        <FieldLabel field={field} />
        <div className="flex flex-wrap gap-2 mb-2">
          <button type="button" onClick={() => onChange(todayStr)}
            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-[13px] font-medium border transition-all ${isToday ? "bg-orange-50 text-orange-700 border-orange-300 shadow-sm" : "bg-white text-gray-600 border-gray-200 hover:border-orange-300 hover:text-orange-600"}`}>
            <CalendarDays size={13} /> Today
          </button>
          <button type="button" onClick={() => onChange(yesterdayStr)}
            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-[13px] font-medium border transition-all ${isYesterday ? "bg-orange-50 text-orange-700 border-orange-300 shadow-sm" : "bg-white text-gray-600 border-gray-200 hover:border-orange-300 hover:text-orange-600"}`}>
            <Calendar size={13} /> Yesterday
          </button>
        </div>
        <UnitPrefixInput field={field} value={value ?? ""} onChange={onChange} error={error} inputType="date" />
      </div>
    );
  }

  // Facing — compact chips
  if (field.key === "facingPreference") {
    return (
      <div id={`field-${field.key}`}>
        <FieldLabel field={field} />
        <ChipSelector options={injectIcons(field.key, FACING_OPTIONS)} value={value ? [value] : []} onChange={(vals) => onChange(vals.length > 0 ? vals[0] : null)} error={error} disabledValues={disabledOptions} />
      </div>
    );
  }

  // Visit Status — Schedule (reminder calendar), Site Visit, Not Required
  if (field.key === "visitStatus") {
    const [showCalendar, setShowCalendar] = useState(false);
    return (
      <div id={`field-${field.key}`} className="relative">
        <FieldLabel field={field} />
        <div className="flex flex-wrap gap-2">
          <div className="relative">
            <button type="button" onClick={() => setShowCalendar(!showCalendar)}
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-[13px] font-medium border transition-all ${
                value === "scheduled" ? "bg-orange-50 text-orange-700 border-orange-300 shadow-sm" : "bg-white text-gray-600 border-gray-200 hover:border-orange-300 hover:text-orange-600"
              }`}>
              <CalendarDays size={13} /> Schedule
            </button>
            {showCalendar && (
              <MiniCalendar
                selectedDate={allValues?.followUpDate ?? null}
                onSelect={(date) => { onChange("scheduled"); onReminderDateChange?.(date); setShowCalendar(false); }}
                onClose={() => setShowCalendar(false)}
              />
            )}
          </div>
          <button type="button" onClick={() => { onChange("visit"); onScheduleClick?.(); }}
            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-[13px] font-medium border transition-all ${
              value === "visit" ? "bg-blue-50 text-blue-700 border-blue-300 shadow-sm" : "bg-white text-gray-600 border-gray-200 hover:border-blue-300 hover:text-blue-600"
            }`}>
            <CalendarCheck size={13} /> Site Visit
          </button>
          <button type="button" onClick={() => onChange("visited")}
            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-[13px] font-medium border transition-all ${
              value === "visited" ? "bg-emerald-50 text-emerald-700 border-emerald-300 shadow-sm" : "bg-white text-gray-600 border-gray-200 hover:border-emerald-300 hover:text-emerald-600"
            }`}>
            <CheckCircle size={13} /> Visited
          </button>
          <button type="button" onClick={() => onChange("not_required")}
            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-[13px] font-medium border transition-all ${
              value === "not_required" ? "bg-gray-100 text-gray-700 border-gray-300 shadow-sm" : "bg-white text-gray-600 border-gray-200 hover:border-gray-400 hover:text-gray-700"
            }`}>
            <Ban size={13} /> Not Required
          </button>
        </div>
        {value === "scheduled" && allValues?.followUpDate && (
          <p className="mt-1.5 text-[12px] text-orange-600 font-medium">Reminder set for {new Date(allValues.followUpDate + "T00:00:00").toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" })}</p>
        )}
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
        <label className="flex items-center gap-2 mt-2 cursor-pointer select-none">
          <input type="checkbox" checked={isNotDisclosed} onChange={(e) => onChange(e.target.checked ? NOT_DISCLOSED : "")}
            className="w-4 h-4 rounded border-gray-300 text-orange-500 focus:ring-blue-400" />
          <span className="text-xs text-gray-500">Not shared</span>
        </label>
      )}
    </div>
  );

  const renderChips = () => (
    <ChipSelector options={injectIcons(field.key, options)} value={value ? [value] : []} onChange={(vals) => onChange(vals.length > 0 ? vals[0] : null)} error={error} disabledValues={disabledOptions} />
  );

  switch (treatment) {
    case "input":
      return renderInput();
    case "mobile":
      return (
        <div id={`field-${field.key}`}>
          <FieldLabel field={field} />
          <MobileNumberInput value={value ?? ""} onChange={(val) => onChange(val)} label="" placeholder={field.placeholder ?? "98765 43210"} error={error} onLookupResult={onLookupResult} />
          {field.key === "whatsappNumber" && (
            <label className="flex items-center gap-2 mt-2 cursor-pointer select-none">
              <input type="checkbox" checked={value === allValues?.contactNumber}
                onChange={(e) => {
                  onChange(e.target.checked ? (allValues?.contactNumber ?? "") : "");
                }}
                className="w-4 h-4 rounded border-gray-300 text-orange-500 focus:ring-blue-400" />
              <span className="text-xs text-gray-500">Same as contact number</span>
            </label>
          )}
        </div>
      );
    case "autocomplete":
      return (
        <div id={`field-${field.key}`}>
          <FieldLabel field={field} />
          <LocalityAutocomplete value={value ?? ""} onChange={(val) => onChange(val)} placeholder={field.placeholder ?? "Type..."} error={error} />
        </div>
      );
    case "chips":
      return (
        <div id={`field-${field.key}`}>
          <FieldLabel field={field} />
          {renderChips()}
        </div>
      );
    case "dropdown":
      return (
        <div id={`field-${field.key}`}>
          <FieldLabel field={field} />
          <DropdownSelect options={injectIcons(field.key, options)} value={value} onChange={onChange} />
        </div>
      );
    case "yesno":
      return (
        <div id={`field-${field.key}`}>
          <FieldLabel field={field} />
          <YesNoToggle value={value === true} onChange={(val) => onChange(val)} />
        </div>
      );
    case "textarea":
      return (
        <div id={`field-${field.key}`}>
          <FieldLabel field={field} />
          <textarea value={value ?? ""} onChange={(e) => onChange(e.target.value)} placeholder={field.placeholder} rows={3}
            className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400 text-gray-900 placeholder-gray-400 resize-none ${error ? "border-red-500" : "border-gray-300"}`} />
          {error && <span className="text-xs text-red-600">{error}</span>}
        </div>
      );
    default:
      return (
        <div id={`field-${field.key}`}>
          <FieldLabel field={field} />
          <Input value={value ?? ""} onChange={(e) => onChange(e.target.value)} error={error} className="text-sm py-2" />
        </div>
      );
  }
}
