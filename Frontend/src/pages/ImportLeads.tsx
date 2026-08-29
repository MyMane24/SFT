import { useState, useRef, useCallback } from "react";
import { Link } from "react-router-dom";
import { Upload, FileSpreadsheet, Download, ArrowLeft, CheckCircle, AlertTriangle, XCircle, ChevronRight, Trash2, RotateCcw } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { apiService } from "../services/api";

interface PreviewRow {
  rowIndex: number;
  data: {
    name: string;
    mobileNumber: string;
    email?: string;
    city?: string;
    quality?: string;
    sourceChannel?: string;
    notes?: string;
    propertyCategory?: string;
    bhkConfiguration?: string;
    floorPreference?: string;
    facingPreference?: string;
    requiredTower?: string;
    parkingRequired?: string;
    occupationType?: string;
    expectedMoveInDate?: string;
    remarks?: string;
  };
  status: "valid" | "duplicate" | "error";
  existingLeadId?: number;
  existingLeadName?: string;
  errorMessage?: string;
}

interface PreviewResponse {
  totalRows: number;
  validRows: number;
  duplicateRows: number;
  errorRows: number;
  rows: PreviewRow[];
}

interface ImportResult {
  created: number;
  skipped: number;
  errors: number;
  errorMessages: string[];
}

type DuplicateAction = "import" | "skip" | "update";

export default function ImportLeads() {
  const { token } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<PreviewResponse | null>(null);
  const [decisions, setDecisions] = useState<Map<number, DuplicateAction>>(new Map());
  const [bulkAction, setBulkAction] = useState<DuplicateAction | null>(null);
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  }, []);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const ext = file.name.split(".").pop()?.toLowerCase();
    if (!["csv", "tsv", "txt", "xlsx", "xlsm", "xlsb"].includes(ext || "")) {
      showToast("Supported formats: CSV, TSV, TXT, XLSX, XLSM, XLSB");
      return;
    }
    setSelectedFile(file);
    setError(null);
  };

  const handleUpload = async () => {
    if (!selectedFile || !token) return;
    setLoading(true);
    setError(null);
    try {
      const data: PreviewResponse = await apiService.importLeadsPreview(token, selectedFile);
      setPreview(data);
      const initialDecisions = new Map<number, DuplicateAction>();
      data.rows.forEach((r) => {
        if (r.status === "duplicate") initialDecisions.set(r.rowIndex, "skip");
      });
      setDecisions(initialDecisions);
      setBulkAction(null);
      setStep(data.duplicateRows > 0 ? 3 : 2);
      if (data.duplicateRows === 0 && data.errorRows > 0) {
        showToast(`${data.errorRows} rows have errors and will be skipped`);
      }
    } catch (err: any) {
      setError(err.message || "Failed to parse file");
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = async () => {
    if (!preview || !token) return;
    setImporting(true);
    setError(null);
    try {
      const importDecisions = preview.rows
        .filter((r) => {
          if (r.status === "error") return false;
          if (r.status === "duplicate") {
            const action = decisions.get(r.rowIndex);
            return action && action !== "skip";
          }
          return true;
        })
        .map((r) => {
          let action = "import";
          if (r.status === "duplicate") {
            action = decisions.get(r.rowIndex) || "skip";
          }
          return {
            rowIndex: r.rowIndex,
            action,
            data: r.data,
            existingLeadId: r.existingLeadId,
          };
        });

      const data: ImportResult = await apiService.importLeadsConfirm(token, importDecisions);
      setResult(data);
      setStep(4);
    } catch (err: any) {
      setError(err.message || "Import failed");
    } finally {
      setImporting(false);
    }
  };

  const resetWizard = () => {
    setStep(1);
    setSelectedFile(null);
    setPreview(null);
    setDecisions(new Map());
    setBulkAction(null);
    setResult(null);
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const setDecision = (rowIndex: number, action: DuplicateAction) => {
    setDecisions((prev) => {
      const next = new Map(prev);
      next.set(rowIndex, action);
      return next;
    });
  };

  const setAllDuplicateDecisions = (action: DuplicateAction) => {
    if (!preview) return;
    const next = new Map<number, DuplicateAction>();
    preview.rows.forEach((r) => {
      if (r.status === "duplicate") next.set(r.rowIndex, action);
    });
    setDecisions(next);
    setBulkAction(action);
  };

  const steps = [
    { num: 1, label: "Upload" },
    { num: 2, label: "Preview" },
    { num: 3, label: "Duplicates" },
    { num: 4, label: "Result" },
  ];

  const accentBg = "bg-[#367EC1]";
  const accentBgHover = "hover:bg-[#2d6aa3]";
  const accentText = "text-[#367EC1]";
  const accentBorder = "border-[#367EC1]";

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link to="/leads" className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
              <ArrowLeft size={20} className="text-gray-600" />
            </Link>
            <div>
              <h1 className="text-xl font-bold text-gray-900">Bulk Import Leads</h1>
              <p className="text-sm text-gray-500">Upload a CSV or Excel file to import multiple leads at once</p>
            </div>
          </div>
          <Link
            to="/qualification-queue"
            className={`text-sm font-medium ${accentText} hover:underline`}
          >
            Qualification Queue
          </Link>
        </div>
      </div>

      {/* Progress Steps */}
      <div className="max-w-5xl mx-auto px-6 py-6">
        <div className="flex items-center justify-center gap-2 mb-8">
          {steps.map((s, i) => (
            <div key={s.num} className="flex items-center">
              <div
                className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                  step === s.num
                    ? `${accentBg} text-white`
                    : step > s.num
                    ? "bg-green-100 text-green-700"
                    : "bg-gray-100 text-gray-400"
                }`}
              >
                {step > s.num ? <CheckCircle size={16} /> : <span>{s.num}</span>}
                <span>{s.label}</span>
              </div>
              {i < steps.length - 1 && (
                <ChevronRight size={16} className="text-gray-300 mx-1" />
              )}
            </div>
          ))}
        </div>

        {/* Error Banner */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-3">
            <XCircle size={20} className="text-red-500 shrink-0" />
            <p className="text-sm text-red-700">{error}</p>
            <button onClick={() => setError(null)} className="ml-auto text-red-400 hover:text-red-600">
              <XCircle size={16} />
            </button>
          </div>
        )}

        {/* Step 1: Upload */}
        {step === 1 && (
          <div className="max-w-2xl mx-auto">
            <div
              onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); }}
              onDrop={(e) => {
                e.preventDefault();
                e.stopPropagation();
                const file = e.dataTransfer.files[0];
                if (file) {
                  const ext = file.name.split(".").pop()?.toLowerCase();
                  if (!["csv", "tsv", "txt", "xlsx", "xlsm", "xlsb"].includes(ext || "")) {
                    showToast("Supported formats: CSV, TSV, TXT, XLSX, XLSM, XLSB");
                    return;
                  }
                  setSelectedFile(file);
                  setError(null);
                }
              }}
              className={`border-2 border-dashed rounded-xl p-12 text-center transition-colors cursor-pointer ${
                selectedFile
                  ? `${accentBorder} bg-blue-50/50`
                  : "border-gray-300 hover:border-gray-400 bg-white"
              }`}
              onClick={() => fileInputRef.current?.click()}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.tsv,.txt,.xlsx,.xlsm,.xlsb"
                className="hidden"
                onChange={handleFileSelect}
              />
              {selectedFile ? (
                <>
                  <FileSpreadsheet size={48} className={`mx-auto mb-4 ${accentText}`} />
                  <p className="text-lg font-semibold text-gray-900">{selectedFile.name}</p>
                  <p className="text-sm text-gray-500 mt-1">
                    {(selectedFile.size / 1024).toFixed(1)} KB
                  </p>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedFile(null);
                      if (fileInputRef.current) fileInputRef.current.value = "";
                    }}
                    className="mt-4 text-sm text-red-500 hover:text-red-700"
                  >
                    Remove file
                  </button>
                </>
              ) : (
                <>
                  <Upload size={48} className="mx-auto mb-4 text-gray-400" />
                  <p className="text-lg font-semibold text-gray-700">
                    Drop your file here or click to browse
                  </p>
                  <p className="text-sm text-gray-500 mt-2">
                    Supports CSV, TSV, TXT, Excel (.xlsx, .xlsm) files
                  </p>
                </>
              )}
            </div>

            <div className="flex items-center justify-between mt-6">
              <a
                href={apiService.downloadImportTemplate()}
                className={`inline-flex items-center gap-2 text-sm font-medium ${accentText} hover:underline`}
              >
                <Download size={16} />
                Download Template
              </a>
              <button
                onClick={handleUpload}
                disabled={!selectedFile || loading}
                className={`px-6 py-2.5 rounded-lg text-sm font-semibold text-white transition-colors ${
                  !selectedFile || loading
                    ? "bg-gray-300 cursor-not-allowed"
                    : `${accentBg} ${accentBgHover}`
                }`}
              >
                {loading ? (
                  <span className="flex items-center gap-2">
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Parsing...
                  </span>
                ) : (
                  "Upload & Preview"
                )}
              </button>
            </div>
          </div>
        )}

        {/* Step 2/3: Preview + Duplicate Decisions */}
        {(step === 2 || step === 3) && preview && (
          <div>
            {/* Summary Stats */}
            <div className="grid grid-cols-4 gap-4 mb-6">
              <div className="bg-white rounded-lg border border-gray-200 p-4 text-center">
                <p className="text-2xl font-bold text-gray-900">{preview.totalRows}</p>
                <p className="text-sm text-gray-500">Total Rows</p>
              </div>
              <div className="bg-white rounded-lg border border-gray-200 p-4 text-center">
                <p className="text-2xl font-bold text-green-600">{preview.validRows}</p>
                <p className="text-sm text-gray-500">Valid</p>
              </div>
              <div className="bg-white rounded-lg border border-gray-200 p-4 text-center">
                <p className="text-2xl font-bold text-yellow-600">{preview.duplicateRows}</p>
                <p className="text-sm text-gray-500">Duplicates</p>
              </div>
              <div className="bg-white rounded-lg border border-gray-200 p-4 text-center">
                <p className="text-2xl font-bold text-red-600">{preview.errorRows}</p>
                <p className="text-sm text-gray-500">Errors</p>
              </div>
            </div>

            {/* Duplicate Actions */}
            {preview.duplicateRows > 0 && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <AlertTriangle size={18} className="text-yellow-600" />
                  <span className="text-sm font-medium text-yellow-800">
                    {preview.duplicateRows} duplicate(s) found — choose an action for each
                  </span>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setAllDuplicateDecisions("skip")}
                    className={`px-3 py-1 text-xs font-medium rounded transition-colors ${
                      bulkAction === "skip"
                        ? "bg-[#367EC1] text-white"
                        : "bg-white border border-gray-300 hover:bg-gray-50"
                    }`}
                  >
                    Skip All
                  </button>
                  <button
                    onClick={() => setAllDuplicateDecisions("update")}
                    className={`px-3 py-1 text-xs font-medium rounded transition-colors ${
                      bulkAction === "update"
                        ? "bg-[#367EC1] text-white"
                        : "bg-white border border-gray-300 hover:bg-gray-50"
                    }`}
                  >
                    Update All
                  </button>
                  <button
                    onClick={() => setAllDuplicateDecisions("import")}
                    className={`px-3 py-1 text-xs font-medium rounded transition-colors ${
                      bulkAction === "import"
                        ? "bg-[#367EC1] text-white"
                        : "bg-white border border-gray-300 hover:bg-gray-50"
                    }`}
                  >
                    Keep All as New
                  </button>
                </div>
              </div>
            )}

            {/* Table */}
            <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
              <div className="max-h-[500px] overflow-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 sticky top-0">
                    <tr>
                      <th className="px-4 py-3 text-left font-semibold text-gray-600">#</th>
                      <th className="px-4 py-3 text-left font-semibold text-gray-600">Name</th>
                      <th className="px-4 py-3 text-left font-semibold text-gray-600">Mobile</th>
                      <th className="px-4 py-3 text-left font-semibold text-gray-600">Email</th>
                      <th className="px-4 py-3 text-left font-semibold text-gray-600">City</th>
                      <th className="px-4 py-3 text-left font-semibold text-gray-600">Category</th>
                      <th className="px-4 py-3 text-left font-semibold text-gray-600">BHK</th>
                      <th className="px-4 py-3 text-left font-semibold text-gray-600">Tower</th>
                      <th className="px-4 py-3 text-left font-semibold text-gray-600">Move-In</th>
                      <th className="px-4 py-3 text-left font-semibold text-gray-600">Source</th>
                      <th className="px-4 py-3 text-left font-semibold text-gray-600">Status</th>
                      {preview.duplicateRows > 0 && (
                        <th className="px-4 py-3 text-left font-semibold text-gray-600">Action</th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {preview.rows.map((row) => (
                      <tr
                        key={row.rowIndex}
                        className={`${
                          row.status === "error"
                            ? "bg-red-50"
                            : row.status === "duplicate"
                            ? "bg-yellow-50/50"
                            : ""
                        }`}
                      >
                        <td className="px-4 py-3 text-gray-500">{row.rowIndex}</td>
                        <td className="px-4 py-3 font-medium text-gray-900">{row.data.name || "—"}</td>
                        <td className="px-4 py-3 text-gray-700">{row.data.mobileNumber || "—"}</td>
                        <td className="px-4 py-3 text-gray-500">{row.data.email || "—"}</td>
                        <td className="px-4 py-3 text-gray-500">{row.data.city || "—"}</td>
                        <td className="px-4 py-3 text-gray-500 capitalize">{row.data.propertyCategory || "—"}</td>
                        <td className="px-4 py-3 text-gray-500 uppercase">{row.data.bhkConfiguration || "—"}</td>
                        <td className="px-4 py-3 text-gray-500 uppercase">{row.data.requiredTower || "—"}</td>
                        <td className="px-4 py-3 text-gray-500 capitalize">{row.data.expectedMoveInDate?.replace(/_/g, " ") || "—"}</td>
                        <td className="px-4 py-3 text-gray-500">{row.data.sourceChannel || "—"}</td>
                        <td className="px-4 py-3">
                          {row.status === "valid" && (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-green-700 bg-green-100 px-2 py-0.5 rounded-full">
                              <CheckCircle size={12} /> Valid
                            </span>
                          )}
                          {row.status === "duplicate" && (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-yellow-700 bg-yellow-100 px-2 py-0.5 rounded-full">
                              <AlertTriangle size={12} /> Duplicate
                            </span>
                          )}
                          {row.status === "error" && (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-red-700 bg-red-100 px-2 py-0.5 rounded-full">
                              <XCircle size={12} /> Error
                            </span>
                          )}
                          {row.errorMessage && (
                            <p className="text-xs text-red-500 mt-1">{row.errorMessage}</p>
                          )}
                          {row.existingLeadName ? (
                            <p className="text-xs text-yellow-600 mt-1">Existing: {row.existingLeadName}</p>
                          ) : row.status === "duplicate" ? (
                            <p className="text-xs text-yellow-600 mt-1">Duplicate phone in this file</p>
                          ) : null}
                        </td>
                        {preview.duplicateRows > 0 && (
                          <td className="px-4 py-3">
                            {row.status === "duplicate" ? (
                              <div className="flex gap-1">
                                <button
                                  onClick={() => setDecision(row.rowIndex, "skip")}
                                  className={`px-2 py-1 text-xs font-medium rounded border transition-colors ${
                                    decisions.get(row.rowIndex) === "skip"
                                      ? "bg-red-100 border-red-300 text-red-700"
                                      : "border-gray-200 text-gray-500 hover:bg-gray-50"
                                  }`}
                                >
                                  Skip
                                </button>
                                <button
                                  onClick={() => setDecision(row.rowIndex, "update")}
                                  className={`px-2 py-1 text-xs font-medium rounded border transition-colors ${
                                    decisions.get(row.rowIndex) === "update"
                                      ? "bg-yellow-100 border-yellow-300 text-yellow-700"
                                      : "border-gray-200 text-gray-500 hover:bg-gray-50"
                                  }`}
                                >
                                  Update
                                </button>
                                <button
                                  onClick={() => setDecision(row.rowIndex, "import")}
                                  className={`px-2 py-1 text-xs font-medium rounded border transition-colors ${
                                    decisions.get(row.rowIndex) === "import"
                                      ? "bg-green-100 border-green-300 text-green-700"
                                      : "border-gray-200 text-gray-500 hover:bg-gray-50"
                                  }`}
                                >
                                  New
                                </button>
                              </div>
                            ) : row.status === "error" ? (
                              <span className="text-xs text-gray-400">Skipped</span>
                            ) : null}
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-between mt-6">
              <button
                onClick={resetWizard}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-600 hover:text-gray-800"
              >
                <RotateCcw size={16} />
                Start Over
              </button>
              <button
                onClick={handleConfirm}
                disabled={importing}
                className={`px-6 py-2.5 rounded-lg text-sm font-semibold text-white transition-colors ${
                  importing
                    ? "bg-gray-300 cursor-not-allowed"
                    : `${accentBg} ${accentBgHover}`
                }`}
              >
                {importing ? (
                  <span className="flex items-center gap-2">
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Importing...
                  </span>
                ) : (
                  `Import ${preview.validRows + preview.rows.filter((r) => r.status === "duplicate" && decisions.get(r.rowIndex) !== "skip").length} Leads`
                )}
              </button>
            </div>
          </div>
        )}

        {/* Step 4: Result */}
        {step === 4 && result && (
          <div className="max-w-2xl mx-auto text-center">
            <div className="bg-white rounded-xl border border-gray-200 p-8">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle size={32} className="text-green-600" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Import Complete!</h2>
              <p className="text-gray-500 mb-8">Your leads have been imported as Unqualified</p>

              <div className="grid grid-cols-3 gap-4 mb-8">
                <div className="bg-green-50 rounded-lg p-4">
                  <p className="text-3xl font-bold text-green-600">{result.created}</p>
                  <p className="text-sm text-green-700">Created</p>
                </div>
                <div className="bg-yellow-50 rounded-lg p-4">
                  <p className="text-3xl font-bold text-yellow-600">{result.skipped}</p>
                  <p className="text-sm text-yellow-700">Skipped</p>
                </div>
                <div className="bg-red-50 rounded-lg p-4">
                  <p className="text-3xl font-bold text-red-600">{result.errors}</p>
                  <p className="text-sm text-red-700">Errors</p>
                </div>
              </div>

              {result.errorMessages.length > 0 && (
                <div className="text-left bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
                  <p className="text-sm font-semibold text-red-700 mb-2">Error Details:</p>
                  {result.errorMessages.map((msg, i) => (
                    <p key={i} className="text-xs text-red-600">{msg}</p>
                  ))}
                </div>
              )}

              <div className="flex items-center justify-center gap-4">
                <button
                  onClick={resetWizard}
                  className="px-5 py-2.5 rounded-lg text-sm font-semibold border border-gray-300 text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  Import More
                </button>
                <Link
                  to="/qualification-queue"
                  className={`px-5 py-2.5 rounded-lg text-sm font-semibold text-white ${accentBg} ${accentBgHover} transition-colors`}
                >
                  Go to Qualification Queue
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-6 right-6 bg-gray-900 text-white px-4 py-3 rounded-lg shadow-lg text-sm font-medium z-50">
          {toast}
        </div>
      )}
    </div>
  );
}
