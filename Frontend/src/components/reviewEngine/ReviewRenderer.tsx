import React from "react";
import { ReviewSectionData } from "../../config/reviewRegistry";
import { ReviewSection } from "./ReviewSection";
import { ShieldCheck, AlertCircle, CheckCircle2, Clock, XCircle } from "lucide-react";

interface ReviewRendererProps {
  sections: ReviewSectionData[];
  status: {
    isFullyValid: boolean;
    completionPercentage: number;
    totalMissingRequired: number;
  };
}

export function ReviewRenderer({ sections, status }: ReviewRendererProps) {
  const getFieldValue = (key: string) => {
    for (const s of sections) {
      const f = s.fields.find(f => f.key === key);
      if (f) return f.value;
    }
    return null;
  };

  const readyForCoreTeam = getFieldValue('ownerReadyForCoreTeamVisit') === true;
  const followUpRequired = getFieldValue('followUpRequired') === true;
  const ownerQualified = getFieldValue('ownershipDocumentsAvailable') === true;

  let leadStatus = 'Not Ready';
  let StatusIcon = XCircle;
  let statusColor = 'text-red-600 bg-red-50';

  if (readyForCoreTeam && ownerQualified) {
    leadStatus = 'Ready';
    StatusIcon = CheckCircle2;
    statusColor = 'text-green-600 bg-green-50';
  } else if (followUpRequired) {
    leadStatus = 'Follow-up';
    StatusIcon = Clock;
    statusColor = 'text-orange-600 bg-orange-50';
  }

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 flex flex-col justify-center items-center text-center">
          <div className="w-12 h-12 rounded-full flex items-center justify-center mb-3 bg-blue-50 text-blue-600">
            <span className="text-xl font-bold">{status.completionPercentage}%</span>
          </div>
          <h4 className="text-sm font-semibold text-gray-900">Completion</h4>
          <p className="text-xs text-gray-500 mt-1">Total Profile Filled</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 flex flex-col justify-center items-center text-center">
          <div className={`w-12 h-12 rounded-full flex items-center justify-center mb-3 ${status.totalMissingRequired > 0 ? 'bg-orange-50 text-orange-600' : 'bg-green-50 text-green-600'}`}>
            {status.totalMissingRequired > 0 ? <AlertCircle size={24} /> : <ShieldCheck size={24} />}
          </div>
          <h4 className="text-sm font-semibold text-gray-900">Required Fields</h4>
          <p className="text-xs text-gray-500 mt-1">
            {status.totalMissingRequired > 0 ? `${status.totalMissingRequired} Missing` : 'All Completed'}
          </p>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 flex flex-col justify-center items-center text-center">
          <div className={`w-12 h-12 rounded-full flex items-center justify-center mb-3 ${statusColor}`}>
            <StatusIcon size={24} />
          </div>
          <h4 className="text-sm font-semibold text-gray-900">Lead Status</h4>
          <p className="text-xs text-gray-500 mt-1">{leadStatus}</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 flex flex-col justify-center items-center text-center">
          <div className="w-full text-left">
            <h4 className="text-sm font-semibold text-gray-900 mb-2">Checklist</h4>
            <div className="space-y-2 text-xs text-gray-600">
              <div className="flex items-center gap-2">
                {readyForCoreTeam ? <CheckCircle2 size={14} className="text-green-500"/> : <XCircle size={14} className="text-gray-300"/>}
                <span>Ready For CORE TEAM</span>
              </div>
              <div className="flex items-center gap-2">
                {ownerQualified ? <CheckCircle2 size={14} className="text-green-500"/> : <XCircle size={14} className="text-gray-300"/>}
                <span>Owner Qualified</span>
              </div>
              <div className="flex items-center gap-2">
                {followUpRequired ? <CheckCircle2 size={14} className="text-orange-500"/> : <XCircle size={14} className="text-gray-300"/>}
                <span>Follow-up Required</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Sections list */}
      <div className="space-y-6">
        {sections.map(section => (
          <ReviewSection key={section.id} data={section} />
        ))}
      </div>
    </div>
  );
}
