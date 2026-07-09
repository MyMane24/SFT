import { useNavigate } from "react-router-dom";
import {
  Users, Clock, CheckCircle, TrendingUp,
  Globe, MessageCircle, Phone, Share2,
  CalendarCheck, MapPin, Flame, Sun, Home,
} from "lucide-react";
import { Card } from "../components/ui/Card";
import { ActionCard } from "../components/dashboard/DashboardCards";
import { useDashboardStats } from "../hooks/useMockLeads";

function interactive(onClick?: () => void) {
  return onClick
    ? "cursor-pointer transition-all duration-200 hover:-translate-y-1 hover:shadow-lg hover:ring-1 hover:ring-orange-300 focus:outline-none focus:ring-2 focus:ring-orange-400"
    : "";
}

function handleKey(onClick?: () => void) {
  return (e: React.KeyboardEvent) => {
    if (onClick && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      onClick();
    }
  };
}

function KpiCard({ icon, title, value, description, color, onClick }: { icon: React.ReactNode; title: string; value: number; description: string; color: string; onClick?: () => void }) {
  return (
    <div
      onClick={onClick}
      onKeyDown={handleKey(onClick)}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      className={`bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden ${interactive(onClick)}`}
    >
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
    <div
      onClick={onClick}
      onKeyDown={handleKey(onClick)}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      className={`flex items-center gap-3 p-3 rounded-lg ${color} ${interactive(onClick)}`}
    >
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
    <div
      onClick={onClick}
      onKeyDown={handleKey(onClick)}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      className={`flex items-center gap-3 p-3 rounded-lg bg-gray-50 ${interactive(onClick)}`}
    >
      <div className={`p-2 rounded-lg ${color}`}>{icon}</div>
      <div>
        <p className="text-sm font-medium text-gray-900">{label}</p>
        <p className="text-lg font-bold text-gray-900">{value}</p>
      </div>
    </div>
  );
}

export default function CrsDashboard({ stats: _stats }: { stats: any }) {
  const navigate = useNavigate();
  const data = useDashboardStats();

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

      <Card title="Lead Sources">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <SourceCard icon={<Globe className="w-5 h-5 text-blue-600" />} name="Website" count={data.sources.website} color="bg-blue-50" onClick={() => navigate("/pending-leads/website")} />
          <SourceCard icon={<MessageCircle className="w-5 h-5 text-green-600" />} name="WhatsApp" count={data.sources.whatsapp} color="bg-green-50" onClick={() => navigate("/pending-leads/whatsapp")} />
          <SourceCard icon={<Phone className="w-5 h-5 text-orange-600" />} name="Phone Calls" count={data.sources.telephony} color="bg-orange-50" onClick={() => navigate("/pending-leads/telephony")} />
          <SourceCard icon={<Share2 className="w-5 h-5 text-purple-600" />} name="Social Media" count={data.sources.social} color="bg-purple-50" onClick={() => navigate("/pending-leads/social")} />
        </div>
      </Card>

      <Card title="Today's Work">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <WorkWidget icon={<CalendarCheck className="w-5 h-5 text-blue-600" />} label="Follow Ups Today" value={data.followUps} color="bg-blue-100" onClick={() => navigate("/pending-leads")} />
          <WorkWidget icon={<MapPin className="w-5 h-5 text-orange-600" />} label="Site Visits" value={data.siteVisits} color="bg-orange-100" onClick={() => navigate("/pending-leads")} />
          <WorkWidget icon={<Flame className="w-5 h-5 text-red-600" />} label="Hot Leads" value={data.hotLeads} color="bg-red-100" onClick={() => navigate("/pending-leads")} />
          <WorkWidget icon={<Sun className="w-5 h-5 text-yellow-600" />} label="Warm Leads" value={data.warmLeads} color="bg-yellow-100" onClick={() => navigate("/pending-leads")} />
        </div>
      </Card>

      <Card title="Quick Actions">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <ActionCard icon={<Clock />} label="Pending Leads" desc="View pending leads" color="blue" onClick={() => navigate("/pending-leads")} />
          <ActionCard icon={<CheckCircle />} label="Completed Leads" desc="View completed leads" color="green" onClick={() => navigate("/completed-leads")} />
          <ActionCard icon={<Home />} label="Properties" desc="Browse properties" color="orange" onClick={() => navigate("/properties")} />
        </div>
      </Card>
    </div>
  );
}
