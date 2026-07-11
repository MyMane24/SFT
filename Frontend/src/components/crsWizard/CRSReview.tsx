import React from "react";
import { SectionCard } from "../form/SectionCard";
import { CheckCircle, Circle, AlertCircle, HelpCircle, ArrowRight, ChevronRight, Pencil, User, Building2, IndianRupee, Users, CalendarCheck, ClipboardCheck } from "lucide-react";
import { CRS_SECTION_SCHEMAS } from "../../config/crsQualificationSchema";
import { calculateCompletion, CompletionResult, NOT_DISCLOSED } from "../../utils/completionEngine";

const OPTION_LABELS: Record<string, Record<string, string>> = {};
for (const section of CRS_SECTION_SCHEMAS) {
  for (const field of section.fields) {
    if (field.options) {
      const map: Record<string, string> = {};
      for (const opt of field.options) {
        map[opt.value] = opt.label;
      }
      OPTION_LABELS[field.key] = map;
    }
  }
}

const HOME_LOAN_LABELS: Record<string, string> = {
  yes: "Yes",
  no: "No",
  not_yet_decided: "Not yet decided",
};

const SECTION_ICONS: Record<string, React.ReactNode> = {
  personalContact: <User size={20} />,
  propertyRequirement: <Building2 size={20} />,
  budgetFinancial: <IndianRupee size={20} />,
  lifestyleOccupancy: <Users size={20} />,
  timelineStatus: <CalendarCheck size={20} />,
};

function formatValue(field: any, value: any): string {
  if (value === NOT_DISCLOSED) return "";
  if (value === null || value === undefined || value === "") return "";
  if (field?.key === "homeLoanRequired") return HOME_LOAN_LABELS[value] ?? String(value);
  if (field.type === "yesno") return value ? "Yes" : "No";
  if (field.options && OPTION_LABELS[field.key]?.[value]) return OPTION_LABELS[field.key][value];
  if (field.unit) return `${value} ${field.unit}`;
  return String(value);
}

function ReviewFieldRow({ fieldResult, value, fieldSchema }: {
  fieldResult: { key: string; label: string; status: string; required: boolean };
  value: any;
  fieldSchema: any;
}) {
  const formatted = formatValue(fieldSchema ?? fieldResult, value);

  return (
    <div className="py-3.5 first:pt-0 last:pb-0">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          {fieldResult.status === "completed" ? (
            <CheckCircle size={16} className="text-emerald-500 flex-shrink-0 mt-0.5" aria-hidden="true" />
          ) : fieldResult.status === "not_disclosed" ? (
            <HelpCircle size={16} className="text-gray-300 flex-shrink-0 mt-0.5" aria-hidden="true" />
          ) : (
            <Circle size={16} className="text-gray-200 flex-shrink-0 mt-0.5" aria-hidden="true" />
          )}
          <div className="min-w-0">
            <p className="text-[15px] text-gray-500 font-medium truncate">
              {fieldResult.label}
              {fieldResult.required && <span className="text-red-300 ml-0.5" aria-label="required">*</span>}
            </p>
            <p className={`text-base leading-snug break-words ${
              fieldResult.status === "completed" ? "font-medium text-gray-900" :
              fieldResult.status === "not_disclosed" ? "" :
              "text-gray-300"
            }`}>
              {fieldResult.status === "not_disclosed" ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium bg-gray-100 text-gray-500 border border-gray-200">
                  Not Disclosed
                </span>
              ) : formatted ? formatted : "\u2014"}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function MissingFieldChip({ label, fieldKey, sectionId, sectionLabel, onJump }: {
  label: string;
  fieldKey: string;
  sectionId: string;
  sectionLabel?: string;
  onJump?: (sectionId: string, fieldKey: string) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onJump?.(sectionId, fieldKey)}
      aria-label={`Jump to ${label} in ${sectionLabel ?? ""}`}
      className="group inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-sm font-medium bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100 hover:border-amber-300 focus:outline-none focus:ring-2 focus:ring-amber-400/40 transition-colors"
    >
      <AlertCircle size={13} aria-hidden="true" />
      {label}
      <span className="text-xs text-amber-400">{sectionLabel}</span>
      <ChevronRight size={14} className="text-amber-400 group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
    </button>
  );
}

function getBarColor(pct: number): string {
  if (pct >= 80) return "bg-emerald-500";
  if (pct >= 50) return "bg-orange-500";
  return "bg-red-500";
}

function getTextColor(pct: number): string {
  if (pct >= 80) return "text-emerald-600";
  if (pct >= 50) return "text-orange-600";
  return "text-red-600";
}

interface CRSReviewProps {
  values: Record<string, any>;
  completion?: CompletionResult;
  onEditSection?: (sectionId: string) => void;
  onJumpToField?: (sectionId: string, fieldKey: string) => void;
}

export function CRSReview({ values, completion: completionProp, onEditSection, onJumpToField }: CRSReviewProps) {
  const computed = completionProp ?? calculateCompletion(values);

  const schemaMissingFields = computed.sections.flatMap((s) =>
    s.fields
      .filter((f) => f.key !== "leadCategory" && f.required && f.status === "missing")
      .map((f) => ({ ...f, sectionId: s.id, sectionLabel: s.label }))
  );

  const homeLoanMissing = values.requirementType === "buy" && (values.homeLoanRequired == null || values.homeLoanRequired === "");
  const missingMandatoryFields = homeLoanMissing
    ? [...schemaMissingFields, { key: "homeLoanRequired" as const, label: "Home Loan Required", sectionId: "budgetFinancial" as string, sectionLabel: "Budget & Financial Details", required: true, status: "missing" as const }]
    : schemaMissingFields;

  return (
    <div className="space-y-5">

      {/* Top Summary Card */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
        <div className="px-5 pt-5 pb-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2.5">
              <ClipboardCheck size={22} className="text-gray-400" aria-hidden="true" />
              <div>
                <h3 className="text-base font-bold text-gray-900">Review Summary</h3>
                <p className="text-sm text-gray-500 mt-0.5">{computed.completed} of {computed.total} fields complete</p>
              </div>
            </div>
            <span className={`text-3xl font-bold ${getTextColor(computed.percentage)}`}>
              {computed.percentage}%
            </span>
          </div>

          <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ease-out ${getBarColor(computed.percentage)}`}
              style={{ width: `${computed.percentage}%` }}
              role="progressbar"
              aria-valuenow={computed.percentage}
              aria-valuemin={0}
              aria-valuemax={100}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-gray-100 border-t border-gray-100">
          <div className="bg-white px-4 py-3">
            <p className="text-sm text-gray-500">Mandatory</p>
            <p className="text-lg font-semibold text-gray-900">{computed.mandatory.completed}/{computed.mandatory.total}</p>
          </div>
          <div className="bg-white px-4 py-3">
            <p className="text-sm text-gray-500">Optional</p>
            <p className="text-lg font-semibold text-gray-900">{computed.optional.completed}/{computed.optional.total}</p>
          </div>
          <div className="bg-white px-4 py-3">
            <p className="text-sm text-gray-500">Ready</p>
            <p className={`text-lg font-semibold ${computed.isReady ? "text-emerald-600" : "text-amber-600"}`}>
              {computed.isReady ? "Yes" : "No"}
            </p>
          </div>
          <div className="bg-white px-4 py-3">
            <p className="text-sm text-gray-500">Not Disclosed</p>
            <p className="text-lg font-semibold text-gray-900">
              {computed.sections.reduce((s, sec) => s + sec.notDisclosed, 0)}
            </p>
          </div>
        </div>

        {/* Missing mandatory fields section */}
        {missingMandatoryFields.length > 0 && (
          <div className="px-5 py-3 border-t border-gray-100">
            <p className="text-sm font-semibold text-amber-700 mb-2.5 flex items-center gap-1.5">
              <AlertCircle size={16} aria-hidden="true" />
              Incomplete Required Fields
            </p>
            <div className="flex flex-wrap gap-2">
              {missingMandatoryFields.map((f) => (
                <MissingFieldChip
                  key={f.key}
                  label={f.label}
                  fieldKey={f.key}
                  sectionId={f.sectionId}
                  sectionLabel={f.sectionLabel}
                  onJump={onJumpToField}
                />
              ))}
            </div>
          </div>
        )}

        {computed.percentage < 80 && missingMandatoryFields.length === 0 && (
          <div className="px-5 py-3 border-t border-gray-100 flex items-center gap-1.5 text-sm text-amber-600">
            <AlertCircle size={14} aria-hidden="true" />
            You need at least 80% completion to submit.
          </div>
        )}
      </div>

      {/* Section Cards */}
      {computed.sections.map((sectionResult) => {
        if (sectionResult.total === 0) return null;

        let displayedFields = sectionResult.fields.filter((f) => f.key !== "leadCategory");

        if (sectionResult.id === "timelineStatus" && values.visitStatus !== "completed") {
          displayedFields = displayedFields.filter((f) => f.key !== "postVisitFeedback");
        }

        if (sectionResult.id === "budgetFinancial" && values.requirementType === "buy") {
          const homeLoanVal = values.homeLoanRequired;
          const showCibil = homeLoanVal === "yes" || homeLoanVal == null || homeLoanVal === "";
          if (!showCibil) {
            displayedFields = displayedFields.filter((f) => f.key !== "cibilScore");
          }
          const cibilIdx = displayedFields.findIndex((f) => f.key === "cibilScore");
          const isFilled = homeLoanVal != null && homeLoanVal !== "";
          const homeLoanEntry = {
            key: "homeLoanRequired",
            label: "Home Loan Required",
            status: (isFilled ? "completed" : "missing") as "completed" | "missing",
            required: true,
          };
          if (cibilIdx >= 0) {
            displayedFields.splice(cibilIdx, 0, homeLoanEntry);
          } else {
            displayedFields.push(homeLoanEntry);
          }
        }

        const displayedTotal = displayedFields.length;
        const displayedCompleted = displayedFields.filter((f) => f.status === "completed").length;
        const displayedNd = displayedFields.filter((f) => f.status === "not_disclosed").length;
        const displayedMissing = displayedFields.filter((f) => f.status === "missing").length;
        const icon = SECTION_ICONS[sectionResult.id] ?? <Circle size={16} />;

        return (
          <SectionCard key={sectionResult.id} title="" icon={icon}>
            {/* Section header row with count */}
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-gray-500">
                {displayedCompleted + displayedNd}/{displayedTotal} fields
              </span>
              {onEditSection && (
                <button
                  type="button"
                  onClick={() => onEditSection(sectionResult.id)}
                  aria-label={`Edit ${sectionResult.label} section`}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-orange-600 hover:text-orange-700 focus:outline-none focus:ring-2 focus:ring-orange-400/40 rounded px-2 py-1 transition-colors"
                >
                  <Pencil size={14} aria-hidden="true" />
                  Edit Section
                </button>
              )}
            </div>

            {/* Fields */}
            <div className="divide-y divide-gray-50 border-t border-gray-100 mt-3">
              {displayedFields.map((fr) => {
                const v = values[fr.key];
                const field = CRS_SECTION_SCHEMAS.flatMap((s) => s.fields).find((f) => f.key === fr.key);
                return (
                  <ReviewFieldRow
                    key={fr.key}
                    fieldResult={fr}
                    value={v}
                    fieldSchema={field}
                  />
                );
              })}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-100">
              <div className="flex items-center gap-3 text-sm">
                <span className="inline-flex items-center gap-1.5 text-emerald-600 font-medium">
                  <CheckCircle size={16} aria-hidden="true" />
                  {displayedCompleted} complete
                </span>
                {displayedNd > 0 && (
                  <span className="inline-flex items-center gap-1.5 text-gray-500 font-medium">
                    <HelpCircle size={16} aria-hidden="true" />
                    {displayedNd} ND
                  </span>
                )}
                {displayedMissing > 0 && (
                  <span className="inline-flex items-center gap-1.5 text-amber-500 font-medium">
                    <AlertCircle size={16} aria-hidden="true" />
                    {displayedMissing} missing
                  </span>
                )}
              </div>
            </div>
          </SectionCard>
        );
      })}
    </div>
  );
}
