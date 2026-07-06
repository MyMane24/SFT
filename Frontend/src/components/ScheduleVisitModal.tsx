import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { X, UserRound } from 'lucide-react';
import { apiService } from '../services/api';
import { useAuth } from '../hooks/useAuth';
import { Input } from './ui/Input';
import { Button } from './ui/Button';

const visitSchema = z.object({
  leadId: z.string().min(1, 'Lead is required'),
  propertyId: z.string().optional(),
  fieldAssociateId: z.string().optional(),
  scheduledAt: z.string().min(1, 'Date & time is required'),
  remarks: z.string().optional(),
});

type VisitFormData = z.infer<typeof visitSchema>;

interface Props {
  onClose: () => void;
  onSuccess: () => void;
}

export default function ScheduleVisitModal({ onClose, onSuccess }: Props) {
  const { token, user } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [leads, setLeads] = useState<any[]>([]);
  const [properties, setProperties] = useState<any[]>([]);
  const [fieldAssociates, setFieldAssociates] = useState<any[]>([]);

  const isOpsHead = user?.roleName === 'OpsHead' || user?.roleName === 'Founder';

  useEffect(() => {
    if (!token) return;
    apiService.getLeads(token).then(setLeads).catch(() => {});
    apiService.getProperties(token).then(setProperties).catch(() => {});
    if (isOpsHead) {
      apiService.getUsers(token).then(users => {
        setFieldAssociates(users.filter((u: any) => u.roleName === 'FieldAssociate' && u.isActive));
      }).catch(() => {});
    }
  }, [token, isOpsHead]);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<VisitFormData>({
    resolver: zodResolver(visitSchema),
  });

  async function onSubmit(data: VisitFormData) {
    if (!token) return;
    setSubmitting(true);
    setError(null);
    try {
      await apiService.createSiteVisit(token, {
        leadId: Number(data.leadId),
        propertyId: data.propertyId ? Number(data.propertyId) : null,
        fieldAssociateId: data.fieldAssociateId ? Number(data.fieldAssociateId) : null,
        scheduledAt: data.scheduledAt,
        remarks: data.remarks || null,
      });
      onSuccess();
    } catch (err: any) {
      setError(err?.message || 'Failed to schedule visit');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <h2 className="text-xl font-bold text-gray-900">Schedule Site Visit</h2>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded-lg">
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-800 rounded-lg p-3 text-sm">
              {error}
            </div>
          )}

          <div className="flex flex-col gap-2">
            <label className="block text-sm font-medium text-gray-900">Lead *</label>
            <select
              {...register('leadId')}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 text-gray-900"
            >
              <option value="">Select lead</option>
              {leads.map((l: any) => (
                <option key={l.id} value={l.id}>{l.name} ({l.mobileNumber})</option>
              ))}
            </select>
            {errors.leadId && <span className="text-sm text-red-600">{errors.leadId.message}</span>}
          </div>

          <div className="flex flex-col gap-2">
            <label className="block text-sm font-medium text-gray-900">Property</label>
            <select
              {...register('propertyId')}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 text-gray-900"
            >
              <option value="">Select property (optional)</option>
              {properties.map((p: any) => (
                <option key={p.id} value={p.id}>{p.ownerName} - {p.locality}</option>
              ))}
            </select>
          </div>

          {isOpsHead && (
            <div className="flex flex-col gap-2">
              <label className="block text-sm font-medium text-gray-900 flex items-center gap-1.5">
                <UserRound size={14} /> Assign Field Associate
              </label>
              <select
                {...register('fieldAssociateId')}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 text-gray-900"
              >
                <option value="">Auto-assign later</option>
                {fieldAssociates.map((fa: any) => (
                  <option key={fa.id} value={fa.id}>{fa.fullName} ({fa.mobileNumber})</option>
                ))}
              </select>
            </div>
          )}

          <Input
            label="Scheduled Date & Time *"
            type="datetime-local"
            {...register('scheduledAt')}
            error={errors.scheduledAt?.message}
          />

          <div className="flex flex-col gap-2">
            <label className="block text-sm font-medium text-gray-900">Remarks</label>
            <textarea
              {...register('remarks')}
              rows={3}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 text-gray-900"
              placeholder="Any additional notes..."
            />
          </div>

          <div className="flex gap-3 pt-2">
            <Button type="button" variant="outline" size="lg" className="flex-1" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="lg" className="flex-1" isLoading={submitting}>
              Schedule Visit
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
