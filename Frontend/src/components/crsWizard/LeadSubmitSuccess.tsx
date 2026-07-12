import React from "react";
import { CheckCircle, FileDown, Plus, Eye, ArrowLeft } from "lucide-react";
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
}

export function LeadSubmitSuccess({ values, onCreateNew }: LeadSubmitSuccessProps) {
  const leadType = getLeadTypeLabel(values);
  const customerName = (values.fullName as string) || "Unknown";
  const now = new Date();
  const dateStr = now.toLocaleDateString("en-IN", {
    day: "2-digit", month: "short", year: "numeric",
  });
  const timeStr = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  function handleDownloadPdf() {
    generateLeadPdf(values);
  }

  function handleViewLead() {
    alert("Lead view page coming soon.");
  }

  return (
    <div className="flex items-center justify-center min-h-[400px]">
      <div className="text-center max-w-md w-full space-y-6">
        <div className="flex justify-center">
          <div className="w-20 h-20 rounded-full bg-emerald-100 flex items-center justify-center">
            <CheckCircle size={44} className="text-emerald-600" aria-hidden="true" />
          </div>
        </div>

        <div>
          <h2 className="text-2xl font-bold text-gray-900">Lead Created Successfully</h2>
          <p className="text-gray-500 mt-1">The lead has been saved in the system.</p>
        </div>

        <div className="bg-gray-50 rounded-xl border border-gray-200 divide-y divide-gray-200 text-left">
          <div className="flex items-center justify-between px-5 py-3.5">
            <span className="text-sm text-gray-500">Lead Type</span>
            <span className="text-sm font-semibold text-gray-900">{leadType}</span>
          </div>
          <div className="flex items-center justify-between px-5 py-3.5">
            <span className="text-sm text-gray-500">Customer Name</span>
            <span className="text-sm font-semibold text-gray-900">{customerName}</span>
          </div>
          <div className="flex items-center justify-between px-5 py-3.5">
            <span className="text-sm text-gray-500">Date</span>
            <span className="text-sm font-semibold text-gray-900">{dateStr}</span>
          </div>
          <div className="flex items-center justify-between px-5 py-3.5">
            <span className="text-sm text-gray-500">Time</span>
            <span className="text-sm font-semibold text-gray-900">{timeStr}</span>
          </div>
          <div className="flex items-center justify-between px-5 py-3.5">
            <span className="text-sm text-gray-500">Lead ID</span>
            <span className="text-sm font-semibold text-gray-900 font-mono">{MOCK_LEAD_ID}</span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            type="button"
            onClick={handleDownloadPdf}
            className="inline-flex items-center gap-2 px-6 py-3 text-[15px] font-medium text-orange-600 border border-orange-300 rounded-xl hover:bg-orange-50 focus:outline-none focus:ring-2 focus:ring-orange-400/40 transition-colors min-h-[50px]"
          >
            <FileDown size={18} aria-hidden="true" />
            Download PDF
          </button>
          <button
            type="button"
            onClick={onCreateNew}
            className="inline-flex items-center gap-2 px-6 py-3 text-[15px] font-medium text-white bg-orange-500 rounded-xl hover:bg-orange-600 focus:outline-none focus:ring-2 focus:ring-orange-400/40 transition-colors min-h-[50px]"
          >
            <Plus size={18} aria-hidden="true" />
            Create New Lead
          </button>
          <button
            type="button"
            onClick={handleViewLead}
            className="inline-flex items-center gap-2 px-6 py-3 text-[15px] font-medium text-gray-600 border border-gray-300 rounded-xl hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-orange-400/40 transition-colors min-h-[50px]"
          >
            <Eye size={18} aria-hidden="true" />
            View Lead
          </button>
        </div>
      </div>
    </div>
  );
}
