import { useParams, useLocation, useNavigate, Link } from "react-router-dom";
import { useState, useEffect } from "react";
import {
  ArrowLeft, BookOpen, Flag, CheckCircle, PhoneCall, MessageCircle,
  PlusCircle, AlertTriangle, Activity, Clock, CalendarCheck, MapPin, Users, X,
} from "lucide-react";
import { Card } from "../components/ui/Card";
import { StatusBadge } from "../components/leads/StatusBadge";
import { CompleteLeadModal } from "../components/leads/CompleteLeadModal";
import { useAuth } from "../hooks/useAuth";
import { apiService } from "../services/api";

function TimelineItem({ icon, title, time, isLast }: { icon: React.ReactNode; title: string; time: string; isLast?: boolean }) {
  return (
    <div className="flex gap-4">
      <div className="flex flex-col items-center">
        <div className="w-8 h-8 rounded-full bg-orange-100 flex items-center justify-center text-orange-600">{icon}</div>
        {!isLast && <div className="w-0.5 flex-1 bg-gray-200 mt-1" />}
      </div>
      <div className="pb-6">
        <p className="text-sm font-medium text-gray-900">{title}</p>
        <p className="text-xs text-gray-500 mt-0.5">{time}</p>
      </div>
    </div>
  );
}

function FieldRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="space-y-1">
      <p className="text-xs text-gray-500 uppercase tracking-wider">{label}</p>
      <p className="text-sm text-gray-900">{value}</p>
    </div>
  );
}

function ActionButton({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <div className="relative group">
      <button disabled
        className="w-full p-4 border-2 border-gray-200 rounded-lg text-left cursor-not-allowed opacity-60 hover:border-gray-300 transition-colors">
        <p className="font-semibold text-gray-900 flex items-center gap-2">
          <span className="text-gray-500">{icon}</span>{label}
        </p>
      </button>
      <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-gray-800 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap">Coming Soon</div>
    </div>
  );
}

const STAGE_LABELS: Record<number, string> = {
  1: "New Lead", 2: "Contacted", 3: "Interested", 4: "Site Visit Scheduled",
  5: "Visit Completed", 6: "Negotiation", 7: "Payment Pending",
  8: "Paid", 9: "Closed", 10: "Lost",
};

const statusMap: Record<string, number> = { Paid: 8, Closed: 9, Lost: 10 };

export default function LeadDetails() {
  const { token } = useAuth();
  const { leadId } = useParams<{ leadId: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const [lead, setLead] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [fieldAssociates, setFieldAssociates] = useState<any[]>([]);
  const [showAssign, setShowAssign] = useState(false);
  const [noteText, setNoteText] = useState("");
  const [savingNote, setSavingNote] = useState(false);

  const state = location.state as { status?: string; source?: string } | undefined;
  const status = state?.status || "pending";
  const source = state?.source || "website";
  const sourceLabels: Record<string, string> = { website: "Website", whatsapp: "WhatsApp", telephony: "Phone Calls", social: "Social Media" };
  const sourceLabel = sourceLabels[source] || "Website";
  const statusLabel = status === "pending" ? "Pending Leads" : "Completed Leads";
  const basePath = status === "pending" ? "/pending-leads" : "/completed-leads";

  useEffect(() => {
    if (!token || !leadId) return;
    setLoading(true);
    Promise.all([
      apiService.getLead(token, parseInt(leadId)),
      apiService.getUsers(token).catch(() => []),
    ]).then(([l, users]) => {
      setLead(l);
      setFieldAssociates((Array.isArray(users) ? users : []).filter((u: any) => u.roleName === "FieldAssociate" && u.isActive));
    }).catch(() => setLead(null)).finally(() => setLoading(false));
  }, [token, leadId]);

  const handleComplete = async (completionStage: string, notes: string) => {
    if (!token || !lead) return;
    const stageVal = statusMap[completionStage];
    if (stageVal) {
      try {
        await apiService.updateLeadStatus(token, lead.id, stageVal);
        setModalOpen(false);
        setToast("Lead moved to Completed Leads");
        setTimeout(() => {
          setToast(null);
          navigate(`/completed-leads/${source}`, { replace: true });
        }, 1500);
      } catch { /* ignore */ }
    }
  };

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
        <p className="text-gray-500 mt-1">The lead you are looking for does not exist.</p>
        <button onClick={() => navigate(basePath)} className="mt-4 px-4 py-2 text-sm font-medium text-orange-600 border border-orange-300 rounded-lg hover:bg-orange-50 transition-colors">
          Back to {statusLabel}
        </button>
      </div>
    );
  }

  const stageStr = STAGE_LABELS[lead.status] || `Status ${lead.status}`;
  const isCompleted = lead.status >= 8;
  const createdDate = lead.createdAt ? new Date(lead.createdAt).toLocaleDateString("en-US", { day: "2-digit", month: "short", year: "numeric" }) : "—";

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed top-4 right-4 z-50 flex items-center gap-2 bg-green-600 text-white px-4 py-3 rounded-lg shadow-lg animate-in slide-in-from-right">
          <CheckCircle size={18} />
          <span className="text-sm font-medium">{toast}</span>
          <button onClick={() => setToast(null)} className="ml-2 hover:text-green-200"><X size={16} /></button>
        </div>
      )}
      <CompleteLeadModal open={modalOpen} onClose={() => setModalOpen(false)} onConfirm={handleComplete} />
      <nav className="flex items-center gap-2 text-sm text-gray-500">
        <Link to="/dashboard" className="hover:text-orange-600 transition-colors">Dashboard</Link>
        <span>&gt;</span>
        <Link to={basePath} className="hover:text-orange-600 transition-colors">{statusLabel}</Link>
        <span>&gt;</span>
        <span className="text-gray-900 font-medium">Lead Details</span>
      </nav>
      <div className="flex items-center justify-between">
        <button onClick={() => navigate(-1)}
          className="flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-orange-600 hover:-translate-x-0.5 transition-all duration-200">
          <ArrowLeft size={16} /> Back
        </button>
      </div>
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{lead.name}</h1>
          <div className="flex flex-wrap items-center gap-2 mt-2">
            <StatusBadge stage={stageStr} />
            <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-700">{sourceLabel} Lead</span>
            <span className="flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600">
              <Clock size={12} /> Created {createdDate}
            </span>
          </div>
        </div>
        {isCompleted ? (
          <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-green-100 text-green-700 text-sm font-medium">
            <CheckCircle size={16} /> Lead Completed
          </span>
        ) : (
          <button onClick={() => setModalOpen(true)}
            className="flex items-center gap-2 px-5 py-2.5 bg-orange-500 hover:bg-orange-600 text-white font-medium rounded-lg shadow-sm hover:shadow-md transition-all duration-200">
            <CheckCircle size={18} /> Complete Lead
          </button>
        )}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="Customer Information">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldRow label="Customer Name" value={lead.name} />
            <FieldRow label="Phone Number" value={lead.mobileNumber || "—"} />
            <FieldRow label="Email Address" value={lead.email || "—"} />
            <FieldRow label="Lead Source" value={sourceLabel} />
            <FieldRow label="Budget" value={lead.budget ? `₹${Number(lead.budget).toLocaleString("en-IN")}` : "—"} />
            <FieldRow label="Location" value={lead.city || "—"} />
            <FieldRow label="Assigned To" value={lead.assignedToUser?.fullName || "—"} />
          </div>
        </Card>
        <Card title="Lead Information">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldRow label="Lead Number" value={lead.leadNumber || "—"} />
            <FieldRow label="Status" value={stageStr} />
            <FieldRow label="Lead Type" value={lead.leadType === 1 ? "Owner" : lead.leadType === 2 ? "Buyer" : lead.leadType === 3 ? "Tenant" : "—"} />
            <FieldRow label="Source Channel" value={sourceLabel} />
          </div>
        </Card>
      </div>
      <Card title="Lead Timeline">
        <div className="pt-2">
          <TimelineItem icon={<CheckCircle size={16} />} title="Lead Created" time={`Created on ${createdDate}`} />
          <TimelineItem icon={<Flag size={16} />} title="Current Status" time={stageStr} isLast />
        </div>
      </Card>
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
            onKeyDown={(e) => {
              if (e.key === "Enter" && noteText.trim()) {
                setSavingNote(true);
                apiService.addLeadNote(token!, lead.id, noteText.trim()).then(() => {
                  setLead({ ...lead, notes: `[${new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}] ${noteText.trim()}${lead.notes ? "\n---\n" + lead.notes : ""}` });
                  setNoteText("");
                  setToast("Note added");
                  setTimeout(() => setToast(null), 2000);
                }).finally(() => setSavingNote(false));
              }
            }}
            placeholder="Add a note or call summary..."
            className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
          />
          <button
            onClick={() => {
              if (!noteText.trim()) return;
              setSavingNote(true);
              apiService.addLeadNote(token!, lead.id, noteText.trim()).then(() => {
                setLead({ ...lead, notes: `[${new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}] ${noteText.trim()}${lead.notes ? "\n---\n" + lead.notes : ""}` });
                setNoteText("");
                setToast("Note added");
                setTimeout(() => setToast(null), 2000);
              }).finally(() => setSavingNote(false));
            }}
            disabled={!noteText.trim() || savingNote}
            className="px-4 py-2 text-sm font-medium text-white bg-orange-500 rounded-lg hover:bg-orange-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            Add
          </button>
        </div>
        <p className="text-xs text-gray-400 mt-1">Press Enter or click Add to save. Notes are timestamped.</p>
      </Card>
      <div>
        <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">Quick Actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="relative">
            <button onClick={() => setShowAssign(!showAssign)}
              className="w-full p-4 border-2 border-gray-200 rounded-lg text-left hover:border-orange-300 hover:bg-orange-50 transition-colors">
              <p className="font-semibold text-gray-900 flex items-center gap-2">
                <span className="text-gray-500"><Users size={20} /></span>Assign Field Executive
              </p>
              {lead.assignedToUser && (
                <p className="text-xs text-green-600 mt-1">Currently: {lead.assignedToUser.fullName}</p>
              )}
            </button>
            {showAssign && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-20 max-h-60 overflow-y-auto">
                {lead.assignedToUserId && (
                  <button onClick={async () => {
                    if (!token) return;
                    await apiService.assignLead(token, lead.id, null);
                    setLead({ ...lead, assignedToUserId: null, assignedToUser: null });
                    setShowAssign(false);
                    setToast("Unassigned");
                    setTimeout(() => setToast(null), 2000);
                  }} className="w-full text-left px-3 py-2 text-xs text-red-600 hover:bg-red-50 border-b border-gray-100">
                    Unassign
                  </button>
                )}
                {fieldAssociates.map((fa: any) => (
                  <button key={fa.id} onClick={async () => {
                    if (!token) return;
                    await apiService.assignLead(token, lead.id, fa.id);
                    setLead({ ...lead, assignedToUserId: fa.id, assignedToUser: { fullName: fa.fullName } });
                    setShowAssign(false);
                    setToast(`Assigned to ${fa.fullName}`);
                    setTimeout(() => setToast(null), 2000);
                  }} className="w-full text-left px-3 py-2 text-xs hover:bg-orange-50 flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-orange-100 flex items-center justify-center text-orange-600 font-medium">{fa.fullName.charAt(0)}</span>
                    {fa.fullName}
                  </button>
                ))}
              </div>
            )}
          </div>
          <ActionButton icon={<CalendarCheck size={20} />} label="Schedule Site Visit" />
          <ActionButton icon={<PhoneCall size={20} />} label="Call Customer" />
          <ActionButton icon={<MessageCircle size={20} />} label="WhatsApp Customer" />
          <ActionButton icon={<PlusCircle size={20} />} label="Add Note" />
          <ActionButton icon={<AlertTriangle size={20} />} label="Escalate" />
        </div>
        <p className="text-xs text-gray-400 text-center mt-3">Some actions are currently disabled.</p>
      </div>
      <Card title="Activity">
        <div className="flex items-center justify-center py-10">
          <div className="flex flex-col items-center">
            <Activity size={36} className="text-gray-300 mb-3" />
            <p className="text-gray-400 text-sm">No recent activity for this lead.</p>
          </div>
        </div>
      </Card>
    </div>
  );
}
