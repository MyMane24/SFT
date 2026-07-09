import React from 'react';
import { Card } from '../ui/Card';

interface StatCardProps {
  icon: React.ReactNode;
  label: string;
  value: number | string;
  color: string;
}

interface ActionCardProps {
  icon: React.ReactNode;
  label: string;
  desc: string;
  color: string;
  onClick: () => void;
}

export function StatCard({ icon, label, value, color }: StatCardProps) {
  return (
    <Card>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-gray-600">{label}</p>
          <p className="text-3xl font-bold text-gray-900 mt-1">{value}</p>
        </div>
        <div className={`p-3 rounded-lg ${color}`}>{icon}</div>
      </div>
    </Card>
  );
}

export function ActionCard({ icon, label, desc, color, onClick }: ActionCardProps) {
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
        <span className="text-gray-500">{icon}</span>
        {label}
      </p>
      <p className="text-sm text-gray-600 mt-1">{desc}</p>
    </button>
  );
}
