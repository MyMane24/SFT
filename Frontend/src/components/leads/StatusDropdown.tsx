import { useState, useRef, useEffect } from "react";
import { updateLeadStage } from "../../data/mockLeads";

const STAGE_COLORS: Record<string, string> = {
  "New Lead": "bg-blue-100 text-blue-700",
  Contacted: "bg-cyan-100 text-cyan-700",
  Interested: "bg-green-100 text-green-700",
  "Site Visit Scheduled": "bg-purple-100 text-purple-700",
  "Visit Completed": "bg-teal-100 text-teal-700",
  Negotiation: "bg-orange-100 text-orange-700",
  "Payment Pending": "bg-yellow-100 text-yellow-700",
  Paid: "bg-emerald-100 text-emerald-700",
  Closed: "bg-gray-100 text-gray-700",
  Lost: "bg-red-100 text-red-700",
};

interface StatusDropdownProps {
  stage: string;
  leadId: string;
  allowedStages: string[];
  onStageChange?: () => void;
}

export function StatusDropdown({ stage, leadId, allowedStages, onStageChange }: StatusDropdownProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const currentColor = STAGE_COLORS[stage] || "bg-gray-100 text-gray-600";

  const handleSelect = (newStage: string) => {
    if (newStage === stage) {
      setOpen(false);
      return;
    }
    updateLeadStage(leadId, newStage);
    setOpen(false);
    onStageChange?.();
  };

  return (
    <div className="relative inline-block" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setOpen(!open); } }}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${currentColor} hover:ring-2 hover:ring-orange-300 transition-all cursor-pointer`}
      >
        {stage}
        <svg className={`w-3 h-3 transition-transform ${open ? "rotate-180" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
      </button>

      {open && (
        <div
          role="listbox"
          className="absolute z-50 top-full left-0 mt-1 w-48 bg-white border border-gray-200 rounded-lg shadow-lg py-1"
        >
          {allowedStages.map((s) => {
            const colorClass = STAGE_COLORS[s] || "bg-gray-100 text-gray-600";
            return (
              <button
                key={s}
                role="option"
                aria-selected={s === stage}
                onClick={() => handleSelect(s)}
                onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); handleSelect(s); } }}
                className={`w-full text-left px-3 py-2 text-sm flex items-center gap-2 hover:bg-gray-50 transition-colors ${s === stage ? "font-semibold" : ""}`}
              >
                <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${colorClass}`}>
                  {s}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
