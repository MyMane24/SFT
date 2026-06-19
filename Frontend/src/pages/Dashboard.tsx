import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import {
  TrendingUp, Home, Eye, DollarSign, Users, Target, Clock, Activity,
  PhoneCall, CalendarCheck, UserPlus, Star, AlertTriangle, BarChart3,
  FileText, ShieldCheck, Banknote, UserCog, ClipboardCheck
} from 'lucide-react';
import { useDashboard } from '../hooks/useDashboard';
import { Card } from '../components/ui/Card';
import { Alert } from '../components/ui/Alert';

function SalesAssociateDashboard({ stats }: { stats: any }) {
  const navigate = useNavigate();
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">My Dashboard</h1>
        <p className="text-gray-600 mt-1">Track your leads and performance</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard icon={<Users className="w-6 h-6 text-orange-600" />} label="My Leads" value={stats.activeLeads} color="bg-orange-100" />
        <StatCard icon={<Star className="w-6 h-6 text-yellow-600" />} label="New Today" value={stats.newLeadsToday} color="bg-yellow-100" />
        <StatCard icon={<Target className="w-6 h-6 text-green-600" />} label="Conversion" value={`${stats.conversionRatio}%`} color="bg-green-100" />
        <StatCard icon={<DollarSign className="w-6 h-6 text-blue-600" />} label="Revenue (₹)" value={stats.revenue.toLocaleString()} color="bg-blue-100" />
        <StatCard icon={<CalendarCheck className="w-6 h-6 text-purple-600" />} label="Visits Today" value={stats.visitsToday} color="bg-purple-100" />
        <StatCard icon={<PhoneCall className="w-6 h-6 text-red-600" />} label="Follow-ups" value={stats.activeFollowUps} color="bg-red-100" />
        <StatCard icon={<Eye className="w-6 h-6 text-teal-600" />} label="Visit Rate" value={`${stats.visitCompletionRate}%`} color="bg-teal-100" />
        <StatCard icon={<BarChart3 className="w-6 h-6 text-indigo-600" />} label="Closed" value={stats.closedLeads} color="bg-indigo-100" />
      </div>

      <Card title="Quick Actions">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <ActionCard icon={<UserPlus />} label="Add Lead" desc="Create a new lead" color="orange" onClick={() => navigate('/leads')} />
          <ActionCard icon={<CalendarCheck />} label="Schedule Visit" desc="Book a site visit" color="green" onClick={() => navigate('/sitevisits')} />
          <ActionCard icon={<Banknote />} label="Generate Payment Link" desc="Send payment to client" color="blue" onClick={() => navigate('/payments')} />
        </div>
      </Card>
    </div>
  );
}

function FieldAssociateDashboard({ stats }: { stats: any }) {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">My Visits</h1>
        <p className="text-gray-600 mt-1">Today's site visit schedule</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard icon={<CalendarCheck className="w-6 h-6 text-blue-600" />} label="Today's Visits" value={stats.visitsToday} color="bg-blue-100" />
        <StatCard icon={<Activity className="w-6 h-6 text-green-600" />} label="Active Visits" value={stats.activeVisits} color="bg-green-100" />
        <StatCard icon={<Eye className="w-6 h-6 text-purple-600" />} label="Completion Rate" value={`${stats.visitCompletionRate}%`} color="bg-purple-100" />
        <StatCard icon={<Clock className="w-6 h-6 text-orange-600" />} label="Total Visits" value={stats.totalLeads} color="bg-orange-100" />
      </div>

      <Card title="Today's Schedule">
        <p className="text-gray-500">Go to <strong>Site Visits</strong> to view and manage your assigned visits.</p>
      </Card>
    </div>
  );
}

function OpsHeadDashboard({ stats }: { stats: any }) {
  const navigate = useNavigate();
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Operations Dashboard</h1>
        <p className="text-gray-600 mt-1">Full business overview</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard icon={<TrendingUp className="w-6 h-6 text-orange-600" />} label="Total Leads" value={stats.totalLeads} color="bg-orange-100" />
        <StatCard icon={<Activity className="w-6 h-6 text-blue-600" />} label="Active Leads" value={stats.activeLeads} color="bg-blue-100" />
        <StatCard icon={<Users className="w-6 h-6 text-green-600" />} label="New Today" value={stats.newLeadsToday} color="bg-green-100" />
        <StatCard icon={<Target className="w-6 h-6 text-purple-600" />} label="Conversion Rate" value={`${stats.conversionRatio}%`} color="bg-purple-100" />
        <StatCard icon={<Home className="w-6 h-6 text-orange-600" />} label="Properties" value={stats.totalProperties} color="bg-orange-100" />
        <StatCard icon={<Eye className="w-6 h-6 text-blue-600" />} label="Visits Today" value={stats.visitsToday} color="bg-blue-100" />
        <StatCard icon={<DollarSign className="w-6 h-6 text-green-600" />} label="Revenue (₹)" value={stats.revenue.toLocaleString()} color="bg-green-100" />
        <StatCard icon={<Clock className="w-6 h-6 text-purple-600" />} label="Follow-ups" value={stats.activeFollowUps} color="bg-purple-100" />
      </div>

      {/* Source Performance */}
      {stats.sourcePerformance?.length > 0 && (
        <Card title="Lead Sources">
          <div className="space-y-3">
            {stats.sourcePerformance.map((s: any) => {
              const total = stats.sourcePerformance.reduce((a: number, x: any) => a + x.count, 0);
              const pct = total > 0 ? Math.round((s.count / total) * 100) : 0;
              return (
                <div key={s.source} className="flex items-center gap-4">
                  <span className="w-32 text-sm font-medium text-gray-700 capitalize">{s.source.replace('_', ' ')}</span>
                  <div className="flex-1 bg-gray-200 rounded-full h-2.5">
                    <div className="bg-orange-500 h-2.5 rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="text-sm text-gray-600 w-16 text-right">{s.count} ({pct}%)</span>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      <Card title="Quick Actions">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <ActionCard icon={<Users />} label="All Leads" desc="View all leads" color="blue" onClick={() => navigate('/leads')} />
          <ActionCard icon={<ShieldCheck />} label="Approvals" desc="Pending evaluations" color="purple" onClick={() => navigate('/approvals')} />
          <ActionCard icon={<AlertTriangle />} label="Escalations" desc="Manage escalations" color="orange" onClick={() => navigate('/escalations')} />
          <ActionCard icon={<UserCog />} label="Team" desc="Manage users" color="green" onClick={() => navigate('/users')} />
        </div>
      </Card>
    </div>
  );
}

function DocTeamDashboard({ stats }: { stats: any }) {
  const navigate = useNavigate();
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Documentation Dashboard</h1>
        <p className="text-gray-600 mt-1">Property document verification</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <StatCard icon={<FileText className="w-6 h-6 text-orange-600" />} label="Total Properties" value={stats.totalProperties} color="bg-orange-100" />
        <StatCard icon={<Home className="w-6 h-6 text-blue-600" />} label="Published" value={stats.publishedProperties} color="bg-blue-100" />
        <StatCard icon={<Activity className="w-6 h-6 text-green-600" />} label="Active Leads" value={stats.activeLeads} color="bg-green-100" />
      </div>

      <Card title="Quick Actions">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <ActionCard icon={<FileText />} label="Documents" desc="Verify property docs" color="orange" onClick={() => navigate('/documents')} />
          <ActionCard icon={<Home />} label="Properties" desc="View property listings" color="blue" onClick={() => navigate('/properties')} />
        </div>
      </Card>
    </div>
  );
}

function CoreTeamDashboard({ stats }: { stats: any }) {
  const navigate = useNavigate();
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Core Team Dashboard</h1>
        <p className="text-gray-600 mt-1">Property evaluations and analysis</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <StatCard icon={<Home className="w-6 h-6 text-orange-600" />} label="Total Properties" value={stats.totalProperties} color="bg-orange-100" />
        <StatCard icon={<ClipboardCheck className="w-6 h-6 text-blue-600" />} label="Published" value={stats.publishedProperties} color="bg-blue-100" />
        <StatCard icon={<Target className="w-6 h-6 text-green-600" />} label="Conv. Rate" value={`${stats.conversionRatio}%`} color="bg-green-100" />
      </div>

      <Card title="Quick Actions">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <ActionCard icon={<ClipboardCheck />} label="Evaluations" desc="14-param property eval" color="blue" onClick={() => navigate('/evaluations')} />
          <ActionCard icon={<Home />} label="Properties" desc="View property listings" color="orange" onClick={() => navigate('/properties')} />
        </div>
      </Card>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, color }: { icon: React.ReactNode; label: string; value: number | string; color: string }) {
  return (
    <Card>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-gray-600">{label}</p>
          <p className="text-3xl font-bold text-gray-900 mt-1">{value}</p>
        </div>
        <div className={`p-3 rounded-lg ${color}`}>{Icon}</div>
      </div>
    </Card>
  );
}

function ActionCard({ icon: Icon, label, desc, color, onClick }: { icon: React.ReactNode; label: string; desc: string; color: string; onClick: () => void }) {
  const colorMap: Record<string, string> = {
    orange: 'hover:border-orange-500 hover:bg-orange-50',
    blue: 'hover:border-blue-500 hover:bg-blue-50',
    green: 'hover:border-green-500 hover:bg-green-50',
    purple: 'hover:border-purple-500 hover:bg-purple-50',
    red: 'hover:border-red-500 hover:bg-red-50',
    teal: 'hover:border-teal-500 hover:bg-teal-50',
    indigo: 'hover:border-indigo-500 hover:bg-indigo-50',
  };
  return (
    <button onClick={onClick} className={`p-4 border-2 border-gray-200 rounded-lg transition-colors text-left ${colorMap[color] || colorMap.blue}`}>
      <p className="font-semibold text-gray-900 flex items-center gap-2">
        <span className="text-gray-500">{Icon}</span>
        {label}
      </p>
      <p className="text-sm text-gray-600 mt-1">{desc}</p>
    </button>
  );
}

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
      <div className="space-y-8">
        <div><h1 className="text-3xl font-bold text-gray-900">Dashboard</h1><p className="text-gray-600 mt-1">Loading...</p></div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map(i => (
            <Card key={i}><div className="h-24 bg-gray-200 rounded animate-pulse" /></Card>
          ))}
        </div>
      </div>
    );
  }

  switch (role) {
    case 'SalesAssociate':
      return <SalesAssociateDashboard stats={stats} />;
    case 'FieldAssociate':
      return <FieldAssociateDashboard stats={stats} />;
    case 'DocExecutive':
    case 'DocTeamHead':
      return <DocTeamDashboard stats={stats} />;
    case 'CoreTeam':
    case 'CRS':
      return <CoreTeamDashboard stats={stats} />;
    case 'OpsHead':
    case 'Founder':
    default:
      return <OpsHeadDashboard stats={stats} />;
  }
}
