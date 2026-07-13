import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Globe, MessageCircle, Phone, Share2, Eye, CheckCircle, X, Search, MapPin, Home, IndianRupee, FileText, Calendar, User } from "lucide-react";
import { Card } from "../components/ui/Card";
import { LeadSourceCard } from "../components/leads/LeadSourceCard";
import { LeadFilterBar } from "../components/leads/LeadFilterBar";
import { LeadDataGrid } from "../components/leads/LeadDataGrid";
import { StatusDropdown } from "../components/leads/StatusDropdown";
import { Button } from "../components/ui/Button";
import { useAuth } from "../hooks/useAuth";
import { apiService } from "../services/api";
import { LeadStatusLabels } from "../types";
import { normalizeStatus } from "../utils/normalizeStatus";
import WhatsAppChat from "./WhatsAppChat";

type CombinedRow = {
  id: number | string;
  source: "lead" | "requirement" | "whatsapp";
  leadNumber: string;
  leadName: string;
  phone: string;
  email: string;
  stage: string;
  stageValue: number;
  touchpoint: string;
  assignedFE: string;
  createdOn: string;
  budget: string;
  location: string;
  requirementType?: string;
  listingType?: string;
  bhk?: string;
  rawData?: any;
};

const PENDING_STAGES = [1, 2, 3, 4, 5, 6, 7];
const STAGE_LABELS: Record<number, string> = {
  1: "New Lead", 2: "Contacted", 3: "Interested",
  4: "Site Visit Scheduled", 5: "Visit Completed",
  6: "Negotiation", 7: "Payment Pending",
};

const TOUCHPOINT_MAP: Record<string, { icon: React.ReactNode; label: string }> = {
  website: { icon: <Globe size={14} className="text-blue-600" />, label: "Website" },
  whatsapp: { icon: <MessageCircle size={14} className="text-green-600" />, label: "WhatsApp" },
  telephony: { icon: <Phone size={14} className="text-orange-600" />, label: "Phone Calls" },
  social: { icon: <Share2 size={14} className="text-purple-600" />, label: "Social Media" },
};

export default function PendingLeads() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [leads, setLeads] = useState<CombinedRow[]>([]);
  const [requirements, setRequirements] = useState<CombinedRow[]>([]);
  const [whatsappLeads, setWhatsappLeads] = useState<CombinedRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState<string | null>(null);
  const [viewReq, setViewReq] = useState<any>(null);
  const [viewWa, setViewWa] = useState<any>(null);
  const [selectedSource, setSelectedSource] = useState<string | null>(null);
  const [fieldAssociates, setFieldAssociates] = useState<any[]>([]);
  const [assigningLeadId, setAssigningLeadId] = useState<number | string | null>(null);
  const [matchingProperties, setMatchingProperties] = useState<any[]>([]);

  const loadLeads = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const [leadsData, reqData, waData, usersData] = await Promise.all([
        apiService.getLeads(token).catch(() => []),
        apiService.getPropertyRequirements(token).catch(() => []),
        apiService.getWhatsAppPendingLeads(token).catch(() => []),
        apiService.getUsers(token).catch(() => []),
      ]);

      const fas = (Array.isArray(usersData) ? usersData : []).filter((u: any) => u.roleName === "FieldAssociate" && u.isActive);
      setFieldAssociates(fas);

      const mappedLeads: CombinedRow[] = (Array.isArray(leadsData) ? leadsData : []).filter(l => normalizeStatus(l.status) < 8).map(l => ({
        id: l.id,
        source: "lead",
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

      const mappedReqs: CombinedRow[] = (Array.isArray(reqData) ? reqData : []).filter((r: any) => !r.isFulfilled).map((r: any) => ({
        id: r.id,
        source: "requirement",
        leadNumber: `REQ-${r.id}`,
        leadName: r.guestName || r.contactName || "Guest",
        phone: r.guestPhone || r.contactPhone || "—",
        email: "",
        stage: "New Lead",
        stageValue: 1,
        touchpoint: "website",
        assignedFE: "—",
        createdOn: r.createdAt ? new Date(r.createdAt).toLocaleDateString("en-US", { day: "2-digit", month: "short", year: "numeric" }) : "—",
        budget: (r.minBudget || r.maxBudget) ? `₹${Number(r.minBudget || 0).toLocaleString("en-IN")} – ₹${Number(r.maxBudget || 0).toLocaleString("en-IN")}` : "—",
        location: r.location || "—",
        requirementType: r.propertyType || "",
        listingType: r.listingType || "",
        bhk: r.bhk || "",
        rawData: r,
      }));

      const mappedWa: CombinedRow[] = (Array.isArray(waData) ? waData : []).map((w: any) => ({
        id: `wa-${w.phone}`,
        source: "whatsapp",
        leadNumber: `WA-${w.phone.slice(-4)}`,
        leadName: w.name || "WhatsApp User",
        phone: w.phone,
        email: "",
        stage: w.botStep === "idle" ? "New Conversation" : "In Progress",
        stageValue: 1,
        touchpoint: "whatsapp",
        assignedFE: "—",
        createdOn: w.firstMessageTime ? new Date(w.firstMessageTime).toLocaleDateString("en-US", { day: "2-digit", month: "short", year: "numeric" }) : "—",
        budget: w.collectedBudget || "—",
        location: w.collectedLocation || "—",
        requirementType: w.collectedPropertyType || "",
        listingType: w.collectedListingType || "",
        rawData: w,
      }));

      setLeads(mappedLeads);
      setRequirements(mappedReqs);
      setWhatsappLeads(mappedWa);
    } catch { setLeads([]); setRequirements([]); setWhatsappLeads([]); }
    finally { setLoading(false); }
  }, [token]);

  useEffect(() => { loadLeads(); }, [loadLeads]);

  useEffect(() => {
    if (!token || !viewReq) { setMatchingProperties([]); return; }
    const typeMap: Record<string, string> = { 1: "House", 2: "Flat", 3: "PG", 4: "Shop", 5: "Plot", 6: "Land", 7: "Agricultural", house: "House", flat: "Flat", pg: "PG", shop: "Shop", plot: "Plot", land: "Land", agricultural: "Agricultural" };
    const propType = typeMap[String(viewReq.propertyType).toLowerCase()] || typeMap[viewReq.propertyType] || "";
    const params: Record<string, string> = {};
    if (propType) params.type = propType;
    if (viewReq.location) params.locality = viewReq.location;
    if (viewReq.minBudget) params.priceMin = String(viewReq.minBudget);
    if (viewReq.maxBudget) params.priceMax = String(viewReq.maxBudget);
    apiService.getProperties(token, params).then((data: any) => {
      setMatchingProperties(Array.isArray(data) ? data.slice(0, 5) : []);
    }).catch(() => setMatchingProperties([]));
  }, [token, viewReq]);

  const showToast = useCallback(() => {
    setToast("Lead stage updated.");
    setTimeout(() => setToast(null), 2000);
  }, []);
  const handleStageChange = () => { showToast(); loadLeads(); };

  async function handleAssign(leadId: number | string, userId: number | null) {
    if (!token || typeof leadId !== "number") return;
    setAssigningLeadId(leadId);
    try {
      await apiService.assignLead(token, leadId, userId);
      setToast(userId ? "Lead assigned successfully" : "Lead unassigned");
      setTimeout(() => setToast(null), 2000);
      loadLeads();
    } catch {
      setToast("Failed to assign lead");
      setTimeout(() => setToast(null), 2000);
    } finally {
      setAssigningLeadId(null);
    }
  }

  async function handleConvertWhatsAppToLead(wa: any) {
    if (!token) return;
    try {
      const budgetMatch = (wa.collectedBudget || "").match(/[\d,]+/);
      const budget = budgetMatch ? Number(budgetMatch[0].replace(/,/g, "")) : null;
      const reqTypeMap: Record<string, number> = { buy: 2, purchase: 2, rent: 1, rental: 1, lease: 3, commercial: 3 };
      await apiService.createLead(token, {
        name: wa.name || "WhatsApp User",
        mobileNumber: wa.phone,
        email: null,
        city: wa.collectedLocation || null,
        budget,
        requirementType: reqTypeMap[(wa.collectedListingType || "").toLowerCase()] ?? 2,
        leadType: 1,
        sourceChannel: "whatsapp",
        notes: [
          wa.collectedPropertyType ? `Property: ${wa.collectedPropertyType}` : "",
          wa.collectedListingType ? `Listing: ${wa.collectedListingType}` : "",
          wa.collectedLocation ? `Location: ${wa.collectedLocation}` : "",
          wa.collectedBudget ? `Budget: ${wa.collectedBudget}` : "",
        ].filter(Boolean).join("\n") || null,
      });
      setViewWa(null);
      setToast("Lead created from WhatsApp conversation!");
      setTimeout(() => setToast(null), 3000);
      loadLeads();
    } catch {
      setToast("Failed to create lead");
      setTimeout(() => setToast(null), 2000);
    }
  }

  const COLUMNS = [
    { key: "leadNumber", label: "ID", width: "110px" },
    { key: "leadName", label: "Name" },
    { key: "phone", label: "Phone" },
    {
      key: "stage", label: "Status",
      render: (_val: any, row: any) => (
        <StatusDropdown stage={row.stage} stageValue={row.stageValue} leadId={row.id} allowedStages={PENDING_STAGES} onStageChange={handleStageChange} />
      ),
    },
    {
      key: "touchpoint", label: "Source",
      render: (_val: any, row: any) => {
        if (row.source === "requirement") {
          return (
            <span className="inline-flex items-center gap-1.5 text-sm">
              <Globe size={14} className="text-blue-600" /> Website
            </span>
          );
        }
        if (row.source === "whatsapp") {
          return (
            <span className="inline-flex items-center gap-1.5 text-sm">
              <MessageCircle size={14} className="text-green-600" /> WhatsApp
            </span>
          );
        }
        const tp = TOUCHPOINT_MAP[row.touchpoint] || { icon: null, label: row.touchpoint };
        return <span className="inline-flex items-center gap-1.5 text-sm">{tp.icon}{tp.label}</span>;
      },
    },
    {
      key: "assignedFE", label: "Assigned To",
      render: (_val: any, row: any) => {
        if (row.source !== "lead") {
          return <span className="text-sm text-gray-400">—</span>;
        }
        return (
          <select
            value=""
            onChange={(e) => {
              const val = e.target.value;
              handleAssign(row.id, val ? Number(val) : null);
              e.target.value = "";
            }}
            className="text-xs border border-gray-200 rounded-lg px-2 py-1.5 bg-white hover:border-orange-300 focus:outline-none focus:ring-1 focus:ring-orange-500 max-w-[140px]"
          >
            <option value="" disabled>{row.assignedFE === "—" ? "Unassigned" : row.assignedFE}</option>
            {row.assignedFE !== "—" && <option value="">Unassign</option>}
            {fieldAssociates.map((fa: any) => (
              <option key={fa.id} value={fa.id}>{fa.fullName}</option>
            ))}
          </select>
        );
      },
    },
    { key: "createdOn", label: "Created On" },
    {
      key: "actions", label: "Actions", width: "100px",
      render: (_val: any, row: any) => (
        <button onClick={() => {
          if (row.source === "requirement") {
            setViewReq(row.rawData);
          } else if (row.source === "whatsapp") {
            setViewWa(row.rawData);
          } else {
            navigate(`/lead/${row.id}`, { state: { status: "pending", source: row.touchpoint } });
          }
        }}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-gray-600 border border-gray-300 rounded-lg hover:bg-orange-50 hover:text-orange-700 hover:border-orange-300 transition-all">
          <Eye size={14} /> View
        </button>
      ),
    },
  ];

  const allRows = [...leads, ...requirements, ...whatsappLeads];

  function getSourceCount(key: string) {
    if (key === "website") return requirements.length;
    if (key === "whatsapp") return whatsappLeads.length;
    if (key === "telephony") return leads.length;
    return 0;
  }

  function handleSourceClick(key: string) {
    if (key === "social") {
      setToast("Social Media integration coming soon!");
      setTimeout(() => setToast(null), 2500);
      return;
    }
    setSelectedSource(prev => prev === key ? null : key);
  }

  const displayedRows = (() => {
    let rows = allRows;
    if (selectedSource === "website") rows = requirements;
    else if (selectedSource === "whatsapp") rows = whatsappLeads;
    else if (selectedSource === "telephony") rows = leads;
    if (search) {
      rows = rows.filter(r =>
        r.leadName.toLowerCase().includes(search.toLowerCase()) ||
        r.phone.includes(search) ||
        r.location.toLowerCase().includes(search.toLowerCase()) ||
        r.leadNumber.toLowerCase().includes(search.toLowerCase()) ||
        (r.requirementType || "").toLowerCase().includes(search.toLowerCase())
      );
    }
    return rows;
  })();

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
        <LeadSourceCard title="Website" icon={<Globe size={22} className="text-blue-600" />} count={getSourceCount("website")} color="bg-blue-50" subtitle="From Website" selected={selectedSource === "website"} onClick={() => handleSourceClick("website")} />
        <LeadSourceCard title="WhatsApp" icon={<MessageCircle size={22} className="text-green-600" />} count={getSourceCount("whatsapp")} color="bg-green-50" subtitle="Pending Leads" selected={selectedSource === "whatsapp"} onClick={() => handleSourceClick("whatsapp")} />
        <LeadSourceCard title="Phone Calls" icon={<Phone size={22} className="text-orange-600" />} count={getSourceCount("telephony")} color="bg-orange-50" subtitle="Manually Added" selected={selectedSource === "telephony"} onClick={() => handleSourceClick("telephony")} />
        <LeadSourceCard title="Social Media" icon={<Share2 size={22} className="text-purple-600" />} count={0} color="bg-purple-50" subtitle="Coming Soon" selected={false} onClick={() => handleSourceClick("social")} />
      </div>

      {selectedSource === "whatsapp" ? (
        <WhatsAppChat />
      ) : (
        <>
          <div className="flex items-center gap-3">
            <div className="relative flex-1 max-w-md">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input placeholder="Search leads..." value={search} onChange={e => setSearch(e.target.value)}
                className="w-full border border-gray-300 rounded-lg pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500" />
            </div>
            {selectedSource && (
              <button onClick={() => setSelectedSource(null)} className="text-xs font-medium text-orange-600 hover:text-orange-700 border border-orange-300 rounded-lg px-3 py-1.5 hover:bg-orange-50 transition-all">
                Show All
              </button>
            )}
            <span className="text-sm text-gray-500">{displayedRows.length} items</span>
          </div>
          <LeadFilterBar />
          <Card title={selectedSource === "website" ? "Website Requirements" : selectedSource === "telephony" ? "Manually Added Leads" : "All Pending Leads"}>
            <LeadDataGrid columns={COLUMNS} rows={displayedRows} loading={loading}
              emptyTitle="No pending leads"
              emptyDescription="Leads from the selected source will appear here." />
          </Card>
        </>
      )}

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
              {/* Contact */}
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

              {/* Requirement Type */}
              <div>
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Requirement</h3>
                <div className="bg-gray-50 rounded-lg p-3 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Property Type</span>
                    <span className="font-medium text-gray-900">{viewReq.propertyType || "—"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Listing Type</span>
                    <span className="font-medium text-gray-900">{viewReq.listingType || "—"}</span>
                  </div>
                  {viewReq.bhk && (
                    <div className="flex justify-between">
                      <span className="text-gray-500">BHK</span>
                      <span className="font-medium text-gray-900">{viewReq.bhk}</span>
                    </div>
                  )}
                  {viewReq.foodPreference && (
                    <div className="flex justify-between">
                      <span className="text-gray-500">Food</span>
                      <span className="font-medium text-gray-900">{viewReq.foodPreference}</span>
                    </div>
                  )}
                  {viewReq.floorPreference && (
                    <div className="flex justify-between">
                      <span className="text-gray-500">Floor</span>
                      <span className="font-medium text-gray-900">{viewReq.floorPreference}</span>
                    </div>
                  )}
                  {viewReq.loanRequired && (
                    <div className="flex justify-between">
                      <span className="text-gray-500">Loan Required</span>
                      <span className="font-medium text-gray-900">{viewReq.loanRequired}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Location & Budget */}
              <div>
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Location & Budget</h3>
                <div className="bg-gray-50 rounded-lg p-3 space-y-2 text-sm">
                  <div className="flex items-center gap-2">
                    <MapPin size={14} className="text-orange-500" />
                    <span className="font-medium text-gray-900">{viewReq.location || "—"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Budget</span>
                    <span className="font-medium text-gray-900">
                      ₹{Number(viewReq.minBudget || 0).toLocaleString("en-IN")} – ₹{Number(viewReq.maxBudget || 0).toLocaleString("en-IN")}
                    </span>
                  </div>
                  {viewReq.leaseAmount && (
                    <div className="flex justify-between">
                      <span className="text-gray-500">Lease Amount</span>
                      <span className="font-medium text-gray-900">₹{Number(viewReq.leaseAmount).toLocaleString("en-IN")}</span>
                    </div>
                  )}
                  {(viewReq.minArea || viewReq.maxArea) && (
                    <div className="flex justify-between">
                      <span className="text-gray-500">Area</span>
                      <span className="font-medium text-gray-900">
                        {viewReq.minArea || 0} – {viewReq.maxArea || 0} sq.ft.
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Plot / Land details */}
              {(viewReq.plotSize || viewReq.agriValue || viewReq.landValue) && (
                <div>
                  <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Plot / Land Details</h3>
                  <div className="bg-gray-50 rounded-lg p-3 space-y-2 text-sm">
                    {viewReq.plotSize && (
                      <div className="flex justify-between">
                        <span className="text-gray-500">Plot Size</span>
                        <span className="font-medium text-gray-900">{viewReq.plotSize}</span>
                      </div>
                    )}
                    {viewReq.plotLength && viewReq.plotWidth && (
                      <div className="flex justify-between">
                        <span className="text-gray-500">Dimensions</span>
                        <span className="font-medium text-gray-900">{viewReq.plotLength} × {viewReq.plotWidth} ft</span>
                      </div>
                    )}
                    {viewReq.agriValue && (
                      <div className="flex justify-between">
                        <span className="text-gray-500">Area</span>
                        <span className="font-medium text-gray-900">{viewReq.agriValue} {viewReq.agriUnit}</span>
                      </div>
                    )}
                    {viewReq.landValue && (
                      <div className="flex justify-between">
                        <span className="text-gray-500">Land Area</span>
                        <span className="font-medium text-gray-900">{viewReq.landValue} {viewReq.landUnit}</span>
                      </div>
                    )}
                    {viewReq.landSize && (
                      <div className="flex justify-between">
                        <span className="text-gray-500">Plot Size</span>
                        <span className="font-medium text-gray-900">{viewReq.landSize}</span>
                      </div>
                    )}
                    {viewReq.industrialUse != null && (
                      <div className="flex justify-between">
                        <span className="text-gray-500">Industrial Use</span>
                        <span className="font-medium text-gray-900">{viewReq.industrialUse ? "Yes" : "No"}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Description */}
              {viewReq.description && (
                <div>
                  <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Description</h3>
                  <div className="bg-gray-50 rounded-lg p-3">
                    <p className="text-sm text-gray-700 leading-relaxed">{viewReq.description}</p>
                  </div>
                </div>
              )}

              {/* Meta */}
              <div>
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Details</h3>
                <div className="bg-gray-50 rounded-lg p-3 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Submitted On</span>
                    <span className="font-medium text-gray-900">
                      {viewReq.createdAt ? new Date(viewReq.createdAt).toLocaleDateString("en-US", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Status</span>
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${viewReq.isFulfilled ? 'bg-green-50 text-green-700' : 'bg-amber-50 text-amber-700'}`}>
                      {viewReq.isFulfilled ? "Fulfilled" : "Pending"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Matching Properties */}
              {matchingProperties.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Matching Properties ({matchingProperties.length})</h3>
                  <div className="space-y-2">
                    {matchingProperties.map((p: any) => (
                      <div key={p.id} className="bg-green-50 border border-green-200 rounded-lg p-3">
                        <div className="flex justify-between items-start">
                          <div>
                            <p className="text-sm font-medium text-gray-900">{p.locality}</p>
                            <p className="text-xs text-gray-500">{p.type} • {p.bedrooms ? `${p.bedrooms} BHK` : "—"}</p>
                          </div>
                          <span className="text-sm font-bold text-green-700">₹{Number(p.price).toLocaleString("en-IN")}</span>
                        </div>
                        {p.areaSqFt && <p className="text-xs text-gray-500 mt-1">{p.areaSqFt} sq.ft.</p>}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <Button variant="outline" onClick={() => setViewReq(null)} className="w-full">Close</Button>
            </div>
          </div>
        </div>
      )}

      {/* WhatsApp Conversation Detail Drawer */}
      {viewWa && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/30" onClick={() => setViewWa(null)}>
          <div className="w-full max-w-lg bg-white h-full overflow-y-auto shadow-xl" onClick={e => e.stopPropagation()}>
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between z-10">
              <div>
                <h2 className="text-lg font-bold text-gray-900">{viewWa.name || "WhatsApp User"}</h2>
                <p className="text-xs text-gray-500">{viewWa.phone} • {viewWa.totalMessages} messages</p>
              </div>
              <button onClick={() => setViewWa(null)} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-700">
                <X size={20} />
              </button>
            </div>
            <div className="p-6 space-y-5">
              {/* Contact */}
              <div>
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Contact</h3>
                <div className="bg-gray-50 rounded-lg p-3 space-y-1.5">
                  <div className="flex items-center gap-2 text-sm">
                    <User size={14} className="text-gray-400" />
                    <span className="font-medium text-gray-900">{viewWa.name || "—"}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Phone size={14} className="text-gray-400" />
                    <span className="text-gray-700">{viewWa.phone}</span>
                  </div>
                  {viewWa.userId && (
                    <div className="flex items-center gap-2 text-sm">
                      <CheckCircle size={14} className="text-green-500" />
                      <span className="text-green-700 text-xs font-medium">Registered User</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Bot Conversation State */}
              <div>
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Bot Conversation</h3>
                <div className="bg-gray-50 rounded-lg p-3 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Current Step</span>
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${viewWa.botStep === 'idle' ? 'bg-gray-100 text-gray-600' : 'bg-green-50 text-green-700'}`}>
                      {viewWa.botStep}
                    </span>
                  </div>
                  {viewWa.collectedPropertyType && (
                    <div className="flex justify-between">
                      <span className="text-gray-500">Property Type</span>
                      <span className="font-medium text-gray-900">{viewWa.collectedPropertyType}</span>
                    </div>
                  )}
                  {viewWa.collectedListingType && (
                    <div className="flex justify-between">
                      <span className="text-gray-500">Listing Type</span>
                      <span className="font-medium text-gray-900">{viewWa.collectedListingType}</span>
                    </div>
                  )}
                  {viewWa.collectedLocation && (
                    <div className="flex justify-between">
                      <span className="text-gray-500">Location</span>
                      <span className="font-medium text-gray-900">{viewWa.collectedLocation}</span>
                    </div>
                  )}
                  {viewWa.collectedBudget && (
                    <div className="flex justify-between">
                      <span className="text-gray-500">Budget</span>
                      <span className="font-medium text-gray-900">{viewWa.collectedBudget}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Activity */}
              <div>
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Activity</h3>
                <div className="bg-gray-50 rounded-lg p-3 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-500">First Message</span>
                    <span className="font-medium text-gray-900">
                      {viewWa.firstMessageTime ? new Date(viewWa.firstMessageTime).toLocaleDateString("en-US", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Last Message</span>
                    <span className="font-medium text-gray-900">
                      {viewWa.lastMessageTime ? new Date(viewWa.lastMessageTime).toLocaleDateString("en-US", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Unread Messages</span>
                    <span className={`font-medium ${viewWa.unreadCount > 0 ? 'text-red-600' : 'text-gray-900'}`}>
                      {viewWa.unreadCount}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Last Message</span>
                    <span className="font-medium text-gray-900 text-right max-w-[60%] truncate">{viewWa.lastMessage}</span>
                  </div>
                </div>
              </div>

              <button onClick={() => handleConvertWhatsAppToLead(viewWa)}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-green-600 rounded-lg hover:bg-green-700 transition-colors">
                <MessageCircle size={16} /> Convert to Lead
              </button>
              <Button variant="outline" onClick={() => setViewWa(null)} className="w-full">Close</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
