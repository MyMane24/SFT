import React, { useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { useSiteVisits } from '../hooks/useSiteVisits';
import { SiteVisit, SiteVisitStatusLabels } from '../types';
import { Card } from '../components/ui/Card';
import { Alert } from '../components/ui/Alert';
import { Button } from '../components/ui/Button';
import ScheduleVisitModal from '../components/ScheduleVisitModal';
import { apiService } from '../services/api';
import { MapPin, CheckCircle, Play, Clock } from 'lucide-react';

export default function SiteVisitsPage() {
  const { user, token } = useAuth();
  const { data: visits, isLoading, error, refetch } = useSiteVisits();
  const [filter, setFilter] = useState<string>('');
  const [showModal, setShowModal] = useState(false);
  const [actionLoading, setActionLoading] = useState<number | null>(null);

  const role = user?.roleName ?? '';
  const isFA = role === 'FieldAssociate';
  const isSA = role === 'SalesAssociate';
  const isAssigner = role === 'OpsHead' || role === 'Founder' || role === 'CRS';

  const filtered = visits
    ? filter
      ? visits.filter(v => SiteVisitStatusLabels[v.status]?.toLowerCase().includes(filter.toLowerCase()))
      : visits
    : [];

  const handleStart = async (id: number) => {
    if (!token) return;
    setActionLoading(id);
    try {
      await apiService.startSiteVisit(token, id);
      refetch();
    } catch (err) {
      console.error(err);
    } finally {
      setActionLoading(null);
    }
  };

  const handleComplete = async (id: number) => {
    if (!token) return;
    setActionLoading(id);
    try {
      await apiService.completeSiteVisit(token, id, {
        remarks: 'Visit completed',
        latitude: null,
        longitude: null,
      });
      refetch();
    } catch (err) {
      console.error(err);
    } finally {
      setActionLoading(null);
    }
  };

  const statusBadge = (status: number) => {
    const colors: Record<number, string> = {
      1: 'bg-yellow-100 text-yellow-800',
      2: 'bg-blue-100 text-blue-800',
      3: 'bg-indigo-100 text-indigo-800',
      4: 'bg-green-100 text-green-800',
      5: 'bg-red-100 text-red-800',
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            {isFA ? 'My Visits' : 'Site Visits'}
          </h1>
          <p className="text-gray-600 mt-1">
            {isFA ? 'Your assigned site visits' : isSA ? 'Schedule and track client visits' : 'Track and manage field operations'}
          </p>
        </div>
        <div className="flex gap-3">
          <input
            type="text"
            placeholder="Filter by status..."
            value={filter}
            onChange={e => setFilter(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 w-64"
          />
          {isAssigner && (
            <Button variant="primary" size="lg" onClick={() => setShowModal(true)}>
              + Assign Visit
            </Button>
          )}
        </div>
      </div>

      {isFA && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg px-4 py-3 text-sm text-blue-800">
          <strong>Tip:</strong> Start a visit when you arrive on-site, then complete it after showing the property.
        </div>
      )}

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
                    <span className={`inline-block px-3 py-1 text-xs font-medium rounded-full ${statusBadge(visit.status)}`}>
                      {SiteVisitStatusLabels[visit.status] ?? 'Unknown'}
                    </span>
                    <span className="text-sm text-gray-500 flex items-center gap-1">
                      <Clock size={14} />
                      {new Date(visit.scheduledAt).toLocaleString()}
                    </span>
                  </div>
                  <div className="mt-2 text-sm text-gray-600">
                    {visit.lead && <span>Lead: {visit.lead.name} ({visit.lead.mobileNumber})</span>}
                    {visit.fieldAssociate && <span className="ml-4">FA: {visit.fieldAssociate.fullName}</span>}
                    {visit.siteVisitProperties && visit.siteVisitProperties.length > 0 && (
                      <div className="mt-1">
                        <span>Properties: {visit.siteVisitProperties.map((svp, i) => (
                          <span key={svp.propertyId}>{svp.property?.locality || `#${svp.propertyId}`}{i < visit.siteVisitProperties.length - 1 ? ', ' : ''}</span>
                        ))}</span>
                      </div>
                    )}
                  </div>
                  {visit.meetingPoint && <p className="text-sm text-gray-500 mt-1">Meet: {visit.meetingPoint}</p>}
                  {visit.remarks && <p className="text-sm text-gray-500 mt-1">{visit.remarks}</p>}
                  {visit.latitude && visit.longitude && (
                    <p className="text-xs text-gray-400 mt-1 flex items-center gap-1">
                      <MapPin size={12} /> GPS: {visit.latitude.toFixed(4)}, {visit.longitude.toFixed(4)}
                    </p>
                  )}
                </div>

                {/* FA Actions */}
                {isFA && visit.status === 1 && (
                  <div className="flex gap-2 ml-4">
                    <Button
                      onClick={() => handleStart(visit.id)}
                      variant="primary"
                      size="sm"
                      isLoading={actionLoading === visit.id}
                      className="flex items-center gap-1"
                    >
                      <Play size={14} /> Start
                    </Button>
                  </div>
                )}
                {isFA && visit.status === 3 && (
                  <div className="flex gap-2 ml-4">
                    <Button
                      onClick={() => handleComplete(visit.id)}
                      variant="primary"
                      size="sm"
                      isLoading={actionLoading === visit.id}
                      className="flex items-center gap-1 !bg-green-600 hover:!bg-green-700"
                    >
                      <CheckCircle size={14} /> Complete
                    </Button>
                  </div>
                )}
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card><div className="text-center py-12">
          <p className="text-gray-600">
            {isFA ? 'No visits assigned to you.' : 'No site visits found.'}
          </p>
          {isAssigner && (
            <Button variant="primary" size="md" className="mt-4" onClick={() => setShowModal(true)}>
              + Assign Visit
            </Button>
          )}
        </div></Card>
      )}

      {showModal && (
        <ScheduleVisitModal onClose={() => setShowModal(false)} onSuccess={() => { setShowModal(false); refetch(); }} />
      )}
    </div>
  );
}
