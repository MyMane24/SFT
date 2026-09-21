const REQUIREMENT_MAP: Record<string, number> = {
  buy: 2,    // Purchase
  rent: 1,   // Rental
  lease: 3,  // Commercial
};

const QUALITY_MAP: Record<string, string> = {
  hot: "Hot",
  warm: "Warm",
  cold: "Cold",
};

export function mapWizardToLeadRequest(values: Record<string, any>, leadType: number) {
  return {
    name: values.fullName || "",
    mobileNumber: values.contactNumber || "",
    email: values.emailAddress || null,
    city: values.currentResidenceArea || values.preferredLocalities || null,
    budget: values.budgetRange ? Number(String(values.budgetRange).replace(/[^0-9]/g, "")) || null : null,
    apartmentType: values.apartmentType || values.bhkConfiguration || null,
    requirementType: REQUIREMENT_MAP[values.requirementType] ?? 2,
    leadType,
    quality: values.leadCategory ? QUALITY_MAP[values.leadCategory] ?? null : null,
    sourceChannel: values.enquiryChannel || "manual",
    campaignId: null,
    adSource: null,
    utmData: null,
    notes: [
      values.propertyType ? `Property: ${values.propertyType}` : "",
      values.bhkConfiguration ? `BHK: ${values.bhkConfiguration}` : "",
      values.preferredLocalities ? `Areas: ${values.preferredLocalities}` : "",
      values.floorPreference ? `Floor: ${values.floorPreference}` : "",
      values.homeLoanRequired ? `Home Loan: ${values.homeLoanRequired}` : "",
      values.cibilScore ? `CIBIL: ${values.cibilScore}` : "",
      values.visitStatus ? `Visit: ${values.visitStatus}` : "",
      values.postVisitFeedback ? `Feedback: ${values.postVisitFeedback}` : "",
      values.additionalNotes || "",
    ].filter(Boolean).join("\n") || null,
    wizardData: JSON.stringify(values),
    isImported: false,
  };
}
