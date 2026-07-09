import { Card } from "../ui/Card";

interface LeadSourceCardProps {
  title: string;
  icon: React.ReactNode;
  count: number;
  color: string;
  subtitle: string;
  selected?: boolean;
  onClick?: () => void;
}

export function LeadSourceCard({ title, icon, count, color, subtitle, selected = false, onClick }: LeadSourceCardProps) {
  const stateClass = selected
    ? "border-orange-400 ring-1 ring-orange-400 bg-orange-50/50 shadow-md"
    : "border-gray-200";

  const interactiveClass = onClick
    ? "cursor-pointer hover:shadow-md hover:-translate-y-0.5 transition-all duration-200"
    : "";

  return (
    <Card className={`${stateClass} ${interactiveClass}`} onClick={onClick}>
      <div className="flex items-center gap-3">
        <div className={`p-3 rounded-lg ${color}`}>{icon}</div>
        <div className="min-w-0">
          <p className="text-sm text-gray-600">{title}</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{count}</p>
          <p className="text-xs text-gray-400 mt-0.5">{subtitle}</p>
        </div>
      </div>
    </Card>
  );
}
