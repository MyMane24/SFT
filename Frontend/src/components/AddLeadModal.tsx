import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { X } from 'lucide-react';
import { apiService } from '../services/api';
import { useAuth } from '../hooks/useAuth';
import { RequirementTypeLabels, SourceChannelLabels, LeadTypeLabels, LeadQualityLabels } from '../types';
import { Input } from './ui/Input';
import { Button } from './ui/Button';

const leadSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  mobileNumber: z.string().regex(/^\d{10}$/, 'Mobile must be 10 digits'),
  email: z.string().email('Invalid email').optional().or(z.literal('')),
  city: z.string().optional(),
  budget: z.string().optional(),
  requirementType: z.string().min(1, 'Requirement type is required'),
  leadType: z.string().min(1, 'Lead type is required'),
  quality: z.string().optional(),
  sourceChannel: z.string().optional(),
  campaignId: z.string().optional(),
  adSource: z.string().optional(),
  utmData: z.string().optional(),
  notes: z.string().optional(),
});

type LeadFormData = z.infer<typeof leadSchema>;

interface Props {
  onClose: () => void;
  onSuccess: () => void;
}

export default function AddLeadModal({ onClose, onSuccess }: Props) {
  const { token } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LeadFormData>({
    resolver: zodResolver(leadSchema),
    defaultValues: {
      sourceChannel: '',
      campaignId: '',
      adSource: '',
      utmData: '',
      notes: '',
      leadType: '2',
      quality: '',
    },
  });

  async function onSubmit(data: LeadFormData) {
    if (!token) return;
    setSubmitting(true);
    setError(null);
    try {
      await apiService.createLead(token, {
        name: data.name,
        mobileNumber: data.mobileNumber,
        email: data.email || null,
        city: data.city || null,
        budget: data.budget ? Number(data.budget) : null,
        requirementType: Number(data.requirementType),
        leadType: Number(data.leadType),
        quality: data.quality ? Number(data.quality) : null,
        sourceChannel: data.sourceChannel || null,
        campaignId: data.campaignId || null,
        adSource: data.adSource || null,
        utmData: data.utmData || null,
        notes: data.notes || null,
      });
      onSuccess();
    } catch (err: any) {
      setError(err?.message || 'Failed to create lead');
    } finally {
      setSubmitting(false);
    }
  }

  function SectionDivider({ label }: { label: string }) {
    return (
      <div className="flex items-center gap-3 pt-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">{label}</span>
        <div className="flex-1 border-t border-gray-200" />
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <h2 className="text-xl font-bold text-gray-900">Add New Lead</h2>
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

          <SectionDivider label="Basic Information" />

          <Input label="Full Name *" placeholder="John Doe" {...register('name')} error={errors.name?.message} />

          <Input label="Mobile Number *" placeholder="9876543210" {...register('mobileNumber')} error={errors.mobileNumber?.message} />

          <div className="grid grid-cols-2 gap-4">
            <Input label="Email" type="email" placeholder="john@example.com" {...register('email')} error={errors.email?.message} />
            <Input label="City" placeholder="Mumbai" {...register('city')} error={errors.city?.message} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-2">
              <label className="block text-sm font-medium text-gray-900">Lead Type *</label>
              <select {...register('leadType')} className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 text-gray-900">
                {Object.entries(LeadTypeLabels).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
              {errors.leadType && <span className="text-sm text-red-600">{errors.leadType.message}</span>}
            </div>
            <div className="flex flex-col gap-2">
              <label className="block text-sm font-medium text-gray-900">Quality (Buyer/Tenant)</label>
              <select {...register('quality')} className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 text-gray-900">
                <option value="">Not set</option>
                {Object.entries(LeadQualityLabels).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input label="Budget (₹)" type="number" placeholder="5000000" {...register('budget')} error={errors.budget?.message} />

            <div className="flex flex-col gap-2">
              <label className="block text-sm font-medium text-gray-900">Requirement Type *</label>
              <select {...register('requirementType')} className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 text-gray-900">
                <option value="">Select type</option>
                {Object.entries(RequirementTypeLabels).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
              {errors.requirementType && <span className="text-sm text-red-600">{errors.requirementType.message}</span>}
            </div>
          </div>

          <SectionDivider label="Source Tracking" />

          <div className="flex flex-col gap-2">
            <label className="block text-sm font-medium text-gray-900">Source Channel</label>
            <select {...register('sourceChannel')} className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 text-gray-900">
              <option value="">Select source</option>
              {Object.entries(SourceChannelLabels).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input label="Campaign ID" placeholder="campaign_123" {...register('campaignId')} />
            <Input label="Ad Source" placeholder="Google / Meta" {...register('adSource')} />
          </div>

          <Input label="UTM Data" placeholder="utm_source=google&utm_medium=cpc" {...register('utmData')} />

          <SectionDivider label="Notes" />

          <div className="flex flex-col gap-2">
            <textarea
              {...register('notes')}
              rows={3}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 text-gray-900"
              placeholder="Call notes, follow-up reminders, payment status..."
            />
          </div>

          <div className="flex gap-3 pt-2">
            <Button type="button" variant="outline" size="lg" className="flex-1" onClick={onClose}>Cancel</Button>
            <Button type="submit" variant="primary" size="lg" className="flex-1" isLoading={submitting}>Save Lead</Button>
          </div>
        </form>
      </div>
    </div>
  );
}
