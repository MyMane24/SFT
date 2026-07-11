import { useState, useEffect, useRef } from 'react';
import { Alert } from "../components/ui/Alert";
import { useNavigate } from 'react-router-dom';
import { X, UserRound, Building2, Calendar, MapPin, Check, Search, ChevronDown } from 'lucide-react';
import { apiService } from '../services/api';
import { useAuth } from '../hooks/useAuth';
import { Button } from '../components/ui/Button';

function minDateTime(): string {
  const now = new Date();
  return now.toISOString().slice(0, 16);
}

function isToday(dateStr: string): boolean {
  if (!dateStr) return false;
  const d = new Date(dateStr);
  const today = new Date();
  return d.getFullYear() === today.getFullYear() &&
    d.getMonth() === today.getMonth() &&
    d.getDate() === today.getDate();
}

export default function AssignVisitPage() {
  const navigate = useNavigate();
  const { token } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [leads, setLeads] = useState<any[]>([]);
  const [properties, setProperties] = useState<any[]>([]);
  const [fieldAssociates, setFieldAssociates] = useState<any[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  const [searchLead, setSearchLead] = useState('');
  const [searchFa, setSearchFa] = useState('');
  const [searchProp, setSearchProp] = useState('');

  const [selectedLeadId, setSelectedLeadId] = useState('');
  const [selectedFaId, setSelectedFaId] = useState('');
  const [selectedPropertyIds, setSelectedPropertyIds] = useState<number[]>([]);
  const [meetingPoint, setMeetingPoint] = useState('');
  const [scheduledAt, setScheduledAt] = useState('');
  const [remarks, setRemarks] = useState('');

  const [showLeadDropdown, setShowLeadDropdown] = useState(false);
  const [showFaDropdown, setShowFaDropdown] = useState(false);
  const [showPropDropdown, setShowPropDropdown] = useState(false);
  const leadRef = useRef<HTMLDivElement>(null);
  const faRef = useRef<HTMLDivElement>(null);
  const propRef = useRef<HTMLDivElement>(null);

  const computedMin = isToday(scheduledAt) ? minDateTime() : scheduledAt ? undefined : minDateTime();

  useEffect(() => {
    if (!token) return;
    setLoadingData(true);
    Promise.all([
      apiService.getLeads(token),
      apiService.getProperties(token),
      apiService.getUsers(token)
    ]).then(([l, p, u]) => {
      setLeads(l);
      setProperties(p);
      setFieldAssociates(u.filter((user: any) => user.roleName === 'FieldAssociate' && user.isActive));
    }).catch(() => setError('Failed to load data'))
    .finally(() => setLoadingData(false));
  }, [token]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (leadRef.current && !leadRef.current.contains(e.target as Node)) setShowLeadDropdown(false);
      if (faRef.current && !faRef.current.contains(e.target as Node)) setShowFaDropdown(false);
      if (propRef.current && !propRef.current.contains(e.target as Node)) setShowPropDropdown(false);
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredLeads = leads
    .filter(l => l.name.toLowerCase().includes(searchLead.toLowerCase()))
    .slice(0, 15);

  const filteredFas = fieldAssociates
    .filter(fa => fa.fullName.toLowerCase().includes(searchFa.toLowerCase()))
    .slice(0, 15);

  const filteredProps = properties.filter(p =>
    p.ownerName.toLowerCase().includes(searchProp.toLowerCase()) ||
    p.locality.toLowerCase().includes(searchProp.toLowerCase()) ||
    p.propertyCode.toLowerCase().includes(searchProp.toLowerCase())
  ).slice(0, 20);

  const selectedLead = leads.find(l => l.id === Number(selectedLeadId));
  const selectedFa = fieldAssociates.find(fa => fa.id === Number(selectedFaId));

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setError(null);
    if (!selectedLeadId || !selectedFaId || !scheduledAt || selectedPropertyIds.length === 0 || !meetingPoint.trim()) {
      setError('Please fill in all required fields.'); return;
    }
    if (new Date(scheduledAt) <= new Date()) { setError('Cannot schedule in the past.'); return; }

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

  if (loadingData) {
    return (
      <div className="max-w-3xl mx-auto p-6 space-y-4">
        <div className="h-8 w-48 bg-gray-200 rounded animate-pulse" />
        {[1,2,3].map(i => <div key={i} className="h-20 bg-gray-100 rounded-xl animate-pulse" />)}
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Assign Field Visit</h1>
          <p className="text-gray-500 mt-0.5 text-sm">Schedule a site visit for a lead</p>
        </div>
        <Button variant="outline" onClick={() => navigate('/sitevisits')}>Cancel</Button>
      </div>

      <form onSubmit={onSubmit} className="space-y-4">
        {error && <Alert type="error" message={error} onClose={() => setError(null)} />}

        {/* Lead */}
        <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
          <div className="flex items-center gap-2 mb-3">
            <UserRound size={16} className="text-orange-500" />
            <span className="text-xs font-semibold text-gray-900 uppercase tracking-wider">Lead</span>
          </div>
          {selectedLead ? (
            <div className="flex items-center justify-between bg-orange-50 border border-orange-200 rounded-lg px-3 py-2 mb-2">
              <div>
                <span className="text-sm font-medium text-gray-900">{selectedLead.name}</span>
                <span className="text-xs text-gray-500 ml-2">{selectedLead.mobileNumber}</span>
              </div>
              <button type="button" onClick={() => { setSelectedLeadId(''); setSearchLead(''); }} className="text-gray-400 hover:text-red-500">
                <X size={15} />
              </button>
            </div>
          ) : null}
          <div ref={leadRef} className="relative">
            <div className="relative">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text" placeholder={selectedLead ? "" : "Search by name, phone..."}
                value={searchLead}
                onChange={e => { setSearchLead(e.target.value); setShowLeadDropdown(true); }}
                onFocus={() => setShowLeadDropdown(true)}
                className="w-full border border-gray-300 rounded-lg pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
            {showLeadDropdown && filteredLeads.length > 0 && (
              <div className="absolute z-10 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-lg max-h-48 overflow-y-auto">
                {filteredLeads.map(l => (
                  <button key={l.id} type="button" onClick={() => { setSelectedLeadId(String(l.id)); setSearchLead(''); setShowLeadDropdown(false); }}
                    className="w-full text-left px-3 py-2 hover:bg-orange-50 text-sm text-gray-700 transition-colors flex items-center justify-between">
                    <div>
                      <span className="font-medium">{l.name}</span>
                      <span className="text-xs text-gray-400 ml-2">{l.mobileNumber}</span>
                    </div>
                    {String(l.id) === selectedLeadId && <Check size={14} className="text-orange-500 shrink-0" />}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Field Associate */}
        <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
          <div className="flex items-center gap-2 mb-3">
            <Building2 size={16} className="text-orange-500" />
            <span className="text-xs font-semibold text-gray-900 uppercase tracking-wider">Field Associate</span>
          </div>
          {selectedFa ? (
            <div className="flex items-center justify-between bg-orange-50 border border-orange-200 rounded-lg px-3 py-2 mb-2">
              <div>
                <span className="text-sm font-medium text-gray-900">{selectedFa.fullName}</span>
                <span className="text-xs text-gray-500 ml-2">{selectedFa.mobileNumber}</span>
              </div>
              <button type="button" onClick={() => { setSelectedFaId(''); setSearchFa(''); }} className="text-gray-400 hover:text-red-500">
                <X size={15} />
              </button>
            </div>
          ) : null}
          <div ref={faRef} className="relative">
            <div className="relative">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text" placeholder={selectedFa ? "" : "Search by name, phone..."}
                value={searchFa}
                onChange={e => { setSearchFa(e.target.value); setShowFaDropdown(true); }}
                onFocus={() => setShowFaDropdown(true)}
                className="w-full border border-gray-300 rounded-lg pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
            {showFaDropdown && filteredFas.length > 0 && (
              <div className="absolute z-10 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-lg max-h-48 overflow-y-auto">
                {filteredFas.map(fa => (
                  <button key={fa.id} type="button" onClick={() => { setSelectedFaId(String(fa.id)); setSearchFa(''); setShowFaDropdown(false); }}
                    className="w-full text-left px-3 py-2 hover:bg-orange-50 text-sm text-gray-700 transition-colors flex items-center justify-between">
                    <div>
                      <span className="font-medium">{fa.fullName}</span>
                      <span className="text-xs text-gray-400 ml-2">{fa.mobileNumber}</span>
                    </div>
                    {String(fa.id) === selectedFaId && <Check size={14} className="text-orange-500 shrink-0" />}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Properties */}
        <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Building2 size={16} className="text-orange-500" />
              <span className="text-xs font-semibold text-gray-900 uppercase tracking-wider">Properties (1–3)</span>
            </div>
            <span className="text-xs text-gray-400">{selectedPropertyIds.length}/3 selected</span>
          </div>

          {selectedPropertyIds.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mb-3">
              {selectedPropertyIds.map(id => {
                const p = properties.find(pr => pr.id === id);
                if (!p) return null;
                return (
                  <span key={id} className="inline-flex items-center gap-1 bg-orange-50 border border-orange-200 rounded-full px-2.5 py-1 text-xs font-medium text-orange-700">
                    {p.ownerName}
                    <span className="text-gray-400">|</span>
                    <span className="text-gray-500">{p.propertyCode}</span>
                    <button type="button" onClick={() => setSelectedPropertyIds(prev => prev.filter(i => i !== id))} className="text-orange-400 hover:text-red-500 ml-0.5">
                      <X size={11} />
                    </button>
                  </span>
                );
              })}
            </div>
          )}

          <div ref={propRef} className="relative">
            <div className="relative">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search by owner, locality or code..."
                value={searchProp}
                onChange={e => { setSearchProp(e.target.value); setShowPropDropdown(true); }}
                onFocus={() => setShowPropDropdown(true)}
                className="w-full border border-gray-300 rounded-lg pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
            {showPropDropdown && filteredProps.length > 0 && (
              <div className="absolute z-10 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-lg max-h-48 overflow-y-auto">
                {filteredProps.map(p => {
                  const isSelected = selectedPropertyIds.includes(p.id);
                  const isDisabled = !isSelected && selectedPropertyIds.length >= 3;
                  return (
                    <button key={p.id} type="button" disabled={isDisabled}
                      onClick={() => setSelectedPropertyIds(prev => prev.includes(p.id) ? prev.filter(i => i !== p.id) : [...prev, p.id])}
                      className={`w-full text-left px-3 py-2 text-sm flex items-center justify-between transition-colors ${
                        isSelected ? 'bg-orange-50 text-orange-700' : isDisabled ? 'opacity-40 cursor-not-allowed text-gray-400' : 'text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <div className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                          isSelected ? 'bg-orange-500 border-orange-500' : 'border-gray-300'
                        }`}>
                          {isSelected && <Check size={11} className="text-white" />}
                        </div>
                        <div className="min-w-0">
                          <span className="font-medium truncate">{p.ownerName}</span>
                          <span className="text-xs text-gray-400 ml-1.5">{p.propertyCode}</span>
                        </div>
                      </div>
                      <span className="text-xs text-gray-400 shrink-0 ml-2">{p.locality}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Details */}
        <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-900 mb-1">Meeting Point *</label>
              <div className="relative">
                <MapPin size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input type="text" value={meetingPoint} onChange={e => setMeetingPoint(e.target.value)}
                  placeholder="e.g. Main entrance"
                  className="w-full border border-gray-300 rounded-lg pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-900 mb-1">Date & Time *</label>
              <div className="relative">
                <Calendar size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input type="datetime-local" value={scheduledAt} onChange={e => setScheduledAt(e.target.value)}
                  min={computedMin}
                  className="w-full border border-gray-300 rounded-lg pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500" />
              </div>
            </div>
          </div>
          <div className="mt-3">
            <label className="block text-xs font-semibold text-gray-900 mb-1">Remarks (optional)</label>
            <textarea value={remarks} onChange={e => setRemarks(e.target.value)}
              placeholder="Additional instructions..."
              rows={2}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 resize-none" />
          </div>
        </div>

        <Button type="submit" variant="primary" size="lg" className="w-full shadow-sm" isLoading={submitting}>
          Assign Visit
        </Button>
      </form>
    </div>
  );
}
