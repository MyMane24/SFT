import { useParams, useLocation, Link, useNavigate } from "react-router-dom";
import { useState, useEffect, useCallback } from "react";
import { ArrowLeft, Globe, MessageCircle, Phone, Share2, Footprints, Eye, CheckCircle, X, MapPin, User } from "lucide-react";
import { LeadSourceCard } from "../components/leads/LeadSourceCard";
import { LeadFilterBar, FilterValues } from "../components/leads/LeadFilterBar";
import { LeadDataGrid } from "../components/leads/LeadDataGrid";
import { StatusDropdown } from "../components/leads/StatusDropdown";
import { Button } from "../components/ui/Button";
import { useAuth } from "../hooks/useAuth";
import { apiService } from "../services/api";
import { LeadStatusLabels } from "../types";
import { normalizeStatus } from "../utils/normalizeStatus";

const SOURCES = [
  { key: "website", label: "Website", icon: <Globe size={22} className="text-blue-600" />, color: "bg-blue-50" },
  { key: "whatsapp", label: "WhatsApp", icon: <MessageCircle size={22} className="text-green-600" />, color: "bg-green-50" },
  { key: "telephony", label: "Phone Calls", icon: <Phone size={22} className="text-orange-600" />, color: "bg-orange-50" },
  { key: "social", label: "Social Media", icon: <Share2 size={22} className="text-purple-600" />, color: "bg-purple-50" },
  { key: "walkin", label: "Walk-in", icon: <Footprints size={22} className="text-amber-600" />, color: "bg-amber-50" },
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
  const [viewReq, setViewReq] = useState<any>(null);
  const [viewWa, setViewWa] = useState<any>(null);
  const [filters, setFilters] = useState<FilterValues>({ search: "", stage: "", sortBy: "newest", assignedFE: "" });

  const loadLeads = useCallback(async (signal?: AbortSignal) => {
    if (!token) return;
    setLoading(true);
    try {
      const [leadsData, reqData, waData] = await Promise.all([
        apiService.getLeads(token, undefined, { signal }).catch(() => []),
        source === "website" ? apiService.getPropertyRequirements(token, { signal }).catch(() => []) : Promise.resolve([]),
        source === "whatsapp" ? apiService.getWhatsAppPendingLeads(token, { signal }).catch(() => []) : Promise.resolve([]),
      ]);
      const mapped = (Array.isArray(leadsData) ? leadsData : []).map(l => ({
        id: l.id,
        leadNumber: l.leadNumber,
        leadName: l.name,
        phone: l.mobileNumber,
        stage: STAGE_LABELS[normalizeStatus(l.status)] || LeadStatusLabels[normalizeStatus(l.status)] || `Status ${l.status}`,
        stageValue: normalizeStatus(l.status),
        touchpoint: (l.sourceChannel || "").toLowerCase(),
        assignedFE: l.assignedToUser?.fullName || "—",
        createdOn: l.createdAt ? new Date(l.createdAt).toLocaleDateString("en-US", { day: "2-digit", month: "short", year: "numeric" }) : "—",
        sourceType: "lead",
      }));

      const mappedReqs = (Array.isArray(reqData) ? reqData : [])
        .filter((r: any) => !r.isFulfilled)
        .map((r: any) => ({
          id: r.id,
          leadNumber: `REQ-${r.id}`,
          leadName: r.guestName || r.contactName || "Guest",
          phone: r.guestPhone || r.contactPhone || "—",
          stage: "New Lead",
          stageValue: 1,
          touchpoint: "website",
          assignedFE: "—",
          createdOn: r.createdAt ? new Date(r.createdAt).toLocaleDateString("en-US", { day: "2-digit", month: "short", year: "numeric" }) : "—",
          sourceType: "requirement",
          rawData: r,
        }));

      const mappedWa = (Array.isArray(waData) ? waData : []).map((w: any) => ({
        id: `wa-${w.phone}`,
        leadNumber: `WA-${w.phone.slice(-4)}`,
        leadName: w.name || "WhatsApp User",
        phone: w.phone,
        stage: w.botStep === "idle" ? "New Conversation" : "In Progress",
        stageValue: 1,
        touchpoint: "whatsapp",
        assignedFE: "—",
        createdOn: w.firstMessageTime ? new Date(w.firstMessageTime).toLocaleDateString("en-US", { day: "2-digit", month: "short", year: "numeric" }) : "—",
        sourceType: "whatsapp",
        rawData: w,
      }));

      setAllLeads([...mapped, ...mappedReqs, ...mappedWa]);
    } catch { setAllLeads([]); }
    finally { setLoading(false); }
  }, [token, source]);

  useEffect(() => {
    const controller = new AbortController();
    loadLeads(controller.signal);
    return () => controller.abort();
  }, [loadLeads]);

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
  let filteredLeads = sourceData.filter(l => l.touchpoint === source || (source === "whatsapp" && l.sourceType === "whatsapp"));

  // Apply filters
  if (filters.search) {
    const q = filters.search.toLowerCase();
    filteredLeads = filteredLeads.filter(l =>
      (l.leadName || "").toLowerCase().includes(q) ||
      (l.phone || "").includes(q) ||
      (l.leadNumber || "").toLowerCase().includes(q)
    );
  }
  if (filters.stage) {
    filteredLeads = filteredLeads.filter(l => l.stage === filters.stage);
  }
  if (filters.assignedFE) {
    filteredLeads = filteredLeads.filter(l => l.assignedFE === filters.assignedFE);
  }

  // Apply sort
  if (filters.sortBy === "oldest") {
    filteredLeads = [...filteredLeads].reverse();
  } else if (filters.sortBy === "name_asc") {
    filteredLeads = [...filteredLeads].sort((a, b) => (a.leadName || "").localeCompare(b.leadName || ""));
  } else if (filters.sortBy === "name_desc") {
    filteredLeads = [...filteredLeads].sort((a, b) => (b.leadName || "").localeCompare(a.leadName || ""));
  }

  // Unique options for filter dropdowns
  const stageOptions = [...new Set(sourceData.map((l) => l.stage).filter(Boolean))];
  const feOptions = [...new Set(sourceData.map((l) => l.assignedFE).filter((fe) => fe && fe !== "—"))];
  const getCount = (s: string) => {
    if (s === "whatsapp") return sourceData.filter(l => l.sourceType === "whatsapp").length;
    return sourceData.filter(l => l.touchpoint === s).length;
  };

  const allowedStages = isPending ? [1, 2, 3, 4, 5, 6, 7] : [8, 9, 10];

  const COLUMNS = [
    { key: "leadNumber", label: "ID", width: "110px" },
    { key: "leadName", label: "Name" },
    { key: "phone", label: "Phone" },
    {
      key: "stage", label: "Status",
      render: (_val: any, row: any) => (
        <StatusDropdown stage={row.stage} stageValue={row.stageValue} leadId={row.id} allowedStages={allowedStages} onStageChange={handleStageChange} />
      ),
    },
    {
      key: "touchpoint", label: "Source",
      render: (_val: any, row: any) => {
        if (row.sourceType === "requirement") {
          return (
            <span className="inline-flex items-center gap-1.5 text-sm">
              <Globe size={14} className="text-blue-600" /> Website
            </span>
          );
        }
        if (row.sourceType === "whatsapp") {
          return (
            <span className="inline-flex items-center gap-1.5 text-sm">
              <MessageCircle size={14} className="text-green-600" /> WhatsApp
            </span>
          );
        }
        const tp = SOURCES.find(s => s.key === row.touchpoint);
        return <span className="inline-flex items-center gap-1.5 text-sm">{tp?.icon}{tp?.label || row.touchpoint}</span>;
      },
    },
    { key: "assignedFE", label: "Assigned To" },
    { key: "createdOn", label: "Created On" },
    {
      key: "actions", label: "Actions", width: "100px",
      render: (_val: any, row: any) => {
        if (row.sourceType === "requirement") {
          return (
            <button onClick={() => setViewReq(row.rawData)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-gray-600 border border-gray-300 rounded-lg hover:bg-blue-50 hover:text-blue-700 hover:border-blue-300 transition-all">
              <Eye size={14} /> View
            </button>
          );
        }
        if (row.sourceType === "whatsapp") {
          return (
            <button onClick={() => setViewWa(row.rawData)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-gray-600 border border-gray-300 rounded-lg hover:bg-blue-50 hover:text-blue-700 hover:border-blue-300 transition-all">
              <Eye size={14} /> View
            </button>
          );
        }
        return (
          <button onClick={() => navigate(`/lead/${row.id}`, { state: { status, source } })}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-gray-600 border border-gray-300 rounded-lg hover:bg-blue-50 hover:text-blue-700 hover:border-blue-300 transition-all">
            <Eye size={14} /> View
          </button>
        );
      },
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
        <Link to="/dashboard" className="hover:text-blue-600 transition-colors">Dashboard</Link>
        <span>&gt;</span>
        <Link to={basePath} className="hover:text-blue-600 transition-colors">{statusTitle}</Link>
        <span>&gt;</span>
        <span className="text-gray-900 font-medium">{sourceLabel}</span>
      </nav>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{sourceLabel} {statusTitle}</h1>
          <p className="text-gray-500">View all {sourceLabel.toLowerCase()} {statusTitle.toLowerCase()}.</p>
        </div>
        <button onClick={() => navigate(basePath)}
          className="flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-blue-600 hover:-translate-x-0.5 transition-all duration-200">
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
      <LeadFilterBar filters={filters} onChange={setFilters} stageOptions={stageOptions} feOptions={feOptions} />
      <LeadDataGrid columns={COLUMNS} rows={filteredLeads} loading={loading}
        emptyTitle={`No ${sourceLabel} ${isPending ? "Pending" : "Completed"} Leads`}
        emptyDescription="Try changing filters or search keywords." />

      {/* Requirement Detail Drawer */}
      {viewReq && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/30" onClick={() => setViewReq(null)}>
          <div className="w-full max-w-lg bg-white h-full overflow-y-auto shadow-xl" onClick={e => e.stopPropagation()}>
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between z-10">
              <div>
                <h2 className="text-lg font-bold text-gray-900">Requirement #{viewReq.id}</h2>
                <p className="text-xs text-gray-500">Submitted via Public Website</p>
              </div>
              <button onClick={() => setViewReq(null)} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-700">
                <X size={20} />
              </button>
            </div>
            <div className="p-6 space-y-5">
              <div>
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Contact</h3>
                <div className="bg-gray-50 rounded-lg p-3 space-y-1.5">
                  <div className="flex items-center gap-2 text-sm">
                    <User size={14} className="text-gray-400" />
                    <span className="font-medium text-gray-900">{viewReq.guestName || viewReq.contactName || "—"}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Phone size={14} className="text-gray-400" />
                    <span className="text-gray-700">{viewReq.guestPhone || viewReq.contactPhone || "—"}</span>
                  </div>
                </div>
              </div>
              <div>
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Requirement</h3>
                <div className="bg-gray-50 rounded-lg p-3 space-y-2 text-sm">
                  <div className="flex justify-between"><span className="text-gray-500">Property Type</span><span className="font-medium text-gray-900">{viewReq.propertyType || "—"}</span></div>
                  <div className="flex justify-between"><span className="text-gray-500">Listing Type</span><span className="font-medium text-gray-900">{viewReq.listingType || "—"}</span></div>
                  {viewReq.bhk && <div className="flex justify-between"><span className="text-gray-500">BHK</span><span className="font-medium text-gray-900">{viewReq.bhk}</span></div>}
                  {viewReq.foodPreference && <div className="flex justify-between"><span className="text-gray-500">Food</span><span className="font-medium text-gray-900">{viewReq.foodPreference}</span></div>}
                  {viewReq.floorPreference && <div className="flex justify-between"><span className="text-gray-500">Floor</span><span className="font-medium text-gray-900">{viewReq.floorPreference}</span></div>}
                  {viewReq.loanRequired && <div className="flex justify-between"><span className="text-gray-500">Loan Required</span><span className="font-medium text-gray-900">{viewReq.loanRequired}</span></div>}
                </div>
              </div>
              <div>
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Location & Budget</h3>
                <div className="bg-gray-50 rounded-lg p-3 space-y-2 text-sm">
                  <div className="flex items-center gap-2"><MapPin size={14} className="text-orange-500" /><span className="font-medium text-gray-900">{viewReq.location || "—"}</span></div>
                  <div className="flex justify-between"><span className="text-gray-500">Budget</span><span className="font-medium text-gray-900">₹{Number(viewReq.minBudget || 0).toLocaleString("en-IN")} – ₹{Number(viewReq.maxBudget || 0).toLocaleString("en-IN")}</span></div>
                  {viewReq.leaseAmount && <div className="flex justify-between"><span className="text-gray-500">Lease Amount</span><span className="font-medium text-gray-900">₹{Number(viewReq.leaseAmount).toLocaleString("en-IN")}</span></div>}
                  {(viewReq.minArea || viewReq.maxArea) && <div className="flex justify-between"><span className="text-gray-500">Area</span><span className="font-medium text-gray-900">{viewReq.minArea || 0} – {viewReq.maxArea || 0} sq.ft.</span></div>}
                </div>
              </div>
              {viewReq.description && (
                <div>
                  <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Description</h3>
                  <div className="bg-gray-50 rounded-lg p-3"><p className="text-sm text-gray-700 leading-relaxed">{viewReq.description}</p></div>
                </div>
              )}
              <div>
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Details</h3>
                <div className="bg-gray-50 rounded-lg p-3 space-y-2 text-sm">
                  <div className="flex justify-between"><span className="text-gray-500">Submitted On</span><span className="font-medium text-gray-900">{viewReq.createdAt ? new Date(viewReq.createdAt).toLocaleDateString("en-US", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—"}</span></div>
                  <div className="flex justify-between"><span className="text-gray-500">Status</span><span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${viewReq.isFulfilled ? 'bg-green-50 text-green-700' : 'bg-amber-50 text-amber-700'}`}>{viewReq.isFulfilled ? "Fulfilled" : "Pending"}</span></div>
                </div>
              </div>
              <Button variant="outline" onClick={() => setViewReq(null)} className="w-full">Close</Button>
            </div>
          </div>
        </div>
      )}

      {viewWa && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/30" onClick={() => setViewWa(null)}>
          <div className="w-full max-w-lg bg-white h-full overflow-y-auto shadow-xl" onClick={e => e.stopPropagation()}>
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between z-10">
              <div>
                <h2 className="text-lg font-bold text-gray-900">{viewWa.name || "WhatsApp User"}</h2>
                <p className="text-xs text-gray-500">{viewWa.phone} • {viewWa.totalMessages} messages</p>
              </div>
              <button onClick={() => setViewWa(null)} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-700"><X size={20} /></button>
            </div>
            <div className="p-6 space-y-5">
              <div>
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Contact</h3>
                <div className="bg-gray-50 rounded-lg p-3 space-y-1.5">
                  <div className="flex items-center gap-2 text-sm"><User size={14} className="text-gray-400" /><span className="font-medium text-gray-900">{viewWa.name || "—"}</span></div>
                  <div className="flex items-center gap-2 text-sm"><Phone size={14} className="text-gray-400" /><span className="text-gray-700">{viewWa.phone}</span></div>
                  {viewWa.userId && <div className="flex items-center gap-2 text-sm"><CheckCircle size={14} className="text-green-500" /><span className="text-green-700 text-xs font-medium">Registered User</span></div>}
                </div>
              </div>
              <div>
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Bot Conversation</h3>
                <div className="bg-gray-50 rounded-lg p-3 space-y-2 text-sm">
                  <div className="flex justify-between"><span className="text-gray-500">Current Step</span><span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${viewWa.botStep === 'idle' ? 'bg-gray-100 text-gray-600' : 'bg-green-50 text-green-700'}`}>{viewWa.botStep}</span></div>
                  {viewWa.collectedPropertyType && <div className="flex justify-between"><span className="text-gray-500">Property Type</span><span className="font-medium text-gray-900">{viewWa.collectedPropertyType}</span></div>}
                  {viewWa.collectedListingType && <div className="flex justify-between"><span className="text-gray-500">Listing Type</span><span className="font-medium text-gray-900">{viewWa.collectedListingType}</span></div>}
                  {viewWa.collectedLocation && <div className="flex justify-between"><span className="text-gray-500">Location</span><span className="font-medium text-gray-900">{viewWa.collectedLocation}</span></div>}
                  {viewWa.collectedBudget && <div className="flex justify-between"><span className="text-gray-500">Budget</span><span className="font-medium text-gray-900">{viewWa.collectedBudget}</span></div>}
                </div>
              </div>
              <div>
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Activity</h3>
                <div className="bg-gray-50 rounded-lg p-3 space-y-2 text-sm">
                  <div className="flex justify-between"><span className="text-gray-500">First Message</span><span className="font-medium text-gray-900">{viewWa.firstMessageTime ? new Date(viewWa.firstMessageTime).toLocaleDateString("en-US", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—"}</span></div>
                  <div className="flex justify-between"><span className="text-gray-500">Last Message</span><span className="font-medium text-gray-900">{viewWa.lastMessageTime ? new Date(viewWa.lastMessageTime).toLocaleDateString("en-US", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—"}</span></div>
                  <div className="flex justify-between"><span className="text-gray-500">Unread Messages</span><span className={`font-medium ${viewWa.unreadCount > 0 ? 'text-red-600' : 'text-gray-900'}`}>{viewWa.unreadCount}</span></div>
                  <div className="flex justify-between"><span className="text-gray-500">Last Message</span><span className="font-medium text-gray-900 text-right max-w-[60%] truncate">{viewWa.lastMessage}</span></div>
                </div>
              </div>
              <Button variant="outline" onClick={() => setViewWa(null)} className="w-full">Close</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
