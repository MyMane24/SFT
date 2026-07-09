import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useSiteVisits } from '../hooks/useSiteVisits';
import { SiteVisit, SiteVisitStatusLabels } from '../types';
import { Card } from '../components/ui/Card';
import { Alert } from '../components/ui/Alert';
import { Button } from '../components/ui/Button';
import ScheduleVisitModal from '../components/ScheduleVisitModal';
import { apiService } from '../services/api';
import { MapPin, CheckCircle, Play, Clock, FileText, ArrowRight, Users } from 'lucide-react';

type Tab = 'active' | 'completed';

export default function SiteVisitsPage() {
  const { user, token } = useAuth();
  const { data: visits, isLoading, error, refetch } = useSiteVisits();
  const [tab, setTab] = useState<Tab>('active');
  const [showModal, setShowModal] = useState(false);
  const [actionLoading, setActionLoading] = useState<number | null>(null);

  const role = user?.roleName ?? '';
  const isFA = role === 'FieldAssociate';
  const isSA = role === 'SalesAssociate';
  const isAssigner = role === 'OpsHead' || role === 'Founder' || role === 'CRS' || role === 'SalesAssociate';

  const activeVisits = visits?.filter(v => v.status !== 4) ?? [];
  const completedVisits = visits?.filter(v => v.status === 4) ?? [];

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
      1: 'bg-yellow-100 text-yellow-800 border-yellow-200',
      2: 'bg-blue-100 text-blue-800 border-blue-200',
      3: 'bg-indigo-100 text-indigo-800 border-indigo-200',
      4: 'bg-green-100 text-green-800 border-green-200',
      5: 'bg-red-100 text-red-800 border-red-200',
    };
    return colors[status] || 'bg-gray-100 text-gray-800 border-gray-200';
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-64 bg-gray-200 rounded animate-pulse" />
        <Card><div className="space-y-4">{[1, 2, 3].map(i => <div key={i} className="h-20 bg-gray-100 rounded animate-pulse" />)}</div></Card>
      </div>
    );
  }

  if (error) {
    return <Alert type="error" title="Failed to load" message={error.message} />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
            {isFA ? 'My Visits' : 'Site Visits'}
          </h1>
          <p className="text-gray-500 mt-1 text-sm">
            {isFA ? 'Your assigned site visits' : isSA ? 'Schedule and track client visits' : 'Track and manage field operations'}
          </p>
        </div>
        {isAssigner && (
          <Button variant="primary" onClick={() => setShowModal(true)} className="shadow-sm">
            + Assign New Visit
          </Button>
        )}
      </div>

      {isFA && (
        <div className="bg-gradient-to-r from-blue-50 to-blue-100/60 border border-blue-200 rounded-xl px-5 py-3.5 text-sm text-blue-800 shadow-sm">
          <strong className="font-semibold">Tip:</strong> Start a visit when you arrive on-site, then complete it after showing the property.
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 border-b border-gray-200 pb-0.5">
        <button
          onClick={() => setTab('active')}
          className={`px-5 py-2.5 text-sm font-medium rounded-t-lg transition-all ${
            tab === 'active'
              ? 'bg-white text-orange-600 border-b-2 border-orange-500 shadow-sm'
              : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
          }`}
        >
          Active ({activeVisits.length})
        </button>
        <button
          onClick={() => setTab('completed')}
          className={`px-5 py-2.5 text-sm font-medium rounded-t-lg transition-all ${
            tab === 'completed'
              ? 'bg-white text-orange-600 border-b-2 border-orange-500 shadow-sm'
              : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
          }`}
        >
          Completed Reports ({completedVisits.length})
        </button>
      </div>

      {/* Active Tab */}
      {tab === 'active' && (
        <>
          {activeVisits.length > 0 ? (
            <div className="grid gap-3">
              {activeVisits.map((visit: SiteVisit) => (
                <div key={visit.id} className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 flex-wrap">
                        <span className={`inline-flex items-center gap-1 px-3 py-0.5 text-xs font-semibold rounded-full border ${statusBadge(visit.status)}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${
                            visit.status === 1 ? 'bg-yellow-500' :
                            visit.status === 2 ? 'bg-blue-500' :
                            visit.status === 3 ? 'bg-indigo-500' : 'bg-gray-500'
                          }`} />
                          {SiteVisitStatusLabels[visit.status] ?? 'Unknown'}
                        </span>
                        <span className="text-xs text-gray-400 flex items-center gap-1">
                          <Clock size={12} />
                          {new Date(visit.scheduledAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <div className="mt-3 space-y-1">
                        {visit.lead && (
                          <p className="text-sm text-gray-700">
                            <span className="font-medium">Lead:</span> {visit.lead.name} <span className="text-gray-400">({visit.lead.mobileNumber})</span>
                          </p>
                        )}
                        {visit.fieldAssociate && (
                          <p className="text-sm text-gray-600 flex items-center gap-1.5">
                            <Users size={14} className="text-gray-400" />
                            <span className="font-medium">FA:</span> {visit.fieldAssociate.fullName}
                          </p>
                        )}
                        {visit.siteVisitProperties && visit.siteVisitProperties.length > 0 && (
                          <p className="text-sm text-gray-600">
                            <span className="font-medium">Properties:</span>{' '}
                            {visit.siteVisitProperties.map((svp, i) => (
                              <span key={svp.propertyId}>
                                {svp.property?.locality || `#${svp.propertyId}`}{i < visit.siteVisitProperties.length - 1 ? ', ' : ''}
                              </span>
                            ))}
                          </p>
                        )}
                      </div>
                      {visit.meetingPoint && (
                        <p className="text-xs text-gray-400 mt-2 flex items-center gap-1">
                          <MapPin size={12} /> Meet: {visit.meetingPoint}
                        </p>
                      )}
                    </div>

                    <div className="flex-shrink-0 flex items-start gap-2">
                      {isFA && visit.status === 1 && (
                        <Button
                          onClick={() => handleStart(visit.id)}
                          variant="primary"
                          size="sm"
                          isLoading={actionLoading === visit.id}
                          className="whitespace-nowrap shadow-sm"
                        >
                          <Play size={14} /> Start
                        </Button>
                      )}
                      {isFA && visit.status === 3 && (
                        <Button
                          onClick={() => handleComplete(visit.id)}
                          variant="primary"
                          size="sm"
                          isLoading={actionLoading === visit.id}
                          className="whitespace-nowrap !bg-green-600 hover:!bg-green-700 shadow-sm"
                        >
                          <CheckCircle size={14} /> Complete
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <Card>
              <div className="text-center py-16 px-4">
                <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gray-100 flex items-center justify-center">
                  <Clock size={28} className="text-gray-400" />
                </div>
                <p className="text-gray-500 font-medium">No active visits</p>
                <p className="text-gray-400 text-sm mt-1">All visits have been completed.</p>
              </div>
            </Card>
          )}
        </>
      )}

      {/* Completed Tab */}
      {tab === 'completed' && (
        <>
          {completedVisits.length > 0 ? (
            <div className="grid gap-3">
              {completedVisits.map((visit: SiteVisit) => (
                <div key={visit.id} className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 flex-wrap">
                        <span className="inline-flex items-center gap-1 px-3 py-0.5 text-xs font-semibold rounded-full bg-green-50 text-green-700 border border-green-200">
                          <CheckCircle size={12} />
                          Completed
                        </span>
                        <span className="text-xs text-gray-400 flex items-center gap-1">
                          <FileText size={12} />
                          Report #{visit.id}
                        </span>
                        <span className="text-xs text-gray-400 flex items-center gap-1">
                          <Clock size={12} />
                          {visit.completedAt
                            ? new Date(visit.completedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
                            : new Date(visit.scheduledAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
                          }
                        </span>
                      </div>
                      <div className="mt-3 space-y-1">
                        {visit.lead && (
                          <p className="text-sm text-gray-700">
                            <span className="font-medium">Lead:</span> {visit.lead.name} <span className="text-gray-400">({visit.lead.mobileNumber})</span>
                          </p>
                        )}
                        {visit.fieldAssociate && (
                          <p className="text-sm text-gray-600 flex items-center gap-1.5">
                            <Users size={14} className="text-gray-400" />
                            <span className="font-medium">FA:</span> {visit.fieldAssociate.fullName}
                          </p>
                        )}
                        {visit.siteVisitProperties && visit.siteVisitProperties.length > 0 && (
                          <p className="text-sm text-gray-600">
                            <span className="font-medium">Properties:</span>{' '}
                            {visit.siteVisitProperties.map((svp, i) => (
                              <span key={svp.propertyId}>
                                {svp.property?.locality || `#${svp.propertyId}`}{i < visit.siteVisitProperties.length - 1 ? ', ' : ''}
                              </span>
                            ))}
                          </p>
                        )}
                      </div>
                    </div>

                    <Link
                      to={`/sitevisits/${visit.id}/outcome`}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg bg-orange-50 text-orange-700 border border-orange-200 hover:bg-orange-100 transition-colors whitespace-nowrap shadow-sm"
                    >
                      View Report <ArrowRight size={15} />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <Card>
              <div className="text-center py-16 px-4">
                <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gray-100 flex items-center justify-center">
                  <FileText size={28} className="text-gray-400" />
                </div>
                <p className="text-gray-500 font-medium">No completed reports yet</p>
                <p className="text-gray-400 text-sm mt-1">Completed visit outcomes will appear here.</p>
              </div>
            </Card>
          )}
        </>
      )}

      {showModal && (
        <ScheduleVisitModal onClose={() => setShowModal(false)} onSuccess={() => { setShowModal(false); refetch(); }} />
      )}
    </div>
  );
}
