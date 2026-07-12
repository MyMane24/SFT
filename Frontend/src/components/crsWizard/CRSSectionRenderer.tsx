import React from "react";
import { SectionCard } from "../form/SectionCard";
import { CRSFieldRenderer } from "./CRSFieldRenderer";
import { CrsSectionSchema, FieldOption } from "../../config/crsQualificationSchema";
import { User, Building2, IndianRupee, Users, CalendarCheck, HelpCircle } from "lucide-react";

const HOME_LOAN_OPTIONS = [
  { value: "yes", label: "Yes" },
  { value: "no", label: "No" },
  { value: "not_yet_decided", label: "Not yet decided" },
];

const SECTION_ICONS: Record<string, React.ReactNode> = {
  personalContact: <User size={20} />,
  propertyRequirement: <Building2 size={20} />,
  budgetFinancial: <IndianRupee size={20} />,
  lifestyleOccupancy: <Users size={20} />,
  timelineStatus: <CalendarCheck size={20} />,
};

const FIELD_CONFIG: Record<string, { colSpan?: "half" | "full" }> = {
  fullName: { colSpan: "half" },
  contactNumber: { colSpan: "half" },
  whatsappNumber: { colSpan: "half" },
  emailAddress: { colSpan: "half" },
  currentResidenceArea: { colSpan: "half" },
  enquiryChannel: { colSpan: "full" },
  dateOfEnquiry: { colSpan: "half" },
  leadCategory: { colSpan: "full" },
  requirementType: { colSpan: "full" },
  propertyType: { colSpan: "full" },
  bhkConfiguration: { colSpan: "half" },
  preferredLocalities: { colSpan: "half" },
  floorPreference: { colSpan: "half" },
  facingPreference: { colSpan: "half" },
  furnishingPreference: { colSpan: "half" },
  parkingRequired: { colSpan: "half" },
  liftRequired: { colSpan: "half" },
  gatedCommunityPreference: { colSpan: "half" },
  budgetSale: { colSpan: "half" },
  budgetMonthlyRent: { colSpan: "half" },
  depositAmount: { colSpan: "half" },
  budgetFlexibility: { colSpan: "full" },
  cibilScore: { colSpan: "half" },
  incomeSource: { colSpan: "half" },
  monthlyIncome: { colSpan: "half" },
  employerBusinessName: { colSpan: "half" },
  payslipAvailable: { colSpan: "half" },
  bankStatementAvailable: { colSpan: "half" },
  foodPreference: { colSpan: "half" },
  numberOfOccupants: { colSpan: "half" },
  pets: { colSpan: "half" },
  smokerInHousehold: { colSpan: "half" },
  maritalStatus: { colSpan: "half" },
  occupationType: { colSpan: "half" },
  workLocation: { colSpan: "half" },
  expectedMoveInDate: { colSpan: "full" },
  propertiesShown: { colSpan: "half" },
  visitStatus: { colSpan: "half" },
  postVisitFeedback: { colSpan: "half" },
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
}

export function CRSSectionRenderer({ section, values, onChange, errors, fieldOptionsOverrides, lockedFields }: CRSSectionRendererProps) {
  const visibleFields = section.fields.filter((f) => f.key !== "leadCategory" && (!f.visibleIf || f.visibleIf(values)));

  const isBudgetSection = section.id === "budgetFinancial";
  const showHomeLoanQuestion = isBudgetSection && values.requirementType === "buy";
  const homeLoanValue = values.homeLoanRequired;
  const showCibilScore = homeLoanValue === "yes" || homeLoanValue === undefined || homeLoanValue === null || homeLoanValue === "";

  const isTimelineSection = section.id === "timelineStatus";
  const showPostVisitFeedback = !isTimelineSection || values.visitStatus === "completed";

  const visibleCountFields = visibleFields.filter((f) => (f.key !== "cibilScore" || showCibilScore) && (f.key !== "postVisitFeedback" || showPostVisitFeedback));
  const requiredCount = visibleCountFields.filter((f) => f.required).length;
  const filledCount = visibleCountFields.filter((f) => {
    const v = values[f.key];
    return v !== null && v !== undefined && v !== "";
  }).length;

  const homeLoanCibilIndex = visibleFields.findIndex((f) => f.key === "cibilScore");

  return (
    <SectionCard title={section.label} description={section.description} icon={SECTION_ICONS[section.id]}>
      <div className="flex items-center gap-3 text-sm text-gray-400 mt-1">
        <span>{visibleCountFields.length} fields</span>
        <span className="w-1 h-1 rounded-full bg-gray-300" />
        <span>{requiredCount} required</span>
        {filledCount > 0 && (
          <>
            <span className="w-1 h-1 rounded-full bg-gray-300" />
            <span className="text-orange-500 font-semibold">{filledCount} filled</span>
          </>
        )}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-8">
        {visibleFields.map((field, idx) => {
          const cfg = FIELD_CONFIG[field.key];
          const isFull = cfg?.colSpan === "full";
          const isHiddenCibil = field.key === "cibilScore" && !showCibilScore;
          const isHiddenPostVisit = field.key === "postVisitFeedback" && !showPostVisitFeedback;
          return (
            <div key={field.key} className={isFull ? "md:col-span-2" : ""}>
              {showHomeLoanQuestion && idx === homeLoanCibilIndex && (
                <div className="mb-6">
                  <div className="flex items-center gap-2 mb-2.5">
                    <span className="text-[15px] font-medium text-gray-900 leading-none">
                      Will the customer require a home loan for this purchase?
                    </span>
                    <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[11px] font-semibold uppercase tracking-wider bg-orange-100 text-orange-700 leading-none">
                      Required
                    </span>
                    <HelpCircle size={14} className="text-gray-300 ml-1" />
                  </div>
                  <div className="flex flex-wrap gap-3">
                    {HOME_LOAN_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        className={`inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-[15px] font-medium border transition-all min-h-[44px] ${
                          homeLoanValue === opt.value
                            ? "bg-orange-50 text-orange-700 border-orange-300 shadow-sm"
                            : "bg-white text-gray-600 border-gray-200 hover:border-orange-300 hover:text-orange-600"
                        }`}
                        onClick={() => onChange("homeLoanRequired", opt.value)}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {!isHiddenCibil && !isHiddenPostVisit && (
                <CRSFieldRenderer
                  field={field}
                  value={values[field.key]}
                  onChange={(val) => onChange(field.key, val)}
                  error={errors?.[field.key]}
                  optionsOverride={fieldOptionsOverrides?.[field.key]}
                  lockedFields={lockedFields}
                />
              )}
            </div>
          );
        })}
      </div>
    </SectionCard>
  );
}
