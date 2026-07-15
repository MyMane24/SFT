import { useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from '../hooks/useAuth';
import { Payment, PendingPaymentLead, PaymentStatusLabels } from '../types';
import { apiService } from '../services/api';
import { QRCodeCanvas } from 'qrcode.react';
import {
  Banknote,
  RefreshCw,
  CheckCircle,
  MessageCircle,
  Clock,
  Phone,
  Hash,
  X,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Calendar,
} from 'lucide-react';

const POLL_INTERVAL_MS = 5000;
const PAGE_SIZE = 10;

function isLinkExpired(expiresAt: string | null): boolean {
  if (!expiresAt) return false;
  return new Date(expiresAt) < new Date();
}

function formatRelativeExpiry(expiresAt: string | null): string {
  if (!expiresAt) return '';
  const diff = new Date(expiresAt).getTime() - Date.now();
  if (diff <= 0) return 'Expired';
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  if (days > 0) return `${days}d ${hours}h left`;
  const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  return `${hours}h ${mins}m left`;
}

export default function PaymentsPage() {
  const { token } = useAuth();
  const [activeTab, setActiveTab] = useState<'pending' | 'history'>('pending');
  const [pendingLeads, setPendingLeads] = useState<PendingPaymentLead[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [generating, setGenerating] = useState<number | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [page, setPage] = useState(1);

  const paymentsRef = useRef(payments);
  paymentsRef.current = payments;

  const showToast = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  }, []);

  const fetchData = useCallback(async () => {
    if (!token) return;
    try {
      const [leadsData, paymentsData] = await Promise.all([
        apiService.getPendingPaymentLeads(token),
        apiService.getRazorpayPayments(token),
      ]);
      setPendingLeads(Array.isArray(leadsData) ? leadsData : []);
      setPayments(Array.isArray(paymentsData) ? paymentsData : []);
      setError('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load data');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => { fetchData(); }, [fetchData]);

  // Razorpay redirect detection — verify once, then refresh
  useEffect(() => {
    if (!token) return;
    const params = new URLSearchParams(window.location.search);
    const paymentLinkId = params.get('razorpay_payment_link_id');
    if (!paymentLinkId) return;

    // Clean URL immediately
    window.history.replaceState({}, '', window.location.pathname);

    let active = true;
    (async () => {
      try {
        const result = await apiService.verifyRazorpayPayment(token, paymentLinkId);
        if (active) {
          // Check if the backend confirmed payment
          const data = result as { status?: number };
          if (data?.status === 2) {
            showToast('Payment Successful');
          } else {
            showToast('Payment verification pending');
          }
        }
      } catch {
        if (active) showToast('Payment verification failed', 'error');
      } finally {
        // Always refresh data after verification attempt
        if (active) await fetchData();
      }
    })();
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  // Poll for pending payments — stops when no active links remain
  useEffect(() => {
    if (!token) return;

    const interval = setInterval(async () => {
      const currentPayments = paymentsRef.current;
      const hasActive = currentPayments.some(
        p => p.status === 1 && p.razorpayPaymentLinkId && !isLinkExpired(p.expiresAt)
      );

      if (!hasActive) return;

      try {
        const updated = await apiService.getRazorpayPayments(token);
        const list = Array.isArray(updated) ? updated : [];
        setPayments(list);
        paymentsRef.current = list;

        // Check if any payment just became paid
        const justPaid = list.find(
          (p: Payment) => p.status === 2 && p.razorpayPaymentId
        );
        if (justPaid) {
          showToast('Payment Successful');
          // Refresh pending leads to remove the paid one
          const [leadsData] = await Promise.all([
            apiService.getPendingPaymentLeads(token),
          ]);
          setPendingLeads(Array.isArray(leadsData) ? leadsData : []);
        }
      } catch { /* ignore poll errors */ }
    }, POLL_INTERVAL_MS);

    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const handleGenerate = async (leadId: number) => {
    if (!token) return;
    setGenerating(leadId);
    setError('');
    try {
      await apiService.generateRazorpayPaymentLink(token, leadId);
      showToast('Payment Link Generated Successfully');
      await fetchData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to generate link';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setGenerating(null);
    }
  };

  const getPaymentForLead = (leadId: number): Payment | undefined => {
    return payments.find(
      p => p.leadId === leadId && p.razorpayPaymentLinkId
    );
  };

  const getLeadStatus = (lead: PendingPaymentLead) => {
    const payment = getPaymentForLead(lead.leadId);
    if (!payment) return { state: 'no_link' as const, payment: null };
    if (payment.status === 2) return { state: 'paid' as const, payment };
    if (isLinkExpired(payment.expiresAt)) return { state: 'expired' as const, payment };
    return { state: 'active' as const, payment };
  };

  const totalPages = Math.max(1, Math.ceil(pendingLeads.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageStart = (safePage - 1) * PAGE_SIZE;
  const pageLeads = pendingLeads.slice(pageStart, pageStart + PAGE_SIZE);

  return (
    <div className="space-y-4 min-h-screen">
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 animate-in slide-in-from-bottom-4 fade-in duration-300">
          <div className={`px-4 py-3 rounded-xl shadow-xl flex items-center gap-3 backdrop-blur-sm ${
            toast.type === 'success'
              ? 'bg-emerald-600/95 text-white'
              : 'bg-red-600/95 text-white'
          }`}>
            {toast.type === 'success' ? <CheckCircle size={16} /> : <AlertTriangle size={16} />}
            <span className="text-sm font-medium">{toast.message}</span>
            <button onClick={() => setToast(null)} className="ml-1 hover:opacity-70 transition-opacity">
              <X size={14} />
            </button>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Payments</h1>
          <p className="text-gray-500 text-sm mt-0.5">Manage site visit fee payments via Razorpay</p>
        </div>
        <button
          onClick={() => { setLoading(true); fetchData(); }}
          className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-gray-600 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 hover:border-gray-300 transition-all shadow-sm"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2.5 rounded-xl flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-2">
            <AlertTriangle size={14} />
            <span className="text-sm">{error}</span>
          </div>
          <button onClick={() => setError('')} className="text-red-400 hover:text-red-600 transition-colors">
            <X size={14} />
          </button>
        </div>
      )}

      <div className="flex gap-1 border-b border-gray-200">
        {(['pending', 'history'] as const).map(tab => (
          <button
            key={tab}
            onClick={() => { setActiveTab(tab); setPage(1); }}
            className={`px-4 py-2 text-sm font-medium transition-colors border-b-2 capitalize ${
              activeTab === tab
                ? 'border-orange-500 text-orange-700 bg-orange-50/50'
                : 'border-transparent text-gray-400 hover:text-gray-600'
            }`}
          >
            {tab === 'pending' ? 'Pending Payments' : 'Payment History'}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-2">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-20 bg-gray-100 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : activeTab === 'pending' ? (
        pendingLeads.length === 0 ? (
          <EmptyState
            icon={<Banknote size={36} className="text-gray-300" />}
            title="No pending payments"
            subtitle="Leads with pending payments will appear here"
          />
        ) : (
          <>
            <div className="space-y-2">
              {pageLeads.map(lead => (
                <PendingCard
                  key={lead.leadId}
                  lead={lead}
                  statusInfo={getLeadStatus(lead)}
                  generating={generating === lead.leadId}
                  onGenerate={() => handleGenerate(lead.leadId)}
                  onToast={showToast}
                />
              ))}
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-between pt-1">
                <p className="text-xs text-gray-500">
                  Showing {pageStart + 1}–{Math.min(pageStart + PAGE_SIZE, pendingLeads.length)} of {pendingLeads.length}
                </p>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={safePage <= 1}
                    className="p-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                  >
                    <ChevronLeft size={14} />
                  </button>
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
                    <button
                      key={p}
                      onClick={() => setPage(p)}
                      className={`w-7 h-7 rounded-lg text-xs font-medium transition-all ${
                        p === safePage
                          ? 'bg-orange-500 text-white shadow-sm'
                          : 'text-gray-600 hover:bg-gray-100'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                  <button
                    onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                    disabled={safePage >= totalPages}
                    className="p-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                  >
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            )}
          </>
        )
      ) : (
        <PaymentHistory payments={payments} />
      )}
    </div>
  );
}

function PendingCard({
  lead,
  statusInfo,
  generating,
  onGenerate,
  onToast,
}: {
  lead: PendingPaymentLead;
  statusInfo: { state: 'no_link' | 'active' | 'paid' | 'expired'; payment: Payment | null };
  generating: boolean;
  onGenerate: () => void;
  onToast: (message: string, type?: 'success' | 'error') => void;
}) {
  const { state, payment } = statusInfo;
  const linkUrl = payment?.razorpayPaymentLinkUrl ?? null;
  const qrRef = useRef<HTMLCanvasElement>(null);

  const getQrBlob = async (): Promise<Blob | null> => {
    const canvas = qrRef.current;
    if (!canvas) return null;
    return new Promise(resolve => {
      canvas.toBlob(b => resolve(b), 'image/png');
    });
  };

  const handleWhatsApp = async () => {
    if (!linkUrl) return;

    const msg = `Hi ${lead.name},\n\nYour MyMane site visit booking fee is ₹${lead.feeAmount}.\n\nPlease complete your payment using the Razorpay payment link below.\n\n${linkUrl}\n\nThank you,\nMyMane Team`;
    const encodedMsg = encodeURIComponent(msg);
    const waPhone = lead.mobileNumber.replace(/\D/g, '');

    console.log('[WhatsApp] Message:', msg);
    console.log('[WhatsApp] Encoded:', encodedMsg);

    const blob = await getQrBlob();

    // Mobile: try Web Share API with QR image attached
    if (blob && navigator.share && navigator.canShare) {
      try {
        const file = new File([blob], `payment-qr-${lead.leadNumber}.png`, { type: 'image/png' });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: `Payment - ${lead.name}`,
            text: msg,
            files: [file],
          });
          return;
        }
      } catch { /* fallthrough to desktop */ }
    }

    // Desktop: open WhatsApp with encoded message
    const waUrl = `https://wa.me/91${waPhone}?text=${encodedMsg}`;
    console.log('[WhatsApp] URL:', waUrl);
    window.open(waUrl, '_blank');

    // Download QR automatically
    if (blob) {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `payment-qr-${lead.leadNumber}.png`;
      a.click();
      URL.revokeObjectURL(a.href);
    }

    onToast('QR downloaded. Please attach it in WhatsApp.');
  };

  return (
    <div className={`bg-white rounded-xl border px-4 py-3 transition-all duration-200 ${
      state === 'paid'
        ? 'border-emerald-200 bg-emerald-50/30'
        : state === 'expired'
        ? 'border-amber-200'
        : state === 'active'
        ? 'border-orange-200'
        : 'border-gray-200'
    }`}>
      {/* Hidden QR for WhatsApp sharing only — never visible */}
      {linkUrl && (
        <div className="sr-only" aria-hidden="true">
          <QRCodeCanvas
            ref={qrRef}
            value={linkUrl}
            size={400}
            level="M"
            includeMargin={false}
            fgColor="#1a1a2e"
            bgColor="#ffffff"
          />
        </div>
      )}

      <div className="flex items-center justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <StatusBadge state={state} />
            <span className="text-sm font-semibold text-gray-900">₹{lead.feeAmount.toLocaleString()}</span>
          </div>
          <div className="flex items-center gap-3 mt-1 text-sm text-gray-600">
            <span className="font-medium truncate">{lead.name}</span>
            <span className="flex items-center gap-1 text-gray-400 text-xs">
              <Hash size={11} /> {lead.leadNumber}
            </span>
            <span className="flex items-center gap-1 text-gray-400 text-xs">
              <Phone size={11} /> {lead.mobileNumber}
            </span>
          </div>
          {state === 'active' && payment?.expiresAt && (
            <div className="flex items-center gap-1 mt-1 text-xs text-gray-400">
              <Calendar size={10} />
              {formatRelativeExpiry(payment.expiresAt)}
            </div>
          )}
        </div>

        <div className="flex-shrink-0">
          {state === 'no_link' || state === 'expired' ? (
            <button
              onClick={onGenerate}
              disabled={generating}
              className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-orange-500 rounded-lg hover:bg-orange-600 active:bg-orange-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-sm"
            >
              {generating ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Banknote size={14} />
                  Generate Link
                </>
              )}
            </button>
          ) : state === 'active' && linkUrl ? (
            <button
              onClick={handleWhatsApp}
              className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 active:bg-emerald-800 transition-all shadow-sm"
            >
              <MessageCircle size={14} />
              Share via WhatsApp
            </button>
          ) : state === 'paid' && payment ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-semibold text-emerald-700 bg-emerald-100 rounded-lg">
              <CheckCircle size={14} />
              Paid ₹{Number(payment.amount).toLocaleString()}
            </span>
          ) : null}
        </div>
      </div>

      {state === 'paid' && payment && (
        <div className="mt-2.5 pt-2.5 border-t border-emerald-100 flex flex-wrap gap-x-4 gap-y-1 text-xs">
          {payment.razorpayPaymentId && (
            <span className="text-emerald-700">
              <span className="font-medium">Payment ID:</span> <span className="font-mono">{payment.razorpayPaymentId}</span>
            </span>
          )}
          {payment.paidAt && (
            <span className="text-emerald-700">
              <span className="font-medium">Paid:</span> {new Date(payment.paidAt).toLocaleDateString('en-IN', {
                day: 'numeric', month: 'short', year: 'numeric'
              })}{' '}
              {new Date(payment.paidAt).toLocaleTimeString('en-IN', {
                hour: '2-digit', minute: '2-digit'
              })}
            </span>
          )}
        </div>
      )}

      {state === 'expired' && (
        <div className="mt-2 pt-2 border-t border-amber-100 flex items-center gap-1.5 text-xs text-amber-600">
          <AlertTriangle size={12} />
          Link expired. Generate a new one.
        </div>
      )}
    </div>
  );
}

function StatusBadge({ state }: { state: 'no_link' | 'active' | 'paid' | 'expired' }) {
  const config = {
    no_link: { bg: 'bg-gray-100', text: 'text-gray-600', icon: Clock, label: 'Awaiting' },
    active: { bg: 'bg-orange-100', text: 'text-orange-700', icon: AlertTriangle, label: 'Active' },
    paid: { bg: 'bg-emerald-100', text: 'text-emerald-700', icon: CheckCircle, label: 'Paid' },
    expired: { bg: 'bg-amber-100', text: 'text-amber-700', icon: AlertTriangle, label: 'Expired' },
  }[state];
  const Icon = config.icon;

  return (
    <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 text-[11px] font-semibold rounded-full ${config.bg} ${config.text}`}>
      <Icon size={10} />
      {config.label}
    </span>
  );
}

function EmptyState({ icon, title, subtitle }: { icon: React.ReactNode; title: string; subtitle: string }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-10 text-center shadow-sm">
      <div className="flex justify-center mb-2">{icon}</div>
      <p className="text-gray-600 font-medium text-sm">{title}</p>
      <p className="text-xs text-gray-400 mt-1">{subtitle}</p>
    </div>
  );
}

function PaymentHistory({ payments }: { payments: Payment[] }) {
  if (payments.length === 0) {
    return (
      <EmptyState
        icon={<Clock size={36} className="text-gray-300" />}
        title="No payment history"
        subtitle="Completed payments will appear here"
      />
    );
  }

  return (
    <div className="space-y-2">
      {payments.map(payment => (
        <div
          key={payment.id}
          className={`bg-white rounded-xl border px-4 py-3 flex items-center justify-between gap-3 shadow-sm ${
            payment.status === 2
              ? 'border-emerald-200'
              : payment.status === 3
              ? 'border-red-200'
              : payment.status === 4
              ? 'border-gray-200'
              : 'border-gray-200'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
              payment.status === 2
                ? 'bg-emerald-100'
                : payment.status === 3
                ? 'bg-red-100'
                : payment.status === 4
                ? 'bg-gray-100'
                : 'bg-orange-100'
            }`}>
              {payment.status === 2 ? (
                <CheckCircle size={14} className="text-emerald-600" />
              ) : payment.status === 3 ? (
                <X size={14} className="text-red-500" />
              ) : (
                <Clock size={14} className="text-gray-400" />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-semibold text-sm text-gray-900">
                  ₹{Number(payment.amount).toLocaleString()}
                </span>
                <span className={`px-1.5 py-0.5 text-[11px] font-medium rounded-full ${
                  payment.status === 2
                    ? 'bg-emerald-100 text-emerald-700'
                    : payment.status === 3
                    ? 'bg-red-100 text-red-600'
                    : payment.status === 4
                    ? 'bg-gray-100 text-gray-500'
                    : 'bg-orange-100 text-orange-700'
                }`}>
                  {PaymentStatusLabels[payment.status] ?? 'Unknown'}
                </span>
              </div>
              <div className="text-sm text-gray-500 mt-0.5 truncate">
                {payment.lead && <span>{payment.lead.name} ({payment.lead.mobileNumber})</span>}
              </div>
              <div className="flex flex-wrap gap-x-3 gap-y-0.5 mt-0.5 text-xs text-gray-400">
                {payment.razorpayPaymentId && (
                  <span className="font-mono">{payment.razorpayPaymentId}</span>
                )}
                {payment.paidAt && (
                  <span>{new Date(payment.paidAt).toLocaleDateString('en-IN', {
                    day: 'numeric', month: 'short', year: 'numeric'
                  })}</span>
                )}
                <span>{new Date(payment.createdAt).toLocaleDateString('en-IN', {
                  day: 'numeric', month: 'short', year: 'numeric'
                })}</span>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
