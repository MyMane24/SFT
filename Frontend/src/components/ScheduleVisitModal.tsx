import React, { useState, useEffect } from 'react';
import { X, UserRound, Building2 } from 'lucide-react';
import { apiService } from '../services/api';
import { useAuth } from '../hooks/useAuth';
import { Input } from './ui/Input';
import { Button } from './ui/Button';
import { SiteVisitAssignRequest } from '../types';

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

  const [selectedLeadId, setSelectedLeadId] = useState('');
  const [selectedFaId, setSelectedFaId] = useState('');
  const [selectedPropertyIds, setSelectedPropertyIds] = useState<number[]>([]);
  const [meetingPoint, setMeetingPoint] = useState('');
  const [scheduledAt, setScheduledAt] = useState('');
  const [remarks, setRemarks] = useState('');

  const isAssigner = user?.roleName === 'OpsHead' || user?.roleName === 'Founder' || user?.roleName === 'CRS' || user?.roleName === 'SalesAssociate';

  useEffect(() => {
    if (!token) return;
    apiService.getLeads(token).then(setLeads).catch(() => {});
    apiService.getProperties(token).then(setProperties).catch(() => {});
    if (isAssigner) {
      apiService.getUsers(token).then(users => {
        setFieldAssociates(users.filter((u: any) => u.roleName === 'FieldAssociate' && u.isActive));
      }).catch(() => {});
    }
  }, [token, isAssigner]);

  function toggleProperty(id: number) {
    setSelectedPropertyIds(prev => {
      if (prev.includes(id)) return prev.filter(pid => pid !== id);
      if (prev.length >= 3) return prev;
      return [...prev, id];
    });
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;

    setError(null);

    if (!selectedLeadId) { setError('Lead is required.'); return; }
    if (!selectedFaId) { setError('Field Associate is required.'); return; }
    if (!meetingPoint.trim()) { setError('Meeting point is required.'); return; }
    if (!scheduledAt) { setError('Date & time is required.'); return; }
    
    // Check if scheduledAt is in the past
    if (new Date(scheduledAt) < new Date()) {
      setError('Cannot schedule a visit in the past.');
      return;
    }
    
    if (selectedPropertyIds.length === 0) { setError('Select at least 1 property.'); return; }

    setSubmitting(true);
    try {
      const data: SiteVisitAssignRequest = {
        leadId: Number(selectedLeadId),
        fieldAssociateId: Number(selectedFaId),
        scheduledAt: scheduledAt,
        meetingPoint: meetingPoint.trim(),
        propertyIds: selectedPropertyIds,
        remarks: remarks || undefined,
      };
      await apiService.assignSiteVisit(token, data);
      onSuccess();
    } catch (err: any) {
      setError(err?.message || 'Failed to assign visit');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <h2 className="text-xl font-bold text-gray-900">Assign Field Visit</h2>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded-lg">
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="p-6 space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-800 rounded-lg p-3 text-sm">
              {error}
            </div>
          )}

          {/* Lead */}
          <div className="flex flex-col gap-2">
            <label className="block text-sm font-medium text-gray-900">Lead *</label>
            <select
              value={selectedLeadId}
              onChange={(e) => setSelectedLeadId(e.target.value)}
              className="border border-gray-300 rounded-lg p-2 w-full"
            >
              <option value="">Select Lead</option>
              {leads.map(l => (
                <option key={l.id} value={l.id}>{l.name} ({l.mobileNumber})</option>
              ))}
            </select>
          </div>

          {/* Scheduled At */}
          <div className="flex flex-col gap-2">
            <label className="block text-sm font-medium text-gray-900">Date & Time *</label>
            <Input
              type="datetime-local"
              value={scheduledAt}
              onChange={(e) => setScheduledAt(e.target.value)}
              min={new Date().toISOString().slice(0, 16)}
            />
          </div>

          {/* Field Associate */}
          <div className="flex flex-col gap-2">
            <label className="block text-sm font-medium text-gray-900 flex items-center gap-1.5">
              <UserRound size={14} /> Field Associate *
            </label>
            <select
              value={selectedFaId}
              onChange={e => setSelectedFaId(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 text-gray-900"
            >
              <option value="">Select Field Associate</option>
              {fieldAssociates.map((fa: any) => (
                <option key={fa.id} value={fa.id}>{fa.fullName} ({fa.mobileNumber})</option>
              ))}
            </select>
          </div>

          {/* Properties (1-3) */}
          <div className="flex flex-col gap-2">
            <label className="block text-sm font-medium text-gray-900 flex items-center gap-1.5">
              <Building2 size={14} /> Properties (1-3) *
            </label>
            <div className="max-h-40 overflow-y-auto border border-gray-300 rounded-lg divide-y divide-gray-100">
              {properties.map((p: any) => {
                const checked = selectedPropertyIds.includes(p.id);
                const disabled = !checked && selectedPropertyIds.length >= 3;
                return (
                  <label
                    key={p.id}
                    className={`flex items-center gap-3 px-4 py-2 cursor-pointer text-sm ${
                      disabled ? 'opacity-40 cursor-not-allowed' : 'hover:bg-orange-50'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={disabled}
                      onChange={() => toggleProperty(p.id)}
                      className="accent-orange-500"
                    />
                    <span className="text-gray-900">{p.ownerName} — {p.locality}</span>
                  </label>
                );
              })}
              {properties.length === 0 && (
                <p className="px-4 py-3 text-sm text-gray-400">No properties loaded.</p>
              )}
            </div>
            <p className="text-xs text-gray-500">{selectedPropertyIds.length}/3 selected</p>
          </div>

          {/* Meeting Point */}
          <Input
            label="Meeting Point *"
            type="text"
            placeholder="E.g. Main gate, Tilakwadi Garden"
            value={meetingPoint}
            onChange={e => setMeetingPoint(e.target.value)}
          />

          {/* Scheduled Date & Time */}
          <Input
            label="Scheduled Date & Time *"
            type="datetime-local"
            value={scheduledAt}
            onChange={e => setScheduledAt(e.target.value)}
            min={new Date().toISOString().slice(0, 16)}
          />

          {/* Remarks */}
          <div className="flex flex-col gap-2">
            <label className="block text-sm font-medium text-gray-900">Remarks</label>
            <textarea
              value={remarks}
              onChange={e => setRemarks(e.target.value)}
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
              Assign Visit
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
