import { Alert } from "./../components/ui/Alert";import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, UserRound, Building2, Calendar, MapPin, Check } from 'lucide-react';
import { apiService } from '../services/api';
import { useAuth } from '../hooks/useAuth';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { SiteVisitAssignRequest } from '../types';

export default function AssignVisitPage() {
  const navigate = useNavigate();
  const { token } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Data for selectors
  const [leads, setLeads] = useState<any[]>([]);
  const [properties, setProperties] = useState<any[]>([]);
  const [fieldAssociates, setFieldAssociates] = useState<any[]>([]);

  // Form State
  const [searchLead, setSearchLead] = useState('');
  const [searchFa, setSearchFa] = useState('');
  const [searchProp, setSearchProp] = useState('');
  
  const [selectedLeadId, setSelectedLeadId] = useState('');
  const [selectedFaId, setSelectedFaId] = useState('');
  const [selectedPropertyIds, setSelectedPropertyIds] = useState<number[]>([]);
  const [meetingPoint, setMeetingPoint] = useState('');
  const [scheduledAt, setScheduledAt] = useState('');
  const [remarks, setRemarks] = useState('');

  useEffect(() => {
    if (!token) return;
    Promise.all([
      apiService.getLeads(token),
      apiService.getProperties(token),
      apiService.getUsers(token)
    ]).then(([l, p, u]) => {
      setLeads(l);
      setProperties(p);
      setFieldAssociates(u.filter((user: any) => user.roleName === 'FieldAssociate' && user.isActive));
    }).catch(() => {});
  }, [token]);

  const filteredLeads = leads.filter(l => l.name.toLowerCase().includes(searchLead.toLowerCase()));
  const filteredFas = fieldAssociates.filter(fa => fa.fullName.toLowerCase().includes(searchFa.toLowerCase()));
  const filteredProps = properties.filter(p => p.ownerName.toLowerCase().includes(searchProp.toLowerCase()) || p.locality.toLowerCase().includes(searchProp.toLowerCase()));

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setError(null);
    if (!selectedLeadId || !selectedFaId || !scheduledAt || selectedPropertyIds.length === 0 || !meetingPoint.trim()) {
        setError('Please fill in all required fields.'); return;
    }
    if (new Date(scheduledAt) < new Date()) { setError('Cannot schedule in the past.'); return; }

    setSubmitting(true);
    try {
      await apiService.assignSiteVisit(token, {
        leadId: Number(selectedLeadId),
        fieldAssociateId: Number(selectedFaId),
        scheduledAt,
        meetingPoint: meetingPoint.trim(),
        propertyIds: selectedPropertyIds,
        remarks: remarks || undefined,
      });
      navigate('/sitevisits');
    } catch (err: any) {
      setError(err?.message || 'Failed to assign visit');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Assign Field Visit</h1>
        <Button variant="outline" onClick={() => navigate('/sitevisits')}>Cancel</Button>
      </div>

      <form onSubmit={onSubmit} className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8 space-y-8">
        {error && <Alert type="error" message={error} onClose={() => setError(null)} />}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Lead Selector */}
          <div className="space-y-2">
            <label className="block text-sm font-semibold text-gray-900">Lead *</label>
            <input className="w-full border p-2 rounded-lg" placeholder="Search leads..." value={searchLead} onChange={e => setSearchLead(e.target.value)} />
            <select className="w-full border p-2 rounded-lg" value={selectedLeadId} onChange={e => setSelectedLeadId(e.target.value)}>
                <option value="">Select lead</option>
                {filteredLeads.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </div>

          {/* FA Selector */}
          <div className="space-y-2">
            <label className="block text-sm font-semibold text-gray-900">Field Associate *</label>
            <input className="w-full border p-2 rounded-lg" placeholder="Search FA..." value={searchFa} onChange={e => setSearchFa(e.target.value)} />
            <select className="w-full border p-2 rounded-lg" value={selectedFaId} onChange={e => setSelectedFaId(e.target.value)}>
                <option value="">Select FA</option>
                {filteredFas.map(fa => <option key={fa.id} value={fa.id}>{fa.fullName}</option>)}
            </select>
          </div>
        </div>

        {/* Property Selector */}
        <div className="space-y-2">
            <label className="block text-sm font-semibold text-gray-900">Properties (1-3) *</label>
            <input className="w-full border p-2 rounded-lg mb-2" placeholder="Search properties..." value={searchProp} onChange={e => setSearchProp(e.target.value)} />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {filteredProps.map(p => (
                    <label key={p.id} className={`border p-3 rounded-lg cursor-pointer ${selectedPropertyIds.includes(p.id) ? 'border-orange-500 bg-orange-50' : ''}`}>
                        <input type="checkbox" className="hidden" disabled={!selectedPropertyIds.includes(p.id) && selectedPropertyIds.length >= 3} onChange={() => setSelectedPropertyIds(prev => prev.includes(p.id) ? prev.filter(i => i !== p.id) : [...prev, p.id])} />
                        <div className="font-medium text-sm">{p.ownerName}</div>
                        <div className="text-xs text-gray-500">{p.locality}</div>
                    </label>
                ))}
            </div>
        </div>

        {/* Details */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <Input label="Meeting Point *" type="text" value={meetingPoint} onChange={e => setMeetingPoint(e.target.value)} />
            <Input label="Date & Time *" type="datetime-local" value={scheduledAt} onChange={e => setScheduledAt(e.target.value)} min={new Date().toISOString().slice(0,16)} />
        </div>

        <Button type="submit" variant="primary" size="lg" className="w-full" isLoading={submitting}>Assign Visit</Button>
      </form>
    </div>
  );
}
