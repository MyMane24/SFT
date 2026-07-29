const STAGE_COLORS: Record<string, string> = {
  "New Lead": "bg-blue-100 text-blue-700",
  "Interested": "bg-emerald-100 text-emerald-700",
  "Negotiation": "bg-orange-100 text-orange-700",
  "Site Visit Scheduled": "bg-purple-100 text-purple-700",
  "Payment Pending": "bg-amber-100 text-amber-700",
  "Paid": "bg-emerald-100 text-emerald-700",
  "Closed": "bg-gray-100 text-gray-700",
  "Lost": "bg-red-100 text-red-700",
};

export function StatusBadge({ stage }: { stage: string }) {
  const colorClass = STAGE_COLORS[stage] || "bg-gray-100 text-gray-600";
  return (
    <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-medium ${colorClass}`}>
      {stage}
    </span>
  );
}
