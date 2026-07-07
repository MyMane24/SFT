import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ShieldCheck, Users, MapPin, FileText, ScrollText,
  ClipboardCheck, PhoneCall, Crown, ArrowRight,
  Building2, BarChart3, FileCheck, Navigation, Folder,
  MessageSquare, Award
} from 'lucide-react';

interface RoleCard {
  role: string;
  label: string;
  icon: React.ReactNode;
  color: string;
  gradient: string;
  description: string;
}

const roles: RoleCard[] = [
  {
    role: 'ops-head',
    label: 'Ops Head',
    icon: <ShieldCheck size={36} />,
    color: 'from-blue-900 to-blue-700',
    gradient: 'hover:shadow-blue-500/25',
    description: 'Full business oversight and control',
  },
  {
    role: 'sales-associate',
    label: 'Sales Associate',
    icon: <Users size={36} />,
    color: 'from-orange-500 to-orange-600',
    gradient: 'hover:shadow-orange-500/25',
    description: 'Close more deals, faster',
  },
  {
    role: 'field-associate',
    label: 'Field Associate',
    icon: <MapPin size={36} />,
    color: 'from-emerald-600 to-emerald-700',
    gradient: 'hover:shadow-emerald-500/25',
    description: 'On-ground mission control',
  },
  {
    role: 'doc-executive',
    label: 'Doc Executive',
    icon: <FileText size={36} />,
    color: 'from-violet-600 to-violet-700',
    gradient: 'hover:shadow-violet-500/25',
    description: 'Property document collection',
  },
  // {
  //   role: 'doc-team-head',
  //   label: 'Doc Team Head',
  //   icon: <ScrollText size={36} />,
  //   color: 'from-indigo-600 to-indigo-700',
  //   gradient: 'hover:shadow-indigo-500/25',
  //   description: 'Document verification hub',
  // },
  {
    role: 'core-team',
    label: 'Core Team',
    icon: <ClipboardCheck size={36} />,
    color: 'from-teal-500 to-teal-600',
    gradient: 'hover:shadow-teal-500/25',
    description: 'Evaluate and analyze properties',
  },
  // {
  //   role: 'crs',
  //   label: 'CRS / CRP',
  //   icon: <PhoneCall size={36} />,
  //   color: 'from-cyan-500 to-cyan-600',
  //   gradient: 'hover:shadow-cyan-500/25',
  //   description: 'Client relationship management',
  // },
  {
    role: 'founder',
    label: 'Founder / CEO',
    icon: <Crown size={36} />,
    color: 'from-amber-500 to-yellow-600',
    gradient: 'hover:shadow-amber-500/25',
    description: 'Executive business overview',
  },
];

function RoleCard({ role, label, icon, color, description }: RoleCard) {
  const nav = useNavigate();
  return (
    <button
      onClick={() => nav(`/login/${role}`)}
      className={`
        group relative flex flex-col items-center gap-4 p-8 rounded-2xl
        bg-white border border-gray-200 shadow-sm
        hover:shadow-xl hover:-translate-y-1
        transition-all duration-300 ease-out
        text-center
      `}
    >
      {/* Top gradient bar */}
      <div className={`absolute top-0 left-0 right-0 h-1 rounded-t-2xl bg-gradient-to-r ${color}`} />

      {/* Icon container */}
      <div className={`
        w-20 h-20 rounded-2xl flex items-center justify-center
        bg-gradient-to-br ${color} text-white
        shadow-lg transition-transform duration-300
        group-hover:scale-110
      `}>
        {icon}
      </div>

      {/* Label */}
      <div>
        <h3 className="text-lg font-bold text-gray-900">{label}</h3>
        <p className="text-sm text-gray-500 mt-1">{description}</p>
      </div>

      {/* Hover arrow */}
      <div className="absolute bottom-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300 text-gray-400">
        <ArrowRight size={20} />
      </div>
    </button>
  );
}

export default function Login() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-orange-50 flex flex-col">
      {/* Header */}
      <header className="py-8 px-6 text-center">
        <div className="flex items-center justify-center gap-2 text-5xl font-bold tracking-tight mb-3">
          <span className="text-blue-600">my</span>
          <span className="text-orange-500">mane</span>
        </div>
        <p className="text-lg text-gray-600">Choose your role to access the CRM</p>
      </header>

      {/* Role Grid */}
      <main className="flex-1 max-w-6xl mx-auto w-full px-6 pb-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {roles.map(role => (
            <RoleCard key={role.role} {...role} />
          ))}
        </div>

        {/* Footer */}
        <div className="mt-12 text-center">
          <p className="text-sm text-gray-500">
            MyMane CRM v1.0 • {new Date().getFullYear()}
          </p>
        </div>
      </main>
    </div>
  );
}
