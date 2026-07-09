import { useEffect, useState } from "react";
import { useAuth } from "../hooks/useAuth";
import { apiService } from "../services/api";
import { DocumentSubmission, Property, DocumentStatusLabels } from "../types";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { Alert } from "../components/ui/Alert";

export default function DocumentVerification() {
  const { token, user } = useAuth();
  const [submissions, setSubmissions] = useState<DocumentSubmission[]>([]);
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showCreate, setShowCreate] = useState(false);

  // Create form
  const [selectedPropertyId, setSelectedPropertyId] = useState<number | null>(
    null,
  );
  const [saleDeed, setSaleDeed] = useState(false);
  const [khata, setKhata] = useState(false);
  const [taxReceipts, setTaxReceipts] = useState(false);
  const [otherDocs, setOtherDocs] = useState(false);
  const [otherNotes, setOtherNotes] = useState("");

  const isDocExec = user?.roleName === "DocExecutive";
  const isOpsHead = user?.roleName === "OpsHead";

  // Only Ops Head can verify documents
  const canVerifyDocuments = isOpsHead;

  useEffect(() => {
    if (!token) return;
    Promise.all([
      apiService.getDocumentSubmissions(token),
      apiService.getProperties(token, { status: "2" }), // VerificationPending
    ])
      .then(([subs, props]) => {
        setSubmissions(subs);
        setProperties(props);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [token]);

  const handleCreate = async () => {
    if (!token || !selectedPropertyId) return;
    setError("");
    setSuccess("");
    try {
      await apiService.createDocumentSubmission(token, {
        propertyId: selectedPropertyId,
        saleDeedCollected: saleDeed,
        khataCertificateCollected: khata,
        taxReceiptsCollected: taxReceipts,
        otherDocumentsCollected: otherDocs,
        otherDocumentNotes: otherNotes || null,
      });
      setSuccess("Document submission created");
      setShowCreate(false);
      setSelectedPropertyId(null);
      setSaleDeed(false);
      setKhata(false);
      setTaxReceipts(false);
      setOtherDocs(false);
      setOtherNotes("");
      const subs = await apiService.getDocumentSubmissions(token);
      setSubmissions(subs);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleCollect = async (id: number) => {
    if (!token) return;
    try {
      await apiService.markDocumentsCollected(token, id);
      setSuccess(`Documents marked as collected`);
      const subs = await apiService.getDocumentSubmissions(token);
      setSubmissions(subs);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleVerify = async (id: number, approved: boolean) => {
    if (!token) return;
    try {
      await apiService.verifyDocuments(token, id, {
        approved,
        verificationNotes: approved
          ? "All documents verified"
          : "Documents rejected - insufficient",
      });
      setSuccess(`Documents ${approved ? "approved" : "rejected"}`);
      const subs = await apiService.getDocumentSubmissions(token);
      setSubmissions(subs);
    } catch (err: any) {
      setError(err.message);
    }
  };

  if (loading) return <div className="p-6 text-gray-500">Loading...</div>;

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">
          Document Verification
        </h1>
        {(isDocExec || isOpsHead) && (
          <Button onClick={() => setShowCreate(!showCreate)}>
            New Document Submission
          </Button>
        )}
      </div>

      {error && (
        <Alert type="error" message={error} onClose={() => setError("")} />
      )}
      {success && (
        <Alert
          type="success"
          message={success}
          onClose={() => setSuccess("")}
        />
      )}

      {showCreate && (
        <Card>
          <h2 className="text-lg font-semibold mb-4">
            Create Document Submission
          </h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Property
              </label>
              <select
                value={selectedPropertyId ?? ""}
                onChange={(e) =>
                  setSelectedPropertyId(parseInt(e.target.value) || null)
                }
                className="border border-gray-300 rounded px-3 py-2 w-full"
              >
                <option value="">Select a property...</option>
                {properties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.propertyCode} — {p.locality}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              {[
                {
                  label: "Sale Deed Collected",
                  value: saleDeed,
                  set: setSaleDeed,
                },
                {
                  label: "Khata Certificate Collected",
                  value: khata,
                  set: setKhata,
                },
                {
                  label: "Tax Receipts Collected",
                  value: taxReceipts,
                  set: setTaxReceipts,
                },
                {
                  label: "Other Documents Collected",
                  value: otherDocs,
                  set: setOtherDocs,
                },
              ].map((item) => (
                <label key={item.label} className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={item.value}
                    onChange={(e) => item.set(e.target.checked)}
                    className="rounded"
                  />
                  <span className="text-sm">{item.label}</span>
                </label>
              ))}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Other Document Notes
              </label>
              <textarea
                value={otherNotes}
                onChange={(e) => setOtherNotes(e.target.value)}
                className="border border-gray-300 rounded px-3 py-2 w-full h-16"
              />
            </div>
            <Button onClick={handleCreate}>Create Submission</Button>
          </div>
        </Card>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left border-b">
              <th className="pb-3 pr-4">Property</th>
              <th className="pb-3 pr-4">Sale Deed</th>
              <th className="pb-3 pr-4">Khata</th>
              <th className="pb-3 pr-4">Tax Receipts</th>
              <th className="pb-3 pr-4">Status</th>
              <th className="pb-3 pr-4">Collected By</th>
              <th className="pb-3 pr-4">Verified By</th>
              <th className="pb-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {submissions.length === 0 && (
              <tr>
                <td colSpan={8} className="py-4 text-gray-500">
                  No document submissions yet.
                </td>
              </tr>
            )}
            {submissions.map((s) => (
              <tr key={s.id} className="border-b">
                <td className="py-3 pr-4">
                  {s.property?.propertyCode ?? `#${s.propertyId}`}
                </td>
                <td className="py-3 pr-4">
                  {s.saleDeedCollected ? "✅" : "❌"}
                </td>
                <td className="py-3 pr-4">
                  {s.khataCertificateCollected ? "✅" : "❌"}
                </td>
                <td className="py-3 pr-4">
                  {s.taxReceiptsCollected ? "✅" : "❌"}
                </td>
                <td className="py-3 pr-4">
                  <span
                    className={`px-2 py-1 text-xs font-medium rounded ${s.status === 3 ? "bg-green-100 text-green-700" : s.status === 4 ? "bg-red-100 text-red-700" : s.status === 2 ? "bg-blue-100 text-blue-700" : "bg-gray-100 text-gray-600"}`}
                  >
                    {DocumentStatusLabels[s.status]}
                  </span>
                </td>
                <td className="py-3 pr-4">{s.collectedBy?.fullName ?? "-"}</td>
                <td className="py-3 pr-4">{s.verifiedBy?.fullName ?? "-"}</td>
                <td className="py-3">
                  <div className="flex gap-1">
                    {isDocExec && s.status === 1 && (
                      <Button
                        onClick={() => handleCollect(s.id)}
                        className="text-xs px-2 py-1"
                      >
                        Collect
                      </Button>
                    )}
                    {canVerifyDocuments && s.status === 2 && (
                      <>
                        <Button
                          onClick={() => handleVerify(s.id, true)}
                          className="text-xs px-2 py-1 bg-green-600 hover:bg-green-700"
                        >
                          Approve
                        </Button>

                        <Button
                          onClick={() => handleVerify(s.id, false)}
                          className="text-xs px-2 py-1 bg-red-600 hover:bg-red-700"
                        >
                          Reject
                        </Button>
                      </>
                    )}
                    {s.status === 3 && isOpsHead && (
                      <span className="text-xs text-green-600 font-medium">
                        Ready to Publish
                      </span>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
