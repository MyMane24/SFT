import { useState, useRef, useEffect } from "react";
import { useAuth } from "../../hooks/useAuth";
import { apiService } from "../../services/api";

const STAGE_COLORS: Record<number, string> = {
  1: "bg-blue-100 text-blue-700", 2: "bg-cyan-100 text-cyan-700",
  3: "bg-green-100 text-green-700", 4: "bg-purple-100 text-purple-700",
  5: "bg-teal-100 text-teal-700", 6: "bg-orange-100 text-orange-700",
  7: "bg-yellow-100 text-yellow-700", 8: "bg-emerald-100 text-emerald-700",
  9: "bg-gray-100 text-gray-700", 10: "bg-red-100 text-red-700",
};

const STAGE_LABELS: Record<number, string> = {
  1: "New Lead", 2: "Contacted", 3: "Interested", 4: "Site Visit Scheduled",
  5: "Visit Completed", 6: "Negotiation", 7: "Payment Pending",
  8: "Paid", 9: "Closed", 10: "Lost",
};

interface StatusDropdownProps {
  stage: string;
  stageValue: number;
  leadId: number;
  allowedStages: number[];
  onStageChange?: () => void;
}

export function StatusDropdown({ stage, stageValue, leadId, allowedStages, onStageChange }: StatusDropdownProps) {
  const { token } = useAuth();
  const [open, setOpen] = useState(false);
  const [updating, setUpdating] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const currentColor = STAGE_COLORS[stageValue] || "bg-gray-100 text-gray-600";

  const handleSelect = async (newStage: number) => {
    if (newStage === stageValue || !token) { setOpen(false); return; }
    setUpdating(true);
    try {
      await apiService.updateLeadStatus(token, leadId, newStage);
      onStageChange?.();
    } catch { /* ignore */ }
    finally { setUpdating(false); setOpen(false); }
  };

  return (
    <div className="relative inline-block" ref={ref}>
      <button type="button" onClick={() => setOpen(!open)} disabled={updating}
        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${currentColor} hover:ring-2 hover:ring-blue-300 transition-all cursor-pointer`}>
        {updating ? "Updating..." : stage}
        <svg className={`w-3 h-3 transition-transform ${open ? "rotate-180" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
      </button>
      {open && (
        <div className="absolute z-50 top-full left-0 mt-1 w-48 bg-white border border-blue-100/60 rounded-lg shadow-lg py-1">
          {allowedStages.map(s => {
            const colorClass = STAGE_COLORS[s] || "bg-gray-100 text-gray-600";
            return (
              <button key={s} onClick={() => handleSelect(s)}
                className={`w-full text-left px-3 py-2 text-sm flex items-center gap-2 hover:bg-blue-50 transition-colors ${s === stageValue ? "font-semibold" : ""}`}>
                <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${colorClass}`}>{STAGE_LABELS[s] || `Status ${s}`}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
