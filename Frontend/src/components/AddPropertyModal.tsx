import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { X } from 'lucide-react';
import { apiService } from '../services/api';
import { useAuth } from '../hooks/useAuth';
import { PropertyTypeLabels } from '../types';
import { Input } from './ui/Input';
import { Button } from './ui/Button';

const propertySchema = z.object({
  ownerName: z.string().min(1, 'Owner name is required'),
  ownerMobile: z.string().regex(/^\d{10}$/, 'Mobile must be 10 digits'),
  type: z.string().min(1, 'Property type is required'),
  locality: z.string().min(1, 'Locality is required'),
  price: z.string().min(1, 'Price is required'),
  bedrooms: z.string().optional(),
  areaSqFt: z.string().optional(),
  description: z.string().optional(),
  exactAddress: z.string().optional(),
  urgencyScore: z.string().optional(),
});

type PropertyFormData = z.infer<typeof propertySchema>;

interface Props {
  onClose: () => void;
  onSuccess: () => void;
}

export default function AddPropertyModal({ onClose, onSuccess }: Props) {
  const { token } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { register, handleSubmit, formState: { errors } } = useForm<PropertyFormData>({
    resolver: zodResolver(propertySchema),
    defaultValues: { urgencyScore: '0' },
  });

  async function onSubmit(data: PropertyFormData) {
    if (!token) return;
    setSubmitting(true);
    setError(null);
    try {
      await apiService.createProperty(token, {
        ownerName: data.ownerName,
        ownerMobile: data.ownerMobile,
        type: data.type,
        locality: data.locality,
        price: Number(data.price),
        bedrooms: data.bedrooms ? Number(data.bedrooms) : null,
        areaSqFt: data.areaSqFt ? Number(data.areaSqFt) : null,
        description: data.description || null,
        exactAddress: data.exactAddress || null,
        urgencyScore: data.urgencyScore ? Number(data.urgencyScore) : 0,
      });
      onSuccess();
    } catch (err: any) {
      setError(err?.message || 'Failed to create property');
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
          <h2 className="text-xl font-bold text-gray-900">Add New Property</h2>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded-lg">
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-800 rounded-lg p-3 text-sm">{error}</div>
          )}

          <SectionDivider label="Owner Details" />

          <Input label="Owner Name *" placeholder="Rajesh Kumar" {...register('ownerName')} error={errors.ownerName?.message} />
          <Input label="Owner Mobile *" placeholder="9876543210" {...register('ownerMobile')} error={errors.ownerMobile?.message} />

          <SectionDivider label="Property Details" />

          <div className="flex flex-col gap-2">
            <label className="block text-sm font-medium text-gray-900">Property Type *</label>
            <select {...register('type')} className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 text-gray-900">
              <option value="">Select type</option>
              {Object.entries(PropertyTypeLabels).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
            {errors.type && <span className="text-sm text-red-600">{errors.type.message}</span>}
          </div>

          <Input label="Locality *" placeholder="Andheri West, Mumbai" {...register('locality')} error={errors.locality?.message} />
          <Input label="Price (₹) *" type="number" placeholder="5000000" {...register('price')} error={errors.price?.message} />

          <div className="grid grid-cols-2 gap-4">
            <Input label="Bedrooms" type="number" placeholder="3" {...register('bedrooms')} />
            <Input label="Area (sq.ft.)" type="number" placeholder="1200" {...register('areaSqFt')} />
          </div>

          <div className="flex flex-col gap-2">
            <label className="block text-sm font-medium text-gray-900">Description</label>
            <textarea {...register('description')} rows={3} className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 text-gray-900" placeholder="Describe the property..." />
          </div>

          <Input label="Exact Address" placeholder="Flat 101, Building Name, Street..." {...register('exactAddress')} />
          <Input label="Urgency Score (0-10)" type="number" placeholder="5" {...register('urgencyScore')} />

          <div className="flex gap-3 pt-2">
            <Button type="button" variant="outline" size="lg" className="flex-1" onClick={onClose}>Cancel</Button>
            <Button type="submit" variant="primary" size="lg" className="flex-1" isLoading={submitting}>Save Property</Button>
          </div>
        </form>
      </div>
    </div>
  );
}