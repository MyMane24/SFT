import React, { useState, useMemo, useRef, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { CheckCircle, ChevronRight, Pencil, AlertCircle, CalendarCheck } from "lucide-react";
import { WizardLayout } from "../wizard/WizardLayout";
import { CRSSectionRenderer } from "./CRSSectionRenderer";
import { CRSFieldRenderer } from "./CRSFieldRenderer";
import { CRSProgressHeader } from "./CRSProgressHeader";
import { CRSSubmitDialog } from "./CRSSubmitDialog";
import { LeadSubmitSuccess } from "./LeadSubmitSuccess";
import { PreScheduleModal, PendingVisitDetails } from "./PreScheduleModal";
import { InventorySidebar } from "./InventorySidebar";
import { CRS_SECTION_SCHEMAS, CrsFieldConfig, FieldOption, getParkingOptions } from "../../config/crsQualificationSchema";
import { calculateCompletion, SectionResult, NOT_DISCLOSED } from "../../utils/completionEngine";
import { filterInventory } from "../../utils/inventoryFilter";
import { useAuth } from "../../hooks/useAuth";
import { apiService } from "../../services/api";

const STEP_GROUPS = [
  { id: "customer", label: "Customer Info", sections: ["personalContact"] },
  { id: "property", label: "Property & Profile", sections: ["propertyRequirement", "lifestyleOccupancy", "timelineStatus"] },
];

const SHORT_LABELS = STEP_GROUPS.map((g) => g.label);

const SECTION_TO_STEP: Record<string, number> = {};
for (let i = 0; i < STEP_GROUPS.length; i++) {
  for (const sectionId of STEP_GROUPS[i].sections) {
    SECTION_TO_STEP[sectionId] = i + 1;
  }
}

function splitFullName(fullName: string): { firstName: string; lastName: string } {
  const trimmed = (fullName || "").trim();
  if (!trimmed) return { firstName: "", lastName: "" };
  const parts = trimmed.split(/\s+/);
  return { firstName: parts[0], lastName: parts.slice(1).join(" ") };
}

function composeFullName(firstName: string, lastName: string): string {
  return [firstName, lastName].map((p) => p?.trim()).filter(Boolean).join(" ");
}

function useAnimatedValue(target: number, duration = 350): number {
  const [current, setCurrent] = useState(target);
  const rafRef = useRef<number>();
  const startTimeRef = useRef(0);
  const fromRef = useRef(target);

  useEffect(() => {
    if (target === current) return;
    startTimeRef.current = performance.now();
    fromRef.current = current;
    function tick(now: number) {
      const elapsed = now - startTimeRef.current;
      const t = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      setCurrent(fromRef.current + (target - fromRef.current) * eased);
      if (t < 1) { rafRef.current = requestAnimationFrame(tick); }
    }
    rafRef.current = requestAnimationFrame(tick);
    return () => { if (rafRef.current !== undefined) cancelAnimationFrame(rafRef.current); };
  }, [target, duration]);

  return Math.round(current);
}

interface CRSWizardProps {
  title?: string;
  onComplete?: (values: Record<string, any>) => Promise<number | null | undefined>;
  onSaveDraft?: (values: Record<string, any>, currentStep: number) => void;
  initialValues?: Record<string, any>;
  initialStep?: number;
  fieldOptionsOverrides?: Record<string, FieldOption[]>;
  lockedFields?: string[];
  createdLeadId?: number | null;
  createdLeadNumber?: string | null;
}

export function CRSWizard({ title = "CRS Add Lead", onComplete, onSaveDraft, initialValues = {}, initialStep, fieldOptionsOverrides, lockedFields, createdLeadId, createdLeadNumber }: CRSWizardProps) {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(initialStep && initialStep >= 1 && initialStep <= 3 ? initialStep : 1);
  const [values, setValues] = useState<Record<string, any>>(() => {
    const split = splitFullName(initialValues.fullName ?? "");
    return {
      dateOfEnquiry: new Date().toISOString().slice(0, 10),
      ...initialValues,
      ...(split.firstName ? { firstName: split.firstName } : {}),
      ...(split.lastName ? { lastName: split.lastName } : {}),
    };
  });

  useEffect(() => {
    if (initialStep && initialStep >= 1 && initialStep <= totalSteps) {
      setCurrentStep(initialStep);
    }
  }, [initialStep]);

  const prevInitialValuesRef = useRef(initialValues);
  useEffect(() => {
    if (prevInitialValuesRef.current !== initialValues) {
      prevInitialValuesRef.current = initialValues;
      setValues((prev) => {
        if (Object.keys(initialValues).length > 0 && Object.keys(prev).length <= 1) {
          const split = splitFullName(initialValues.fullName ?? "");
          return {
            dateOfEnquiry: new Date().toISOString().slice(0, 10),
            ...initialValues,
            ...(split.firstName ? { firstName: split.firstName } : {}),
            ...(split.lastName ? { lastName: split.lastName } : {}),
          };
        }
        return prev;
      });
    }
  }, [initialValues]);
  const [showSubmitDialog, setShowSubmitDialog] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const [targetFieldKey, setTargetFieldKey] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved">("idle");
  const [lastSaved, setLastSaved] = useState<string>("");
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastVisible, setToastVisible] = useState(false);
  const [showReview, setShowReview] = useState(false);
  const [showPreScheduleModal, setShowPreScheduleModal] = useState(false);
  const [pendingVisitDetails, setPendingVisitDetails] = useState<PendingVisitDetails | null>(null);
  const [foundLeadId, setFoundLeadId] = useState<number | null>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout>>();
  const toastTimer = useRef<ReturnType<typeof setTimeout>>();
  const hasChanges = useRef(false);
  const prevPercentageRef = useRef(0);
  const hasShown80ToastRef = useRef(false);
  const latestValuesRef = useRef(values);
  const latestStepRef = useRef(currentStep);

  useEffect(() => { latestValuesRef.current = values; }, [values]);
  useEffect(() => { latestStepRef.current = currentStep; }, [currentStep]);

  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasChanges.current && onSaveDraft) {
        onSaveDraft(latestValuesRef.current, latestStepRef.current);
        e.preventDefault();
      }
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [onSaveDraft]);

  useEffect(() => {
    return () => {
      if (hasChanges.current && onSaveDraft) {
        onSaveDraft(latestValuesRef.current, latestStepRef.current);
      }
    };
  }, [onSaveDraft]);

  const totalSteps = STEP_GROUPS.length;
  const isLastStep = currentStep === totalSteps;
  const currentStepDef = STEP_GROUPS[currentStep - 1];

  const completion = useMemo(() => {
    let adjusted = { ...values };
    return calculateCompletion(adjusted);
  }, [values]);
  const animatedPercentage = useAnimatedValue(completion.percentage);

  const availableInventoryOptions = useMemo(() => filterInventory(values).disabledOptions, [values]);

  useEffect(() => {
    const prev = prevPercentageRef.current;
    const current = completion.percentage;
    prevPercentageRef.current = current;

    if (prev < 80 && current >= 80 && !hasShown80ToastRef.current) {
      hasShown80ToastRef.current = true;
      showToast("Minimum completion achieved");
    }
  }, [completion.percentage]);

  function showToast(msg: string) {
    setToastMessage(msg);
    setToastVisible(true);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastVisible(false), 3000);
  }

  useEffect(() => {
    if (!hasChanges.current) { hasChanges.current = true; return; }
    setSaveStatus("saving");
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      if (!hasChanges.current) return;
      onSaveDraft?.(values, currentStep);
      setSaveStatus("saved");
      setLastSaved(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
    }, 2000);
    return () => clearTimeout(saveTimer.current);
  }, [values, currentStep]);

  useEffect(() => {
    if (!targetFieldKey) return;
    const raf = requestAnimationFrame(() => {
      const el = document.getElementById(`field-${targetFieldKey}`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        el.classList.add("ring-2", "ring-orange-400", "rounded-lg", "transition-all", "duration-1000");
        const input = el.querySelector("input, button, select, textarea");
        if (input) (input as HTMLElement).focus();
        setTimeout(() => el.classList.remove("ring-2", "ring-orange-400", "rounded-lg"), 2000);
      }
      setTargetFieldKey(null);
    });
    return () => cancelAnimationFrame(raf);
  }, [currentStep, targetFieldKey]);

  useEffect(() => () => clearTimeout(toastTimer.current), []);

  function handleFieldChange(key: string, value: any) {
    setValues((prev) => {
      let next = { ...prev, [key]: value };
      if (key === "firstName" || key === "lastName") {
        next.fullName = composeFullName(next.firstName, next.lastName);
      }
      return next;
    });
  }

  function handleLookupResult(result: { type: "found" | "new" | null; lead?: any }) {
    if (result.type === "found" && result.lead) {
      setFoundLeadId(result.lead.id);
      const split = splitFullName(result.lead.name || latestValuesRef.current.fullName);
      setValues((prev) => ({
        ...prev,
        fullName: result.lead.name || prev.fullName,
        ...(split.firstName ? { firstName: split.firstName } : {}),
        ...(split.lastName ? { lastName: split.lastName } : {}),
        whatsappNumber: result.lead.whatsappNumber || result.lead.mobileNumber || prev.whatsappNumber,
        emailAddress: result.lead.email || prev.emailAddress,
      }));
    } else if (result.type !== "found") {
      setFoundLeadId(null);
    }
  }

  function handleScheduleClick() {
    setShowPreScheduleModal(true);
  }

  function handleVisitDetailsConfirm(details: PendingVisitDetails) {
    setPendingVisitDetails(details);
    showToast(`Visit will be scheduled with ${details.fieldAssociateName}`);
  }

  function handleNext() {
    if (isLastStep) {
      setShowReview(true);
    } else {
      setCurrentStep((s) => Math.min(s + 1, totalSteps));
    }
  }

  async function handleConfirmSubmit() {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    try {
      clearTimeout(saveTimer.current);
      const leadId = await onComplete?.(values);
      if (leadId && token) {
        if (values.followUpDate) {
          await apiService.setLeadFollowUp(token, leadId, values.followUpDate);
        }
        if (pendingVisitDetails) {
          await apiService.assignSiteVisit(token, {
            leadId,
            fieldAssociateId: pendingVisitDetails.fieldAssociateId,
            scheduledAt: pendingVisitDetails.scheduledAt,
            meetingPoint: pendingVisitDetails.meetingPoint,
            remarks: `[${pendingVisitDetails.apartmentType}] ${pendingVisitDetails.remarks}`.trim() || null,
            durationMinutes: pendingVisitDetails.durationMinutes,
          });
        }
        hasChanges.current = false;
        setSubmitted(true);
      } else if (foundLeadId) {
        navigate(`/lead/${foundLeadId}`);
      }
    } catch { /* Error handled by parent */ }
    finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  function handleCreateNew() {
    setSubmitted(false);
    setShowReview(false);
    setShowSubmitDialog(false);
    setValues({ dateOfEnquiry: new Date().toISOString().slice(0, 10) });
    setCurrentStep(1);
    hasChanges.current = false;
    hasShown80ToastRef.current = false;
    setSaveStatus("idle");
    setLastSaved("");
    setPendingVisitDetails(null);
  }

  function handlePrevious() {
    setShowReview(false);
    setCurrentStep((s) => Math.max(s - 1, 1));
  }

  function handleSaveDraft() {
    onSaveDraft?.(values, currentStep);
  }

  function handleEditSection(sectionId: string) {
    const step = SECTION_TO_STEP[sectionId];
    if (step) { setShowReview(false); setCurrentStep(step); }
  }

  function handleJumpToField(sectionId: string, fieldKey: string) {
    const step = SECTION_TO_STEP[sectionId];
    if (step) { setShowReview(false); setCurrentStep(step); setTargetFieldKey(fieldKey); }
  }

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === "Enter" && e.target instanceof HTMLElement && e.target.tagName !== "TEXTAREA") {
      if (showReview) { e.preventDefault(); if (completion.isReady) handleConfirmSubmit(); }
      else if (isLastStep) { e.preventDefault(); setShowReview(true); }
    }
  }, [showReview, isLastStep, completion.isReady]);

  const currentSections = currentStepDef.sections
    .map((id) => CRS_SECTION_SCHEMAS.find((s) => s.id === id))
    .filter(Boolean);

  const stepSubtitle = `Step ${currentStep} of ${totalSteps}`;

  const missingMandatoryCount = completion.sections.reduce(
    (s, sec) => s + sec.fields.filter((f) => f.required && f.status === "missing").length, 0
  );

  const stepSectionCompletion = useMemo(() => {
    if (!currentSections.length) return undefined;
    const secs = currentSections.map((s) => completion.sections.find((cs) => cs.id === s!.id)).filter(Boolean);
    return {
      id: `step-${currentStep}`,
      label: currentStepDef.label,
      fields: [],
      completed: secs.reduce((sum, s) => sum + s!.completed, 0),
      missing: secs.reduce((sum, s) => sum + s!.missing, 0),
      notDisclosed: secs.reduce((sum, s) => sum + s!.notDisclosed, 0),
      total: secs.reduce((sum, s) => sum + s!.total, 0),
    } as SectionResult;
  }, [currentSections, completion.sections, currentStep, currentStepDef.label]);

  const totalSopFields = useMemo(() => CRS_SECTION_SCHEMAS.reduce((sum, s) => sum + s.fields.length, 0), []);

  const animatedCompletion = useMemo(() => ({ ...completion, percentage: animatedPercentage }), [completion, animatedPercentage]);

  if (submitted) {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-8">
          <LeadSubmitSuccess values={values} onCreateNew={handleCreateNew} leadId={createdLeadId} leadNumber={createdLeadNumber} />
        </div>
      </div>
    );
  }

  return (
    <div onKeyDown={handleKeyDown} className="relative">
      <WizardLayout
        title={title}
        subtitle={stepSubtitle}
        currentStep={currentStep}
        totalSteps={totalSteps}
        stepLabels={SHORT_LABELS}
        onNext={handleNext}
        onPrevious={handlePrevious}
        onSaveDraft={onSaveDraft ? handleSaveDraft : undefined}
        disablePrevious={currentStep === 1}
        disableNext={false}
        nextLabel={isLastStep ? "Review & Submit" : "Continue"}
        hideFooter={showReview}
      >
        <>
          {!showReview ? (
            <div className={currentStep === 2 ? "flex gap-5" : ""}>
              <div className={currentStep === 2 ? "flex-1 min-w-0" : ""}>
                <CRSProgressHeader
                  completion={animatedCompletion}
                  title={title}
                  sectionCompletion={stepSectionCompletion}
                  saveStatus={saveStatus}
                  lastSaved={lastSaved}
                  totalSopFields={totalSopFields}
                />
                {pendingVisitDetails && (
                  <div className="flex items-center gap-3 px-4 py-2.5 rounded-lg bg-blue-50 border border-blue-200 text-sm text-blue-700">
                    <CalendarCheck size={16} className="text-blue-500 shrink-0" />
                    <span className="font-medium">Site visit will be scheduled:</span>
                    <span>{pendingVisitDetails.fieldAssociateName}</span>
                    <span className="text-blue-400">·</span>
                    <span>{new Date(pendingVisitDetails.scheduledAt).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })} at {new Date(pendingVisitDetails.scheduledAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}</span>
                    <button onClick={() => { setPendingVisitDetails(null); handleFieldChange("visitStatus", "pending"); }} className="ml-auto text-xs text-blue-500 hover:text-blue-700 underline">Remove</button>
                  </div>
                )}
                {currentSections.map((section) => section && (
                  <CRSSectionRenderer
                    key={section.id}
                    section={section}
                    values={values}
                    onChange={handleFieldChange}
                    fieldOptionsOverrides={fieldOptionsOverrides}
                    lockedFields={lockedFields}
                    onScheduleClick={handleScheduleClick}
                    onReminderDateChange={(date) => handleFieldChange("followUpDate", date)}
                    availableInventoryOptions={availableInventoryOptions}
                    onLookupResult={handleLookupResult}
                  />
                ))}
              </div>
              {currentStep === 2 && (
                <div className="w-[280px] shrink-0 hidden lg:block">
                  <InventorySidebar values={values} />
                </div>
              )}
            </div>
          ) : (
            <CompactReview
              values={values}
              completion={completion}
              onEditSection={handleEditSection}
              onJumpToField={handleJumpToField}
              onConfirm={handleConfirmSubmit}
              onBack={() => setShowReview(false)}
              onFieldChange={handleFieldChange}
              isReady={completion.isReady}
              missingCount={missingMandatoryCount}
              submitting={submitting}
            />
          )}
        </>
      </WizardLayout>

      {showSubmitDialog && (
        <CRSSubmitDialog
          completion={completion}
          onConfirm={handleConfirmSubmit}
          onCancel={() => setShowSubmitDialog(false)}
          onEditField={handleEditSection}
        />
      )}

      <PreScheduleModal
        open={showPreScheduleModal}
        onClose={() => setShowPreScheduleModal(false)}
        onConfirm={handleVisitDetailsConfirm}
        leadName={values.fullName || "New Lead"}
      />

      {toastVisible && toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-5 py-3.5 rounded-xl shadow-lg border bg-emerald-50 border-emerald-200 text-emerald-800 text-[15px] font-medium animate-slideUp" role="status" aria-live="polite">
          <CheckCircle size={18} className="text-emerald-500" aria-hidden="true" />
          {toastMessage}
        </div>
      )}
    </div>
  );
}

// ─── Compact Inline Review ────────────────────────────────────────
function CompactReview({ values, completion, onEditSection, onJumpToField, onConfirm, onBack, onFieldChange, isReady, missingCount, submitting }: {
  values: Record<string, any>;
  completion: ReturnType<typeof calculateCompletion>;
  onEditSection: (id: string) => void;
  onJumpToField: (sectionId: string, fieldKey: string) => void;
  onConfirm: () => void;
  onBack: () => void;
  onFieldChange: (key: string, value: any) => void;
  isReady: boolean;
  missingCount: number;
  submitting?: boolean;
}) {
  const sections = CRS_SECTION_SCHEMAS.filter((s) => s.id !== "budgetFinancial");
  const LABEL_MAP: Record<string, string> = {
    fullName: "Name", firstName: "First Name", lastName: "Last Name", contactNumber: "Phone", whatsappNumber: "WhatsApp", emailAddress: "Email",
    currentResidenceArea: "Residence Area", enquiryChannel: "Channel", dateOfEnquiry: "Enquiry Date",
    leadCategory: "Category", propertyCategory: "Property", bhkConfiguration: "Configuration",
    floorPreference: "Floor", facingPreference: "Facing", parkingRequired: "Parking",
    occupationType: "Occupation", expectedMoveInDate: "Move-In", visitStatus: "Visit Status",
    dealStatus: "Deal", remarks: "Remarks",
  };

  const missingFields = CRS_SECTION_SCHEMAS
    .filter((s) => s.id !== "budgetFinancial")
    .flatMap((s) => s.fields)
    .filter((f) => f.required && (values[f.key] === null || values[f.key] === undefined || values[f.key] === ""));

  return (
    <div className="space-y-3">
      <div className="bg-white rounded-xl border border-gray-200/80 shadow-sm overflow-hidden">
        <div className="px-4 py-2.5 border-b border-gray-100 bg-gray-50/60 flex items-center justify-between">
          <h3 className="text-[13px] font-semibold text-gray-800">Review Lead</h3>
          <button onClick={onBack} className="text-[12px] text-orange-500 font-medium hover:text-orange-600 flex items-center gap-0.5 transition-colors">
            <Pencil size={11} strokeWidth={2.5} /> Edit
          </button>
        </div>
        <div className="divide-y divide-gray-50">
          {sections.map((section) => {
            const filledFields = section.fields.filter((f) => {
              const v = values[f.key];
              return v !== null && v !== undefined && v !== "" && v !== NOT_DISCLOSED;
            });
            if (filledFields.length === 0) return null;
            return (
              <div key={section.id} className="px-4 py-2.5">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">{section.label}</span>
                  <button onClick={() => onEditSection(section.id)} className="text-[11px] text-orange-500 font-medium hover:text-orange-600 flex items-center gap-0.5 transition-colors">
                    Edit <ChevronRight size={10} strokeWidth={2.5} />
                  </button>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-x-5 gap-y-1">
                  {filledFields.map((f) => {
                    const v = values[f.key];
                    let display = typeof v === "object" && v !== null && "area" in v && "unit" in v ? `${v.area} ${v.unit}` : String(v);
                    if (f.key === "leadCategory") display = v === "hot" ? "HOT" : v === "warm" ? "WARM" : "COLD";
                    else if (f.options) { const opt = f.options.find((o) => o.value === v); if (opt) display = opt.label; }
                    return (
                      <div key={f.key} className="flex items-baseline gap-1 py-0.5 cursor-pointer hover:bg-gray-50 rounded px-1 -mx-1 transition-colors" onClick={() => onJumpToField(section.id, f.key)}>
                        <span className="text-[11px] text-gray-400 shrink-0">{LABEL_MAP[f.key] || f.label}:</span>
                        <span className="text-[13px] font-medium text-gray-800 truncate">{display}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-white rounded-xl border border-gray-200/80 shadow-sm px-4 py-3.5">
        <div className="text-[13px]">
          {isReady ? (
            <span className="text-emerald-600 font-medium flex items-center gap-1.5"><CheckCircle size={15} strokeWidth={2.5} /> Ready to submit</span>
          ) : (
            <div className="space-y-1">
              {missingFields.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {missingFields.map((f) => {
                    const section = CRS_SECTION_SCHEMAS.find((s) => s.fields.some((sf) => sf.key === f.key));
                    return (
                      <button key={f.key} onClick={() => section && onJumpToField(section.id, f.key)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium bg-amber-50 text-amber-600 border border-amber-200/60 hover:bg-amber-100 transition-colors cursor-pointer">
                        <AlertCircle size={10} strokeWidth={2.5} />
                        {f.label}
                      </button>
                    );
                  })}
                </div>
              )}
              {missingFields.length === 0 && completion.percentage < 80 && (
                <span className="text-amber-600 font-medium flex items-center gap-1.5"><AlertCircle size={14} strokeWidth={2.5} /> Minimum 80% required</span>
              )}
            </div>
          )}
        </div>
        <div className="flex gap-2">
          <button onClick={onBack} className="px-4 py-2 text-[13px] font-medium text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">Back</button>
          <button onClick={onConfirm} disabled={!isReady || submitting} className="px-5 py-2 text-[13px] font-semibold text-white bg-emerald-500 rounded-lg hover:bg-emerald-600 disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed transition-all shadow-sm shadow-emerald-500/20 disabled:shadow-none">
            {submitting ? "Submitting..." : "Submit Lead"}
          </button>
        </div>
      </div>
    </div>
  );
}
