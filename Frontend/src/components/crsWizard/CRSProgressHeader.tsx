import React from "react";
import { CheckCircle, AlertCircle, Save, HelpCircle, Target } from "lucide-react";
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
  if (pct >= 50) return "bg-amber-500";
  return "bg-red-500";
}

function barTrackColor(pct: number): string {
  if (pct >= 80) return "bg-emerald-50";
  if (pct >= 50) return "bg-amber-50";
  return "bg-red-50";
}

function textColor(pct: number): string {
  if (pct >= 80) return "text-emerald-600";
  if (pct >= 50) return "text-amber-600";
  return "text-red-500";
}

function badgeStyle(pct: number) {
  if (pct >= 80) return "bg-emerald-50 text-emerald-600 border-emerald-200/60";
  if (pct >= 50) return "bg-amber-50 text-amber-600 border-amber-200/60";
  return "bg-red-50 text-red-500 border-red-200/60";
}

export function CRSProgressHeader({ completion, title, sectionCompletion, saveStatus, lastSaved }: CRSProgressHeaderProps) {
  const { percentage, completed, total, mandatory, isReady } = completion;

  return (
    <div className="bg-white rounded-xl border border-gray-200/80 shadow-sm mb-4 overflow-hidden">
      {/* Main row */}
      <div className="flex items-center gap-3 px-4 py-2.5">
        {/* Status badge */}
        {isReady ? (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border bg-emerald-50 text-emerald-600 border-emerald-200/60 flex-shrink-0">
            <CheckCircle size={10} strokeWidth={2.5} /> Ready
          </span>
        ) : (
          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border flex-shrink-0 ${badgeStyle(percentage)}`}>
            <AlertCircle size={10} strokeWidth={2.5} /> Incomplete
          </span>
        )}

        {/* Progress bar */}
        <div className="flex-1 min-w-0">
          <div className={`w-full h-1.5 rounded-full overflow-hidden ${barTrackColor(percentage)}`}>
            <div
              className={`h-full rounded-full transition-all duration-500 ease-out ${barColor(percentage)}`}
              style={{ width: `${percentage}%` }}
            />
          </div>
        </div>

        {/* Percentage + count */}
        <span className={`text-xs font-bold tabular-nums ${textColor(percentage)} flex-shrink-0`}>
          {percentage}%
        </span>
        <span className="text-[10px] text-gray-400 font-medium flex-shrink-0 tabular-nums">
          {completed}/{total}
        </span>

        {/* Save status */}
        {saveStatus && saveStatus !== "idle" && (
          <span className={`inline-flex items-center gap-0.5 text-[10px] font-medium flex-shrink-0 ${saveStatus === "saving" ? "text-gray-400" : "text-emerald-500"}`}>
            <Save size={9} strokeWidth={2.5} />
            {saveStatus === "saving" ? "Saving..." : lastSaved}
          </span>
        )}
      </div>

      {/* Section sub-row */}
      {sectionCompletion && (
        <div className="flex items-center justify-between px-4 py-1.5 bg-gray-50/80 border-t border-gray-100 text-[11px]">
          <span className="text-gray-500 font-medium flex items-center gap-1">
            <Target size={10} strokeWidth={2} /> Section
          </span>
          <div className="flex items-center gap-2">
            {sectionCompletion.missing === 0 ? (
              <span className="inline-flex items-center gap-0.5 text-emerald-500 font-medium">
                <CheckCircle size={10} strokeWidth={2.5} /> Done
              </span>
            ) : (
              <span className="inline-flex items-center gap-0.5 text-amber-500 font-medium">
                <AlertCircle size={10} strokeWidth={2.5} /> {sectionCompletion.missing} left
              </span>
            )}
            <span className="text-gray-400 tabular-nums">{sectionCompletion.completed}/{sectionCompletion.total}</span>
          </div>
        </div>
      )}
    </div>
  );
}
