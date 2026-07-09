import { useParams, useLocation, Link, useNavigate } from "react-router-dom";
import { useState, useCallback } from "react";
import { ArrowLeft, Globe, MessageCircle, Phone, Share2, Eye, CheckCircle, X } from "lucide-react";
import { LeadSourceCard } from "../components/leads/LeadSourceCard";
import { LeadFilterBar } from "../components/leads/LeadFilterBar";
import { LeadDataGrid } from "../components/leads/LeadDataGrid";
import { StatusDropdown } from "../components/leads/StatusDropdown";
import { usePendingLeads, useCompletedLeads } from "../hooks/useMockLeads";

const SOURCES = [
  { key: "website", label: "Website", icon: <Globe size={22} className="text-blue-600" />, color: "bg-blue-50" },
  { key: "whatsapp", label: "WhatsApp", icon: <MessageCircle size={22} className="text-green-600" />, color: "bg-green-50" },
  { key: "telephony", label: "Phone Calls", icon: <Phone size={22} className="text-orange-600" />, color: "bg-orange-50" },
  { key: "social", label: "Social Media", icon: <Share2 size={22} className="text-purple-600" />, color: "bg-purple-50" },
];

const STATUS_LABELS: Record<string, string> = {
  pending: "Pending",
  completed: "Completed",
};

const PENDING_STAGES = [
  "New Lead", "Contacted", "Interested",
  "Site Visit Scheduled", "Visit Completed",
  "Negotiation", "Payment Pending",
];

const COMPLETED_STAGES = ["Paid", "Closed", "Lost"];

export default function LeadSourceView() {
  const { source = "website" } = useParams<{ source: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const isPending = location.pathname.startsWith("/pending-leads");
  const status = isPending ? "pending" : "completed";

  const [toast, setToast] = useState<string | null>(null);
  const showToast = useCallback(() => {
    setToast("Lead stage updated.");
    setTimeout(() => setToast(null), 2000);
  }, []);

  const currentSource = SOURCES.find((s) => s.key === source) || SOURCES[0];
  const sourceLabel = currentSource.label;
  const statusLabel = STATUS_LABELS[status] || status;
  const title = `${sourceLabel} ${statusLabel} Leads`;
  const subtitle = `View all ${sourceLabel.toLowerCase()} ${statusLabel.toLowerCase()} leads.`;
  const basePath = isPending ? "/pending-leads" : "/completed-leads";
  const statusTitle = isPending ? "Pending Leads" : "Completed Leads";
  const allowedStages = isPending ? PENDING_STAGES : COMPLETED_STAGES;

  const pendingLeads = usePendingLeads();
  const completedLeads = useCompletedLeads();
  const sourceData = status === "pending" ? pendingLeads : completedLeads;
  const filteredLeads = sourceData.filter((l) => l.touchpoint === source);
  const getCount = (s: string) => sourceData.filter((l) => l.touchpoint === s).length;

  const COLUMNS = [
    { key: "id", label: "Lead ID", width: "100px" },
    { key: "leadName", label: "Lead Name" },
    { key: "phone", label: "Phone Number" },
    {
      key: "stage",
      label: "Lead Stage",
      render: (_val: any, row: any) => (
        <StatusDropdown stage={row.stage} leadId={row.id} allowedStages={allowedStages} onStageChange={showToast} />
      ),
    },
    { key: "assignedFE", label: "Assigned FE" },
    { key: "createdOn", label: "Created On" },
    {
      key: "actions",
      label: "Actions",
      width: "100px",
      render: (_val: any, row: any) => (
        <button
          onClick={() => navigate(`/lead/${row.id}`, { state: { status, source } })}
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

      <nav className="flex items-center gap-2 text-sm text-gray-500">
        <Link to="/dashboard" className="hover:text-orange-600 transition-colors">Dashboard</Link>
        <span>&gt;</span>
        <Link to={basePath} className="hover:text-orange-600 transition-colors">{statusTitle}</Link>
        <span>&gt;</span>
        <span className="text-gray-900 font-medium">{sourceLabel}</span>
      </nav>

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
          <p className="text-gray-500">{subtitle}</p>
        </div>
        <button
          onClick={() => navigate(basePath)}
          className="flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-orange-600 hover:-translate-x-0.5 transition-all duration-200"
        >
          <ArrowLeft size={16} />
          Back to {statusTitle}
        </button>
      </div>

      <div>
        <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">Touchpoints</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {SOURCES.map((s) => (
            <LeadSourceCard
              key={s.key}
              title={s.label}
              icon={s.icon}
              count={getCount(s.key)}
              color={s.color}
              subtitle={`${statusLabel} Leads`}
              selected={s.key === source}
              onClick={() => navigate(`/${isPending ? "pending-leads" : "completed-leads"}/${s.key}`)}
            />
          ))}
        </div>
      </div>

      <LeadFilterBar />

      <LeadDataGrid
        columns={COLUMNS}
        rows={filteredLeads}
        emptyTitle={`No ${sourceLabel} ${statusLabel} Leads`}
        emptyDescription="Try changing filters or search keywords."
      />
    </div>
  );
}
