import { useParams, useLocation, useNavigate, Link } from "react-router-dom";
import { useState, useEffect } from "react";
import {
  ArrowLeft, CheckCircle, PhoneCall, MessageCircle,
  AlertTriangle, Clock, CalendarCheck, MapPin, X, BookOpen,
  User, Home, Briefcase, Calendar,
} from "lucide-react";
import { Card } from "../components/ui/Card";
import { StatusBadge } from "../components/leads/StatusBadge";
import { CompleteLeadModal } from "../components/leads/CompleteLeadModal";
import { ScheduleSiteVisitModal } from "../components/leads/ScheduleSiteVisitModal";
import { useAuth } from "../hooks/useAuth";
import { apiService } from "../services/api";

function FieldRow({ label, value }: { label: string; value: string }) {
  if (!value || value === "—") return null;
  return (
    <div className="flex items-center justify-between py-2.5 border-b border-gray-50 last:border-0">
      <span className="text-sm text-gray-500">{label}</span>
      <span className="text-sm font-medium text-gray-900">{value}</span>
    </div>
  );
}

const STAGE_LABELS: Record<number, string> = {
  1: "New Lead", 2: "Contacted", 3: "Interested", 4: "Site Visit Scheduled",
  5: "Visit Completed", 6: "Negotiation", 7: "Payment Pending",
  8: "Paid", 9: "Closed", 10: "Lost",
};

const statusMap: Record<string, number> = { Paid: 8, Closed: 9, Lost: 10 };

const LABEL_MAP: Record<string, string> = {
  fullName: "Full Name",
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
  occupationType: "Occupation Type",
  expectedMoveInDate: "Expected Move-In Date",
  visitStatus: "Visit Status",
  postVisitFeedback: "Post-Visit Feedback",
  dealStatus: "Deal Status",
  remarks: "Remarks",
};

function parseWizardData(wizardData: string | null): Record<string, any> | null {
  if (!wizardData) return null;
  try {
    const parsed = JSON.parse(wizardData);
    // Remove internal wizard keys like _sectionIndex, _stepIndex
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

function WizardFieldRow({ fieldKey, value }: { fieldKey: string; value: any }) {
  const label = LABEL_MAP[fieldKey] || fieldKey.replace(/([A-Z])/g, " $1").replace(/^./, (s: string) => s.toUpperCase());
  if (value === null || value === undefined || value === "") return null;

  let displayValue = String(value);
  if (fieldKey === "budget" || fieldKey === "monthlyIncome" || fieldKey === "depositAmount" || fieldKey === "budgetSale" || fieldKey === "budgetMonthlyRent") {
    displayValue = `₹${Number(value).toLocaleString("en-IN")}`;
  } else if (fieldKey === "cibilScore") {
    displayValue = String(value);
  }

  return (
    <div className="flex items-center justify-between py-2.5 border-b border-gray-50 last:border-0">
      <span className="text-sm text-gray-500">{label}</span>
      <span className="text-sm font-medium text-gray-900">{displayValue}</span>
    </div>
  );
}

export default function LeadDetails() {
  const { token } = useAuth();
  const { leadId } = useParams<{ leadId: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const [lead, setLead] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [noteText, setNoteText] = useState("");
  const [savingNote, setSavingNote] = useState(false);
  const [sendingDoc, setSendingDoc] = useState<string | null>(null);
  const [showCallModal, setShowCallModal] = useState(false);

  const state = location.state as { status?: string; source?: string; openSchedule?: boolean } | undefined;
  const source = state?.source || "website";
  const sourceLabels: Record<string, string> = { website: "Website", whatsapp: "WhatsApp", telephony: "Phone Calls", social: "Social Media" };
  const sourceLabel = sourceLabels[source] || "Website";
  const basePath = state?.status === "completed" ? "/completed-leads" : "/pending-leads";

  useEffect(() => {
    if (!token || !leadId) return;
    const controller = new AbortController();
    setLoading(true);
    Promise.all([
      apiService.getLead(token, parseInt(leadId)),
    ]).then(([l]) => {
      if (controller.signal.aborted) return;
      setLead(l);
      if (state?.openSchedule) {
        setScheduleModalOpen(true);
      }
    }).catch(() => setLead(null)).finally(() => setLoading(false));
    return () => controller.abort();
  }, [token, leadId]);

  const handleComplete = async (completionStage: string) => {
    if (!token || !lead) return;
    const stageVal = statusMap[completionStage];
    if (stageVal) {
      try {
        await apiService.updateLeadStatus(token, lead.id, stageVal);
        setModalOpen(false);
        setToast("Lead updated successfully");
        setTimeout(() => {
          setToast(null);
          setLead({ ...lead, status: stageVal });
        }, 1500);
      } catch { /* ignore */ }
    }
  };

  function addNote() {
    if (!noteText.trim() || !token || !lead) return;
    setSavingNote(true);
    apiService.addLeadNote(token, lead.id, noteText.trim()).then(() => {
      setLead({ ...lead, notes: `[${new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}] ${noteText.trim()}${lead.notes ? "\n---\n" + lead.notes : ""}` });
      setNoteText("");
      setToast("Note added");
      setTimeout(() => setToast(null), 2000);
    }).finally(() => setSavingNote(false));
  }

  async function sendDocument(type: string) {
    if (!token || !lead) return;
    setSendingDoc(type);
    try {
      await apiService.sendDocumentToLead(token, lead.id, type);
      setToast(`${type.replace("_", " ")} sent via WhatsApp!`);
    } catch { setToast("Failed to send."); }
    setSendingDoc(null);
    setTimeout(() => setToast(null), 2000);
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-6 h-6 border-2 border-gray-300 border-t-orange-500 rounded-full animate-spin" />
      </div>
    );
  }

  if (!lead) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <AlertTriangle size={48} className="text-gray-300 mb-4" />
        <h2 className="text-xl font-semibold text-gray-900">Lead Not Found</h2>
        <p className="text-gray-500 mt-1">This lead doesn't exist or was removed.</p>
        <button onClick={() => navigate("/dashboard")} className="mt-4 px-4 py-2 text-sm font-medium text-orange-600 border border-orange-300 rounded-lg hover:bg-orange-50 transition-colors">
          Back to Dashboard
        </button>
      </div>
    );
  }

  const stageStr = STAGE_LABELS[lead.status] || `Status ${lead.status}`;
  const isCompleted = lead.status >= 8;
  const createdDate = lead.createdAt ? new Date(lead.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—";

  const wizardData = parseWizardData(lead.wizardData);

  // Categorize wizard fields into sections
  const contactFields = ["fullName", "contactNumber", "whatsappNumber", "emailAddress", "currentResidenceArea", "enquiryChannel", "dateOfEnquiry", "leadCategory"];
  const propertyFields = ["propertyCategory", "bhkConfiguration", "floorPreference", "facingPreference", "parkingRequired"];
  const lifestyleFields = ["occupationType"];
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
    <div className="space-y-5 max-w-4xl">
      {toast && (
        <div className="fixed top-4 right-4 z-50 flex items-center gap-2 bg-green-600 text-white px-4 py-3 rounded-lg shadow-lg">
          <CheckCircle size={18} />
          <span className="text-sm font-medium">{toast}</span>
          <button onClick={() => setToast(null)} className="ml-2 hover:text-green-200"><X size={16} /></button>
        </div>
      )}
      {showCallModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => setShowCallModal(false)}>
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 text-center" style={{ boxShadow: "0 20px 60px rgba(0,0,0,0.2)" }} onClick={(e) => e.stopPropagation()}>
            <div className="w-14 h-14 rounded-full bg-orange-100 flex items-center justify-center mx-auto mb-4">
              <PhoneCall size={28} className="text-orange-500" />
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
                    apiService.addLeadNote(token, lead.id, `[Follow-up call initiated]`).then(() => {
                      setLead({ ...lead, followUpDate: now, notes: `[${new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}] Follow-up call initiated${lead.notes ? "\n---\n" + lead.notes : ""}` });
                    }).catch(() => {});
                  }
                  window.open(`tel:${lead.mobileNumber}`, "_self");
                  setShowCallModal(false);
                }}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-green-600 text-white text-sm font-medium rounded-lg hover:bg-green-700 transition-colors"
              >
                <PhoneCall size={16} /> Call Now
              </button>
              <button
                onClick={() => setShowCallModal(false)}
                className="flex-1 px-4 py-2.5 text-sm font-medium text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
      <CompleteLeadModal open={modalOpen} onClose={() => setModalOpen(false)} onConfirm={handleComplete} />
      <ScheduleSiteVisitModal
        open={scheduleModalOpen}
        onClose={() => setScheduleModalOpen(false)}
        leadId={lead.id}
        leadName={lead.name}
        assignedToUserId={lead.assignedToUserId}
        onScheduled={() => { setToast("Site visit scheduled!"); setTimeout(() => setToast(null), 2000); }}
      />

      <nav className="flex items-center gap-2 text-sm text-gray-500">
        <Link to="/dashboard" className="hover:text-orange-600 transition-colors">Dashboard</Link>
        <span>&gt;</span>
        <Link to={basePath} className="hover:text-orange-600 transition-colors">Leads</Link>
        <span>&gt;</span>
        <span className="text-gray-900 font-medium">Lead Details</span>
      </nav>

      <div className="flex items-center justify-between">
        <button onClick={() => navigate(-1)} className="flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-orange-600 transition-colors">
          <ArrowLeft size={16} /> Back
        </button>
        {!isCompleted && (
          <button onClick={() => setModalOpen(true)} className="flex items-center gap-2 px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white text-sm font-medium rounded-lg transition-colors">
            <CheckCircle size={16} /> Complete Lead
          </button>
        )}
      </div>

      <div className="flex items-start gap-4">
        <div className="w-12 h-12 rounded-full bg-orange-100 flex items-center justify-center shrink-0">
          <span className="text-lg font-bold text-orange-600">{lead.name?.charAt(0)?.toUpperCase()}</span>
        </div>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{lead.name}</h1>
          <div className="flex flex-wrap items-center gap-2 mt-2">
            <StatusBadge stage={stageStr} />
            <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700">{sourceLabel}</span>
            {lead.quality && (
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                lead.quality === 3 ? "bg-red-50 text-red-700" :
                lead.quality === 2 ? "bg-amber-50 text-amber-700" :
                "bg-gray-100 text-gray-600"
              }`}>
                {lead.quality === 3 ? "HOT" : lead.quality === 2 ? "WARM" : "COLD"}
              </span>
            )}
            <span className="flex items-center gap-1 text-xs text-gray-400">
              <Clock size={12} /> {createdDate}
            </span>
          </div>
        </div>
      </div>

      <Card title="Quick Actions">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <button onClick={() => setScheduleModalOpen(true)} className="p-3 border border-gray-200 rounded-lg text-left hover:border-orange-300 hover:bg-orange-50 transition-colors">
            <p className="text-sm font-medium text-gray-900 flex items-center gap-2"><CalendarCheck size={16} className="text-orange-500" /> Site Visit</p>
          </button>
          <button onClick={() => sendDocument("brochure")} disabled={sendingDoc === "brochure"} className="p-3 border border-gray-200 rounded-lg text-left hover:border-green-300 hover:bg-green-50 transition-colors disabled:opacity-50">
            <p className="text-sm font-medium text-gray-900 flex items-center gap-2">
              {sendingDoc === "brochure" ? <div className="w-4 h-4 border-2 border-gray-300 border-t-green-600 rounded-full animate-spin" /> : <MessageCircle size={16} className="text-green-600" />}
              Send Brochure
            </p>
          </button>
          <button onClick={() => sendDocument("site_location")} disabled={sendingDoc === "site_location"} className="p-3 border border-gray-200 rounded-lg text-left hover:border-blue-300 hover:bg-blue-50 transition-colors disabled:opacity-50">
            <p className="text-sm font-medium text-gray-900 flex items-center gap-2">
              {sendingDoc === "site_location" ? <div className="w-4 h-4 border-2 border-gray-300 border-t-blue-600 rounded-full animate-spin" /> : <MapPin size={16} className="text-blue-600" />}
              Send Location
            </p>
          </button>
          <button onClick={() => sendDocument("rera")} disabled={sendingDoc === "rera"} className="p-3 border border-gray-200 rounded-lg text-left hover:border-purple-300 hover:bg-purple-50 transition-colors disabled:opacity-50">
            <p className="text-sm font-medium text-gray-900 flex items-center gap-2">
              {sendingDoc === "rera" ? <div className="w-4 h-4 border-2 border-gray-300 border-t-purple-600 rounded-full animate-spin" /> : <BookOpen size={16} className="text-purple-600" />}
              Send RERA
            </p>
          </button>
          <button onClick={() => setShowCallModal(true)} className="p-3 border border-gray-200 rounded-lg text-left hover:border-gray-300 hover:bg-gray-50 transition-colors">
            <p className="text-sm font-medium text-gray-900 flex items-center gap-2"><PhoneCall size={16} className="text-gray-400" /> Call Customer</p>
          </button>
        </div>
      </Card>

      {wizardData ? (
        <div className="space-y-5">
          {renderSection(<User size={16} />, "Personal & Contact Details", contactFields)}
          {renderSection(<Home size={16} />, "Property Requirement", propertyFields)}
          {renderSection(<Briefcase size={16} />, "Lifestyle & Occupancy", lifestyleFields)}
          {renderSection(<Calendar size={16} />, "Timeline & Status", timelineFields)}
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

      <Card title="Notes">
        {lead.notes && (
          <div className="bg-gray-50 rounded-lg p-3 mb-3 max-h-40 overflow-y-auto">
            <p className="text-sm text-gray-700 whitespace-pre-wrap">{lead.notes}</p>
          </div>
        )}
        <div className="flex gap-2">
          <input
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") addNote(); }}
            placeholder="Add a note..."
            className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
          />
          <button onClick={addNote} disabled={!noteText.trim() || savingNote} className="px-4 py-2 text-sm font-medium text-white bg-orange-500 rounded-lg hover:bg-orange-600 disabled:opacity-50 transition-colors">
            {savingNote ? "Saving..." : "Add Note"}
          </button>
        </div>
      </Card>
    </div>
  );
}
