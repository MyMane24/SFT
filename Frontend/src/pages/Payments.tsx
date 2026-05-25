import React from 'react';
import { usePayments } from '../hooks/usePayments';
import { Payment, PaymentStatusLabels } from '../types';
import { Card } from '../components/ui/Card';
import { Alert } from '../components/ui/Alert';

export default function PaymentsPage() {
  const { data: payments, isLoading, error } = usePayments();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Payments</h1>
        <p className="text-gray-600 mt-1">Track all payment transactions</p>
      </div>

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
                    <span className={`inline-block px-3 py-1 text-xs font-medium rounded-full ${
                      payment.status === 2 ? 'bg-green-100 text-green-800' :
                      payment.status === 3 ? 'bg-red-100 text-red-800' :
                      'bg-yellow-100 text-yellow-800'
                    }`}>
                      {PaymentStatusLabels[payment.status] ?? 'Unknown'}
                    </span>
                    <span className="text-xs text-gray-500">{new Date(payment.createdAt).toLocaleDateString()}</span>
                  </div>
                  <div className="mt-2 text-sm text-gray-600">
                    {payment.lead && <span>Lead: {payment.lead.name} ({payment.lead.mobileNumber})</span>}
                    {payment.creditsGranted > 0 && <span className="ml-4">Credits: {payment.creditsGranted}</span>}
                  </div>
                  {payment.gatewayReference && <p className="text-xs text-gray-400 mt-1">Ref: {payment.gatewayReference}</p>}
                  {payment.expiresAt && <p className="text-xs text-gray-400">Expires: {new Date(payment.expiresAt).toLocaleDateString()}</p>}
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card><div className="text-center py-12"><p className="text-gray-600">No payments recorded yet.</p></div></Card>
      )}
    </div>
  );
}