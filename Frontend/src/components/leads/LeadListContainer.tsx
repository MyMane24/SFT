import { ClipboardList } from "lucide-react";
import { Card } from "../ui/Card";

interface LeadListContainerProps {
  title: string;
  emptyTitle: string;
  emptyDescription: string;
  children?: React.ReactNode;
}

export function LeadListContainer({ title, emptyTitle, emptyDescription, children }: LeadListContainerProps) {
  return (
    <Card title={title}>
      {children ? (
        children
      ) : (
        <div className="flex flex-col items-center justify-center py-16">
          <ClipboardList size={48} className="text-gray-300 mb-4" />
          <p className="text-gray-900 font-medium text-lg">{emptyTitle}</p>
          <p className="text-gray-400 text-sm mt-1 mb-6">{emptyDescription}</p>
          <button
            onClick={() => {}}
            className="px-4 py-2 text-sm font-medium text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
          >
            Refresh
          </button>
        </div>
      )}
    </Card>
  );
}
