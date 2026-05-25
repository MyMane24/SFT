import React, { useState } from 'react';
import { useSiteVisits } from '../hooks/useSiteVisits';
import { SiteVisit, SiteVisitStatusLabels } from '../types';
import { Card } from '../components/ui/Card';
import { Alert } from '../components/ui/Alert';
import { Button } from '../components/ui/Button';
import ScheduleVisitModal from '../components/ScheduleVisitModal';

export default function SiteVisitsPage() {
  const { data: visits, isLoading, error, refetch } = useSiteVisits();
  const [filter, setFilter] = useState<string>('');
  const [showModal, setShowModal] = useState(false);

  const filtered = visits
    ? filter ? visits.filter(v => SiteVisitStatusLabels[v.status]?.toLowerCase().includes(filter.toLowerCase())) : visits
    : [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Site Visits</h1>
          <p className="text-gray-600 mt-1">Track and manage field operations</p>
        </div>
        <div className="flex gap-3">
          <input
            type="text"
            placeholder="Filter by status..."
            value={filter}
            onChange={e => setFilter(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 w-64"
          />
          <Button variant="primary" size="lg" onClick={() => setShowModal(true)}>
            + Schedule Visit
          </Button>
        </div>
      </div>

      {isLoading ? (
        <Card><div className="space-y-4">{[1, 2, 3].map(i => <div key={i} className="h-16 bg-gray-200 rounded animate-pulse" />)}</div></Card>
      ) : error ? (
        <Alert type="error" title="Failed to load" message={error.message} />
      ) : filtered.length > 0 ? (
        <div className="grid gap-4">
          {filtered.map((visit: SiteVisit) => (
            <Card key={visit.id}>
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3">
                    <span className={`inline-block px-3 py-1 text-xs font-medium rounded-full ${
                      visit.status === 4 ? 'bg-green-100 text-green-800' :
                      visit.status === 3 ? 'bg-blue-100 text-blue-800' :
                      visit.status === 5 ? 'bg-red-100 text-red-800' :
                      'bg-yellow-100 text-yellow-800'
                    }`}>
                      {SiteVisitStatusLabels[visit.status] ?? 'Unknown'}
                    </span>
                    <span className="text-sm text-gray-500">
                      {new Date(visit.scheduledAt).toLocaleString()}
                    </span>
                  </div>
                  <div className="mt-2 text-sm text-gray-600">
                    {visit.lead && <span>Lead: {visit.lead.name} ({visit.lead.mobileNumber})</span>}
                    {visit.fieldAssociate && <span className="ml-4">Assigned: {visit.fieldAssociate.fullName}</span>}
                  </div>
                  {visit.remarks && <p className="text-sm text-gray-500 mt-1">{visit.remarks}</p>}
                  {visit.latitude && visit.longitude && (
                    <p className="text-xs text-gray-400 mt-1">GPS: {visit.latitude}, {visit.longitude}</p>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card><div className="text-center py-12">
          <p className="text-gray-600">No site visits found.</p>
          <Button variant="primary" size="md" className="mt-4" onClick={() => setShowModal(true)}>
            + Schedule Visit
          </Button>
        </div></Card>
      )}

      {showModal && (
        <ScheduleVisitModal onClose={() => setShowModal(false)} onSuccess={() => { setShowModal(false); refetch(); }} />
      )}
    </div>
  );
}