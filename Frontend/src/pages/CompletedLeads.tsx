import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Globe, MessageCircle, Phone, Share2, Eye, CheckCircle, X } from "lucide-react";
import { Card } from "../components/ui/Card";
import { LeadSourceCard } from "../components/leads/LeadSourceCard";
import { LeadFilterBar } from "../components/leads/LeadFilterBar";
import { LeadDataGrid } from "../components/leads/LeadDataGrid";
import { StatusDropdown } from "../components/leads/StatusDropdown";
import { useAuth } from "../hooks/useAuth";
import { apiService } from "../services/api";
import { LeadStatusLabels } from "../types";
import { normalizeStatus } from "../utils/normalizeStatus";

const COMPLETED_STAGES = [8, 9, 10];
const STAGE_LABELS: Record<number, string> = {
  8: "Paid", 9: "Closed", 10: "Lost",
};

const TOUCHPOINT_MAP: Record<string, { icon: React.ReactNode; label: string }> = {
  website: { icon: <Globe size={14} className="text-blue-600" />, label: "Website" },
  whatsapp: { icon: <MessageCircle size={14} className="text-green-600" />, label: "WhatsApp" },
  telephony: { icon: <Phone size={14} className="text-orange-600" />, label: "Phone Calls" },
  social: { icon: <Share2 size={14} className="text-purple-600" />, label: "Social Media" },
};

export default function CompletedLeads() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [leads, setLeads] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  const loadLeads = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const data = await apiService.getLeads(token);
      const mapped = (Array.isArray(data) ? data : []).filter(l => normalizeStatus(l.status) >= 8).map(l => ({
        id: l.id,
        leadNumber: l.leadNumber,
        leadName: l.name,
        phone: l.mobileNumber,
        email: l.email || "",
        stage: typeof l.status === "string" ? l.status : (STAGE_LABELS[normalizeStatus(l.status)] || LeadStatusLabels[normalizeStatus(l.status)] || `Status ${l.status}`),
        stageValue: normalizeStatus(l.status),
        touchpoint: (l.sourceChannel || "").toLowerCase(),
        assignedFE: l.assignedToUser?.fullName || "—",
        createdOn: l.createdAt ? new Date(l.createdAt).toLocaleDateString("en-US", { day: "2-digit", month: "short", year: "numeric" }) : "—",
        budget: l.budget ? `₹${Number(l.budget).toLocaleString("en-IN")}` : "—",
        location: l.city || "—",
      }));
      setLeads(mapped);
    } catch { setLeads([]); }
    finally { setLoading(false); }
  }, [token]);

  useEffect(() => { loadLeads(); }, [loadLeads]);

  const showToast = useCallback(() => {
    setToast("Lead stage updated.");
    setTimeout(() => setToast(null), 2000);
  }, []);
  const handleStageChange = () => { showToast(); loadLeads(); };

  const COLUMNS = [
    { key: "leadNumber", label: "Lead ID", width: "100px" },
    { key: "leadName", label: "Lead Name" },
    { key: "phone", label: "Phone Number" },
    {
      key: "stage", label: "Lead Stage",
      render: (_val: any, row: any) => (
        <StatusDropdown stage={row.stage} stageValue={row.stageValue} leadId={row.id} allowedStages={COMPLETED_STAGES} onStageChange={handleStageChange} />
      ),
    },
    {
      key: "touchpoint", label: "Touchpoint",
      render: (_val: any, row: any) => {
        const tp = TOUCHPOINT_MAP[row.touchpoint] || { icon: null, label: row.touchpoint };
        return <span className="inline-flex items-center gap-1.5 text-sm">{tp.icon}{tp.label}</span>;
      },
    },
    { key: "assignedFE", label: "Assigned FE" },
    { key: "createdOn", label: "Created On" },
    {
      key: "actions", label: "Actions", width: "100px",
      render: (_val: any, row: any) => (
        <button onClick={() => navigate(`/lead/${row.id}`, { state: { status: "completed", source: row.touchpoint } })}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-gray-600 border border-gray-300 rounded-lg hover:bg-orange-50 hover:text-orange-700 hover:border-orange-300 transition-all">
          <Eye size={14} /> View
        </button>
      ),
    },
  ];

  function getSourceCount(source: string) { return leads.filter(l => l.touchpoint === source).length; }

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
        <h1 className="text-2xl font-bold text-gray-900">Completed Leads</h1>
        <p className="text-gray-500">View and manage successfully processed leads.</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <LeadSourceCard title="Website" icon={<Globe size={22} className="text-blue-600" />} count={getSourceCount("website")} color="bg-blue-50" subtitle="Completed Leads" onClick={() => navigate("/completed-leads/website")} />
        <LeadSourceCard title="WhatsApp" icon={<MessageCircle size={22} className="text-green-600" />} count={getSourceCount("whatsapp")} color="bg-green-50" subtitle="Completed Leads" onClick={() => navigate("/completed-leads/whatsapp")} />
        <LeadSourceCard title="Phone Calls" icon={<Phone size={22} className="text-orange-600" />} count={getSourceCount("telephony")} color="bg-orange-50" subtitle="Completed Leads" onClick={() => navigate("/completed-leads/telephony")} />
        <LeadSourceCard title="Social Media" icon={<Share2 size={22} className="text-purple-600" />} count={getSourceCount("social")} color="bg-purple-50" subtitle="Completed Leads" onClick={() => navigate("/completed-leads/social")} />
      </div>
      <LeadFilterBar />
      <Card title="Completed Leads List">
        <LeadDataGrid columns={COLUMNS} rows={leads} loading={loading}
          emptyTitle="No completed leads available"
          emptyDescription="Completed enquiries will appear here." />
      </Card>
    </div>
  );
}
