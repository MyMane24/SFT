import React from "react";
import { useNavigate } from "react-router-dom";
import { CheckCircle, FileDown, Plus, Eye, CalendarDays } from "lucide-react";
import { generateLeadPdf } from "../../utils/generateLeadPdf";

function getLeadTypeLabel(values: Record<string, any>): string {
  const rt = values.requirementType;
  switch (rt) {
    case "buy": return "Buyer";
    case "rent": return "Rental";
    case "lease": return "Lease";
    default: return "Lead";
  }
}

const MOCK_LEAD_ID = `CRS-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 90000) + 10000)}`;

interface LeadSubmitSuccessProps {
  values: Record<string, any>;
  onCreateNew: () => void;
  leadId?: number | null;
}

export function LeadSubmitSuccess({ values, onCreateNew, leadId }: LeadSubmitSuccessProps) {
  const navigate = useNavigate();
  const leadType = getLeadTypeLabel(values);
  const customerName = (values.fullName as string) || "Unknown";
  const now = new Date();
  const dateStr = now.toLocaleDateString("en-IN", {
    day: "2-digit", month: "short", year: "numeric",
  });
  const timeStr = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  const shouldScheduleVisit = values.visitStatus === "scheduled";

  function handleDownloadPdf() {
    generateLeadPdf(values);
  }

  function handleViewLead() {
    if (leadId) {
      navigate(`/lead/${leadId}`);
    }
  }

  function handleScheduleVisit() {
    if (leadId) {
      navigate(`/lead/${leadId}`, { state: { openSchedule: true } });
    }
  }

  return (
    <div className="flex items-center justify-center min-h-[380px]">
      <div className="text-center max-w-md w-full space-y-5">
        <div className="flex justify-center">
          <div className="w-16 h-16 rounded-full bg-emerald-50 border border-emerald-200/60 flex items-center justify-center">
            <CheckCircle size={36} className="text-emerald-500" strokeWidth={2} aria-hidden="true" />
          </div>
        </div>

        <div>
          <h2 className="text-lg font-bold text-gray-900">Lead Created Successfully</h2>
          <p className="text-[13px] text-gray-400 mt-0.5">The lead has been saved in the system.</p>
        </div>

        <div className="bg-gray-50/80 rounded-xl border border-gray-200/80 divide-y divide-gray-100 text-left">
          <div className="flex items-center justify-between px-4 py-2.5">
            <span className="text-[12px] text-gray-400">Lead Type</span>
            <span className="text-[13px] font-semibold text-gray-800">{leadType}</span>
          </div>
          <div className="flex items-center justify-between px-4 py-2.5">
            <span className="text-[12px] text-gray-400">Customer Name</span>
            <span className="text-[13px] font-semibold text-gray-800">{customerName}</span>
          </div>
          <div className="flex items-center justify-between px-4 py-2.5">
            <span className="text-[12px] text-gray-400">Date</span>
            <span className="text-[13px] font-semibold text-gray-800">{dateStr}</span>
          </div>
          <div className="flex items-center justify-between px-4 py-2.5">
            <span className="text-[12px] text-gray-400">Time</span>
            <span className="text-[13px] font-semibold text-gray-800">{timeStr}</span>
          </div>
          <div className="flex items-center justify-between px-4 py-2.5">
            <span className="text-[12px] text-gray-400">Lead ID</span>
            <span className="text-[13px] font-semibold text-gray-800 font-mono">{MOCK_LEAD_ID}</span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-2 pt-1">
          {shouldScheduleVisit && leadId && (
            <button
              type="button"
              onClick={handleScheduleVisit}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 text-[13px] font-medium text-white bg-blue-500 rounded-lg hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-400/30 transition-all shadow-sm shadow-blue-500/20"
            >
              <CalendarDays size={15} strokeWidth={2.5} aria-hidden="true" />
              Schedule Visit
            </button>
          )}
          <button
            type="button"
            onClick={handleDownloadPdf}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 text-[13px] font-medium text-orange-600 border border-orange-200/80 rounded-lg hover:bg-orange-50 focus:outline-none focus:ring-2 focus:ring-orange-400/30 transition-colors"
          >
            <FileDown size={15} strokeWidth={2.5} aria-hidden="true" />
            Download PDF
          </button>
          <button
            type="button"
            onClick={onCreateNew}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 text-[13px] font-semibold text-white bg-orange-500 rounded-lg hover:bg-orange-600 focus:outline-none focus:ring-2 focus:ring-orange-400/30 transition-all shadow-sm shadow-orange-500/20"
          >
            <Plus size={15} strokeWidth={2.5} aria-hidden="true" />
            Create New Lead
          </button>
          <button
            type="button"
            onClick={handleViewLead}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 text-[13px] font-medium text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-orange-400/30 transition-colors"
          >
            <Eye size={15} strokeWidth={2.5} aria-hidden="true" />
            View Lead
          </button>
        </div>
      </div>
    </div>
  );
}
