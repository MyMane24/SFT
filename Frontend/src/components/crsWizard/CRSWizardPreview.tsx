import React from "react";
import { CRSWizard } from "./CRSWizard";

const TOTAL_FIELDS = 41;

export function CRSWizardPreview() {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-3xl mx-auto py-6 px-4">
        <div className="mb-6">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest">Developer Preview</p>
          <h1 className="text-xl font-bold text-gray-900 mt-1">CRS Add Lead</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Schema-driven buyer qualification wizard &middot; {TOTAL_FIELDS} SOP parameters
          </p>
        </div>
        <CRSWizard
          onComplete={(values) => console.log("CRS Lead created with values:", values)}
          onSaveDraft={(values) => console.log("CRS Lead draft saved:", values)}
        />
      </div>
    </div>
  );
}
