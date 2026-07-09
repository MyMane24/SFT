import { useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Globe, MessageCircle, Phone, Share2, Eye, CheckCircle, X } from "lucide-react";
import { Card } from "../components/ui/Card";
import { LeadSourceCard } from "../components/leads/LeadSourceCard";
import { LeadFilterBar } from "../components/leads/LeadFilterBar";
import { LeadDataGrid } from "../components/leads/LeadDataGrid";
import { StatusDropdown } from "../components/leads/StatusDropdown";
import { usePendingLeads } from "../hooks/useMockLeads";

const PENDING_STAGES = [
  "New Lead", "Contacted", "Interested",
  "Site Visit Scheduled", "Visit Completed",
  "Negotiation", "Payment Pending",
];

const TOUCHPOINT_MAP: Record<string, { icon: React.ReactNode; label: string }> = {
  website: { icon: <Globe size={14} className="text-blue-600" />, label: "Website" },
  whatsapp: { icon: <MessageCircle size={14} className="text-green-600" />, label: "WhatsApp" },
  telephony: { icon: <Phone size={14} className="text-orange-600" />, label: "Phone Calls" },
  social: { icon: <Share2 size={14} className="text-purple-600" />, label: "Social Media" },
};

function getSourceCount(leads: any[], source: string) {
  return leads.filter((l: any) => l.touchpoint === source).length;
}

export default function PendingLeads() {
  const navigate = useNavigate();
  const leads = usePendingLeads();
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback(() => {
    setToast("Lead stage updated.");
    setTimeout(() => setToast(null), 2000);
  }, []);

  const COLUMNS = [
    { key: "id", label: "Lead ID", width: "100px" },
    { key: "leadName", label: "Lead Name" },
    { key: "phone", label: "Phone Number" },
    {
      key: "stage",
      label: "Lead Stage",
      render: (_val: any, row: any) => (
        <StatusDropdown stage={row.stage} leadId={row.id} allowedStages={PENDING_STAGES} onStageChange={showToast} />
      ),
    },
    {
      key: "touchpoint",
      label: "Touchpoint",
      render: (_val: any, row: any) => {
        const tp = TOUCHPOINT_MAP[row.touchpoint] || { icon: null, label: row.touchpoint };
        return (
          <span className="inline-flex items-center gap-1.5 text-sm">
            {tp.icon}
            {tp.label}
          </span>
        );
      },
    },
    { key: "assignedFE", label: "Assigned FE" },
    { key: "createdOn", label: "Created On" },
    {
      key: "actions",
      label: "Actions",
      width: "100px",
      render: (_val: any, row: any) => (
        <button
          onClick={() => navigate(`/lead/${row.id}`, { state: { status: "pending", source: row.touchpoint } })}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-gray-600 border border-gray-300 rounded-lg hover:bg-orange-50 hover:text-orange-700 hover:border-orange-300 transition-all"
        >
          <Eye size={14} />
          View
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed top-4 right-4 z-50 flex items-center gap-2 bg-green-600 text-white px-4 py-3 rounded-lg shadow-lg">
          <CheckCircle size={18} />
          <span className="text-sm font-medium">{toast}</span>
          <button onClick={() => setToast(null)} className="ml-2 hover:text-green-200"><X size={16} /></button>
        </div>
      )}

      <div>
        <h1 className="text-2xl font-bold text-gray-900">Pending Leads</h1>
        <p className="text-gray-500">Manage all pending customer enquiries.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <LeadSourceCard title="Website" icon={<Globe size={22} className="text-blue-600" />} count={getSourceCount(leads, "website")} color="bg-blue-50" subtitle="Pending Leads" onClick={() => navigate("/pending-leads/website")} />
        <LeadSourceCard title="WhatsApp" icon={<MessageCircle size={22} className="text-green-600" />} count={getSourceCount(leads, "whatsapp")} color="bg-green-50" subtitle="Pending Leads" onClick={() => navigate("/pending-leads/whatsapp")} />
        <LeadSourceCard title="Phone Calls" icon={<Phone size={22} className="text-orange-600" />} count={getSourceCount(leads, "telephony")} color="bg-orange-50" subtitle="Pending Leads" onClick={() => navigate("/pending-leads/telephony")} />
        <LeadSourceCard title="Social Media" icon={<Share2 size={22} className="text-purple-600" />} count={getSourceCount(leads, "social")} color="bg-purple-50" subtitle="Pending Leads" onClick={() => navigate("/pending-leads/social")} />
      </div>

      <LeadFilterBar />

      <Card title="Pending Leads List">
        <LeadDataGrid
          columns={COLUMNS}
          rows={leads}
          emptyTitle="No pending leads available"
          emptyDescription="All pending leads will appear here once they are assigned to you."
        />
      </Card>
    </div>
  );
}
