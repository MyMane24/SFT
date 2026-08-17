import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useLeads } from '../hooks/useLeads';
import { Lead, LeadStatusLabels, LeadTypeLabels, LeadQualityLabels } from '../types';
import { Card } from '../components/ui/Card';
import { Alert } from '../components/ui/Alert';
import { Button } from '../components/ui/Button';
import AddLeadModal from '../components/AddLeadModal';
import { PhoneCall, Star, Clock, UserCheck, ChevronRight } from 'lucide-react';

export default function LeadsPage() {
  const { user } = useAuth();
  const { data: leads, isLoading, error, refetch } = useLeads();
  const navigate = useNavigate();
  const [showModal, setShowModal] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [leadTypeFilter, setLeadTypeFilter] = useState('');
  const [qualityFilter, setQualityFilter] = useState('');

  const role = user?.roleName ?? '';
  const isOpsHead = role === 'Founder';

  function handleSearch() {
    const params: Record<string, string> = {};
    if (search.trim()) params.search = search.trim();
    if (statusFilter) params.status = statusFilter;
    if (leadTypeFilter) params.leadType = leadTypeFilter;
    if (qualityFilter) params.quality = qualityFilter;
    refetch(params);
  }

  const statusColor = (status: number) => {
    if (status >= 9) return 'bg-green-100 text-green-800';
    if (status >= 6) return 'bg-blue-100 text-blue-800';
    if (status >= 4) return 'bg-yellow-100 text-yellow-800';
    return 'bg-gray-100 text-gray-800';
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            {'All Leads'}
          </h1>
          <p className="text-gray-600 mt-1">
            Manage all sales leads and prospects
          </p>
        </div>
        {(isOpsHead) && (
          <Button variant="primary" size="lg" onClick={() => setShowModal(true)}>
            + Add Lead
          </Button>
        )}
      </div>

      <div className="flex gap-4 flex-wrap">
        <input
          type="text"
          placeholder="Search by name, mobile, city, lead ID..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleSearch()}
          className="flex-1 min-w-[200px] px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <select
          value={leadTypeFilter}
          onChange={e => setLeadTypeFilter(e.target.value)}
          className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900"
        >
          <option value="">All Types</option>
          {Object.entries(LeadTypeLabels).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
        <select
          value={qualityFilter}
          onChange={e => setQualityFilter(e.target.value)}
          className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900"
        >
          <option value="">All Quality</option>
          {Object.entries(LeadQualityLabels).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
          className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900"
        >
          <option value="">All Status</option>
          {Object.entries(LeadStatusLabels).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
        <Button variant="secondary" size="md" onClick={handleSearch}>Search</Button>
      </div>

      {isLoading ? (
        <Card><div className="space-y-4">{[1, 2, 3].map(i => <div key={i} className="h-16 bg-gray-200 rounded animate-pulse" />)}</div></Card>
      ) : error ? (
        <Alert type="error" title="Failed to load" message={error.message} />
      ) : leads && leads.length > 0 ? (
        <div className="grid gap-4">
          {leads.map((lead: Lead) => (
            <Card
              key={lead.id}
              onClick={() => navigate(`/lead/${lead.id}`)}
              className="cursor-pointer hover:shadow-md hover:border-blue-200 transition-all duration-200"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3">
                    <h3 className="font-semibold text-gray-900">{lead.name}</h3>
                    <span className="text-xs text-gray-400">{lead.leadNumber}</span>
                    {isOpsHead && lead.assignedToUserId && (
                      <span className="text-xs text-blue-600 flex items-center gap-1">
                        <UserCheck size={12} /> Assigned
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-gray-600 mt-1">{lead.mobileNumber}</p>
                  <p className="text-xs text-gray-500">
                    {LeadTypeLabels[lead.leadType] ?? 'Lead'}
                    {lead.quality ? <span className="inline-flex items-center gap-0.5 ml-1"><Star size={10} className="text-yellow-500" />{LeadQualityLabels[lead.quality]}</span> : ''}
                    {lead.city ? ` • ${lead.city}` : ''}
                    {lead.budget ? ` • ₹${Number(lead.budget).toLocaleString()}` : ''}
                    {lead.sourceChannel ? ` • ${lead.sourceChannel}` : ''}
                  </p>
                  <div className="flex items-center gap-4 mt-3">
                    <span className={`inline-block px-3 py-1 text-xs font-medium rounded-full ${statusColor(lead.status)}`}>
                      {LeadStatusLabels[lead.status] ?? 'Unknown'}
                    </span>
                    <span className="text-xs text-gray-500 flex items-center gap-1">
                      <Clock size={12} />
                      {new Date(lead.createdAt).toLocaleDateString()}
                    </span>
                    {lead.followUpDate && (
                      <span className="text-xs text-orange-600 flex items-center gap-1">
                        <PhoneCall size={12} /> Follow-up: {new Date(lead.followUpDate).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2 ml-4">
                  {lead.quality === 3 && <span className="px-2 py-1 text-xs font-bold rounded bg-red-100 text-red-700">HOT</span>}
                  <Button variant="primary" size="sm" onClick={(e) => { e.stopPropagation(); navigate(`/lead/${lead.id}`); }}>
                    View <ChevronRight size={14} />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card><div className="text-center py-12">
          <p className="text-gray-600">No leads found.</p>
          {(isOpsHead) && (
            <Button variant="primary" size="md" className="mt-4" onClick={() => setShowModal(true)}>
              + Add Lead
            </Button>
          )}
        </div></Card>
      )}

      {showModal && (
        <AddLeadModal onClose={() => setShowModal(false)} onSuccess={() => { setShowModal(false); refetch(); }} />
      )}
    </div>
  );
}
