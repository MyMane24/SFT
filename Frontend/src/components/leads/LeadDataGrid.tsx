import { ClipboardList, ChevronLeft, ChevronRight } from "lucide-react";

export interface ColumnDef {
  key: string;
  label: string;
  width?: string;
  render?: (value: any, row: any) => React.ReactNode;
}

interface LeadDataGridProps {
  columns: ColumnDef[];
  rows: any[];
  loading?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
}

export function LeadDataGrid({
  columns,
  rows,
  loading = false,
  emptyTitle = "No leads found",
  emptyDescription = "Leads matching the selected criteria will appear here.",
}: LeadDataGridProps) {
  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200">
              {columns.map((col) => (
                <th
                  key={col.key}
                  className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-4 py-3"
                  style={col.width ? { width: col.width } : undefined}
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-20">
                  <div className="flex items-center justify-center gap-2 text-gray-400">
                    <div className="w-5 h-5 border-2 border-gray-300 border-t-orange-500 rounded-full animate-spin" />
                    <span>Loading leads...</span>
                  </div>
                </td>
              </tr>
            ) : rows.length > 0 ? (
              rows.map((row, i) => (
                <tr key={row.id || i} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                  {columns.map((col) => (
                    <td key={col.key} className="px-4 py-3 text-gray-700">
                      {col.render
                        ? col.render(row[col.key], row)
                        : (row[col.key] ?? "-")}
                    </td>
                  ))}
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={columns.length}>
                  <div className="flex flex-col items-center justify-center py-16">
                    <ClipboardList size={40} className="text-gray-300 mb-3" />
                    <p className="text-gray-900 font-medium">{emptyTitle}</p>
                    <p className="text-gray-400 text-sm mt-1">{emptyDescription}</p>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between border-t border-gray-200 px-4 py-3">
        <span className="text-sm text-gray-500">Page 1 of 1</span>
        <div className="flex items-center gap-2">
          <button
            disabled
            className="flex items-center gap-1 px-3 py-1.5 text-sm text-gray-400 border border-gray-200 rounded-lg cursor-not-allowed"
          >
            <ChevronLeft size={14} />
            Previous
          </button>
          <button
            disabled
            className="flex items-center gap-1 px-3 py-1.5 text-sm text-gray-400 border border-gray-200 rounded-lg cursor-not-allowed"
          >
            Next
            <ChevronRight size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
