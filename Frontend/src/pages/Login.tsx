import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ShieldCheck, FileText, ClipboardCheck, PhoneCall, Crown, ArrowRight,
} from 'lucide-react';

interface RoleCardData {
  role: string;
  label: string;
  icon: React.ReactNode;
  color: string;
  hoverShadow: string;
  description: string;
}

const roles: RoleCardData[] = [
  {
    role: 'ops-head',
    label: 'Ops Head',
    icon: <ShieldCheck size={32} />,
    color: 'from-blue-800 to-blue-600',
    hoverShadow: 'hover:shadow-blue-500/30',
    description: 'Full business oversight and control',
  },
  {
    role: 'crs',
    label: 'CRS / CRP',
    icon: <PhoneCall size={32} />,
    color: 'from-cyan-500 to-cyan-600',
    hoverShadow: 'hover:shadow-cyan-500/30',
    description: 'Client relationship management',
  },
  {
    role: 'core-team',
    label: 'Core Team',
    icon: <ClipboardCheck size={32} />,
    color: 'from-teal-500 to-teal-600',
    hoverShadow: 'hover:shadow-teal-500/30',
    description: 'Evaluate and analyze properties',
  },
  {
    role: 'doc-executive',
    label: 'Doc Executive',
    icon: <FileText size={32} />,
    color: 'from-violet-600 to-violet-700',
    hoverShadow: 'hover:shadow-violet-500/30',
    description: 'Property document collection',
  },
  {
    role: 'founder',
    label: 'Founder / CEO',
    icon: <Crown size={32} />,
    color: 'from-amber-500 to-yellow-600',
    hoverShadow: 'hover:shadow-amber-500/30',
    description: 'Executive business overview',
  },
];

function RoleCard({ role, label, icon, color, hoverShadow, description }: RoleCardData) {
  const nav = useNavigate();
  return (
    <button
      onClick={() => nav(`/login/${role}`)}
      className={`
        group relative flex flex-col items-center gap-5 p-7 rounded-2xl
        bg-white border border-gray-100
        shadow-sm hover:shadow-2xl hover:-translate-y-1.5
        transition-all duration-300 ease-out
        text-center cursor-pointer
      `}
    >
      {/* Top accent bar */}
      <div className={`absolute top-0 left-6 right-6 h-[3px] rounded-b-full bg-gradient-to-r ${color} opacity-80 group-hover:opacity-100 transition-opacity`} />

      {/* Icon */}
      <div className={`
        w-[72px] h-[72px] rounded-2xl flex items-center justify-center
        bg-gradient-to-br ${color} text-white
        shadow-lg group-hover:shadow-xl
        transition-all duration-300 group-hover:scale-105
      `}>
        {icon}
      </div>

      {/* Text */}
      <div className="space-y-1.5">
        <h3 className="text-[17px] font-bold text-gray-900">{label}</h3>
        <p className="text-sm text-gray-500 leading-relaxed">{description}</p>
      </div>

      {/* Hover arrow */}
      <div className="mt-1 flex items-center gap-1.5 text-xs font-medium text-gray-400 group-hover:text-blue-600 transition-colors duration-200">
        <span className="opacity-0 group-hover:opacity-100 transition-opacity">Sign in</span>
        <ArrowRight size={14} className="transition-transform duration-200 group-hover:translate-x-0.5" />
      </div>
    </button>
  );
}

export default function Login() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-orange-50 flex flex-col items-center">

      {/* Header */}
      <header className="w-full pt-12 pb-8 px-6 text-center">
        <div className="flex items-center justify-center gap-2 text-5xl font-extrabold tracking-tight mb-4">
          <span className="text-blue-600">my</span>
          <span className="text-orange-500">mane</span>
        </div>
        <div className="max-w-md mx-auto">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Welcome back</h1>
          <p className="text-gray-500 text-[15px]">Select your role to access the CRM dashboard</p>
        </div>

        {/* Divider line */}
        <div className="mt-8 max-lg mx-auto w-24 h-[3px] rounded-full bg-gradient-to-r from-blue-500 to-orange-400 opacity-60" />
      </header>

      {/* Cards */}
      <main className="flex-1 w-full max-w-5xl px-6 pb-12">
        {/* Top row: 3 cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mb-5">
          {roles.slice(0, 3).map((r) => (
            <RoleCard key={r.role} {...r} />
          ))}
        </div>
        {/* Bottom row: 2 cards centered */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 max-w-[66%] sm:max-w-none lg:max-w-[66%] mx-auto">
          {roles.slice(3).map((r) => (
            <RoleCard key={r.role} {...r} />
          ))}
        </div>

        {/* Footer */}
        <footer className="mt-14 text-center space-y-2">
          <p className="text-xs text-gray-400">
            MyMane CRM v1.0 &middot; &copy; {new Date().getFullYear()} MyMane
          </p>
        </footer>
      </main>
    </div>
  );
}
