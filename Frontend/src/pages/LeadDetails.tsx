import { useParams, useLocation, useNavigate, Link } from "react-router-dom";
import {
  ArrowLeft,
  BookOpen,
  Flag,
  CheckCircle,
  PhoneCall,
  MessageCircle,
  PlusCircle,
  AlertTriangle,
  Activity,
  Clock,
  CalendarCheck,
  MapPin,
  Users,
  X,
} from "lucide-react";
import { Card } from "../components/ui/Card";
import { StatusBadge } from "../components/leads/StatusBadge";
import { CompleteLeadModal } from "../components/leads/CompleteLeadModal";
import { useLeadById, useCompleteLead } from "../hooks/useMockLeads";
import { useState } from "react";

function TimelineItem({
  icon,
  title,
  time,
  isLast,
}: {
  icon: React.ReactNode;
  title: string;
  time: string;
  isLast?: boolean;
}) {
  return (
    <div className="flex gap-4">
      <div className="flex flex-col items-center">
        <div className="w-8 h-8 rounded-full bg-orange-100 flex items-center justify-center text-orange-600">
          {icon}
        </div>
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

function ActionButton({
  icon,
  label,
}: {
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <div className="relative group">
      <button
        disabled
        className="w-full p-4 border-2 border-gray-200 rounded-lg text-left cursor-not-allowed opacity-60 hover:border-gray-300 transition-colors"
      >
        <p className="font-semibold text-gray-900 flex items-center gap-2">
          <span className="text-gray-500">{icon}</span>
          {label}
        </p>
      </button>
      <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-gray-800 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap">
        Coming Soon
      </div>
    </div>
  );
}

export default function LeadDetails() {
  const { leadId } = useParams<{ leadId: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const lead = useLeadById(leadId || "");
  const completeLead = useCompleteLead();
  const [modalOpen, setModalOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const state = location.state as { status?: string; source?: string } | undefined;
  const status = state?.status || "pending";
  const source = state?.source || "website";

  const sourceLabels: Record<string, string> = {
    website: "Website",
    whatsapp: "WhatsApp",
    telephony: "Phone Calls",
    social: "Social Media",
  };
  const sourceLabel = sourceLabels[source] || "Website";
  const statusLabel = status === "pending" ? "Pending Leads" : "Completed Leads";
  const basePath = status === "pending" ? "/pending-leads" : "/completed-leads";
  const sourcePath = `${basePath}/${source}`;

  const handleComplete = (completionStage: string) => {
    if (!lead) return;
    completeLead(lead.id, completionStage);
    setModalOpen(false);
    setToast("Lead moved to Completed Leads");
    setTimeout(() => {
      setToast(null);
      navigate(`/completed-leads/${lead.touchpoint}`, { replace: true });
    }, 1500);
  };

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

  const isCompleted = lead.status === "completed";

  const timeline = [
    { icon: <CheckCircle size={16} />, title: "Lead Created", time: `Created on ${lead.createdOn}` },
    { icon: <PhoneCall size={16} />, title: "First Contact", time: `${lead.createdOn} — Initial call made` },
    { icon: <Flag size={16} />, title: "Marked as Interested", time: `${lead.createdOn} — Customer showed interest` },
    { icon: <CalendarCheck size={16} />, title: "Site Visit Scheduled", time: `${lead.createdOn} — Visit confirmed` },
    { icon: <MapPin size={16} />, title: "Visit Completed", time: `${lead.createdOn} — Site visit done` },
  ];

  const QUICK_ACTIONS = [
    { icon: <Users size={20} />, label: "Assign Field Executive" },
    { icon: <CalendarCheck size={20} />, label: "Schedule Site Visit" },
    { icon: <PhoneCall size={20} />, label: "Call Customer" },
    { icon: <MessageCircle size={20} />, label: "WhatsApp Customer" },
    { icon: <PlusCircle size={20} />, label: "Add Note" },
    { icon: <AlertTriangle size={20} />, label: "Escalate" },
  ];

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed top-4 right-4 z-50 flex items-center gap-2 bg-green-600 text-white px-4 py-3 rounded-lg shadow-lg animate-in slide-in-from-right">
          <CheckCircle size={18} />
          <span className="text-sm font-medium">{toast}</span>
          <button onClick={() => setToast(null)} className="ml-2 hover:text-green-200">
            <X size={16} />
          </button>
        </div>
      )}

      <CompleteLeadModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onConfirm={handleComplete}
      />

      <nav className="flex items-center gap-2 text-sm text-gray-500">
        <Link to="/dashboard" className="hover:text-orange-600 transition-colors">Dashboard</Link>
        <span>&gt;</span>
        <Link to={basePath} className="hover:text-orange-600 transition-colors">{statusLabel}</Link>
        <span>&gt;</span>
        <Link to={sourcePath} className="hover:text-orange-600 transition-colors">{sourceLabel}</Link>
        <span>&gt;</span>
        <span className="text-gray-900 font-medium">Lead Details</span>
      </nav>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-orange-600 hover:-translate-x-0.5 transition-all duration-200"
          >
            <ArrowLeft size={16} />
            Back
          </button>
        </div>
      </div>

      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{lead.leadName}</h1>
          <div className="flex flex-wrap items-center gap-2 mt-2">
            <StatusBadge stage={lead.stage} />
            <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-700">
              {sourceLabel} Lead
            </span>
            <span className="flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600">
              <Clock size={12} />
              Created {lead.createdOn}
            </span>
          </div>
        </div>
        {isCompleted ? (
          <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-green-100 text-green-700 text-sm font-medium">
            <CheckCircle size={16} />
            Lead Completed
          </span>
        ) : (
          <button
            onClick={() => setModalOpen(true)}
            className="flex items-center gap-2 px-5 py-2.5 bg-orange-500 hover:bg-orange-600 text-white font-medium rounded-lg shadow-sm hover:shadow-md transition-all duration-200"
          >
            <CheckCircle size={18} />
            Complete Lead
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="Customer Information">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldRow label="Customer Name" value={lead.leadName} />
            <FieldRow label="Phone Number" value={lead.phone} />
            <FieldRow label="Email Address" value={lead.email} />
            <FieldRow label="Preferred Contact" value={lead.preferredContact} />
            <FieldRow label="Budget" value={lead.budget} />
            <FieldRow label="Location" value={lead.location} />
            <FieldRow label="Lead Source" value={sourceLabel} />
            <FieldRow label="Assigned CRS" value={lead.assignedFE} />
          </div>
        </Card>

        <Card title="Property Requirements">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldRow label="Property Type" value={lead.propertyType} />
            <FieldRow label="Configuration" value={lead.configuration} />
            <FieldRow label="Budget" value={lead.budget} />
            <FieldRow label="Preferred Area" value={lead.preferredArea} />
            <FieldRow label="Purpose" value={lead.purpose} />
            <FieldRow label="Additional Requirements" value={lead.additionalRequirements} />
          </div>
        </Card>
      </div>

      <Card title="Lead Timeline">
        <div className="pt-2">
          {timeline.map((event, i) => (
            <TimelineItem
              key={i}
              icon={event.icon}
              title={event.title}
              time={event.time}
              isLast={i === timeline.length - 1}
            />
          ))}
        </div>
      </Card>

      <Card title="Notes">
        <div className="flex flex-col items-center justify-center py-10">
          <BookOpen size={36} className="text-gray-300 mb-3" />
          <p className="text-gray-400 text-sm">No notes have been added for this lead yet.</p>
        </div>
      </Card>

      <div>
        <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">Quick Actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {QUICK_ACTIONS.map((action, i) => (
            <ActionButton key={i} icon={action.icon} label={action.label} />
          ))}
        </div>
        <p className="text-xs text-gray-400 text-center mt-3">
          Feature coming soon — actions are currently disabled.
        </p>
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
