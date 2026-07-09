import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { apiService } from '../services/api';
import { ArrowLeft, CheckCircle, Clock, User, Home, MapPin, Camera, FileText, Building2, Phone, Calendar } from 'lucide-react';

function parseRemarks(text: string): { label: string; value: string }[] {
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  return lines.map(line => {
    const colonIdx = line.indexOf(':');
    if (colonIdx > 0) {
      return { label: line.slice(0, colonIdx).trim(), value: line.slice(colonIdx + 1).trim() };
    }
    const eqIdx = line.indexOf('=');
    if (eqIdx > 0) {
      return { label: line.slice(0, eqIdx).trim(), value: line.slice(eqIdx + 1).trim() };
    }
    const quoteIdx = line.indexOf('"');
    if (quoteIdx >= 0) {
      const before = line.slice(0, quoteIdx).replace(/[=:]/g, '').trim();
      const after = line.slice(quoteIdx).replace(/"/g, '');
      return { label: before || 'Note', value: after };
    }
    return { label: 'Note', value: line };
  });
}

function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
      <div className="flex items-center gap-2 text-gray-400 text-xs font-medium uppercase tracking-wider mb-1.5">
        {icon} {label}
      </div>
      <p className="text-sm font-semibold text-gray-900 whitespace-pre-line">{value}</p>
    </div>
  );
}

export default function VisitOutcomePage() {
  const { id } = useParams<{ id: string }>();
  const { token, user } = useAuth();
  const [data, setData] = useState<{ visit: any; media: any[] } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const role = user?.roleName ?? '';
  const showPhotos = role !== 'SalesAssociate';

  useEffect(() => {
    if (!token || !id) return;
    setLoading(true);
    apiService.getVisitOutcome(token, Number(id))
      .then(setData)
      .catch((e: any) => setError(e.message || 'Failed to load outcome'))
      .finally(() => setLoading(false));
  }, [token, id]);

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto space-y-5">
        <div className="h-6 w-48 bg-gray-200 rounded animate-pulse" />
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm space-y-4">
          {[1, 2, 3, 4].map(i => <div key={i} className="h-5 bg-gray-100 rounded animate-pulse" />)}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-4xl mx-auto">
        <div className="bg-red-50 border border-red-200 rounded-2xl p-8 text-center">
          <div className="w-14 h-14 mx-auto mb-4 rounded-full bg-red-100 flex items-center justify-center">
            <FileText size={24} className="text-red-500" />
          </div>
          <p className="text-red-800 font-semibold text-lg">Failed to load report</p>
          <p className="text-red-600 text-sm mt-1">{error}</p>
          <Link
            to="/sitevisits"
            className="inline-flex items-center gap-1.5 mt-4 px-4 py-2 text-sm font-medium text-red-700 bg-white border border-red-300 rounded-lg hover:bg-red-50 transition-colors"
          >
            <ArrowLeft size={15} /> Back to Site Visits
          </Link>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="max-w-4xl mx-auto">
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-8 text-center">
          <p className="text-amber-800 font-semibold">Report not found</p>
          <Link to="/sitevisits" className="text-amber-600 underline text-sm mt-1 inline-block">Back to Site Visits</Link>
        </div>
      </div>
    );
  }

  const { visit, media } = data;
  const fields = visit.remarks ? parseRemarks(visit.remarks) : [];

  const mediaByProperty: Record<number, any[]> = {};
  for (const m of media) {
    const pid = m.propertyId ?? 0;
    if (!mediaByProperty[pid]) mediaByProperty[pid] = [];
    mediaByProperty[pid].push(m);
  }

  const formatDate = (d: string) =>
    new Date(d).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  return (
    <div className="max-w-4xl mx-auto space-y-5 pb-10">

      {/* Back + header */}
      <div className="flex items-center gap-3">
        <Link
          to="/sitevisits"
          className="p-2 hover:bg-gray-100 rounded-xl transition-colors"
          aria-label="Back to visits"
        >
          <ArrowLeft size={20} className="text-gray-500" />
        </Link>
        <div>
          <h1 className="text-xl font-bold text-gray-900 tracking-tight">Visit Outcome Report</h1>
          <p className="text-sm text-gray-500">Completed visit summary — ID #{visit.id}</p>
        </div>
        <span className="ml-auto inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-700 border border-green-200">
          <CheckCircle size={13} />
          Completed
        </span>
      </div>

      {/* Visit details */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {visit.lead && (
            <StatCard
              icon={<User size={14} />}
              label="Lead"
              value={`${visit.lead.name}\n${visit.lead.mobileNumber ?? ''}`}
            />
          )}
          {visit.fieldAssociate && (
            <StatCard
              icon={<Building2 size={14} />}
              label="Field Associate"
              value={visit.fieldAssociate.fullName}
            />
          )}
          <StatCard
            icon={<Calendar size={14} />}
            label="Scheduled"
            value={formatDate(visit.scheduledAt)}
          />
          {visit.completedAt && (
            <StatCard
              icon={<CheckCircle size={14} />}
              label="Completed"
              value={formatDate(visit.completedAt)}
            />
          )}
        </div>

        {(visit.siteVisitProperties?.length > 0 || visit.meetingPoint) && (
          <div className="mt-4 pt-4 border-t border-gray-100">
            {visit.siteVisitProperties?.length > 0 && (
              <div className="flex items-start gap-2 text-sm text-gray-600 mb-1.5">
                <Home size={15} className="text-gray-400 mt-0.5 shrink-0" />
                <div>
                  <span className="font-medium text-gray-700">Properties:</span>{' '}
                  {visit.siteVisitProperties.map((svp: any, i: number) => (
                    <span key={svp.propertyId}>
                      {svp.property?.locality || `#${svp.propertyId}`}
                      {i < visit.siteVisitProperties.length - 1 ? ', ' : ''}
                    </span>
                  ))}
                </div>
              </div>
            )}
            {visit.meetingPoint && (
              <div className="flex items-start gap-2 text-sm text-gray-600">
                <MapPin size={15} className="text-gray-400 mt-0.5 shrink-0" />
                <div><span className="font-medium text-gray-700">Meeting Point:</span> {visit.meetingPoint}</div>
              </div>
            )}
          </div>
        )}

        {visit.latitude && visit.longitude && (
          <div className="mt-3 text-xs text-gray-400 flex items-center gap-1">
            <MapPin size={12} /> GPS: {Number(visit.latitude).toFixed(4)}, {Number(visit.longitude).toFixed(4)}
          </div>
        )}
      </div>

      {/* Outcome Report */}
      {fields.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center gap-2.5 mb-5">
            <div className="w-8 h-8 rounded-lg bg-orange-50 flex items-center justify-center">
              <FileText size={16} className="text-orange-600" />
            </div>
            <div>
              <h2 className="text-base font-bold text-gray-900">Outcome Report</h2>
              <p className="text-xs text-gray-400">Findings recorded by the Field Associate</p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
            {fields.map((f, i) => (
              <div key={i} className={`${i >= fields.length - (fields.length % 2 === 0 ? 2 : 1) ? (fields.length > 2 ? 'sm:col-span-2' : '') : ''}`}>
                <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">{f.label}</span>
                <p className="text-sm text-gray-800 mt-0.5 font-medium">{f.value}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Photos for OpsHead */}
      {showPhotos && media.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center gap-2.5 mb-4">
            <div className="w-8 h-8 rounded-lg bg-orange-50 flex items-center justify-center">
              <Camera size={16} className="text-orange-600" />
            </div>
            <div>
              <h2 className="text-base font-bold text-gray-900">Visit Photos</h2>
              <p className="text-xs text-gray-400">{media.length} photo{media.length > 1 ? 's' : ''} captured during visit</p>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {media.map((m: any) => (
              <a
                key={m.id}
                href={m.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group block rounded-xl overflow-hidden bg-gray-50 border border-gray-200 hover:border-orange-300 hover:shadow-md transition-all"
              >
                <div className="aspect-[4/3]">
                  <img src={m.url} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" loading="lazy" />
                </div>
              </a>
            ))}
          </div>
        </div>
      )}

      {/* SA photo notice */}
      {!showPhotos && media.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center gap-2.5 mb-1">
            <div className="w-8 h-8 rounded-lg bg-gray-50 flex items-center justify-center">
              <Camera size={16} className="text-gray-400" />
            </div>
            <p className="text-sm text-gray-500">
              {media.length} photo{media.length > 1 ? 's' : ''} captured during visit
              <span className="block text-xs text-gray-400">(photos are not available for your role)</span>
            </p>
          </div>
        </div>
      )}

      {/* Empty state */}
      {fields.length === 0 && !media.length && (
        <div className="bg-white rounded-2xl border border-gray-200 p-8 text-center shadow-sm">
          <div className="w-14 h-14 mx-auto mb-3 rounded-full bg-gray-50 flex items-center justify-center">
            <FileText size={24} className="text-gray-300" />
          </div>
          <p className="text-gray-500 font-medium">No outcome data recorded</p>
          <p className="text-gray-400 text-sm mt-0.5">This visit was marked complete but no report was submitted.</p>
        </div>
      )}

      {/* Bottom back link */}
      <div className="flex justify-start pt-1">
        <Link
          to="/sitevisits"
          className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-gray-600 bg-white border border-gray-300 rounded-xl hover:bg-gray-50 hover:border-gray-400 transition-colors shadow-sm"
        >
          <ArrowLeft size={15} /> All Site Visits
        </Link>
      </div>
    </div>
  );
}
