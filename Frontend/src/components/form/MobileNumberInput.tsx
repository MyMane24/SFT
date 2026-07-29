import React, { useState, useRef, useEffect } from "react";
import { Phone, Search, CheckCircle, Loader2, AlertCircle, ExternalLink } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { apiService } from "../../services/api";
import { useNavigate } from "react-router-dom";

interface MobileNumberInputProps {
  value: string;
  onChange: (value: string) => void;
  label?: string;
  placeholder?: string;
  error?: string;
  onLookupResult?: (result: { type: "found" | "new" | null; lead?: any }) => void;
}

export function MobileNumberInput({
  value,
  onChange,
  label = "Mobile Number",
  placeholder = "98765 43210",
  error,
  onLookupResult,
}: MobileNumberInputProps) {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [status, setStatus] = useState<"idle" | "searching" | "found" | "new" | "invalid">("idle");
  const [foundLead, setFoundLead] = useState<any>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  function formatDisplay(raw: string) {
    const digits = raw.replace(/\D/g, "").slice(0, 10);
    if (digits.length <= 5) return digits;
    return `${digits.slice(0, 5)} ${digits.slice(5)}`;
  }

  async function checkCustomer(phone: string) {
    if (!token) { setStatus("new"); onLookupResult?.({ type: "new" }); return; }
    try {
      const leads = await apiService.getLeads(token, { search: phone });
      const match = Array.isArray(leads) ? leads.find(l => l.mobileNumber === phone) : null;
      setFoundLead(match || null);
      setStatus(match ? "found" : "new");
      onLookupResult?.(match ? { type: "found", lead: match } : { type: "new" });
    } catch {
      setStatus("new");
      onLookupResult?.({ type: "new" });
    }
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const raw = e.target.value.replace(/\D/g, "").slice(0, 10);
    onChange(raw);

    if (timerRef.current) clearTimeout(timerRef.current);

    if (raw.length === 10) {
      setStatus("searching");
      timerRef.current = setTimeout(() => checkCustomer(raw), 600);
    } else {
      setStatus(raw.length > 0 && raw.length < 10 ? "invalid" : "idle");
      onLookupResult?.({ type: null });
    }
  }

  useEffect(() => {
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, []);

  const statusIndicator = () => {
    switch (status) {
      case "searching":
        return (
          <span className="flex items-center gap-1.5 text-xs text-gray-400 mt-1.5">
            <Loader2 size={12} className="animate-spin" />
            Searching existing customer...
          </span>
        );
      case "found":
        return (
          <span className="flex items-center gap-1.5 text-xs text-emerald-600 mt-1.5">
            <CheckCircle size={12} />
            Existing customer found
            {foundLead?.id && (
              <button
                type="button"
                onClick={() => navigate(`/lead/${foundLead.id}`)}
                className="inline-flex items-center gap-0.5 text-blue-600 hover:text-blue-800 hover:underline ml-1"
                title="View lead details"
              >
                <ExternalLink size={12} />
              </button>
            )}
          </span>
        );
      case "new":
        return (
          <span className="flex items-center gap-1.5 text-xs text-blue-600 mt-1.5">
            <CheckCircle size={12} />
            New customer
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="flex flex-col gap-2">
      {label && <span className="text-[15px] font-medium text-gray-900">{label}</span>}
      <div className="relative">
        <Phone size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          type="tel"
          inputMode="numeric"
          value={formatDisplay(value)}
          onChange={handleChange}
          placeholder={placeholder}
          className={`w-full pl-11 pr-4 py-3 text-base border rounded-xl focus:outline-none focus:ring-2 focus:border-transparent text-gray-900 placeholder:text-[15px] placeholder-gray-400 font-mono tracking-wider min-h-[52px] ${
            error || status === "invalid"
              ? "border-red-500 focus:ring-red-500"
              : status === "found"
              ? "border-emerald-400 focus:ring-emerald-500"
              : "border-gray-300 focus:ring-blue-400"
          }`}
        />
      </div>
      {statusIndicator()}
      {error && status !== "searching" && (
        <span className="text-sm text-red-600">{error}</span>
      )}
    </div>
  );
}
