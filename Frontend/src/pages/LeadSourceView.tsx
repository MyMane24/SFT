import { useParams, useLocation, Link, useNavigate } from "react-router-dom";
import { useState, useEffect, useCallback } from "react";
import { ArrowLeft, Globe, MessageCircle, Phone, Share2, Eye, CheckCircle, X } from "lucide-react";
import { LeadSourceCard } from "../components/leads/LeadSourceCard";
import { LeadFilterBar } from "../components/leads/LeadFilterBar";
import { LeadDataGrid } from "../components/leads/LeadDataGrid";
import { StatusDropdown } from "../components/leads/StatusDropdown";
import { useAuth } from "../hooks/useAuth";
import { apiService } from "../services/api";
import { LeadStatusLabels } from "../types";

const SOURCES = [
  { key: "website", label: "Website", icon: <Globe size={22} className="text-blue-600" />, color: "bg-blue-50" },
  { key: "whatsapp", label: "WhatsApp", icon: <MessageCircle size={22} className="text-green-600" />, color: "bg-green-50" },
  { key: "telephony", label: "Phone Calls", icon: <Phone size={22} className="text-orange-600" />, color: "bg-orange-50" },
  { key: "social", label: "Social Media", icon: <Share2 size={22} className="text-purple-600" />, color: "bg-purple-50" },
];

const STAGE_LABELS: Record<number, string> = {
  1: "New Lead", 2: "Contacted", 3: "Interested", 4: "Site Visit Scheduled",
  5: "Visit Completed", 6: "Negotiation", 7: "Payment Pending",
  8: "Paid", 9: "Closed", 10: "Lost",
};

export default function LeadSourceView() {
  const { token } = useAuth();
  const { source = "website" } = useParams<{ source: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const isPending = location.pathname.startsWith("/pending-leads");
  const status = isPending ? "pending" : "completed";

  const [allLeads, setAllLeads] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  const loadLeads = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const data = await apiService.getLeads(token);
      const mapped = (Array.isArray(data) ? data : []).map(l => ({
        id: l.id,
        leadNumber: l.leadNumber,
        leadName: l.name,
        phone: l.mobileNumber,
        stage: STAGE_LABELS[l.status] || LeadStatusLabels[l.status] || `Status ${l.status}`,
        stageValue: l.status,
        touchpoint: (l.sourceChannel || "").toLowerCase(),
        assignedFE: l.assignedToUser?.fullName || "—",
        createdOn: l.createdAt ? new Date(l.createdAt).toLocaleDateString("en-US", { day: "2-digit", month: "short", year: "numeric" }) : "—",
      }));
      setAllLeads(mapped);
    } catch { setAllLeads([]); }
    finally { setLoading(false); }
  }, [token]);

  useEffect(() => { loadLeads(); }, [loadLeads]);

  const showToast = useCallback(() => {
    setToast("Lead stage updated.");
    setTimeout(() => setToast(null), 2000);
  }, []);
  const handleStageChange = () => { showToast(); loadLeads(); };

  const currentSource = SOURCES.find(s => s.key === source) || SOURCES[0];
  const sourceLabel = currentSource.label;
  const basePath = isPending ? "/pending-leads" : "/completed-leads";
  const statusTitle = isPending ? "Pending Leads" : "Completed Leads";

  const sourceData = allLeads.filter(l =>
    isPending ? l.stageValue < 8 : l.stageValue >= 8
  );
  const filteredLeads = sourceData.filter(l => l.touchpoint === source);
  const getCount = (s: string) => sourceData.filter(l => l.touchpoint === s).length;

  const allowedStages = isPending ? [1, 2, 3, 4, 5, 6, 7] : [8, 9, 10];

  const COLUMNS = [
    { key: "leadNumber", label: "Lead ID", width: "100px" },
    { key: "leadName", label: "Lead Name" },
    { key: "phone", label: "Phone Number" },
    {
      key: "stage", label: "Lead Stage",
      render: (_val: any, row: any) => (
        <StatusDropdown stage={row.stage} stageValue={row.stageValue} leadId={row.id} allowedStages={allowedStages} onStageChange={handleStageChange} />
      ),
    },
    { key: "assignedFE", label: "Assigned FE" },
    { key: "createdOn", label: "Created On" },
    {
      key: "actions", label: "Actions", width: "100px",
      render: (_val: any, row: any) => (
        <button onClick={() => navigate(`/lead/${row.id}`, { state: { status, source } })}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-gray-600 border border-gray-300 rounded-lg hover:bg-orange-50 hover:text-orange-700 hover:border-orange-300 transition-all">
          <Eye size={14} /> View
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
      <nav className="flex items-center gap-2 text-sm text-gray-500">
        <Link to="/dashboard" className="hover:text-orange-600 transition-colors">Dashboard</Link>
        <span>&gt;</span>
        <Link to={basePath} className="hover:text-orange-600 transition-colors">{statusTitle}</Link>
        <span>&gt;</span>
        <span className="text-gray-900 font-medium">{sourceLabel}</span>
      </nav>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{sourceLabel} {statusTitle}</h1>
          <p className="text-gray-500">View all {sourceLabel.toLowerCase()} {statusTitle.toLowerCase()}.</p>
        </div>
        <button onClick={() => navigate(basePath)}
          className="flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-orange-600 hover:-translate-x-0.5 transition-all duration-200">
          <ArrowLeft size={16} /> Back to {statusTitle}
        </button>
      </div>
      <div>
        <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">Touchpoints</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {SOURCES.map(s => (
            <LeadSourceCard key={s.key} title={s.label} icon={s.icon} count={getCount(s.key)} color={s.color}
              subtitle={`${isPending ? "Pending" : "Completed"} Leads`} selected={s.key === source}
              onClick={() => navigate(`/${isPending ? "pending-leads" : "completed-leads"}/${s.key}`)} />
          ))}
        </div>
      </div>
      <LeadFilterBar />
      <LeadDataGrid columns={COLUMNS} rows={filteredLeads} loading={loading}
        emptyTitle={`No ${sourceLabel} ${isPending ? "Pending" : "Completed"} Leads`}
        emptyDescription="Try changing filters or search keywords." />
    </div>
  );
}
