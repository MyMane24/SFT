import React from 'react';
import { useNavigate } from 'react-router-dom';
import { TrendingUp, Home, Eye, DollarSign, Users, Target, Clock, Activity } from 'lucide-react';
import { useDashboard } from '../hooks/useDashboard';
import { Card } from '../components/ui/Card';
import { Alert } from '../components/ui/Alert';

export default function Dashboard() {
  const navigate = useNavigate();
  const { data: stats, isLoading, error } = useDashboard();

  if (error) {
    return (
      <Alert type="error" title="Failed to load dashboard" message={error instanceof Error ? error.message : 'Unknown error'} />
    );
  }

  if (isLoading || !stats) {
    return (
      <div className="space-y-8">
        <div><h1 className="text-3xl font-bold text-gray-900">Dashboard</h1><p className="text-gray-600 mt-1">Welcome to MyMane CRM</p></div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4, 5, 6, 7, 8].map(i => (
            <Card key={i}><div className="h-24 bg-gray-200 rounded animate-pulse" /></Card>
          ))}
        </div>
      </div>
    );
  }

  const StatCard = ({ icon: Icon, label, value, color }: { icon: React.ReactNode; label: string; value: number | string; color: string }) => (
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

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-600 mt-1">Welcome to MyMane CRM</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard icon={<TrendingUp className="w-6 h-6 text-orange-600" />} label="Total Leads" value={stats.totalLeads} color="bg-orange-100" />
        <StatCard icon={<Activity className="w-6 h-6 text-blue-600" />} label="Active Leads" value={stats.activeLeads} color="bg-blue-100" />
        <StatCard icon={<Users className="w-6 h-6 text-green-600" />} label="New Today" value={stats.newLeadsToday} color="bg-green-100" />
        <StatCard icon={<Target className="w-6 h-6 text-purple-600" />} label="Conversion Rate" value={`${stats.conversionRatio}%`} color="bg-purple-100" />
        <StatCard icon={<Home className="w-6 h-6 text-orange-600" />} label="Properties" value={stats.totalProperties} color="bg-orange-100" />
        <StatCard icon={<Eye className="w-6 h-6 text-blue-600" />} label="Site Visits Today" value={stats.visitsToday} color="bg-blue-100" />
        <StatCard icon={<DollarSign className="w-6 h-6 text-green-600" />} label="Revenue (₹)" value={stats.revenue.toLocaleString()} color="bg-green-100" />
        <StatCard icon={<Clock className="w-6 h-6 text-purple-600" />} label="Active Follow-ups" value={stats.activeFollowUps} color="bg-purple-100" />
      </div>

      {/* Source Performance */}
      {stats.sourcePerformance && stats.sourcePerformance.length > 0 && (
        <Card title="Lead Sources">
          <div className="space-y-3">
            {stats.sourcePerformance.map((s: any) => {
              const total = stats.sourcePerformance.reduce((a: number, x: any) => a + x.count, 0);
              const pct = total > 0 ? Math.round(s.count / total * 100) : 0;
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

      {/* Quick Actions */}
      <Card title="Quick Actions">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button onClick={() => navigate('/leads')} className="p-4 border-2 border-gray-200 rounded-lg hover:border-orange-500 hover:bg-orange-50 transition-colors text-left">
            <p className="font-semibold text-gray-900">Add Lead</p>
            <p className="text-sm text-gray-600">Create a new lead</p>
          </button>
          <button onClick={() => navigate('/properties')} className="p-4 border-2 border-gray-200 rounded-lg hover:border-blue-500 hover:bg-blue-50 transition-colors text-left">
            <p className="font-semibold text-gray-900">Add Property</p>
            <p className="text-sm text-gray-600">Register a property</p>
          </button>
          <button onClick={() => navigate('/sitevisits')} className="p-4 border-2 border-gray-200 rounded-lg hover:border-green-500 hover:bg-green-50 transition-colors text-left">
            <p className="font-semibold text-gray-900">Schedule Visit</p>
            <p className="text-sm text-gray-600">Book a site visit</p>
          </button>
        </div>
      </Card>
    </div>
  );
}