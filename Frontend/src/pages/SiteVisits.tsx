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
import {
  MapPin, CheckCircle, Play, Clock, FileText, ArrowRight, User,
  Calendar, Building2, ChevronRight, Plus,
} from 'lucide-react';

type Tab = 'active' | 'completed';

const STATUS_STYLES: Record<number, { bg: string; dot: string; label: string }> = {
  1: { bg: 'bg-amber-50 text-amber-700 border-amber-200', dot: 'bg-amber-500', label: 'Scheduled' },
  2: { bg: 'bg-blue-50 text-blue-700 border-blue-200', dot: 'bg-blue-500', label: 'Assigned' },
  3: { bg: 'bg-indigo-50 text-indigo-700 border-indigo-200', dot: 'bg-indigo-500', label: 'In Progress' },
  4: { bg: 'bg-green-50 text-green-700 border-green-200', dot: 'bg-green-500', label: 'Completed' },
  5: { bg: 'bg-red-50 text-red-700 border-red-200', dot: 'bg-red-500', label: 'Cancelled' },
};

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

function formatShortDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
  });
}

function VisitCard({
  visit,
  actions,
}: {
  visit: SiteVisit;
  actions?: React.ReactNode;
}) {
  const st = STATUS_STYLES[visit.status] || STATUS_STYLES[1];
  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-all duration-200">
      {/* Top accent bar */}
      <div className={`h-1 rounded-t-xl ${visit.status === 4 ? 'bg-green-400' : 'bg-orange-400'}`} />

      <div className="p-5">
        {/* Row 1: Status + Date */}
        <div className="flex items-center justify-between gap-3 mb-3">
          <span className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-full border ${st.bg}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
            {SiteVisitStatusLabels[visit.status] ?? 'Unknown'}
          </span>
          <span className="text-xs text-gray-400 flex items-center gap-1.5 shrink-0">
            <Calendar size={13} />
            {formatDate(visit.scheduledAt)}
          </span>
        </div>

        {/* Row 2: Lead + FA */}
        <div className="space-y-1.5 mb-3">
          {visit.lead && (
            <div className="flex items-center gap-2 text-sm">
              <User size={14} className="text-gray-400 shrink-0" />
              <span className="font-medium text-gray-900">{visit.lead.name}</span>
              <span className="text-gray-400">{visit.lead.mobileNumber}</span>
            </div>
          )}
          {visit.fieldAssociate && (
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <Building2 size={14} className="text-gray-400 shrink-0" />
              <span>FA: {visit.fieldAssociate.fullName}</span>
            </div>
          )}
        </div>

        {/* Row 3: Properties + Meeting Point */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500">
          {visit.siteVisitProperties && visit.siteVisitProperties.length > 0 && (
            <span className="flex items-center gap-1">
              <MapPin size={12} className="shrink-0" />
              {visit.siteVisitProperties.map((svp, i) => (
                <span key={svp.propertyId}>
                  {svp.property?.locality || `#${svp.propertyId}`}
                  {i < visit.siteVisitProperties.length - 1 && <span className="mx-0.5 text-gray-300">·</span>}
                </span>
              ))}
            </span>
          )}
          {visit.meetingPoint && (
            <span className="flex items-center gap-1 text-gray-400">
              <MapPin size={12} className="shrink-0" />
              Meet: {visit.meetingPoint}
            </span>
          )}
        </div>

        {/* Row 4: Assigned by */}
        {visit.assignedBy && (
          <div className="mt-2.5 pt-2.5 border-t border-gray-100 flex items-center gap-1.5 text-xs text-gray-400">
            <User size={12} className="shrink-0" />
            Assigned by <span className="font-medium text-gray-500">{visit.assignedBy.fullName}</span>
            {visit.assignedBy.roleName && (
              <span className="bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded text-[10px] font-medium">
                {visit.assignedBy.roleName}
              </span>
            )}
          </div>
        )}

        {/* Actions */}
        {actions && (
          <div className="mt-3 pt-3 border-t border-gray-100 flex justify-end gap-2">
            {actions}
          </div>
        )}
      </div>
    </div>
  );
}

export default function SiteVisitsPage() {
  const { user, token } = useAuth();
  const { data: visits, isLoading, error, refetch } = useSiteVisits();
  const [tab, setTab] = useState<Tab>('active');
  const [showModal, setShowModal] = useState(false);
  const [actionLoading, setActionLoading] = useState<number | null>(null);

  const role = user?.roleName ?? '';
  const isFA = role === 'FieldAssociate';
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

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-64 bg-gray-200 rounded animate-pulse" />
        <Card><div className="space-y-4">{[1, 2, 3].map(i => <div key={i} className="h-24 bg-gray-100 rounded animate-pulse" />)}</div></Card>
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
            {isFA ? 'Your assigned site visits' : 'Track, assign, and review field visits'}
          </p>
        </div>
        {isAssigner && (
          <Button variant="primary" onClick={() => setShowModal(true)} className="shadow-sm">
            <Plus size={16} /> Assign New Visit
          </Button>
        )}
      </div>

      {isFA && (
        <div className="bg-gradient-to-r from-blue-50 to-blue-100/60 border border-blue-200 rounded-xl px-5 py-3.5 text-sm text-blue-800 shadow-sm">
          <strong className="font-semibold">Tip:</strong> Start a visit when you arrive on-site, then complete it after showing the property.
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 border-b border-gray-200">
        <button
          onClick={() => setTab('active')}
          className={`px-5 py-2.5 text-sm font-medium relative transition-colors ${
            tab === 'active'
              ? 'text-orange-600'
              : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          Active ({activeVisits.length})
          {tab === 'active' && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-orange-500 rounded-full" />}
        </button>
        <button
          onClick={() => setTab('completed')}
          className={`px-5 py-2.5 text-sm font-medium relative transition-colors ${
            tab === 'completed'
              ? 'text-orange-600'
              : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          Completed Reports ({completedVisits.length})
          {tab === 'completed' && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-orange-500 rounded-full" />}
        </button>
      </div>

      {/* Active Tab */}
      {tab === 'active' && (
        <>
          {activeVisits.length > 0 ? (
            <div className="grid gap-3">
              {activeVisits.map((visit) => (
                <VisitCard
                  key={visit.id}
                  visit={visit}
                  actions={
                    <>
                      {isFA && (visit.status === 1 || visit.status === 2) && (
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
                    </>
                  }
                />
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
              {completedVisits.map((visit) => (
                <VisitCard
                  key={visit.id}
                  visit={visit}
                  actions={
                    <Link
                      to={`/sitevisits/${visit.id}/outcome`}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg bg-orange-50 text-orange-700 border border-orange-200 hover:bg-orange-100 transition-colors whitespace-nowrap shadow-sm"
                    >
                      View Report <ChevronRight size={15} />
                    </Link>
                  }
                />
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
