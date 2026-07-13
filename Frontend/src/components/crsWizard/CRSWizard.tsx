import React, { useState, useMemo, useRef, useEffect, useCallback } from "react";
import { CheckCircle, ClipboardCheck } from "lucide-react";
import { WizardLayout } from "../wizard/WizardLayout";
import { SectionCard } from "../form/SectionCard";
import { CRSSectionRenderer } from "./CRSSectionRenderer";
import { CRSFieldRenderer } from "./CRSFieldRenderer";
import { CRSProgressHeader } from "./CRSProgressHeader";
import { CRSReview } from "./CRSReview";
import { CRSSubmitDialog } from "./CRSSubmitDialog";
import { LeadSubmitSuccess } from "./LeadSubmitSuccess";
import { CRS_SECTION_SCHEMAS, CrsFieldConfig, FieldOption } from "../../config/crsQualificationSchema";
import { calculateCompletion, SectionResult, NOT_DISCLOSED } from "../../utils/completionEngine";

const leadCategoryField = CRS_SECTION_SCHEMAS.flatMap((s) => s.fields).find(
  (f) => f.key === "leadCategory"
) as CrsFieldConfig | undefined;

const STEP_GROUPS = [
  { id: "customer", label: "Customer Information", sections: ["personalContact"] },
  { id: "qualification", label: "Requirement & Qualification", sections: ["propertyRequirement", "budgetFinancial", "lifestyleOccupancy", "timelineStatus"] },
  { id: "review", label: "Review & Submit", sections: [] },
];

const SHORT_LABELS = STEP_GROUPS.map((g) => g.label);

const SECTION_TO_STEP: Record<string, number> = {};
for (let i = 0; i < STEP_GROUPS.length; i++) {
  for (const sectionId of STEP_GROUPS[i].sections) {
    SECTION_TO_STEP[sectionId] = i + 1;
  }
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
  onComplete?: (values: Record<string, any>) => void;
  onSaveDraft?: (values: Record<string, any>) => void;
  initialValues?: Record<string, any>;
  fieldOptionsOverrides?: Record<string, FieldOption[]>;
  lockedFields?: string[];
}

export function CRSWizard({ title = "CRS Add Lead", onComplete, onSaveDraft, initialValues = {}, fieldOptionsOverrides, lockedFields }: CRSWizardProps) {
  const [currentStep, setCurrentStep] = useState(1);
  const [values, setValues] = useState<Record<string, any>>(initialValues);
  const [showSubmitDialog, setShowSubmitDialog] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [targetFieldKey, setTargetFieldKey] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved">("idle");
  const [lastSaved, setLastSaved] = useState<string>("");
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastVisible, setToastVisible] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout>>();
  const toastTimer = useRef<ReturnType<typeof setTimeout>>();
  const hasChanges = useRef(false);
  const prevPercentageRef = useRef(0);
  const hasShown80ToastRef = useRef(false);

  const totalSteps = STEP_GROUPS.length;
  const isReviewStep = currentStep === totalSteps;
  const currentStepDef = STEP_GROUPS[currentStep - 1];

  const completion = useMemo(() => {
    const homeLoanVal = values.homeLoanRequired;
    const visitStatusVal = values.visitStatus;
    let adjusted = { ...values };
    if (homeLoanVal && homeLoanVal !== "yes") {
      adjusted.cibilScore = NOT_DISCLOSED;
    }
    if (visitStatusVal !== "completed") {
      adjusted.postVisitFeedback = NOT_DISCLOSED;
    }
    return calculateCompletion(adjusted);
  }, [values]);
  const animatedPercentage = useAnimatedValue(completion.percentage);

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
    toastTimer.current = setTimeout(() => {
      setToastVisible(false);
    }, 3000);
  }

  useEffect(() => {
    if (!hasChanges.current) {
      hasChanges.current = true;
      return;
    }
    setSaveStatus("saving");
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      onSaveDraft?.(values);
      setSaveStatus("saved");
      setLastSaved(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
    }, 2000);
    return () => clearTimeout(saveTimer.current);
  }, [values]);

  useEffect(() => {
    if (!targetFieldKey) return;
    const raf = requestAnimationFrame(() => {
      const el = document.getElementById(`field-${targetFieldKey}`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        el.classList.add("ring-2", "ring-orange-400", "rounded-lg", "transition-all", "duration-1000");
        const input = el.querySelector("input, button, select, textarea");
        if (input) (input as HTMLElement).focus();
        setTimeout(() => {
          el.classList.remove("ring-2", "ring-orange-400", "rounded-lg");
        }, 2000);
      }
      setTargetFieldKey(null);
    });
    return () => cancelAnimationFrame(raf);
  }, [currentStep, targetFieldKey]);

  useEffect(() => {
    return () => {
      clearTimeout(toastTimer.current);
    };
  }, []);

  function handleFieldChange(key: string, value: any) {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  function handleNext() {
    if (isReviewStep) {
      setShowSubmitDialog(true);
    } else {
      setCurrentStep((s) => Math.min(s + 1, totalSteps));
    }
  }

  async function handleConfirmSubmit() {
    setShowSubmitDialog(false);
    try {
      await onComplete?.(values);
      setSubmitted(true);
    } catch {
      // Error handled by parent (AddLead page shows error banner)
    }
  }

  function handleCreateNew() {
    setSubmitted(false);
    setValues(initialValues);
    setCurrentStep(1);
    hasChanges.current = false;
    hasShown80ToastRef.current = false;
    setSaveStatus("idle");
    setLastSaved("");
  }

  function handleCancelSubmit() {
    setShowSubmitDialog(false);
  }

  function handlePrevious() {
    setCurrentStep((s) => Math.max(s - 1, 1));
  }

  function handleSaveDraft() {
    onSaveDraft?.(values);
  }

  function handleEditSection(sectionId: string) {
    const step = SECTION_TO_STEP[sectionId];
    if (step) {
      setCurrentStep(step);
    }
  }

  function handleJumpToField(sectionId: string, fieldKey: string) {
    const step = SECTION_TO_STEP[sectionId];
    if (step) {
      setCurrentStep(step);
      setTargetFieldKey(fieldKey);
    }
  }

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === "Enter" && e.target instanceof HTMLElement && e.target.tagName !== "TEXTAREA") {
      if (isReviewStep) {
        e.preventDefault();
        if (completion.isReady) {
          setShowSubmitDialog(true);
        }
      }
    }
  }, [isReviewStep, completion.isReady]);

  const currentSections = !isReviewStep
    ? currentStepDef.sections.map((id) => CRS_SECTION_SCHEMAS.find((s) => s.id === id)).filter(Boolean)
    : [];

  const stepSubtitle = isReviewStep
    ? `Step ${currentStep} of ${totalSteps} \u2014 Review`
    : `Step ${currentStep} of ${totalSteps} \u2014 ${currentStepDef.label}`;

  const disableNext = isReviewStep ? !completion.isReady : false;

  const missingMandatoryCount = completion.sections.reduce(
    (s, sec) => s + sec.fields.filter((f) => f.key !== "leadCategory" && f.required && f.status === "missing").length, 0
  );

  let nextDisabledReason: string | undefined;
  if (isReviewStep && !completion.isReady) {
    if (missingMandatoryCount > 0) {
      const plural = missingMandatoryCount > 1 ? "s" : "";
      nextDisabledReason = `Complete ${missingMandatoryCount} mandatory field${plural} first`;
    } else if (completion.percentage < 80) {
      nextDisabledReason = "Minimum 80% completion is required";
    }
  }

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

  const totalSopFields = useMemo(() =>
    CRS_SECTION_SCHEMAS.reduce((sum, s) => sum + s.fields.length, 0),
  []);

  const animatedCompletion = useMemo(() => ({
    ...completion,
    percentage: animatedPercentage,
  }), [completion, animatedPercentage]);

  if (submitted) {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-8">
          <LeadSubmitSuccess values={values} onCreateNew={handleCreateNew} />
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
        disableNext={disableNext}
        nextLabel={isReviewStep ? "Submit Lead" : "Continue"}
        nextDisabledReason={nextDisabledReason}
      >
        <>
          {!isReviewStep ? (
            <>
              <CRSProgressHeader
                completion={animatedCompletion}
                title={title}
                sectionCompletion={stepSectionCompletion}
                saveStatus={saveStatus}
                lastSaved={lastSaved}
                totalSopFields={totalSopFields}
              />
              {currentSections.map((section) => section && (
                <CRSSectionRenderer
                  key={section.id}
                  section={section}
                  values={values}
                  onChange={handleFieldChange}
                  fieldOptionsOverrides={fieldOptionsOverrides}
                  lockedFields={lockedFields}
                />
              ))}
            </>
          ) : (
            <>
              <CRSReview
                values={values}
                completion={completion}
                onEditSection={handleEditSection}
                onJumpToField={handleJumpToField}
              />
              {leadCategoryField && (
                <SectionCard
                  title="Lead Classification"
                  description="Set the lead priority before submitting"
                  icon={<ClipboardCheck size={20} />}
                >
                  <CRSFieldRenderer
                    field={leadCategoryField}
                    value={values.leadCategory}
                    onChange={(val) => handleFieldChange("leadCategory", val)}
                  />
                </SectionCard>
              )}
            </>
          )}
        </>
      </WizardLayout>

      {showSubmitDialog && (
        <CRSSubmitDialog
          completion={completion}
          onConfirm={handleConfirmSubmit}
          onCancel={handleCancelSubmit}
          onEditField={handleEditSection}
        />
      )}

      {toastVisible && toastMessage && (
        <div
          className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-5 py-3.5 rounded-xl shadow-lg border bg-emerald-50 border-emerald-200 text-emerald-800 text-[15px] font-medium animate-slideUp"
          role="status"
          aria-live="polite"
        >
          <CheckCircle size={18} className="text-emerald-500" aria-hidden="true" />
          {toastMessage}
        </div>
      )}

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(4px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .animate-fadeIn { animation: fadeIn 0.25s ease-out; }
      `}</style>
    </div>
  );
}
