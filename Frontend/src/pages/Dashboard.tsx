import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import {
  DollarSign, Users, Activity,
  PhoneCall, BarChart3,
  ChevronRight,
  Handshake, UserCog, Zap, CalendarDays, MessageCircle, FileText, Loader2
} from 'lucide-react';
import { useDashboard } from '../hooks/useDashboard';
import { generateReport, type ReportData } from '../utils/generateReport';
import { apiService } from '../services/api';
import { Alert } from '../components/ui/Alert';
import CrsDashboard from './CrsDashboard';

/* ─── Helpers ─────────────────────────────────────────────── */
function formatRevenue(amount: number): string {
  if (amount >= 10000000) return `₹${(amount / 10000000).toFixed(1)}Cr`;
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(1)}L`;
  if (amount >= 1000) return `₹${(amount / 1000).toFixed(0)}K`;
  return `₹${amount}`;
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

function getFormattedDate() {
  return new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

/* ─── Executive Dashboard (Founder / CEO / Ops Head) ─────── */
function ExecutiveDashboard({ stats }: { stats: any }) {
  const navigate = useNavigate();
  const { token, user } = useAuth();
  const firstName = user?.fullName?.split(' ')[0] || 'there';
  const [reportLoading, setReportLoading] = useState<string | null>(null);
  const [reportPreview, setReportPreview] = useState<{ url: string; fileName: string; period: string } | null>(null);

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

  const totalLeads = stats.totalLeads ?? 0;
  const activeLeads = stats.activeLeads ?? 0;
  const closedLeads = stats.closedLeads ?? 0;
  const lostLeads = stats.lostLeads ?? 0;
  const revenue = stats.revenue ?? 0;
  const conversion = stats.conversionRatio ?? 0;
  const totalProperties = stats.totalProperties ?? 0;
  const publishedProperties = stats.publishedProperties ?? 0;
  const newToday = stats.newLeadsToday ?? 0;
  const followUps = stats.activeFollowUps ?? 0;
  const overdueFollowUps = stats.overdueFollowUps ?? 0;
  const overdueFollowUpLeads = stats.overdueFollowUpLeads ?? [];

  const pipelineTotal = closedLeads + lostLeads + activeLeads;
  const pipelineStages = [
    { label: 'Active', count: activeLeads, color: 'bg-blue-500', pct: pipelineTotal ? (activeLeads / pipelineTotal) * 100 : 0 },
    { label: 'Closed', count: closedLeads, color: 'bg-emerald-500', pct: pipelineTotal ? (closedLeads / pipelineTotal) * 100 : 0 },
    { label: 'Lost', count: lostLeads, color: 'bg-red-400', pct: pipelineTotal ? (lostLeads / pipelineTotal) * 100 : 0 },
  ];

  const sourcePerformance = stats.sourcePerformance ?? [];

  return (
    <div className="min-h-screen bg-gray-50/50">
      <div className="max-w-[1440px] mx-auto space-y-8 px-4 lg:px-8 py-8">

        {/* ── Hero Banner ───────────────────────────────── */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-900 via-blue-800 to-blue-700 p-8 lg:p-10 text-white shadow-2xl shadow-blue-900/20">
          {/* Decorative circles */}
          <div className="absolute -top-20 -right-20 w-64 h-64 bg-blue-300/10 rounded-full blur-3xl" />
          <div className="absolute -bottom-16 -left-16 w-48 h-48 bg-orange-400/10 rounded-full blur-3xl" />

          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            <div>
              <p className="text-blue-300 text-sm font-medium mb-1">{getFormattedDate()}</p>
              <h1 className="text-3xl lg:text-4xl font-bold">
                {getGreeting()}, <span className="text-orange-400">{firstName}</span>
              </h1>
              <p className="text-blue-200 mt-2 text-[15px]">Here's what's happening with your business today.</p>
            </div>

            {/* Quick highlight numbers */}
            <div className="flex gap-6 lg:gap-8">
              <button onClick={() => navigate('/pending-leads')} className="text-center group cursor-pointer">
                <p className="text-3xl font-bold text-white group-hover:text-orange-300 transition-colors">{newToday}</p>
                <p className="text-blue-300 text-xs mt-1 font-medium group-hover:text-blue-200 transition-colors">New Today</p>
              </button>
              <div className="w-px bg-blue-700" />
              <button onClick={() => navigate('/pending-leads')} className="text-center group cursor-pointer">
                <p className="text-3xl font-bold text-emerald-400 group-hover:text-emerald-300 transition-colors">{conversion}%</p>
                <p className="text-blue-300 text-xs mt-1 font-medium group-hover:text-blue-200 transition-colors">Conversion</p>
              </button>
              <div className="w-px bg-blue-700" />
              <button onClick={() => navigate('/pending-leads')} className="text-center group cursor-pointer">
                <p className="text-3xl font-bold text-orange-400 group-hover:text-orange-200 transition-colors">{formatRevenue(revenue)}</p>
                <p className="text-blue-300 text-xs mt-1 font-medium group-hover:text-blue-200 transition-colors">Revenue</p>
              </button>
            </div>
          </div>
        </div>

        {/* ── KPI Cards ─────────────────────────────────── */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          <KPICard
            icon={<Users className="w-5 h-5" />}
            label="Total Leads"
            value={totalLeads.toLocaleString()}
            accent="blue"
            onClick={() => navigate('/pending-leads')}
          />
          <KPICard
            icon={<Activity className="w-5 h-5" />}
            label="Active Leads"
            value={activeLeads.toLocaleString()}
            accent="indigo"
            onClick={() => navigate('/pending-leads')}
          />
          <KPICard
            icon={<Handshake className="w-5 h-5" />}
            label="Closed Deals"
            value={closedLeads.toLocaleString()}
            accent="emerald"
            onClick={() => navigate('/pending-leads')}
          />
          <KPICard
            icon={<CalendarDays className="w-5 h-5" />}
            label="Site Visits"
            value={(stats.activeVisits ?? 0).toLocaleString()}
            sub={`${stats.visitsToday ?? 0} today`}
            accent="orange"
            onClick={() => navigate('/site-visits')}
          />
          <KPICard
            icon={<DollarSign className="w-5 h-5" />}
            label="Revenue"
            value={formatRevenue(revenue)}
            accent="amber"
          />
        </div>

        {/* ── Two Column Layout ─────────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* Left column - 2/3 */}
          <div className="lg:col-span-2 space-y-6">

            {/* Lead Pipeline */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-lg font-bold text-gray-900">Lead Pipeline</h2>
                  <p className="text-sm text-gray-500 mt-0.5">{totalLeads} total leads across all stages</p>
                </div>
                <button
                  onClick={() => navigate('/pending-leads')}
                  className="text-sm font-medium text-blue-600 hover:text-blue-700 flex items-center gap-1 transition-colors"
                >
                  View all <ChevronRight size={14} />
                </button>
              </div>

              {/* Pipeline bar */}
              <div className="flex rounded-full h-4 overflow-hidden bg-gray-100 mb-4">
                {pipelineStages.map((s) => (
                  <button
                    key={s.label}
                    onClick={() => navigate('/pending-leads')}
                    className={`${s.color} transition-all duration-500 cursor-pointer hover:opacity-80`}
                    style={{ width: `${s.pct}%` }}
                    title={`${s.label}: ${s.count}`}
                  />
                ))}
              </div>

              {/* Legend */}
              <div className="flex flex-wrap gap-6">
                {pipelineStages.map((s) => (
                  <button
                    key={s.label}
                    onClick={() => navigate('/pending-leads')}
                    className="flex items-center gap-2 group cursor-pointer"
                  >
                    <div className={`w-3 h-3 rounded-full ${s.color}`} />
                    <span className="text-sm text-gray-600 group-hover:text-gray-900 transition-colors">{s.label}</span>
                    <span className="text-sm font-bold text-gray-900 group-hover:text-blue-600 transition-colors">{s.count}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Source Performance */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-lg font-bold text-gray-900">Lead Sources</h2>
                  <p className="text-sm text-gray-500 mt-0.5">Where your leads are coming from</p>
                </div>
                <BarChart3 className="w-5 h-5 text-gray-400" />
              </div>

              {sourcePerformance.length > 0 ? (
                <div className="space-y-4">
                  {sourcePerformance
                    .sort((a: any, b: any) => b.count - a.count)
                    .slice(0, 6)
                    .map((s: any, i: number) => {
                      const pct = totalLeads > 0 ? Math.round((s.count / totalLeads) * 100) : 0;
                      const barColors = [
                        'from-blue-500 to-blue-400',
                        'from-orange-500 to-amber-400',
                        'from-emerald-500 to-emerald-400',
                        'from-purple-500 to-purple-400',
                        'from-pink-500 to-pink-400',
                        'from-cyan-500 to-cyan-400',
                      ];
                      return (
                        <button
                          key={s.source}
                          onClick={() => navigate('/pending-leads')}
                          className="group w-full text-left cursor-pointer"
                        >
                          <div className="flex items-center justify-between mb-1.5">
                            <span className="text-sm font-semibold text-gray-700 capitalize group-hover:text-gray-900 transition-colors">
                              {s.source.replace('_', ' ')}
                            </span>
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-bold text-gray-900 group-hover:text-blue-600 transition-colors">{s.count}</span>
                              <span className="text-xs text-gray-400">({pct}%)</span>
                            </div>
                          </div>
                          <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full bg-gradient-to-r ${barColors[i % barColors.length]} transition-all duration-700 ease-out`}
                              style={{ width: `${Math.max(pct, 2)}%` }}
                            />
                          </div>
                        </button>
                      );
                    })}
                </div>
              ) : (
                <p className="text-sm text-gray-400 text-center py-6">No source data available</p>
              )}
            </div>
          </div>

          {/* Right column - 1/3 */}
          <div className="space-y-6">

            {/* Today's Snapshot */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
              <h2 className="text-lg font-bold text-gray-900 mb-5">Today's Snapshot</h2>
              <div className="space-y-4">
                {overdueFollowUps > 0 && (
                  <SnapshotRow
                    icon={<PhoneCall className="w-4 h-4" />}
                    label="Overdue Follow-ups"
                    value={overdueFollowUps}
                    color="text-red-600 bg-red-50"
                    onClick={() => navigate('/leads')}
                  />
                )}
                <SnapshotRow
                  icon={<PhoneCall className="w-4 h-4" />}
                  label="Follow-ups Due"
                  value={followUps}
                  color="text-blue-600 bg-blue-50"
                  onClick={() => navigate('/pending-leads')}
                />
                <SnapshotRow
                  icon={<Zap className="w-4 h-4" />}
                  label="New Leads Today"
                  value={newToday}
                  color="text-orange-600 bg-orange-50"
                  onClick={() => navigate('/pending-leads')}
                />
                <SnapshotRow
                  icon={<CalendarDays className="w-4 h-4" />}
                  label="Visits Today"
                  value={stats.visitsToday ?? 0}
                  color="text-emerald-600 bg-emerald-50"
                  onClick={() => navigate('/site-visits')}
                />
              </div>
            </div>

            {/* Quick Actions */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
              <h2 className="text-lg font-bold text-gray-900 mb-5">Quick Actions</h2>
              <div className="space-y-2.5">
                <QuickAction
                  icon={<Users className="w-4 h-4" />}
                  label="Manage Leads"
                  desc="View and track all leads"
                  color="blue"
                  onClick={() => navigate('/pending-leads')}
                />
                <QuickAction
                  icon={<CalendarDays className="w-4 h-4" />}
                  label="Site Visits"
                  desc="Schedule and manage visits"
                  color="orange"
                  onClick={() => navigate('/site-visits')}
                />
                <QuickAction
                  icon={<UserCog className="w-4 h-4" />}
                  label="Team Management"
                  desc="Manage users and roles"
                  color="emerald"
                  onClick={() => navigate('/users')}
                />
              </div>
            </div>

            {/* Reports */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
              <div className="flex items-center gap-2 mb-5">
                <FileText className="w-5 h-5 text-gray-700" />
                <h2 className="text-lg font-bold text-gray-900">Reports</h2>
              </div>
              <div className="space-y-2.5">
                <button
                  onClick={() => handleGenerateReport("today")}
                  disabled={reportLoading !== null}
                  className="w-full flex items-center gap-3.5 p-3.5 rounded-xl border border-gray-100 hover:bg-blue-50 hover:border-blue-200 transition-all duration-200 text-left group disabled:opacity-50"
                >
                  <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600 group-hover:scale-105 transition-transform">
                    {reportLoading === "today" ? <Loader2 size={18} className="animate-spin" /> : <CalendarDays size={18} />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-800">Today's Report</p>
                    <p className="text-xs text-gray-500 mt-0.5">Leads, follow-ups & visits today</p>
                  </div>
                  <ChevronRight size={16} className="text-gray-300 group-hover:text-gray-500 group-hover:translate-x-0.5 transition-all" />
                </button>
                <button
                  onClick={() => handleGenerateReport("weekly")}
                  disabled={reportLoading !== null}
                  className="w-full flex items-center gap-3.5 p-3.5 rounded-xl border border-gray-100 hover:bg-blue-50 hover:border-blue-200 transition-all duration-200 text-left group disabled:opacity-50"
                >
                  <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600 group-hover:scale-105 transition-transform">
                    {reportLoading === "weekly" ? <Loader2 size={18} className="animate-spin" /> : <BarChart3 size={18} />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-800">Weekly Report</p>
                    <p className="text-xs text-gray-500 mt-0.5">Full week activity summary</p>
                  </div>
                  <ChevronRight size={16} className="text-gray-300 group-hover:text-gray-500 group-hover:translate-x-0.5 transition-all" />
                </button>
                <button
                  onClick={() => handleGenerateReport("monthly")}
                  disabled={reportLoading !== null}
                  className="w-full flex items-center gap-3.5 p-3.5 rounded-xl border border-gray-100 hover:bg-emerald-50 hover:border-emerald-200 transition-all duration-200 text-left group disabled:opacity-50"
                >
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600 group-hover:scale-105 transition-transform">
                    {reportLoading === "monthly" ? <Loader2 size={18} className="animate-spin" /> : <BarChart3 size={18} />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-800">Monthly Report</p>
                    <p className="text-xs text-gray-500 mt-0.5">Full month activity summary</p>
                  </div>
                  <ChevronRight size={16} className="text-gray-300 group-hover:text-gray-500 group-hover:translate-x-0.5 transition-all" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Report Preview Modal */}
      {reportPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" onClick={() => { URL.revokeObjectURL(reportPreview.url); setReportPreview(null); }}>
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
    </div>
  );
}

/* ─── Sub-components ─────────────────────────────────────── */

function KPICard({
  icon,
  label,
  value,
  sub,
  accent,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  sub?: string;
  accent: string;
  onClick?: () => void;
}) {
  const accentMap: Record<string, { bg: string; text: string; ring: string; hover: string }> = {
    blue: { bg: 'bg-blue-50', text: 'text-blue-600', ring: 'ring-blue-100', hover: 'hover:border-blue-200 hover:shadow-blue-100' },
    indigo: { bg: 'bg-indigo-50', text: 'text-indigo-600', ring: 'ring-indigo-100', hover: 'hover:border-indigo-200 hover:shadow-indigo-100' },
    emerald: { bg: 'bg-emerald-50', text: 'text-emerald-600', ring: 'ring-emerald-100', hover: 'hover:border-emerald-200 hover:shadow-emerald-100' },
    orange: { bg: 'bg-orange-50', text: 'text-orange-600', ring: 'ring-orange-100', hover: 'hover:border-orange-200 hover:shadow-orange-100' },
    purple: { bg: 'bg-purple-50', text: 'text-purple-600', ring: 'ring-purple-100', hover: 'hover:border-purple-200 hover:shadow-purple-100' },
    amber: { bg: 'bg-amber-50', text: 'text-amber-600', ring: 'ring-amber-100', hover: 'hover:border-amber-200 hover:shadow-amber-100' },
  };
  const a = accentMap[accent] || accentMap.blue;

  const Tag = onClick ? 'button' : 'div';

  return (
    <Tag
      onClick={onClick}
      className={`bg-white rounded-2xl border border-gray-100 shadow-sm p-5 hover:shadow-md transition-all duration-200 ${onClick ? `cursor-pointer ${a.hover} hover:-translate-y-0.5` : ''}`}
    >
      <div className={`w-10 h-10 rounded-xl ${a.bg} ring-1 ${a.ring} flex items-center justify-center ${a.text} mb-3`}>
        {icon}
      </div>
      <p className="text-2xl font-bold text-gray-900">{value}</p>
      <p className="text-xs text-gray-500 mt-1 font-medium">{label}</p>
      {sub && <p className="text-[11px] text-gray-400 mt-0.5">{sub}</p>}
    </Tag>
  );
}

function SnapshotRow({
  icon,
  label,
  value,
  color,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  color: string;
  onClick?: () => void;
}) {
  return (
    <button
      onClick={onClick}
      disabled={!onClick}
      className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 transition-colors text-left disabled:cursor-default"
    >
      <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${color}`}>
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-gray-700">{label}</p>
      </div>
      <span className="text-base font-bold text-gray-900">{value}</span>
      {onClick && <ChevronRight size={14} className="text-gray-300" />}
    </button>
  );
}

function QuickAction({
  icon,
  label,
  desc,
  color,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  desc: string;
  color: string;
  onClick: () => void;
}) {
  const colorMap: Record<string, { bg: string; text: string; hover: string }> = {
    blue: { bg: 'bg-blue-50', text: 'text-blue-600', hover: 'hover:bg-blue-50 hover:border-blue-200' },
    purple: { bg: 'bg-purple-50', text: 'text-purple-600', hover: 'hover:bg-purple-50 hover:border-purple-200' },
    red: { bg: 'bg-red-50', text: 'text-red-600', hover: 'hover:bg-red-50 hover:border-red-200' },
    emerald: { bg: 'bg-emerald-50', text: 'text-emerald-600', hover: 'hover:bg-emerald-50 hover:border-emerald-200' },
    orange: { bg: 'bg-orange-50', text: 'text-orange-600', hover: 'hover:bg-orange-50 hover:border-orange-200' },
    amber: { bg: 'bg-amber-50', text: 'text-amber-600', hover: 'hover:bg-amber-50 hover:border-amber-200' },
  };
  const c = colorMap[color] || colorMap.blue;

  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-3.5 p-3.5 rounded-xl border border-gray-100 ${c.hover} transition-all duration-200 text-left group`}
    >
      <div className={`w-10 h-10 rounded-xl ${c.bg} flex items-center justify-center ${c.text} group-hover:scale-105 transition-transform`}>
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-gray-800">{label}</p>
        <p className="text-xs text-gray-500 mt-0.5">{desc}</p>
      </div>
      <ChevronRight size={16} className="text-gray-300 group-hover:text-gray-500 group-hover:translate-x-0.5 transition-all" />
    </button>
  );
}

/* ─── Main Export ────────────────────────────────────────── */
export default function Dashboard() {
  const { user } = useAuth();
  const { data: stats, isLoading, error } = useDashboard();
  const role = user?.roleName ?? '';

  if (error) {
    return (
      <Alert type="error" title="Failed to load dashboard" message={error instanceof Error ? error.message : 'Unknown error'} />
    );
  }

  if (isLoading || !stats) {
    return (
      <div className="min-h-screen bg-gray-50/50 max-w-[1440px] mx-auto px-4 lg:px-8 py-8 space-y-8">
        {/* Hero skeleton */}
        <div className="h-44 bg-gradient-to-br from-slate-200 to-blue-100 rounded-3xl animate-pulse" />
        {/* Cards skeleton */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-28 bg-gray-200 rounded-2xl animate-pulse" />
          ))}
        </div>
        {/* Content skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="h-48 bg-gray-200 rounded-2xl animate-pulse" />
            <div className="h-64 bg-gray-200 rounded-2xl animate-pulse" />
          </div>
          <div className="space-y-6">
            <div className="h-64 bg-gray-200 rounded-2xl animate-pulse" />
            <div className="h-80 bg-gray-200 rounded-2xl animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  switch (role) {
    case 'CRS':
      return <CrsDashboard stats={stats} />;
    case 'Founder':
    default:
      return <ExecutiveDashboard stats={stats} />;
  }
}
