import React from "react";
import { CheckCircle, AlertCircle, Save, HelpCircle, Target, ClipboardList, BarChart3, FileText, BadgeCheck, ShieldQuestion } from "lucide-react";
import { CompletionResult, SectionResult } from "../../utils/completionEngine";

interface CRSProgressHeaderProps {
  completion: CompletionResult;
  title: string;
  sectionCompletion?: SectionResult;
  saveStatus?: "idle" | "saving" | "saved";
  lastSaved?: string;
  totalSopFields?: number;
}

function barColor(pct: number): string {
  if (pct >= 80) return "bg-emerald-500";
  if (pct >= 50) return "bg-orange-500";
  return "bg-red-500";
}

function barTrackColor(pct: number): string {
  if (pct >= 80) return "bg-emerald-100";
  if (pct >= 50) return "bg-orange-100";
  return "bg-red-100";
}

function textColor(pct: number): string {
  if (pct >= 80) return "text-emerald-600";
  if (pct >= 50) return "text-orange-600";
  return "text-red-600";
}

export function CRSProgressHeader({ completion, title, sectionCompletion, saveStatus, lastSaved, totalSopFields }: CRSProgressHeaderProps) {
  const { percentage, completed, total, mandatory, isReady } = completion;

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm mb-6 overflow-hidden">
      {/* Top row: title + save status */}
      <div className="flex items-center justify-between px-6 pt-5 pb-3">
        <div className="flex items-center gap-2 min-w-0">
          <ClipboardList size={22} className="text-blue-500 flex-shrink-0" aria-hidden="true" />
          <h3 className="text-base font-bold text-gray-900 truncate">{title}</h3>
          {saveStatus && saveStatus !== "idle" && (
            <span
              className={`inline-flex items-center gap-1 text-[11px] font-medium leading-none flex-shrink-0 ${
                saveStatus === "saving" ? "text-gray-400" : "text-emerald-600"
              }`}
            >
              <Save size={11} aria-hidden="true" />
              {saveStatus === "saving" ? "Saving\u2026" : `Saved ${lastSaved ?? ""}`}
            </span>
          )}
        </div>
        {isReady ? (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-700 flex-shrink-0">
            <CheckCircle size={12} aria-hidden="true" />
            Ready for Submission
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-700 flex-shrink-0">
            <AlertCircle size={12} aria-hidden="true" />
            Incomplete
          </span>
        )}
      </div>

      {/* Progress bar */}
      <div className="px-6 pb-1">
        <div className={`w-full h-2 rounded-full overflow-hidden ${barTrackColor(percentage)}`}>
          <div
            className={`h-full rounded-full transition-all duration-500 ease-out ${barColor(percentage)}`}
            style={{ width: `${percentage}%` }}
            role="progressbar"
            aria-valuenow={percentage}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`${percentage}% complete`}
          />
        </div>
      </div>

      {/* Stats grid — 5 columns */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-px bg-gray-100 mt-3">
        <div className="bg-white px-5 py-3">
          <p className="flex items-center gap-1.5 text-sm text-gray-500 mb-0.5">
            <BarChart3 size={14} aria-hidden="true" />
            Progress
          </p>
          <p className={`text-lg font-semibold ${textColor(percentage)}`}>
            {percentage}%
          </p>
        </div>
        <div className="bg-white px-5 py-3">
          <p className="flex items-center gap-1.5 text-sm text-gray-500 mb-0.5">
            <FileText size={14} aria-hidden="true" />
            Visible Fields
          </p>
          <p className="text-lg font-semibold text-gray-900">{completed}/{total}</p>
        </div>
        <div className="bg-white px-5 py-3">
          <p className="flex items-center gap-1.5 text-sm text-gray-500 mb-0.5">
            <ClipboardList size={14} aria-hidden="true" />
            SOP Fields
          </p>
          <p className="text-lg font-semibold text-gray-900">
            {totalSopFields ?? total} total
          </p>
        </div>
        <div className="bg-white px-5 py-3">
          <p className="flex items-center gap-1.5 text-sm text-gray-500 mb-0.5">
            <BadgeCheck size={14} aria-hidden="true" />
            Mandatory
          </p>
          <p className="text-lg font-semibold text-gray-900">{mandatory.completed}/{mandatory.total}</p>
        </div>
        <div className="bg-white px-5 py-3">
          <p className="flex items-center gap-1.5 text-sm text-gray-500 mb-0.5">
            <ShieldQuestion size={14} aria-hidden="true" />
            Not Disclosed
          </p>
          <p className="text-lg font-semibold text-gray-900">
            {completion.sections.reduce((s, sec) => s + sec.notDisclosed, 0)}
          </p>
        </div>
      </div>

      {/* Section completion */}
      {sectionCompletion && (
        <div className="flex items-center justify-between px-6 py-3 bg-gray-50 border-t border-gray-100 text-sm">
          <span className="text-gray-500 font-medium flex items-center gap-1.5">
            <Target size={14} aria-hidden="true" />
            This Section
          </span>
          <div className="flex items-center gap-2">
            {sectionCompletion.missing === 0 && sectionCompletion.notDisclosed === 0 ? (
              <span className="inline-flex items-center gap-1 text-emerald-600 font-medium">
                <CheckCircle size={14} aria-hidden="true" />
                Completed
              </span>
            ) : sectionCompletion.missing > 0 ? (
              <span className="inline-flex items-center gap-1 text-amber-600 font-medium">
                <AlertCircle size={14} aria-hidden="true" />
                {sectionCompletion.missing} field{sectionCompletion.missing === 1 ? "" : "s"} remaining
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-blue-500 font-medium">
                <HelpCircle size={14} aria-hidden="true" />
                All filled
              </span>
            )}
            <span className="text-gray-400 font-medium">
              {sectionCompletion.completed + sectionCompletion.notDisclosed}/{sectionCompletion.total}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
