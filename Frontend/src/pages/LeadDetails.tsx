import { useParams, useLocation, useNavigate, Link } from "react-router-dom";
import { useState, useEffect } from "react";
import {
  ArrowLeft, CheckCircle, PhoneCall, MessageCircle,
  AlertTriangle, Clock, CalendarCheck, MapPin, X, BookOpen,
  User, Home, Briefcase, Calendar, ChevronRight, Eye, Star,
  Phone, Mail, DollarSign, Target, Flag, PhoneOff, RefreshCw, History, Loader2,
  FileDown, Pencil, Save, XCircle, Layers, Compass,
} from "lucide-react";
import { Card } from "../components/ui/Card";
import { StatusBadge } from "../components/leads/StatusBadge";
import { CompleteLeadModal } from "../components/leads/CompleteLeadModal";
import { ScheduleSiteVisitModal } from "../components/leads/ScheduleSiteVisitModal";
import { useAuth } from "../hooks/useAuth";
import { apiService } from "../services/api";
import { LeadStatusLabels, SourceChannelLabels } from "../types";
import { normalizeStatus } from "../utils/normalizeStatus";
import { generateLeadPdf } from "../utils/generateLeadPdf";
import { CompleteFollowUpModal } from "../components/leads/CompleteFollowUpModal";
import { getParkingOptions } from "../config/crsQualificationSchema";
import { INVENTORY_UNITS } from "../data/inventoryUnits";

function FieldRow({ label, value }: { label: string; value: string }) {
  if (!value || value === "—") return null;
  return (
    <div className="flex items-center justify-between py-2.5 border-b border-blue-50/60 last:border-0">
      <span className="text-sm text-gray-500">{label}</span>
      <span className="text-sm font-medium text-gray-900">{value}</span>
    </div>
  );
}

const LABEL_MAP: Record<string, string> = {
  fullName: "Full Name",
  firstName: "First Name",
  lastName: "Last Name",
  contactNumber: "Contact Number",
  whatsappNumber: "WhatsApp Number",
  emailAddress: "Email Address",
  currentResidenceArea: "Current Residence Area",
  enquiryChannel: "Enquiry Channel",
  dateOfEnquiry: "Date of Enquiry",
  leadCategory: "Lead Category",
  propertyCategory: "Property Category",
  bhkConfiguration: "Configuration",
  floorPreference: "Floor Preference",
  facingPreference: "Facing Preference",
  parkingRequired: "Parking Required",
  requiredTower: "Required Tower",
  occupationType: "Occupation Type",
  expectedMoveInDate: "Expected Move-In Date",
  visitStatus: "Visit Status",
  postVisitFeedback: "Post-Visit Feedback",
  dealStatus: "Deal Status",
  remarks: "Remarks",
};

interface EditOption { value: string; label: string }

function EditRowLabel({ label }: { label: string }) {
  return (
    <span className="text-sm text-gray-500">{label}</span>
  );
}

function EditRowText({ fieldKey, value, onChange, placeholder, type = "text" }: {
  fieldKey: string; value: any; onChange: (key: string, val: string) => void; placeholder?: string; type?: string;
}) {
  return (
    <div className="flex items-center justify-between py-2.5 border-b border-blue-50/60 last:border-0">
      <EditRowLabel label={LABEL_MAP[fieldKey] || fieldKey} />
      <input
        type={type}
        value={value ?? ""}
        onChange={(e) => onChange(fieldKey, e.target.value)}
        placeholder={placeholder}
        className="text-sm font-medium text-gray-900 bg-transparent border border-gray-200 rounded-lg px-3 py-1.5 text-right focus:outline-none focus:border-[#367EC1] focus:ring-1 focus:ring-[#367EC1] max-w-[200px]"
      />
    </div>
  );
}

function EditRowSelect({ fieldKey, value, onChange, options, placeholder }: {
  fieldKey: string; value: any; onChange: (key: string, val: string) => void; options: EditOption[]; placeholder?: string;
}) {
  return (
    <div className="flex items-center justify-between py-2.5 border-b border-blue-50/60 last:border-0">
      <EditRowLabel label={LABEL_MAP[fieldKey] || fieldKey} />
      <select
        value={value ?? ""}
        onChange={(e) => onChange(fieldKey, e.target.value)}
        className="text-sm font-medium text-gray-900 bg-transparent border border-gray-200 rounded-lg px-3 py-1.5 text-right focus:outline-none focus:border-[#367EC1] focus:ring-1 focus:ring-[#367EC1] appearance-none cursor-pointer max-w-[200px]"
      >
        <option value="">{placeholder || "Select"}</option>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  );
}

function EditRowChips({ fieldKey, value, onChange, options }: {
  fieldKey: string; value: any; onChange: (key: string, val: string) => void; options: EditOption[];
}) {
  return (
    <div className="py-2.5 border-b border-blue-50/60 last:border-0">
      <span className="text-sm text-gray-500 block mb-2">{LABEL_MAP[fieldKey] || fieldKey}</span>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const selected = String(value ?? "").toLowerCase() === o.value.toLowerCase();
          return (
            <button key={o.value} type="button" onClick={() => onChange(fieldKey, selected ? "" : o.value)}
              className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-all ${selected ? "bg-[#367EC1] text-white border-[#367EC1]" : "bg-white text-gray-600 border-gray-200 hover:border-gray-300"}`}>
              {o.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function parseWizardData(wizardData: string | null): Record<string, any> | null {
  if (!wizardData) return null;
  try {
    const parsed = JSON.parse(wizardData);
    const cleaned: Record<string, any> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (k.startsWith("_")) continue;
      cleaned[k] = v;
    }
    return cleaned;
  } catch {
    return null;
  }
}

function toTitleCase(str: string): string {
  return str
    .split(/[_ ]+/)
    .map((w) => {
      if (/^\d+(th|st|nd|rd)$/i.test(w)) return w.toLowerCase();
      if (/^\d+[a-z]+$/i.test(w)) {
        const num = w.match(/^\d+/)?.[0] || "";
        const rest = w.slice(num.length);
        if (rest.length <= 4 && /^[b-df-hj-np-tv-z]+$/i.test(rest)) return `${num} ${rest.toUpperCase()}`;
        return `${num} ${rest.charAt(0).toUpperCase()}${rest.slice(1).toLowerCase()}`;
      }
      return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
    })
    .join(" ");
}

function WizardFieldRow({ fieldKey, value }: { fieldKey: string; value: any }) {
  const label = LABEL_MAP[fieldKey] || fieldKey.replace(/([A-Z])/g, " $1").replace(/^./, (s: string) => s.toUpperCase());
  if (value === null || value === undefined || value === "") return null;

  let displayValue = typeof value === "object" && value !== null && "area" in value && "unit" in value ? `${value.area} ${value.unit}` : String(value);
  if (["budget", "monthlyIncome", "depositAmount", "budgetSale", "budgetMonthlyRent"].includes(fieldKey)) {
    displayValue = `₹${Number(value).toLocaleString("en-IN")}`;
  } else if (typeof value !== "object") {
    displayValue = toTitleCase(displayValue);
  }

  return (
    <div className="flex items-center justify-between py-2.5 border-b border-blue-50/60 last:border-0">
      <span className="text-sm text-gray-500">{label}</span>
      <span className="text-sm font-medium text-gray-900">{displayValue}</span>
    </div>
  );
}

function parseNotesToEntries(notes: string | null): { date: Date; text: string; type: "note" | "system" }[] {
  if (!notes) return [];
  const entries: { date: Date; text: string; type: "note" | "system" }[] = [];
  const parts = notes.split("\n---\n");
  for (const part of parts) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const match = trimmed.match(/^\[(\d{2}\s\w{3}\s\d{4},\s\d{2}:\d{2}\s[APM]{2})\]\s(.+)$/s);
    if (match) {
      const date = new Date(match[1]);
      const text = match[2].trim();
      const isSystem = text.startsWith("[") && text.endsWith("]");
      entries.push({ date: isNaN(date.getTime()) ? new Date() : date, text, type: isSystem ? "system" : "note" });
    } else {
      entries.push({ date: new Date(), text: trimmed, type: "note" });
    }
  }
  return entries.sort((a, b) => b.date.getTime() - a.date.getTime());
}

function formatCurrency(amount: number | null | undefined): string {
  if (!amount) return "—";
  if (amount >= 10000000) return `₹${(amount / 10000000).toFixed(1)}Cr`;
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(1)}L`;
  if (amount >= 1000) return `₹${(amount / 1000).toFixed(0)}K`;
  return `₹${amount.toLocaleString("en-IN")}`;
}

function getSourceIcon(source: string) {
  const s = (source || "").toLowerCase();
  if (s === "website") return <GlobeIcon />;
  if (s === "whatsapp") return <MessageCircle size={14} className="text-green-600" />;
  if (["call", "telephony", "phone"].includes(s)) return <Phone size={14} className="text-blue-500" />;
  if (["instagram", "facebook", "social", "meta"].includes(s)) return <ShareIcon />;
  return <GlobeIcon />;
}

function GlobeIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-blue-500">
      <circle cx="12" cy="12" r="10" /><line x1="2" y1="12" x2="22" y2="12" />
      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
    </svg>
  );
}

function ShareIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-purple-500">
      <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" /><polyline points="16 6 12 2 8 6" /><line x1="12" y1="2" x2="12" y2="15" />
    </svg>
  );
}

interface TimelineEntry {
  id: string;
  date: Date;
  text: string;
  type: "note" | "system" | "site_visit" | "status_change" | "call" | "document";
  meta?: string;
}

export default function LeadDetails() {
  const { token, user } = useAuth();
  const { leadId } = useParams<{ leadId: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const [lead, setLead] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [toastType, setToastType] = useState<"success" | "error">("success");
  const [noteText, setNoteText] = useState("");
  const [savingNote, setSavingNote] = useState(false);
  const [sendingDoc, setSendingDoc] = useState<string | null>(null);
  const [showCallModal, setShowCallModal] = useState(false);
  const [siteVisits, setSiteVisits] = useState<any[]>([]);
  const [showFollowUpPicker, setShowFollowUpPicker] = useState(false);
  const [followUpDate, setFollowUpDate] = useState("");
  const [followUpTime, setFollowUpTime] = useState("");
  const [viewVisitDetails, setViewVisitDetails] = useState<any>(null);
  const [followUps, setFollowUps] = useState<any[]>([]);
  const [activities, setActivities] = useState<any[]>([]);
  const [showCompleteModal, setShowCompleteModal] = useState(false);
  const [completingFollowUp, setCompletingFollowUp] = useState<any>(null);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [editingProperty, setEditingProperty] = useState(false);
  const [editPropertyValues, setEditPropertyValues] = useState<Record<string, any>>({});
  const [savingProperty, setSavingProperty] = useState(false);
  const [editingContact, setEditingContact] = useState(false);
  const [editContactValues, setEditContactValues] = useState<Record<string, any>>({});
  const [savingContact, setSavingContact] = useState(false);
  const [inventoryUnits, setInventoryUnits] = useState<any[]>([]);
  const [leadSoldFlatSlNo, setLeadSoldFlatSlNo] = useState<number | null>(null);

  const state = location.state as { status?: string; source?: string; openSchedule?: boolean; openComplete?: boolean } | undefined;
  const basePath = state?.status === "completed" ? "/completed-leads" : "/pending-leads";

  const sourceLabels: Record<string, string> = {
    website: "Website", whatsapp: "WhatsApp", call: "Phone Calls", telephony: "Phone Calls",
    instagram: "Social Media", facebook: "Social Media", social: "Social Media", meta: "Social Media", manual: "Manual Entry",
    walkin: "Walk-in", past_walkin: "Past Walk-in",
  };
  const rawSource = lead?.sourceChannel || state?.source || "website";
  const sourceLabel = sourceLabels[rawSource.toLowerCase()] || rawSource;

  useEffect(() => {
    if (!token || !leadId) return;
    const controller = new AbortController();
    setLoading(true);
    Promise.all([
      apiService.getLead(token, parseInt(leadId)),
      apiService.getSiteVisits(token, { leadId }).catch(() => []),
      apiService.getLeadFollowUps(token, parseInt(leadId)).catch(() => []),
      apiService.getLeadActivities(token, parseInt(leadId)).catch(() => []),
    ]).then(([l, visits, fus, acts]) => {
      if (controller.signal.aborted) return;
      setLead(l);
      setSiteVisits(Array.isArray(visits) ? visits : []);
      setFollowUps(Array.isArray(fus) ? fus : []);
      setActivities(Array.isArray(acts) ? acts : []);
      if (state?.openSchedule) setScheduleModalOpen(true);
      if (state?.openComplete) setModalOpen(true);
    }).catch(() => setLead(null)).finally(() => setLoading(false));
    return () => controller.abort();
  }, [token, leadId]);

  useEffect(() => {
    if (!token) return;
    apiService.getInventoryUnits(token).then((apiUnits: any[]) => {
      const statusMap = new Map(apiUnits.map((u: any) => [u.slNo, u]));
      const merged = INVENTORY_UNITS.map((u) => {
        const apiU = statusMap.get(u.slNo);
        return apiU ? { ...u, status: apiU.status, buyerName: apiU.buyerName, buyerPhone: apiU.buyerPhone } : u;
      });
      setInventoryUnits(merged);
    }).catch(() => {
      setInventoryUnits(INVENTORY_UNITS);
    });
  }, [token]);

  const showToast = (msg: string, type: "success" | "error" = "success") => {
    setToastType(type);
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  };

  const handleComplete = async (completionStage: string, notes: string, selectedFlatSlNo?: number) => {
    if (!token || !lead) return;
    const statusMap: Record<string, number> = { Closed: 9, Lost: 10 };
    const stageVal = statusMap[completionStage];
    if (stageVal) {
      try {
        const flatToSet = selectedFlatSlNo && completionStage === "Closed" ? selectedFlatSlNo : null;
        await apiService.updateLeadStatus(token, lead.id, stageVal, flatToSet);
        if (flatToSet) {
          await apiService.updateInventoryUnitStatus(token, flatToSet, "sold", lead.name, lead.mobileNumber);
          setLeadSoldFlatSlNo(flatToSet);
        }
        setModalOpen(false);
        setLead({ ...lead, status: stageVal, inventorySlNo: flatToSet });
        showToast("Lead completed successfully");
      } catch { showToast("Failed to update lead", "error"); }
    }
  };

  const handleMoveToPending = async () => {
    if (!token || !lead) return;
    if (!window.confirm("Move this lead back to Pending? This will revert the status to Contacted.")) return;
    setIsUpdatingStatus(true);
    const flatToFree = leadSoldFlatSlNo ?? lead?.inventorySlNo ?? null;
    try {
      await apiService.updateLeadStatus(token, lead.id, 2, null);
      if (flatToFree !== null) {
        try {
          await apiService.updateInventoryUnitStatus(token, flatToFree, "available");
        } catch { showToast("Lead moved but failed to free up the flat", "error"); }
        setLeadSoldFlatSlNo(null);
      }
      setLead({ ...lead, status: 2, inventorySlNo: null });
      showToast("Lead moved back to Pending");
    } catch { showToast("Failed to update lead", "error"); }
    finally { setIsUpdatingStatus(false); }
  };

  function handleDownloadPdf() {
    if (!lead) return;
    generateLeadPdf(wizardData || {}, { lead, activities, sourceLabel, statusLabel: stageStr });
  }

  function addNote() {
    if (!noteText.trim() || !token || !lead) return;
    setSavingNote(true);
    const timestamp = new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
    const entry = `[${timestamp}] ${noteText.trim()}`;
    apiService.addLeadNote(token, lead.id, entry).then(() => {
      setLead({ ...lead, notes: lead.notes ? `${entry}\n---\n${lead.notes}` : entry });
      setNoteText("");
      showToast("Note added");
      apiService.getLeadActivities(token, lead.id).then((acts) => {
        setActivities(Array.isArray(acts) ? acts : []);
      }).catch(() => {});
    }).catch(() => showToast("Failed to add note", "error")).finally(() => setSavingNote(false));
  }

  async function sendDocument(type: string) {
    if (!token || !lead) return;
    setSendingDoc(type);
    try {
      const res = await apiService.sendDocumentToLead(token, lead.id, type) as any;
      showToast(res?.success === false ? (res.message || "Failed to send.") : `${type.replace("_", " ")} sent via WhatsApp!`);
    } catch (err: any) {
      let msg = err?.message || "Failed to send.";
      try { const parsed = JSON.parse(msg); if (parsed?.message) msg = parsed.message; } catch {}
      showToast(msg, "error");
    }
    setSendingDoc(null);
  }

  const handleSetFollowUp = async () => {
    if (!token || !lead || !followUpDate) return;
    const dateStr = `${followUpDate}T${followUpTime || "10:00"}:00`;
    try {
      await apiService.setLeadFollowUp(token, lead.id, dateStr);
      setLead({ ...lead, followUpDate: dateStr });
      setShowFollowUpPicker(false);
      showToast("Follow-up scheduled");
    } catch { showToast("Failed to set follow-up", "error"); }
  };

  const refreshAfterComplete = async () => {
    if (!token || !lead) return;
    try {
      const fus = await apiService.getLeadFollowUps(token, lead.id).catch(() => []);
      setFollowUps(Array.isArray(fus) ? fus : []);
      const updatedLead = await apiService.getLead(token, lead.id);
      setLead(updatedLead);
      const acts = await apiService.getLeadActivities(token, lead.id).catch(() => []);
      setActivities(Array.isArray(acts) ? acts : []);
      setShowCompleteModal(false);
      setCompletingFollowUp(null);
      showToast("Follow-up completed");
    } catch {       showToast("Failed to refresh lead data", "error"); }
  };

  const startEditProperty = () => {
    if (!wizardData) return;
    setEditPropertyValues({
      propertyCategory: wizardData.propertyCategory || "",
      bhkConfiguration: wizardData.bhkConfiguration || "",
      floorPreference: wizardData.floorPreference || "",
      facingPreference: wizardData.facingPreference || "",
      requiredTower: wizardData.requiredTower || "",
      parkingRequired: wizardData.parkingRequired || "",
    });
    setEditingProperty(true);
  };

  const saveProperty = async () => {
    if (!token || !lead) return;
    setSavingProperty(true);
    try {
      const merged = { ...(wizardData || {}), ...editPropertyValues };
      Object.keys(merged).forEach((k) => {
        if (merged[k] === "" || merged[k] === null || merged[k] === undefined) delete merged[k];
      });
      await apiService.updateLeadWizardData(token, lead.id, merged);
      setLead({ ...lead, wizardData: JSON.stringify(merged) });
      setEditingProperty(false);
      showToast("Property requirements updated");
    } catch { showToast("Failed to update", "error"); }
    setSavingProperty(false);
  };

  const startEditContact = () => {
    if (!wizardData) return;
    const seed: Record<string, any> = {};
    contactFields.forEach((k) => {
      seed[k] = wizardData[k] ?? "";
    });
    setEditContactValues(seed);
    setEditingContact(true);
  };

  const saveContact = async () => {
    if (!token || !lead) return;
    setSavingContact(true);
    try {
      const merged = { ...(wizardData || {}), ...editContactValues };
      Object.keys(merged).forEach((k) => {
        if (merged[k] === "" || merged[k] === null || merged[k] === undefined) delete merged[k];
      });
      merged.fullName = [editContactValues.firstName, editContactValues.lastName]
        .map((p) => p?.trim())
        .filter(Boolean)
        .join(" ");

      await apiService.updateLeadWizardData(token, lead.id, merged);

      const firstName = editContactValues.firstName || wizardData?.firstName || "";
      const lastName = editContactValues.lastName || wizardData?.lastName || "";
      const fullName = [firstName, lastName].map((p) => p?.trim()).filter(Boolean).join(" ");
      const contactNo = editContactValues.contactNumber !== undefined ? editContactValues.contactNumber : lead.mobileNumber;
      const email = editContactValues.emailAddress !== undefined ? editContactValues.emailAddress : lead.email;
      const city = editContactValues.currentResidenceArea !== undefined ? editContactValues.currentResidenceArea : lead.city;

      const payload = {
        name: fullName || lead.name,
        mobileNumber: contactNo || lead.mobileNumber || "",
        email: email ?? null,
        city: city ?? null,
        budget: lead.budget ?? null,
        requirementType: lead.requirementType ?? 2,
        leadType: lead.leadType ?? 2,
        quality: lead.quality ?? null,
        sourceChannel: editContactValues.enquiryChannel ?? lead.sourceChannel ?? null,
        campaignId: lead.campaignId ?? null,
        adSource: lead.adSource ?? null,
        utmData: lead.utmData ?? null,
        notes: lead.notes ?? null,
        wizardData: JSON.stringify(merged),
      };
      await apiService.updateLead(token, lead.id, payload);

      setLead((prev: any) => prev ? { ...prev, ...payload, wizardData: JSON.stringify(merged) } : prev);
      setEditingContact(false);
      showToast("Contact details updated");
    } catch { showToast("Failed to update contact details", "error"); }
    setSavingContact(false);
  };

  const timelineEntries: TimelineEntry[] = [];

  if (lead) {
    const noteEntries = parseNotesToEntries(lead.notes);
    for (const n of noteEntries) {
      const isCall = n.text.toLowerCase().includes("follow-up call");
      const isDoc = n.text.toLowerCase().includes("sent");
      const isStatus = n.text.toLowerCase().includes("status changed");
      timelineEntries.push({
        id: `note-${n.date.getTime()}-${Math.random()}`,
        date: n.date,
        text: n.text,
        type: isStatus ? "status_change" : isCall ? "call" : isDoc ? "document" : n.type === "system" ? "system" : "note",
      });
    }

  }

  timelineEntries.sort((a, b) => b.date.getTime() - a.date.getTime());

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto space-y-5 p-4 lg:p-0">
        <div className="h-5 w-32 bg-gray-200 rounded animate-pulse" />
        <div className="h-36 bg-white rounded-2xl border border-blue-100/60 animate-pulse p-6 space-y-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-gray-200" />
            <div className="space-y-2">
              <div className="h-6 w-48 bg-gray-200 rounded" />
              <div className="h-4 w-32 bg-gray-100 rounded" />
            </div>
          </div>
          <div className="flex gap-3">
            <div className="h-8 w-24 bg-gray-100 rounded-full" />
            <div className="h-8 w-20 bg-gray-100 rounded-full" />
          </div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 space-y-5">
            <div className="h-48 bg-white rounded-2xl border border-blue-100/60 animate-pulse" />
            <div className="h-64 bg-white rounded-2xl border border-blue-100/60 animate-pulse" />
          </div>
          <div className="space-y-5">
            <div className="h-40 bg-white rounded-2xl border border-blue-100/60 animate-pulse" />
            <div className="h-52 bg-white rounded-2xl border border-blue-100/60 animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (!lead) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <AlertTriangle size={48} className="text-gray-300 mb-4" />
        <h2 className="text-xl font-semibold text-gray-900">Lead Not Found</h2>
        <p className="text-gray-500 mt-1">This lead doesn't exist or was removed.</p>
        <button onClick={() => navigate("/dashboard")} className="mt-4 px-4 py-2 text-sm font-medium text-blue-600 border border-blue-300 rounded-lg hover:bg-blue-50 transition-colors">
          Back to Dashboard
        </button>
      </div>
    );
  }

  const stageStr = LeadStatusLabels[lead.status as keyof typeof LeadStatusLabels] || `Status ${lead.status}`;
  const isCompleted = normalizeStatus(lead.status) >= 8;
  const createdDate = lead.createdAt ? new Date(lead.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—";
  const daysSinceCreation = lead.createdAt ? Math.floor((Date.now() - new Date(lead.createdAt).getTime()) / 86400000) : 0;
  const wizardData = parseWizardData(lead.wizardData);

  const contactFields = ["firstName", "lastName", "contactNumber", "whatsappNumber", "emailAddress", "currentResidenceArea", "enquiryChannel", "dateOfEnquiry", "leadCategory", "occupationType"];
  const propertyFields = ["propertyCategory", "bhkConfiguration", "floorPreference", "facingPreference", "requiredTower", "parkingRequired"];
  const timelineFields = ["expectedMoveInDate", "visitStatus", "postVisitFeedback", "dealStatus", "remarks"];

  const renderSection = (icon: React.ReactNode, title: string, keys: string[]) => {
    if (!wizardData) return null;
    const hasAny = keys.some((k) => wizardData[k] !== null && wizardData[k] !== undefined && wizardData[k] !== "");
    if (!hasAny) return null;
    return (
      <Card title={title}>
        <div className="space-y-0">
          {keys.map((k) => wizardData[k] !== null && wizardData[k] !== undefined && wizardData[k] !== "" ? (
            <WizardFieldRow key={k} fieldKey={k} value={wizardData[k]} />
          ) : null)}
        </div>
      </Card>
    );
  };

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      {/* Toast */}
      {toast && (
        <div className={`fixed top-4 right-4 z-50 flex items-center gap-2 px-4 py-3 rounded-lg shadow-lg ${
          toastType === "success" ? "bg-green-600 text-white" : "bg-red-600 text-white"
        }`}>
          {toastType === "success" ? <CheckCircle size={18} /> : <AlertTriangle size={18} />}
          <span className="text-sm font-medium">{toast}</span>
          <button onClick={() => setToast(null)} className="ml-2 hover:opacity-70"><X size={16} /></button>
        </div>
      )}

      {/* Call Modal */}
      {showCallModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 text-center shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="w-14 h-14 rounded-full bg-blue-100 flex items-center justify-center mx-auto mb-4">
              <PhoneCall size={28} className="text-blue-500" />
            </div>
            <p className="text-sm text-gray-500 mb-1">Call</p>
            <a href={`tel:${lead.mobileNumber}`} className="text-3xl font-bold text-gray-900 tracking-wide block mb-2">
              {lead.mobileNumber}
            </a>
            <p className="text-xs text-gray-400 mb-5">Follow-up Call</p>
            <div className="flex gap-2">
              <button
                onClick={async () => {
                  if (token && lead) {
                    const now = new Date().toISOString();
                    apiService.setLeadFollowUp(token, lead.id, now).catch(() => {});
                    const timestamp = new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
                    const entry = `[${timestamp}] [Follow-up call initiated]`;
                    apiService.addLeadNote(token, lead.id, entry).then(() => {
                      setLead({ ...lead, followUpDate: now, notes: lead.notes ? `${entry}\n---\n${lead.notes}` : entry });
                    }).catch(() => {});
                  }
                  window.open(`tel:${lead.mobileNumber}`, "_self");
                  setShowCallModal(false);
                }}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-green-600 text-white text-sm font-medium rounded-lg hover:bg-green-700 transition-colors"
              >
                <PhoneCall size={16} /> Call Now
              </button>
              <button onClick={() => setShowCallModal(false)} className="flex-1 px-4 py-2.5 text-sm font-medium text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors">Close</button>
            </div>
          </div>
        </div>
      )}

      <CompleteLeadModal open={modalOpen} onClose={() => setModalOpen(false)} onConfirm={handleComplete} inventoryUnits={inventoryUnits} leadWizardData={wizardData} />
      <ScheduleSiteVisitModal
        open={scheduleModalOpen}
        onClose={() => setScheduleModalOpen(false)}
        leadId={lead.id}
        leadName={lead.name}
        assignedToUserId={lead.assignedToUserId}
        onScheduled={() => { showToast("Site visit scheduled!"); }}
      />

      {/* Visit Details Modal */}
      {viewVisitDetails && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <CheckCircle size={18} className="text-emerald-500" />
                <h3 className="text-base font-semibold text-gray-900">Completed Visit Details</h3>
              </div>
              <button onClick={() => setViewVisitDetails(null)} className="p-1 rounded-lg hover:bg-gray-100"><X size={18} /></button>
            </div>
            <div className="px-6 py-4 space-y-4 max-h-[70vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-xs text-gray-400">Lead</p>
                  <p className="font-medium text-gray-900">{lead?.name || "—"}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-400">Field Executive</p>
                  <p className="font-medium text-gray-900">{viewVisitDetails.fieldAssociate?.fullName || "—"}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-400">Scheduled</p>
                  <p className="font-medium text-gray-900">
                    {viewVisitDetails.scheduledAt ? new Date(viewVisitDetails.scheduledAt).toLocaleString("en-IN", { weekday: "short", day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—"}
                    {viewVisitDetails.durationMinutes ? ` · ${viewVisitDetails.durationMinutes} min` : ""}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-400">Completed</p>
                  <p className="font-medium text-gray-900">
                    {viewVisitDetails.completedAt ? new Date(viewVisitDetails.completedAt).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) : "—"}
                  </p>
                </div>
                <div className="col-span-2">
                  <p className="text-xs text-gray-400">Meeting Point</p>
                  <p className="font-medium text-gray-900">{viewVisitDetails.meetingPoint || "—"}</p>
                </div>
              </div>

              <div className="border-t border-gray-100 pt-4 space-y-3">
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Field Executive Report</p>

                <div className="flex flex-wrap items-center gap-2">
                  {viewVisitDetails.clientReaction && (
                    <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200">
                      {viewVisitDetails.clientReaction}
                    </span>
                  )}
                  {viewVisitDetails.clientRating ? (
                    <span className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star key={n} size={16} className={n <= viewVisitDetails.clientRating ? "text-yellow-400 fill-yellow-400" : "text-gray-200"} />
                      ))}
                      <span className="ml-1 text-xs text-gray-500">{viewVisitDetails.clientRating}/5</span>
                    </span>
                  ) : (
                    <span className="text-xs text-gray-400">No rating provided</span>
                  )}
                </div>

                {viewVisitDetails.feedback && (
                  <div className="bg-blue-50 rounded-lg px-4 py-3">
                    <p className="text-xs font-medium text-blue-700 mb-1">Client Feedback</p>
                    <p className="text-sm text-gray-800">{viewVisitDetails.feedback}</p>
                  </div>
                )}

                {viewVisitDetails.remarks && viewVisitDetails.remarks !== viewVisitDetails.feedback && (
                  <div className="bg-gray-50 rounded-lg px-4 py-3">
                    <p className="text-xs font-medium text-gray-500 mb-1">Remarks</p>
                    <p className="text-sm text-gray-800">{viewVisitDetails.remarks}</p>
                  </div>
                )}

                {viewVisitDetails.latitude != null && viewVisitDetails.longitude != null && (
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <MapPin size={14} className="text-gray-400 shrink-0" />
                    <span>{viewVisitDetails.latitude}, {viewVisitDetails.longitude}</span>
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${viewVisitDetails.latitude},${viewVisitDetails.longitude}`}
                      target="_blank" rel="noreferrer"
                      className="text-xs text-blue-600 hover:underline"
                    >Open map</a>
                  </div>
                )}
              </div>
            </div>
            <div className="px-6 py-3 border-t border-gray-100 flex justify-end">
              <button onClick={() => setViewVisitDetails(null)} className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors">Close</button>
            </div>
          </div>
        </div>
      )}

      {/* Follow-up Picker Modal */}
      {!isCompleted && showFollowUpPicker && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-semibold text-gray-900 mb-1">Set Follow-up Reminder</h3>
            <p className="text-sm text-gray-500 mb-4">Choose date and time for the next follow-up.</p>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Date</label>
                <input type="date" value={followUpDate} onChange={(e) => setFollowUpDate(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Time</label>
                <input type="time" value={followUpTime} onChange={(e) => setFollowUpTime(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" />
              </div>
              <div className="flex gap-2 pt-2">
                <button onClick={() => setShowFollowUpPicker(false)} className="flex-1 px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors">Cancel</button>
                <button onClick={handleSetFollowUp} disabled={!followUpDate}
                  className="flex-1 px-4 py-2 text-sm font-medium text-white bg-blue-500 rounded-lg hover:bg-blue-600 disabled:opacity-50 transition-colors">Set Reminder</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Complete Follow-up Modal */}
      <CompleteFollowUpModal
        isOpen={showCompleteModal && !!completingFollowUp}
        leadId={lead.id}
        followUpId={completingFollowUp?.id ?? 0}
        scheduledFor={completingFollowUp?.scheduledFor ?? ""}
        onClose={() => { setShowCompleteModal(false); setCompletingFollowUp(null); }}
        onComplete={refreshAfterComplete}
      />

      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-sm text-gray-500">
        <Link to="/dashboard" className="hover:text-blue-600 transition-colors">Dashboard</Link>
        <ChevronRight size={12} className="text-gray-300" />
        <Link to={basePath} className="hover:text-blue-600 transition-colors">Leads</Link>
        <ChevronRight size={12} className="text-gray-300" />
        <span className="text-gray-900 font-medium truncate">{lead.name}</span>
      </nav>

      {/* Back + Action */}
      <div className="flex items-center justify-between">
        <button onClick={() => navigate(-1)} className="flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-blue-600 transition-colors group">
          <ArrowLeft size={16} className="group-hover:-translate-x-0.5 transition-transform" /> Back
        </button>
        <button onClick={handleDownloadPdf} className="flex items-center gap-2 px-4 py-2 border border-blue-200 text-blue-600 hover:bg-blue-50 hover:border-blue-300 text-sm font-medium rounded-lg transition-colors">
          <FileDown size={16} /> Download PDF
        </button>
        {isCompleted ? (
          <button onClick={handleMoveToPending} disabled={isUpdatingStatus} className="flex items-center gap-2 px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white text-sm font-medium rounded-lg transition-colors shadow-sm shadow-amber-500/20 disabled:opacity-50">
            {isUpdatingStatus ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />} Move to Pending
          </button>
        ) : (
          <button onClick={() => setModalOpen(true)} className="flex items-center gap-2 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white text-sm font-medium rounded-lg transition-colors shadow-sm shadow-blue-500/20">
            <CheckCircle size={16} /> Complete Lead
          </button>
        )}
      </div>

      {/* ── Profile Header Card ── */}
      <div className="bg-white rounded-2xl border border-blue-100/60 shadow-sm p-6">
        <div className="flex flex-col sm:flex-row sm:items-start gap-4">
          {/* Avatar */}
          <div className="w-14 h-14 rounded-full bg-blue-100 flex items-center justify-center shrink-0 ring-2 ring-blue-50">
            <span className="text-xl font-bold text-blue-600">{lead.name?.charAt(0)?.toUpperCase()}</span>
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
              <h1 className="text-2xl font-bold text-gray-900 truncate">{lead.name}</h1>
              {(lead as any).isImported && (
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-700">
                  Past visit
                </span>
              )}
              <StatusBadge stage={stageStr} />
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 mt-2">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700">
                {getSourceIcon(lead.sourceChannel || state?.source || "")}
                <span className="ml-1">{sourceLabel}</span>
              </span>
              {wizardData?.leadCategory && (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700">
                  {toTitleCase(wizardData.leadCategory)}
                </span>
              )}
              <span className="text-xs text-gray-400 flex items-center gap-1">
                <Calendar size={12} /> Created {createdDate} · {daysSinceCreation === 0 ? "Today" : daysSinceCreation === 1 ? "Yesterday" : `${daysSinceCreation} days ago`}
              </span>
            </div>

            {/* Info chips */}
            <div className="flex flex-wrap gap-x-6 gap-y-2 mt-4">
              <div className="flex items-center gap-1.5 text-sm text-gray-600">
                <Phone size={14} className="text-gray-400" />
                <a href={`tel:${lead.mobileNumber}`} className="hover:text-blue-600 transition-colors">{lead.mobileNumber}</a>
              </div>
              {lead.email && (
                <div className="flex items-center gap-1.5 text-sm text-gray-600">
                  <Mail size={14} className="text-gray-400" />
                  <span>{lead.email}</span>
                </div>
              )}
              {lead.budget && (
                <div className="flex items-center gap-1.5 text-sm text-gray-600">
                  <DollarSign size={14} className="text-gray-400" />
                  <span className="font-semibold text-gray-900">{formatCurrency(lead.budget)}</span>
                </div>
              )}
              {lead.city && (
                <div className="flex items-center gap-1.5 text-sm text-gray-600">
                  <MapPin size={14} className="text-gray-400" />
                  <span>{lead.city}</span>
                </div>
              )}
              {(() => {
                const closedFlat = inventoryUnits.find((u) => u.slNo === lead.inventorySlNo);
                if (!closedFlat) return null;
                return (
                  <button
                    onClick={() => navigate(`/inventory`)}
                    className="flex items-center gap-1.5 text-sm font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1 hover:bg-emerald-100 transition-colors"
                    title="Flat closed with this lead"
                  >
                    <Home size={14} />
                    Closed Flat: {closedFlat.unitNo}
                  </button>
                );
              })()}
              {lead.assignedToUser?.fullName && (
                <div className="flex items-center gap-1.5 text-sm text-gray-600">
                  <User size={14} className="text-gray-400" />
                  <span>Assigned to <span className="font-medium text-gray-900">{lead.assignedToUser.fullName}</span></span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ── Closed Flat Details ── */}
      {isCompleted && (() => {
        const closedFlat = inventoryUnits.find((u) => u.slNo === lead.inventorySlNo);
        if (!closedFlat) return null;
        return (
          <div className="rounded-2xl border border-emerald-200 bg-gradient-to-r from-emerald-50 to-white shadow-sm p-5">
            <div className="flex items-center gap-2 mb-4">
              <Home size={20} className="text-emerald-500" />
              <h2 className="text-lg font-semibold text-gray-900">Closed Flat</h2>
              <span className="ml-auto px-2.5 py-0.5 rounded-full text-xs font-semibold text-emerald-700 bg-emerald-100">Sold</span>
            </div>
            <div className="flex items-center gap-5 flex-wrap">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-white border border-emerald-200 flex items-center justify-center">
                  <Home size={22} className="text-[#367EC1]" />
                </div>
                <div>
                  <p className="text-lg font-bold text-[#367EC1]">{closedFlat.unitNo}</p>
                  <p className="text-xs text-gray-500">{closedFlat.unitType}</p>
                </div>
              </div>
              <div className="flex items-center gap-5 text-sm text-gray-600 flex-wrap">
                {closedFlat.floorNo !== undefined && (
                  <span className="flex items-center gap-1.5">
                    <Layers size={14} className="text-gray-400" /> Floor {closedFlat.floorNo}
                  </span>
                )}
                {closedFlat.carpetArea && (
                  <span className="flex items-center gap-1.5">
                    <Home size={14} className="text-gray-400" /> {closedFlat.carpetArea} sqft
                  </span>
                )}
                {closedFlat.facing && (
                  <span className="flex items-center gap-1.5">
                    <Compass size={14} className="text-gray-400" /> {closedFlat.facing}
                  </span>
                )}
              </div>
            </div>
            <div className="mt-4 pt-3 border-t border-emerald-100">
              <p className="text-xs text-gray-500">
                Purchased by <span className="font-medium text-gray-900">{lead.name}</span>
                {lead.mobileNumber ? ` · ${lead.mobileNumber}` : ""}
              </p>
            </div>
          </div>
        );
      })()}

      {/* ── Site Visit Details ── */}
      {!isCompleted && (wizardData?.visitStatus === "scheduled" || wizardData?.visitStatus === "not_required" || siteVisits.length > 0) && (() => {
        const normStatus = (s: any) => { const n = Number(s); return isNaN(n) ? String(s) : n; };
        const isPending = (wizardData?.visitStatus === "scheduled") && !siteVisits.some((s: any) => { const st = normStatus(s.status); return st === 1 || st === 2 || st === 3 || st === "Scheduled" || st === "Assigned" || st === "InProgress"; });
        const isNotRequiredNoVisits = wizardData?.visitStatus === "not_required" && siteVisits.length === 0;
        const sv = isPending ? null : siteVisits.sort((a: any, b: any) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime())[0];
        if (!sv && !isPending && !isNotRequiredNoVisits) return null;
        if (isNotRequiredNoVisits) {
          return (
            <div className="rounded-2xl border border-dashed border-gray-300 bg-gray-50 p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CalendarCheck size={20} className="text-gray-400" />
                  <div>
                    <h2 className="text-sm font-semibold text-gray-700">Site Visit Not Scheduled</h2>
                    <p className="text-xs text-gray-500">Marked as "Not Required" — you can still schedule one.</p>
                  </div>
                </div>
                <button onClick={() => setScheduleModalOpen(true)} className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-600 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors">
                  <CalendarCheck size={14} /> Schedule Site Visit
                </button>
              </div>
            </div>
          );
        }
        const st = normStatus(sv?.status);
        const svDate = isPending ? (lead.followUpDate ? new Date(lead.followUpDate) : null) : (sv?.scheduledAt ? new Date(sv.scheduledAt) : null);
        const svStatusLabel = !sv ? "" : st === 1 || st === "Scheduled" ? "Scheduled" : st === 2 || st === "Assigned" ? "Assigned" : st === 3 || st === "InProgress" ? "In Progress" : st === 4 || st === "Completed" ? "Completed" : "Cancelled";
        const svStatusColor = !sv ? "" : st === 5 || st === "Cancelled" ? "text-red-600 bg-red-50" : st === 4 || st === "Completed" ? "text-emerald-600 bg-emerald-50" : "text-blue-600 bg-blue-50";
        const isCompleted = st === 4 || st === "Completed";
        const isCancelled = st === 5 || st === "Cancelled";
        return (
          <div className={`rounded-2xl border shadow-sm p-5 ${isPending ? "bg-amber-50 border-amber-200" : isCancelled ? "bg-red-50 border-red-200" : isCompleted ? "bg-emerald-50 border-emerald-200" : "bg-gradient-to-r from-blue-50 to-white border-blue-200"}`}>
            <div className="flex items-center gap-2 mb-4">
              <CalendarCheck size={20} className={isPending ? "text-amber-500" : isCancelled ? "text-red-500" : isCompleted ? "text-emerald-500" : "text-blue-500"} />
              <h2 className="text-lg font-semibold text-gray-900">{isPending ? "Pending Site Visit" : isCancelled ? "Cancelled Site Visit" : isCompleted ? "Completed Site Visit" : "Scheduled Site Visit"}</h2>
              {!isPending && sv && (
                <span className={`ml-auto px-2.5 py-0.5 rounded-full text-xs font-semibold ${svStatusColor}`}>{svStatusLabel}</span>
              )}
              {isPending && <span className="ml-auto px-2.5 py-0.5 rounded-full text-xs font-semibold text-amber-700 bg-amber-100">Pending</span>}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3 text-sm">
              {svDate && (
                <div className="flex items-center gap-2">
                  <Calendar size={16} className="text-gray-400 shrink-0" />
                  <span className="text-gray-600">
                    {svDate.toLocaleDateString("en-IN", { weekday: "short", day: "2-digit", month: "short", year: "numeric" })}
                  </span>
                </div>
              )}
              {svDate && (
                <div className="flex items-center gap-2">
                  <Clock size={16} className="text-gray-400 shrink-0" />
                  <span className="text-gray-600">
                    {svDate.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
                    {!isPending && sv?.durationMinutes ? ` · ${sv.durationMinutes} min` : ""}
                  </span>
                </div>
              )}
              {isPending ? (
                <div className="flex items-center gap-2">
                  <Clock size={16} className="text-amber-400 shrink-0" />
                  <span className="text-amber-700 font-medium">Site visit is pending</span>
                </div>
              ) : sv?.fieldAssociate?.fullName ? (
                <div className="flex items-center gap-2">
                  <User size={16} className="text-gray-400 shrink-0" />
                  <span className="text-gray-600"><span className="text-gray-500">Field Executive:</span> {sv.fieldAssociate.fullName}</span>
                </div>
              ) : null}
              {!isPending && sv?.meetingPoint && (
                <div className="flex items-center gap-2">
                  <MapPin size={16} className="text-gray-400 shrink-0" />
                  <span className="text-gray-600 truncate">{sv.meetingPoint}</span>
                </div>
              )}
            </div>
            <div className="flex items-center gap-2 mt-4 pt-3 border-t border-blue-100">
              {isCompleted && sv ? (
                <button onClick={() => setViewVisitDetails(sv)} className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 transition-colors">
                  <Eye size={14} /> View Details
                </button>
              ) : (
                <button onClick={() => setScheduleModalOpen(true)} className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-600 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors">
                  Reschedule
                </button>
              )}
            </div>
          </div>
        );
      })()}

      {/* ── Main Grid ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

        {/* Left Column - Lead Data */}
        <div className="lg:col-span-2 space-y-5">

          {/* Quick Actions */}
          {!isCompleted && <Card title="Quick Actions">
            <div className="grid grid-cols-4 gap-2">
              <button onClick={() => sendDocument("brochure")} disabled={sendingDoc === "brochure"} className="p-3 border border-gray-200 rounded-xl text-left hover:border-emerald-300 hover:bg-emerald-50 transition-all disabled:opacity-50 group">
                <p className="text-sm font-medium text-gray-900 flex items-center gap-2">
                  {sendingDoc === "brochure" ? <div className="w-4 h-4 border-2 border-gray-300 border-t-emerald-600 rounded-full animate-spin" /> : <MessageCircle size={16} className="text-emerald-600 group-hover:scale-110 transition-transform" />}
                  Send Brochure
                </p>
              </button>
              <button onClick={() => sendDocument("site_location")} disabled={sendingDoc === "site_location"} className="p-3 border border-gray-200 rounded-xl text-left hover:border-blue-300 hover:bg-blue-50 transition-all disabled:opacity-50 group">
                <p className="text-sm font-medium text-gray-900 flex items-center gap-2">
                  {sendingDoc === "site_location" ? <div className="w-4 h-4 border-2 border-gray-300 border-t-blue-600 rounded-full animate-spin" /> : <MapPin size={16} className="text-blue-600 group-hover:scale-110 transition-transform" />}
                  Send Location
                </p>
              </button>
              <button onClick={() => sendDocument("rera")} disabled={sendingDoc === "rera"} className="p-3 border border-gray-200 rounded-xl text-left hover:border-purple-300 hover:bg-purple-50 transition-all disabled:opacity-50 group">
                <p className="text-sm font-medium text-gray-900 flex items-center gap-2">
                  {sendingDoc === "rera" ? <div className="w-4 h-4 border-2 border-gray-300 border-t-purple-600 rounded-full animate-spin" /> : <BookOpen size={16} className="text-purple-600 group-hover:scale-110 transition-transform" />}
                  Send RERA
                </p>
              </button>
              <button onClick={() => setShowCallModal(true)} className="p-3 border border-gray-200 rounded-xl text-left hover:border-gray-300 hover:bg-gray-50 transition-all group">
                <p className="text-sm font-medium text-gray-900 flex items-center gap-2"><PhoneCall size={16} className="text-gray-400 group-hover:scale-110 transition-transform" /> Call Customer</p>
              </button>
            </div>
          </Card>}

          {/* Wizard Data Sections */}
          {wizardData ? (
            <div className="space-y-5">
              {(() => {
                const hasAnyContact = contactFields.some((k) => wizardData[k] !== null && wizardData[k] !== undefined && wizardData[k] !== "");
                if (!hasAnyContact && !editingContact) return null;
                const setContact = (key: string, val: string) => setEditContactValues((p) => ({ ...p, [key]: val }));
                return (
                  <Card title="Personal & Contact Details">
                    <div className="space-y-0">
                      {editingContact ? (
                        <>
                          <EditRowText fieldKey="firstName" value={editContactValues.firstName} onChange={setContact} />
                          <EditRowText fieldKey="lastName" value={editContactValues.lastName} onChange={setContact} />
                          <EditRowText fieldKey="contactNumber" value={editContactValues.contactNumber} onChange={setContact} type="tel" />
                          <EditRowText fieldKey="whatsappNumber" value={editContactValues.whatsappNumber} onChange={setContact} type="tel" />
                          <EditRowText fieldKey="emailAddress" value={editContactValues.emailAddress} onChange={setContact} type="email" />
                          <EditRowSelect fieldKey="enquiryChannel" value={editContactValues.enquiryChannel} onChange={setContact} options={[{ value: "Call", label: "Call" }, { value: "WhatsApp", label: "WhatsApp" }, { value: "Instagram", label: "Instagram" }, { value: "Facebook", label: "Facebook" }, { value: "Website", label: "Website" }, { value: "Walk-in", label: "Walk-in" }, { value: "past_walkin", label: "Past Walk-in" }]} placeholder="Select Channel" />
                          <EditRowText fieldKey="dateOfEnquiry" value={editContactValues.dateOfEnquiry} onChange={setContact} type="date" />
                          <EditRowChips fieldKey="leadCategory" value={editContactValues.leadCategory} onChange={setContact} options={[{ value: "HOT", label: "HOT" }, { value: "WARM", label: "WARM" }, { value: "COLD", label: "COLD" }]} />
                          <EditRowSelect fieldKey="occupationType" value={editContactValues.occupationType} onChange={setContact} options={[{ value: "Working Professional", label: "Working Professional" }, { value: "Business", label: "Business" }, { value: "Doctor", label: "Doctor" }, { value: "Engineer", label: "Engineer" }, { value: "Lawyer", label: "Lawyer" }, { value: "Govt Employee", label: "Govt Employee" }, { value: "IT Sector", label: "IT Sector" }, { value: "Other", label: "Other" }]} placeholder="Select Occupation" />

                          <div className="flex items-center gap-2 pt-3">
                            <button onClick={saveContact} disabled={savingContact}
                              className="flex items-center gap-1.5 px-4 py-2 bg-[#367EC1] text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50">
                              {savingContact ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                              {savingContact ? "Saving..." : "Save Changes"}
                            </button>
                            <button onClick={() => setEditingContact(false)}
                              className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
                              <XCircle size={14} />
                              Cancel
                            </button>
                          </div>
                        </>
                      ) : (
                        <>
                          {contactFields.map((k) => wizardData[k] !== null && wizardData[k] !== undefined && wizardData[k] !== "" ? (
                            <WizardFieldRow key={k} fieldKey={k} value={wizardData[k]} />
                          ) : null)}
                          <div className="pt-2 flex justify-end">
                            <button onClick={startEditContact}
                              className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-[#367EC1] hover:bg-blue-50 rounded-lg transition-colors">
                              <Pencil size={14} />
                              Edit
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  </Card>
                );
              })()}

              {/* Property Requirement — with edit mode */}
              {(() => {
                const hasAny = propertyFields.some((k) => wizardData[k] !== null && wizardData[k] !== undefined && wizardData[k] !== "");
                if (!hasAny && !editingProperty) return null;

                const vals = editingProperty ? editPropertyValues : wizardData;
                const cat = vals.propertyCategory || "";

                const bhkOpts = cat === "commercial" ? [] : cat ? [{ value: "2bhk", label: "2BHK" }, { value: "3bhk", label: "3BHK" }, { value: "4bhk", label: "4BHK" }] : [];
                const floorOpts = cat === "commercial"
                  ? [{ value: "ground", label: "Ground" }, { value: "1st", label: "1st" }]
                  : cat ? [{ value: "ground", label: "Ground" }, { value: "1st", label: "1st" }, { value: "2nd", label: "2nd" }, { value: "3rd", label: "3rd" }, { value: "4th", label: "4th" }, { value: "5th", label: "5th" }, { value: "6th", label: "6th" }, { value: "any", label: "Any" }] : [];
                const parkingOpts = getParkingOptions(cat, vals.bhkConfiguration);
                const towerOpts = ["A", "B", "C", "D", "E", "any"];
                const setProp = (key: string, val: string) => setEditPropertyValues((p) => ({ ...p, [key]: val }));

                return (
                  <Card title="Property Requirement">
                    <div className="space-y-0">
                      {editingProperty ? (
                        <>
                          <EditRowSelect fieldKey="propertyCategory" value={editPropertyValues.propertyCategory} onChange={setProp} options={[{ value: "residential", label: "Residential" }, { value: "commercial", label: "Commercial" }]} placeholder="Select Category" />
                          {cat && <EditRowSelect fieldKey="bhkConfiguration" value={editPropertyValues.bhkConfiguration} onChange={setProp} options={bhkOpts} placeholder="Select Config" />}
                          {cat && <EditRowSelect fieldKey="floorPreference" value={editPropertyValues.floorPreference} onChange={setProp} options={floorOpts} placeholder="Select Floor" />}
                          <EditRowSelect fieldKey="facingPreference" value={editPropertyValues.facingPreference} onChange={setProp} options={[{ value: "north", label: "North" }, { value: "south", label: "South" }, { value: "east", label: "East" }, { value: "west", label: "West" }, { value: "any", label: "Any" }]} placeholder="Select Facing" />
                          {cat && <EditRowChips fieldKey="requiredTower" value={editPropertyValues.requiredTower} onChange={setProp} options={towerOpts.map((t) => ({ value: t, label: t === "any" ? "Any" : `Tower ${t}` }))} />}
                          <EditRowSelect fieldKey="parkingRequired" value={editPropertyValues.parkingRequired} onChange={setProp} options={parkingOpts} placeholder="Select Parking" />

                          <div className="flex items-center gap-2 pt-3">
                            <button onClick={saveProperty} disabled={savingProperty}
                              className="flex items-center gap-1.5 px-4 py-2 bg-[#367EC1] text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50">
                              {savingProperty ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                              {savingProperty ? "Saving..." : "Save Changes"}
                            </button>
                            <button onClick={() => setEditingProperty(false)}
                              className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
                              <XCircle size={14} />
                              Cancel
                            </button>
                          </div>
                        </>
                      ) : (
                        <>
                          {propertyFields.map((k) => wizardData[k] !== null && wizardData[k] !== undefined && wizardData[k] !== "" ? (
                            <WizardFieldRow key={k} fieldKey={k} value={wizardData[k]} />
                          ) : null)}
                          <div className="pt-2 flex justify-end">
                            <button onClick={startEditProperty}
                              className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-[#367EC1] hover:bg-blue-50 rounded-lg transition-colors">
                              <Pencil size={14} />
                              Edit
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  </Card>
                );
              })()}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <Card title="Contact Details">
                <div className="space-y-0">
                  <FieldRow label="Phone" value={lead.mobileNumber || "—"} />
                  <FieldRow label="Email" value={lead.email || "—"} />
                  <FieldRow label="City" value={lead.city || "—"} />
                  <FieldRow label="Assigned To" value={lead.assignedToUser?.fullName || "—"} />
                </div>
              </Card>
              <Card title="Lead Details">
                <div className="space-y-0">
                  <FieldRow label="Lead Number" value={lead.leadNumber || "—"} />
                  <FieldRow label="Status" value={stageStr} />
                  <FieldRow label="Type" value={lead.leadType === 2 ? "Buyer" : lead.leadType === 1 ? "Owner" : "—"} />
                  <FieldRow label="Budget" value={lead.budget ? `₹${Number(lead.budget).toLocaleString("en-IN")}` : "—"} />
                </div>
              </Card>
            </div>
          )}

        </div>

        {/* Right Column - Sidebar */}
        <div className="space-y-5">

          {/* Summary Card */}
          <Card title="Summary">
            <div className="space-y-3">
              <div className="flex justify-between items-center py-2 border-b border-blue-50/60">
                <span className="text-sm text-gray-500">Lead Number</span>
                <span className="text-sm font-mono font-medium text-gray-900">{lead.leadNumber || "—"}</span>
              </div>

              <div className="flex justify-between items-center py-2 border-b border-blue-50/60">
                <span className="text-sm text-gray-500">Source</span>
                <span className="text-sm font-medium capitalize text-gray-900">{sourceLabel}</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-blue-50/60">
                <span className="text-sm text-gray-500">Days Active</span>
                <span className="text-sm font-medium text-gray-900">{daysSinceCreation === 0 ? "Today" : daysSinceCreation === 1 ? "Yesterday" : `${daysSinceCreation} days`}</span>
              </div>
              <div className="flex justify-between items-center py-2">
                <span className="text-sm text-gray-500">Assigned</span>
                <span className="text-sm font-medium text-gray-900">{siteVisits.find((s: any) => s.fieldAssociate?.fullName)?.fieldAssociate?.fullName || lead.assignedToUser?.fullName || "—"}</span>
              </div>
            </div>
          </Card>

          {/* Follow-up Card */}
          {!isCompleted && <Card title="Follow-up">
            <div className="space-y-3">
              {(() => {
                const fuDate = lead.followUpDate || wizardData?.followUpDate;
                const pendingFus = followUps.filter((f: any) => f.outcome === 0 || f.outcome === "Pending");
                const nextFu = pendingFus.length > 0 ? pendingFus.reduce((a: any, b: any) => new Date(a.scheduledFor) < new Date(b.scheduledFor) ? a : b) : null;
                const effectiveDate = nextFu ? nextFu.scheduledFor : fuDate;

                if (!effectiveDate) {
                  return (
                    <>
                      <p className="text-sm text-gray-400">No follow-up scheduled</p>
                      <button onClick={() => setShowFollowUpPicker(true)} className="w-full px-4 py-2 text-sm font-medium text-white bg-blue-500 rounded-lg hover:bg-blue-600 transition-colors">
                        Schedule Follow-up
                      </button>
                    </>
                  );
                }

                const now = new Date();
                const fuDateTime = new Date(effectiveDate);
                const today = new Date(); today.setHours(0, 0, 0, 0);
                const fuDay = new Date(fuDateTime); fuDay.setHours(0, 0, 0, 0);
                const isOverdue = fuDay < today;
                const isToday = fuDay.getTime() === today.getTime();

                const cardColor = isOverdue
                  ? "bg-red-50 border-red-200"
                  : isToday
                    ? "bg-blue-50 border-blue-200"
                    : "bg-green-50 border-green-200";
                const textColor = isOverdue ? "text-red-700" : isToday ? "text-blue-700" : "text-green-700";
                const dateColor = isOverdue ? "text-red-600" : isToday ? "text-blue-600" : "text-green-600";
                const iconColor = isOverdue ? "text-red-500" : isToday ? "text-blue-500" : "text-green-500";

                return (
                  <>
                    <div className={`${cardColor} border rounded-xl p-3`}>
                      <div className="flex items-center gap-2">
                        <CalendarCheck size={16} className={iconColor} />
                        <span className={`text-sm font-medium ${textColor}`}>
                          {isOverdue ? "Overdue" : isToday ? "Due Today" : "Scheduled"}
                        </span>
                      </div>
                      <p className={`text-sm mt-1 font-semibold ${dateColor}`}>
                        {fuDateTime.toLocaleDateString("en-IN", {
                          day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit"
                        })}
                      </p>
                      <div className="flex gap-2 mt-3">
                        {nextFu && (
                          <button onClick={() => { setCompletingFollowUp(nextFu); setShowCompleteModal(true); }}
                            className="flex-1 px-3 py-1.5 text-xs font-medium text-white bg-blue-500 rounded-lg hover:bg-blue-600 transition-colors">
                            Complete
                          </button>
                        )}
                        <button onClick={() => setShowFollowUpPicker(true)} className="flex-1 px-3 py-1.5 text-xs font-medium text-gray-600 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
                          Reschedule
                        </button>
                      </div>
                    </div>
                    {/* Mini history */}
                    {followUps.length > 1 && (
                      <div className="border-t border-gray-100 pt-3">
                        <div className="flex items-center gap-1.5 mb-2">
                          <History size={12} className="text-gray-400" />
                          <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">History</span>
                        </div>
                        <div className="space-y-1.5 max-h-32 overflow-y-auto">
                          {followUps.slice(0, 5).map((fu: any) => {
                            const outcomeLabels: Record<string | number, { label: string; color: string; icon: React.ReactNode }> = {
                              0: { label: "Pending", color: "text-blue-600 bg-blue-50", icon: <Clock size={10} /> },
                              1: { label: "Called", color: "text-green-600 bg-green-50", icon: <Phone size={10} /> },
                              2: { label: "No Answer", color: "text-orange-600 bg-orange-50", icon: <PhoneOff size={10} /> },
                              3: { label: "Rescheduled", color: "text-purple-600 bg-purple-50", icon: <RefreshCw size={10} /> },
                              4: { label: "Not Called", color: "text-red-600 bg-red-50", icon: <PhoneOff size={10} /> },
                              "Pending": { label: "Pending", color: "text-blue-600 bg-blue-50", icon: <Clock size={10} /> },
                              "Called": { label: "Called", color: "text-green-600 bg-green-50", icon: <Phone size={10} /> },
                              "NoAnswer": { label: "No Answer", color: "text-orange-600 bg-orange-50", icon: <PhoneOff size={10} /> },
                              "Rescheduled": { label: "Rescheduled", color: "text-purple-600 bg-purple-50", icon: <RefreshCw size={10} /> },
                              "NotCalled": { label: "Not Called", color: "text-red-600 bg-red-50", icon: <PhoneOff size={10} /> },
                            };
                            const oc = outcomeLabels[fu.outcome] || outcomeLabels[0];
                            return (
                              <div key={fu.id} className="flex items-center justify-between py-1.5">
                                <div className="flex items-center gap-1.5">
                                  <span className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-medium ${oc.color}`}>
                                    {oc.icon} {oc.label}
                                  </span>
                                </div>
                                <span className="text-[11px] text-gray-400">
                                  {new Date(fu.scheduledFor).toLocaleDateString("en-IN", { day: "2-digit", month: "short" })}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </>
                );
              })()}
            </div>
          </Card>}

          {wizardData && renderSection(<Calendar size={16} />, "Timeline & Status", timelineFields)}

        </div>
      </div>

      {/* Notes & Activity Timeline */}
      <Card title="Activity Timeline">
        <div className="flex gap-2 mb-4">
          <input
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); addNote(); } }}
            placeholder="Write a note..."
            className="flex-1 border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
          />
          <button onClick={addNote} disabled={!noteText.trim() || savingNote} className="px-4 py-2.5 text-sm font-medium text-white bg-blue-500 rounded-lg hover:bg-blue-600 disabled:opacity-50 transition-colors whitespace-nowrap">
            {savingNote ? "Saving..." : "Add"}
          </button>
        </div>

        {activities.length > 0 ? (
          <div className="space-y-0 max-h-[500px] overflow-y-auto pr-1">
            {(() => {
              const grouped: { dateKey: string; label: string; items: any[] }[] = [];
              for (const act of activities) {
                const d = new Date(act.timestamp);
                const dateKey = d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
                const today = new Date();
                const yesterday = new Date(today); yesterday.setDate(yesterday.getDate() - 1);
                const label = dateKey === today.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) ? "Today"
                  : dateKey === yesterday.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) ? "Yesterday"
                  : dateKey;
                let group = grouped.find((g) => g.dateKey === dateKey);
                if (!group) { group = { dateKey, label, items: [] }; grouped.push(group); }
                group.items.push(act);
              }
              return grouped.map((group) => (
                <div key={group.dateKey}>
                  <div className="sticky top-0 bg-white z-10 text-[11px] font-semibold text-gray-400 uppercase tracking-wider py-2 border-b border-gray-100 mb-1">{group.label}</div>
                  {group.items.map((act) => {
                    const action = act.action || "";
                    const lowerAction = action.toLowerCase();
                    const d = new Date(act.timestamp);
                    let icon: React.ReactNode;
                    let iconBg: string;

                    if (lowerAction.includes("follow-up") && lowerAction.includes("completed")) {
                      const isCalled = lowerAction.includes("called");
                      const isNoAnswer = lowerAction.includes("noanswer");
                      const isNotCalled = lowerAction.includes("notcalled");
                      const isRescheduled = lowerAction.includes("rescheduled");
                      if (isCalled) { icon = <Phone size={12} className="text-green-600" />; iconBg = "bg-green-100"; }
                      else if (isNoAnswer) { icon = <PhoneOff size={12} className="text-orange-600" />; iconBg = "bg-orange-100"; }
                      else if (isNotCalled) { icon = <PhoneOff size={12} className="text-red-600" />; iconBg = "bg-red-100"; }
                      else if (isRescheduled) { icon = <RefreshCw size={12} className="text-purple-600" />; iconBg = "bg-purple-100"; }
                      else { icon = <CheckCircle size={12} className="text-blue-600" />; iconBg = "bg-blue-100"; }
                    } else if (lowerAction.includes("follow-up") && lowerAction.includes("scheduled")) {
                      icon = <CalendarCheck size={12} className="text-blue-600" />; iconBg = "bg-blue-100";
                    } else if (lowerAction.includes("note")) {
                      icon = <BookOpen size={12} className="text-gray-600" />; iconBg = "bg-gray-100";
                    } else if (lowerAction.includes("status")) {
                      icon = <Flag size={12} className="text-indigo-600" />; iconBg = "bg-indigo-100";
                    } else if (lowerAction.includes("created")) {
                      icon = <User size={12} className="text-emerald-600" />; iconBg = "bg-emerald-100";
                    } else if (lowerAction.includes("assigned")) {
                      icon = <User size={12} className="text-cyan-600" />; iconBg = "bg-cyan-100";
                    } else if (lowerAction.includes("deleted")) {
                      icon = <AlertTriangle size={12} className="text-red-600" />; iconBg = "bg-red-100";
                    } else if (lowerAction.includes("property requirement")) {
                      icon = <Home size={12} className="text-[#367EC1]" />; iconBg = "bg-blue-100";
                    } else {
                      icon = <Clock size={12} className="text-gray-500" />; iconBg = "bg-gray-100";
                    }

                    const cleanAction = action.replace(/^Completed follow-up for lead '[^']*': /, "");
                    const displayAction = cleanAction.length > 120 ? cleanAction.substring(0, 120) + "..." : cleanAction;

                    return (
                      <div key={act.id} className="flex gap-3 py-2.5 border-b border-gray-50 last:border-0">
                        <div className="shrink-0 mt-0.5">
                          <div className={`w-7 h-7 rounded-full ${iconBg} flex items-center justify-center`}>{icon}</div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm text-gray-700">{displayAction}</p>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-[11px] text-gray-400">
                              {d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
                            </span>
                            {act.userName && (
                              <span className="text-[11px] text-gray-400">by {act.userName}</span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ));
            })()}
          </div>
        ) : timelineEntries.length > 0 ? (
          <div className="space-y-1 max-h-96 overflow-y-auto pr-1">
            {(() => {
              const grouped: { dateKey: string; label: string; entries: typeof timelineEntries }[] = [];
              for (const entry of timelineEntries) {
                const dateKey = entry.date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
                const today = new Date();
                const yesterday = new Date(today); yesterday.setDate(yesterday.getDate() - 1);
                const label = dateKey === today.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) ? "Today"
                  : dateKey === yesterday.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) ? "Yesterday"
                  : dateKey;
                let group = grouped.find((g) => g.dateKey === dateKey);
                if (!group) { group = { dateKey, label, entries: [] }; grouped.push(group); }
                group.entries.push(entry);
              }
              return grouped.map((group) => (
                <div key={group.dateKey}>
                  <div className="sticky top-0 bg-white z-10 text-[11px] font-semibold text-gray-400 uppercase tracking-wider py-2">{group.label}</div>
                  {group.entries.slice(0, 30).map((entry) => (
                    <div key={entry.id} className="flex gap-3 py-2.5 border-b border-gray-50 last:border-0 group">
                      <div className="shrink-0 mt-0.5">
                        {entry.type === "status_change" ? (
                          <div className="w-7 h-7 rounded-full bg-blue-100 flex items-center justify-center"><Flag size={12} className="text-blue-600" /></div>
                        ) : entry.type === "call" ? (
                          <div className="w-7 h-7 rounded-full bg-green-100 flex items-center justify-center"><PhoneCall size={12} className="text-green-600" /></div>
                        ) : entry.type === "document" ? (
                          <div className="w-7 h-7 rounded-full bg-amber-100 flex items-center justify-center"><MessageCircle size={12} className="text-amber-600" /></div>
                        ) : (
                          <div className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center"><User size={12} className="text-gray-500" /></div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className={`text-sm ${entry.type === "system" || entry.type === "status_change" ? "text-gray-400 italic" : "text-gray-700"}`}>
                          {entry.text.replace(/^\[.*?\]\s*/, "")}
                        </p>
                        <p className="text-[11px] text-gray-400 mt-0.5">
                          {entry.date.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ));
            })()}
          </div>
        ) : (
          <div className="flex flex-col items-center py-8 text-center">
            <MessageCircle size={28} className="text-gray-200 mb-2" />
            <p className="text-sm text-gray-400">No activity yet</p>
            <p className="text-xs text-gray-300 mt-0.5">Follow-ups, notes and system events will appear here</p>
          </div>
        )}
      </Card>
    </div>
  );
}
