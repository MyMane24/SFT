import React from "react";
import { ReviewSectionData, ReviewField } from "../../config/reviewRegistry";
import { CheckCircle2, AlertTriangle } from "lucide-react";

interface ReviewSectionProps {
  data: ReviewSectionData;
}

export function ReviewSection({ data }: ReviewSectionProps) {
  // Group fields by reviewGroup
  const groups: Record<string, ReviewField[]> = {};
  data.fields.forEach(field => {
    const groupName = field.reviewGroup || "General";
    if (!groups[groupName]) groups[groupName] = [];
    groups[groupName].push(field);
  });

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden mb-6">
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 bg-gray-50">
        <h3 className="text-lg font-semibold text-gray-900">{data.title}</h3>
        {data.isValid ? (
          <div className="flex items-center text-green-600 text-sm font-medium">
            <CheckCircle2 size={16} className="mr-1.5" />
            Completed
          </div>
        ) : (
          <div className="flex items-center text-orange-600 text-sm font-medium">
            <AlertTriangle size={16} className="mr-1.5" />
            {data.missingCount} Missing Required Field{data.missingCount > 1 ? 's' : ''}
          </div>
        )}
      </div>

      <div className="p-6">
        {data.fields.length === 0 ? (
          <p className="text-sm text-gray-500 italic">No details provided for this section yet.</p>
        ) : (
          <div className="space-y-6">
            {Object.entries(groups).map(([groupName, fields]) => (
              <div key={groupName}>
                {groupName !== "General" && (
                  <h4 className="text-sm font-semibold text-gray-700 mb-3 border-b pb-1">{groupName}</h4>
                )}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-y-4 gap-x-6">
                  {fields.map(field => (
                    <div key={field.key} className="flex flex-col">
                      <span className="text-xs font-medium text-gray-500 mb-1">{field.label}</span>
                      <span className={`text-sm ${field.isMissing ? 'text-red-500 font-medium' : 'text-gray-900'} ${field.formattedValue === "-" ? 'italic text-gray-400' : ''}`}>
                        {field.isMissing ? "Missing Required Field" : field.formattedValue}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
