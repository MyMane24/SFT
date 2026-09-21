import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Users, Clock, CheckCircle, TrendingUp,
  Globe, MessageCircle, Phone, Share2, Footprints,
  CalendarCheck, Flame, Sun, Home, ChevronRight, FileText, BarChart3, Loader2, Eye, CalendarDays, Upload,
} from "lucide-react";
import { Card } from "../components/ui/Card";
import { ActionCard } from "../components/dashboard/DashboardCards";
import { DraftsSection } from "../components/dashboard/DraftsSection";
import { CompleteFollowUpModal } from "../components/leads/CompleteFollowUpModal";
import { useAuth } from "../hooks/useAuth";
import { apiService } from "../services/api";
import { normalizeStatus } from "../utils/normalizeStatus";
import { generateReport } from "../utils/generateReport";

const STAGE_LABELS: Record<number, string> = {
  1: "New Lead", 2: "Contacted", 3: "Interested", 4: "Site Visit Scheduled",
  5: "Visit Completed", 6: "Negotiation",
  8: "Paid", 9: "Closed", 10: "Lost",
};

function KpiCard({ icon, title, value, description, color, onClick }: { icon: React.ReactNode; title: string; value: number; description: string; color: string; onClick?: () => void }) {
  return (
    <div onClick={onClick} role={onClick ? "button" : undefined} tabIndex={onClick ? 0 : undefined}
      className={`bg-white rounded-lg border border-blue-100/60 shadow-sm overflow-hidden ${onClick ? "cursor-pointer transition-all duration-200 hover:-translate-y-1 hover:shadow-lg hover:ring-1 hover:ring-blue-200 focus:outline-none focus:ring-2 focus:ring-blue-400" : ""}`}>
      <div className="px-6 py-4">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm font-medium text-gray-900">{title}</p>
            <p className="text-3xl font-bold text-gray-900 mt-1">{value}</p>
            <p className="text-sm text-gray-600 mt-1">{description}</p>
          </div>
          <div className={`p-3 rounded-lg ${color}`}>{icon}</div>
        </div>
      </div>
    </div>
  );
}

function SourceCard({ icon, name, count, color, onClick }: { icon: React.ReactNode; name: string; count: number; color: string; onClick?: () => void }) {
  return (
    <div onClick={onClick} role={onClick ? "button" : undefined} tabIndex={onClick ? 0 : undefined}
      className={`flex items-center gap-3 p-3 rounded-lg ${color} ${onClick ? "cursor-pointer transition-all duration-200 hover:-translate-y-1 hover:shadow-lg hover:ring-1 hover:ring-blue-200 focus:outline-none focus:ring-2 focus:ring-blue-400" : ""}`}>
      <div className="p-2 rounded-lg bg-white/80">{icon}</div>
      <div>
        <p className="text-sm font-medium text-gray-900">{name}</p>
        <p className="text-xs text-gray-600">{count} Leads</p>
      </div>
    </div>
  );
}

function WorkWidget({ icon, label, value, color, onClick }: { icon: React.ReactNode; label: string; value: number; color: string; onClick?: () => void }) {
  return (
    <div onClick={onClick} role={onClick ? "button" : undefined} tabIndex={onClick ? 0 : undefined}
      className={`flex items-center gap-3 p-3 rounded-lg bg-gray-50 ${onClick ? "cursor-pointer transition-all duration-200 hover:-translate-y-1 hover:shadow-lg hover:ring-1 hover:ring-blue-200 focus:outline-none focus:ring-2 focus:ring-blue-400" : ""}`}>
      <div className={`p-2 rounded-lg ${color}`}>{icon}</div>
      <div>
        <p className="text-sm font-medium text-gray-900">{label}</p>
        <p className="text-lg font-bold text-gray-900">{value}</p>
      </div>
    </div>
  );
}

export default function CrsDashboard({ stats: _stats }: { stats: any }) {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState({ total: 0, pending: 0, completed: 0, newToday: 0, followUps: 0, siteVisits: 0, hotLeads: 0, warmLeads: 0, sources: { website: 0, whatsapp: 0, telephony: 0, social: 0, walkin: 0, imported: 0 } });
  const [followUpLeads, setFollowUpLeads] = useState<{ id: number; followUpId: number; name: string; mobileNumber: string; leadNumber: string; followUpDate: string; scheduledFor: string; status: number }[]>([]);
  const [overdueFollowUpLeads, setOverdueFollowUpLeads] = useState<{ id: number; followUpId: number; name: string; mobileNumber: string; leadNumber: string; followUpDate: string; scheduledFor: string; status: number }[]>([]);
  const [overdueCount, setOverdueCount] = useState(0);
  const [visitLeads, setVisitLeads] = useState<{ visitId: number; leadId: number; name: string; mobileNumber: string; leadNumber: string; scheduledAt: string; status: string | number; leadStatus: number; fieldAssociateName: string | null }[]>([]);
  const [reportLoading, setReportLoading] = useState<string | null>(null);
  const [reportPreview, setReportPreview] = useState<{ url: string; fileName: string; period: string } | null>(null);
  const [completeModalOpen, setCompleteModalOpen] = useState(false);
  const [completeModalLeadId, setCompleteModalLeadId] = useState(0);
  const [completeModalFollowUpId, setCompleteModalFollowUpId] = useState(0);
  const [completeModalScheduledFor, setCompleteModalScheduledFor] = useState("");

  const handleGenerateReport = async (period: "today" | "weekly" | "monthly") => {
    if (!token) return;
    setReportLoading(period);
    try {
      const [leads, siteVisits] = await Promise.all([
        apiService.getLeads(token) as Promise<any[]>,
        apiService.getSiteVisits(token) as Promise<any[]>,
      ]);
      const result = await generateReport({ period, leads: Array.isArray(leads) ? leads : [], siteVisits: Array.isArray(siteVisits) ? siteVisits : [] });
      if (result) setReportPreview({ url: result.url, fileName: result.fileName, period });
    } catch { /* ignore */ }
    setReportLoading(null);
  };

  const downloadReport = () => {
    if (!reportPreview) return;
    const a = document.createElement("a");
    a.href = reportPreview.url;
    a.download = reportPreview.fileName;
    a.click();
  };

  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    apiService.getLeads(token, undefined, { signal: controller.signal }).then((leads: any[]) => {
      if (controller.signal.aborted) return;
      const arr = Array.isArray(leads) ? leads : [];
      const total = arr.length;
      const pending = arr.filter(l => normalizeStatus(l.status) < 8).length;
      const completed = arr.filter(l => { const s = normalizeStatus(l.status); return s >= 8 && s !== 11; }).length;
      const today = new Date().toDateString();
      const newToday = arr.filter(l => l.createdAt && new Date(l.createdAt).toDateString() === today).length;
      const sources = { website: 0, whatsapp: 0, telephony: 0, social: 0, walkin: 0, imported: 0 };
      arr.forEach(l => {
        const ch = (l.sourceChannel || "").toLowerCase();
        if (ch === "website") sources.website++;
        else if (ch === "whatsapp") sources.whatsapp++;
        else if (ch === "telephony" || ch === "call" || ch === "phone") sources.telephony++;
        else if (ch === "social" || ch === "meta" || ch === "instagram" || ch === "facebook") sources.social++;
        else if (ch === "walkin" || ch === "past_walkin") sources.walkin++;
        else sources.imported++;
      });
      setData({ total, pending, completed, newToday: newToday || 0, followUps: arr.filter(l => l.followUpDate).length, siteVisits: arr.filter(l => { const s = normalizeStatus(l.status); return s === 4 || s === 5; }).length, hotLeads: arr.filter(l => normalizeStatus(l.quality) === 3).length, warmLeads: arr.filter(l => normalizeStatus(l.quality) === 2).length, sources });
    }).catch((err) => {
      console.error("Failed to fetch leads for CRS dashboard", err);
    });
    return () => controller.abort();
  }, [token]);

  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    const base = import.meta.env.VITE_API_URL ?? "http://localhost:5080";
    fetch(`${base}/api/Dashboard/summary`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: controller.signal,
    }).then(r => r.json()).then((d: any) => {
      if (controller.signal.aborted) return;
      setFollowUpLeads(d.followUpLeads ?? []);
      setOverdueFollowUpLeads(d.overdueFollowUpLeads ?? []);
      setOverdueCount(d.overdueFollowUps ?? 0);
      setVisitLeads(d.visitLeads ?? []);
    }).catch((err) => {
      console.error("Failed to fetch dashboard summary", err);
    });
    return () => controller.abort();
  }, [token]);

  function refreshFollowUps() {
    if (!token) return;
    const base = import.meta.env.VITE_API_URL ?? "http://localhost:5080";
    fetch(`${base}/api/Dashboard/summary`, {
      headers: { Authorization: `Bearer ${token}` },
    }).then(r => r.json()).then((d: any) => {
      setFollowUpLeads(d.followUpLeads ?? []);
      setOverdueFollowUpLeads(d.overdueFollowUpLeads ?? []);
      setOverdueCount(d.overdueFollowUps ?? 0);
      setVisitLeads(d.visitLeads ?? []);
    }).catch(() => {});
  }

  function openCompleteModal(leadId: number, followUpId: number, scheduledFor: string) {
    setCompleteModalLeadId(leadId);
    setCompleteModalFollowUpId(followUpId);
    setCompleteModalScheduledFor(scheduledFor);
    setCompleteModalOpen(true);
  }

  function formatVisitTime(iso: string): string {
    if (!iso) return "";
    const d = new Date(iso);
    const time = d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
    const today = new Date().toDateString();
    if (d.toDateString() === today) return time;
    return `${d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" })} · ${time}`;
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Leads Dashboard</h1>
        <p className="text-gray-600 mt-1">Manage and monitor all incoming leads and daily CRM activities.</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <KpiCard icon={<Users className="w-6 h-6 text-blue-600" />} title="Total Leads" value={data.total} description="All leads in CRM" color="bg-blue-100" onClick={() => navigate("/pending-leads")} />
        <KpiCard icon={<Clock className="w-6 h-6 text-orange-600" />} title="Pending Leads" value={data.pending} description="Leads awaiting action" color="bg-orange-100" onClick={() => navigate("/pending-leads")} />
        <KpiCard icon={<CheckCircle className="w-6 h-6 text-green-600" />} title="Completed Leads" value={data.completed} description="Successfully processed" color="bg-green-100" onClick={() => navigate("/completed-leads")} />
        <KpiCard icon={<TrendingUp className="w-6 h-6 text-purple-600" />} title="New Today" value={data.newToday} description="New enquiries today" color="bg-purple-100" onClick={() => navigate("/pending-leads")} />
      </div>
      <DraftsSection />
      <Card title="Lead Sources">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          <SourceCard icon={<Globe className="w-5 h-5 text-blue-600" />} name="Website" count={data.sources.website} color="bg-blue-50" onClick={() => navigate("/pending-leads")} />
          <SourceCard icon={<MessageCircle className="w-5 h-5 text-green-600" />} name="WhatsApp" count={data.sources.whatsapp} color="bg-green-50" onClick={() => navigate("/pending-leads")} />
          <SourceCard icon={<Phone className="w-5 h-5 text-orange-600" />} name="Phone Calls" count={data.sources.telephony} color="bg-orange-50" onClick={() => navigate("/pending-leads")} />
          <SourceCard icon={<Share2 className="w-5 h-5 text-purple-600" />} name="Social Media" count={data.sources.social} color="bg-purple-50" onClick={() => {}} />
          <SourceCard icon={<Footprints className="w-5 h-5 text-amber-600" />} name="Walk-in" count={data.sources.walkin} color="bg-amber-50" onClick={() => navigate("/pending-leads")} />
          <SourceCard icon={<Upload className="w-5 h-5 text-cyan-600" />} name="Imported" count={data.sources.imported} color="bg-cyan-50" onClick={() => navigate("/import-leads")} />
        </div>
      </Card>
      <Card title="Today's Work">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
          {overdueCount > 0 && (
            <WorkWidget icon={<Flame className="w-5 h-5 text-red-600" />} label="Overdue Follow-ups" value={overdueCount} color="bg-red-100" onClick={() => navigate("/leads")} />
          )}
          <WorkWidget icon={<CalendarCheck className="w-5 h-5 text-blue-600" />} label="Follow Ups Today" value={followUpLeads.length} color="bg-blue-100" onClick={() => navigate("/pending-leads")} />
          <WorkWidget icon={<CalendarDays className="w-5 h-5 text-purple-600" />} label="Visits Pending" value={visitLeads.length} color="bg-purple-100" onClick={() => navigate("/site-visits")} />
          <WorkWidget icon={<Flame className="w-5 h-5 text-red-600" />} label="Hot Leads" value={data.hotLeads} color="bg-red-100" onClick={() => navigate("/pending-leads")} />
          <WorkWidget icon={<Sun className="w-5 h-5 text-yellow-600" />} label="Warm Leads" value={data.warmLeads} color="bg-yellow-100" onClick={() => navigate("/pending-leads")} />
        </div>
        {followUpLeads.length > 0 && (
          <div>
            <h4 className="text-sm font-semibold text-gray-700 mb-3">Follow Ups Due</h4>
            <div className="space-y-2">
              {followUpLeads.map((lead) => (
                <div key={`${lead.id}-${lead.followUpId}`}
                  className="flex items-center justify-between p-3 rounded-lg bg-blue-50 border border-blue-100 transition-colors">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-full bg-blue-200 flex items-center justify-center text-[13px] font-bold text-blue-700 shrink-0">
                      {lead.name?.charAt(0)?.toUpperCase() || "?"}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">{lead.name}</p>
                      <p className="text-xs text-gray-500">{lead.leadNumber} · {lead.mobileNumber}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 ml-2">
                    <button onClick={() => navigate(`/lead/${lead.id}`)}
                      className="p-2 rounded-lg text-blue-600 hover:bg-blue-100 transition-colors" title="View Lead">
                      <Eye size={18} />
                    </button>
                    <button onClick={() => openCompleteModal(lead.id, lead.followUpId, lead.scheduledFor)}
                      className="p-2 rounded-lg text-green-600 hover:bg-green-100 transition-colors" title="Complete Follow-up">
                      <CheckCircle size={18} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
        {overdueFollowUpLeads.length > 0 && (
          <div className="mt-4">
            <h4 className="text-sm font-semibold text-red-700 mb-3">Overdue Follow-ups</h4>
            <div className="space-y-2">
              {overdueFollowUpLeads.map((lead) => (
                <div key={`${lead.id}-${lead.followUpId}`}
                  className="flex items-center justify-between p-3 rounded-lg bg-red-50 border border-red-200 transition-colors">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-full bg-red-200 flex items-center justify-center text-[13px] font-bold text-red-700 shrink-0">
                      {lead.name?.charAt(0)?.toUpperCase() || "?"}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">{lead.name}</p>
                      <p className="text-xs text-gray-500">{lead.leadNumber} · Due {lead.followUpDate ? new Date(lead.followUpDate).toLocaleDateString("en-IN") : "N/A"}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 ml-2">
                    <button onClick={() => navigate(`/lead/${lead.id}`)}
                      className="p-2 rounded-lg text-blue-600 hover:bg-blue-100 transition-colors" title="View Lead">
                      <Eye size={18} />
                    </button>
                    <button onClick={() => openCompleteModal(lead.id, lead.followUpId, lead.scheduledFor)}
                      className="p-2 rounded-lg text-green-600 hover:bg-green-100 transition-colors" title="Complete Follow-up">
                      <CheckCircle size={18} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
        {visitLeads.length > 0 && (
          <div className="mt-4">
            <h4 className="text-sm font-semibold text-purple-700 mb-3">Active Site Visits</h4>
            <div className="space-y-2">
              {visitLeads.map((lead) => (
                <div key={`v${lead.visitId}`}
                  className="flex items-center justify-between p-3 rounded-lg bg-purple-50 border border-purple-200 transition-colors">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-full bg-purple-200 flex items-center justify-center text-[13px] font-bold text-purple-700 shrink-0">
                      {lead.name?.charAt(0)?.toUpperCase() || "?"}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">{lead.name}</p>
                      <p className="text-xs text-gray-500">
                        {lead.leadNumber} · {formatVisitTime(lead.scheduledAt)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 ml-2">
                    {lead.fieldAssociateName && (
                      <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-blue-100 text-blue-700">
                        {lead.fieldAssociateName}
                      </span>
                    )}
                    <button onClick={() => navigate(`/lead/${lead.leadId}`)}
                      className="p-2 rounded-lg text-blue-600 hover:bg-blue-100 transition-colors" title="View Lead">
                      <Eye size={18} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </Card>
      <Card title="Quick Actions">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <ActionCard icon={<Clock />} label="Pending Leads" desc="View pending leads" color="blue" onClick={() => navigate("/pending-leads")} />
          <ActionCard icon={<CheckCircle />} label="Completed Leads" desc="View completed leads" color="green" onClick={() => navigate("/completed-leads")} />
        </div>
      </Card>
      <Card title="Reports">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <button
            onClick={() => handleGenerateReport("today")}
            disabled={reportLoading !== null}
            className="flex items-center gap-3 p-4 rounded-xl border border-gray-200 hover:bg-blue-50 hover:border-blue-200 transition-all duration-200 text-left group disabled:opacity-50"
          >
            <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600 group-hover:scale-105 transition-transform">
              {reportLoading === "today" ? <Loader2 size={18} className="animate-spin" /> : <CalendarCheck size={18} />}
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-800">Today's Report</p>
              <p className="text-xs text-gray-500">Leads, follow-ups & visits</p>
            </div>
          </button>
          <button
            onClick={() => handleGenerateReport("weekly")}
            disabled={reportLoading !== null}
            className="flex items-center gap-3 p-4 rounded-xl border border-gray-200 hover:bg-blue-50 hover:border-blue-200 transition-all duration-200 text-left group disabled:opacity-50"
          >
            <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600 group-hover:scale-105 transition-transform">
              {reportLoading === "weekly" ? <Loader2 size={18} className="animate-spin" /> : <BarChart3 size={18} />}
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-800">Weekly Report</p>
              <p className="text-xs text-gray-500">Full week activity</p>
            </div>
          </button>
          <button
            onClick={() => handleGenerateReport("monthly")}
            disabled={reportLoading !== null}
            className="flex items-center gap-3 p-4 rounded-xl border border-gray-200 hover:bg-emerald-50 hover:border-emerald-200 transition-all duration-200 text-left group disabled:opacity-50"
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600 group-hover:scale-105 transition-transform">
              {reportLoading === "monthly" ? <Loader2 size={18} className="animate-spin" /> : <FileText size={18} />}
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-800">Monthly Report</p>
              <p className="text-xs text-gray-500">Full month activity</p>
            </div>
          </button>
        </div>
      </Card>

      {/* Report Preview Modal */}
      {reportPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900">{reportPreview.period === "today" ? "Today's" : reportPreview.period === "weekly" ? "Weekly" : "Monthly"} Report Preview</h3>
              <div className="flex items-center gap-2">
                <button onClick={downloadReport} className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors">
                  <FileText size={16} /> Download PDF
                </button>
                <button onClick={() => { URL.revokeObjectURL(reportPreview.url); setReportPreview(null); }} className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 transition-colors">
                  ✕
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-auto p-4">
              <iframe src={reportPreview.url} className="w-full h-[75vh] rounded-lg border border-gray-200" title="Report Preview" />
            </div>
          </div>
        </div>
      )}

      <CompleteFollowUpModal
        isOpen={completeModalOpen}
        leadId={completeModalLeadId}
        followUpId={completeModalFollowUpId}
        scheduledFor={completeModalScheduledFor}
        onClose={() => setCompleteModalOpen(false)}
        onComplete={refreshFollowUps}
      />
    </div>
  );
}
