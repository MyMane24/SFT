import React, { useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { usePayments } from '../hooks/usePayments';
import { Payment, PaymentStatusLabels } from '../types';
import { Card } from '../components/ui/Card';
import { Alert } from '../components/ui/Alert';
import { Button } from '../components/ui/Button';
import { apiService } from '../services/api';
import { useLeads } from '../hooks/useLeads';
import { Banknote, Link2, ExternalLink } from 'lucide-react';

export default function PaymentsPage() {
  const { user, token } = useAuth();
  const { data: payments, isLoading, error, refetch } = usePayments();
  const { data: leads } = useLeads();

  const role = user?.roleName ?? '';
  const isSA = role === 'SalesAssociate';
  const isOpsHead = role === 'OpsHead' || role === 'Founder';

  const [showGenerate, setShowGenerate] = useState(false);
  const [selectedLeadId, setSelectedLeadId] = useState<number | null>(null);
  const [amount, setAmount] = useState(500);
  const [credits, setCredits] = useState(10);
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState('');
  const [genSuccess, setGenSuccess] = useState('');

  const handleGenerateLink = async () => {
    if (!token || !selectedLeadId) return;
    setGenerating(true);
    setGenError('');
    setGenSuccess('');
    try {
      const result = await apiService.generatePaymentLink(token, {
        leadId: selectedLeadId,
        amount,
        creditsGranted: credits,
      });
      setGenSuccess(`Payment link generated: ${result.paymentLink}`);
      setShowGenerate(false);
      refetch();
    } catch (err: any) {
      setGenError(err.message);
    } finally {
      setGenerating(false);
    }
  };

  const statusBadge = (status: number) => {
    const colors: Record<number, string> = {
      1: 'bg-yellow-100 text-yellow-800',
      2: 'bg-green-100 text-green-800',
      3: 'bg-red-100 text-red-800',
      4: 'bg-gray-100 text-gray-600',
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  const unpaidLeads = leads?.filter((l: any) =>
    l.status === 3 || l.status === 7
  ) || [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Payments</h1>
          <p className="text-gray-600 mt-1">
            {isSA ? 'Generate payment links for interested clients' : 'Track all payment transactions'}
          </p>
        </div>
        {(isSA || isOpsHead) && (
          <Button variant="primary" size="lg" onClick={() => setShowGenerate(!showGenerate)}>
            <Link2 size={18} className="mr-1" /> Generate Link
          </Button>
        )}
      </div>

      {genError && <Alert type="error" message={genError} onClose={() => setGenError('')} />}
      {genSuccess && <Alert type="success" message={genSuccess} onClose={() => setGenSuccess('')} />}

      {showGenerate && (
        <Card title="Generate Payment Link">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Lead *</label>
              <select
                value={selectedLeadId ?? ''}
                onChange={e => setSelectedLeadId(parseInt(e.target.value) || null)}
                className="border border-gray-300 rounded px-3 py-2 w-full"
              >
                <option value="">Select lead...</option>
                {unpaidLeads.map((l: any) => (
                  <option key={l.id} value={l.id}>{l.name} ({l.mobileNumber})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Amount (₹)</label>
              <input
                type="number"
                value={amount}
                onChange={e => setAmount(Number(e.target.value))}
                className="border border-gray-300 rounded px-3 py-2 w-full"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Credits to Grant</label>
              <input
                type="number"
                value={credits}
                onChange={e => setCredits(Number(e.target.value))}
                className="border border-gray-300 rounded px-3 py-2 w-full"
              />
            </div>
          </div>
          <Button onClick={handleGenerateLink} isLoading={generating} className="mt-4">
            Generate Payment Link
          </Button>
        </Card>
      )}

      {isLoading ? (
        <Card><div className="space-y-4">{[1, 2, 3].map(i => <div key={i} className="h-16 bg-gray-200 rounded animate-pulse" />)}</div></Card>
      ) : error ? (
        <Alert type="error" title="Failed to load" message={error.message} />
      ) : payments && payments.length > 0 ? (
        <div className="grid gap-4">
          {payments.map((payment: Payment) => (
            <Card key={payment.id}>
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3">
                    <span className="font-semibold text-gray-900">₹{Number(payment.amount).toLocaleString()}</span>
                    <span className={`inline-block px-3 py-1 text-xs font-medium rounded-full ${statusBadge(payment.status)}`}>
                      {PaymentStatusLabels[payment.status] ?? 'Unknown'}
                    </span>
                    <span className="text-xs text-gray-500">{new Date(payment.createdAt).toLocaleDateString()}</span>
                  </div>
                  <div className="mt-2 text-sm text-gray-600">
                    {payment.lead && <span>Lead: {payment.lead.name} ({payment.lead.mobileNumber})</span>}
                    {payment.creditsGranted > 0 && <span className="ml-4">Credits: {payment.creditsGranted}</span>}
                  </div>
                  <div className="flex gap-4 mt-1 text-xs text-gray-400">
                    {payment.gatewayReference && <span>Ref: {payment.gatewayReference}</span>}
                    {payment.expiresAt && <span>Expires: {new Date(payment.expiresAt).toLocaleDateString()}</span>}
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card><div className="text-center py-12">
          <p className="text-gray-600">No payments recorded yet.</p>
          {(isSA || isOpsHead) && (
            <Button variant="primary" size="md" className="mt-4" onClick={() => setShowGenerate(true)}>
              Generate First Payment Link
            </Button>
          )}
        </div></Card>
      )}
    </div>
  );
}
