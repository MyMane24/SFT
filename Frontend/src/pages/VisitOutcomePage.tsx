import React, { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { apiService } from '../services/api';
import {
  ArrowLeft, CheckCircle, Clock, User, Home, MapPin, Camera, FileText,
  Building2, Calendar, ThumbsUp, MessageSquare, ShieldCheck, Star,
  XCircle, HelpCircle, ChevronRight, X, ChevronLeft,
} from 'lucide-react';

/* ───────── Structured remark parser ───────── */

interface StructuredReport {
  interest: string | null;
  topChoice: string | null;
  requirements: string | null;
  summary: string | null;
  propertyFeedbacks: PropertyFeedback[];
}

interface PropertyFeedback {
  propertyName: string;
  reaction: string;
  likes: string;
  concerns: string;
  proceed: string;
}

function parseStructuredReport(text: string): StructuredReport {
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  const report: StructuredReport = {
    interest: null,
    topChoice: null,
    requirements: null,
    summary: null,
    propertyFeedbacks: [],
  };

  const PROP_FB_RE = /^(.+?):\s*(Interested|Not Interested|Maybe)\s+Likes="(.*?)"\s+Concerns="(.*?)"\s+Proceed=(Yes|No)$/;

  for (const line of lines) {
    const fbMatch = line.match(PROP_FB_RE);
    if (fbMatch) {
      report.propertyFeedbacks.push({
        propertyName: fbMatch[1].trim(),
        reaction: fbMatch[2],
        likes: fbMatch[3].replace(/^["']|["']$/g, '').trim() || '-',
        concerns: fbMatch[4].replace(/^["']|["']$/g, '').trim() || '-',
        proceed: fbMatch[5],
      });
      continue;
    }

    const [key, ...rest] = line.split(':');
    const value = rest.join(':').trim();
    const lowerKey = key.trim().toLowerCase();

    switch (lowerKey) {
      case 'interest':
        report.interest = value;
        break;
      case 'top':
        report.topChoice = value;
        break;
      case 'req':
        report.requirements = value;
        break;
      case 'summary':
        report.summary = value;
        break;
    }
  }

  return report;
}

/* ───────── Interest badge helpers ───────── */

const INTEREST_STYLES: Record<string, { bg: string; text: string; icon: React.ReactNode }> = {
  High: { bg: 'bg-green-50 border-green-200', text: 'text-green-700', icon: <ThumbsUp size={14} /> },
  Medium: { bg: 'bg-blue-50 border-blue-200', text: 'text-blue-700', icon: <ShieldCheck size={14} /> },
  Low: { bg: 'bg-orange-50 border-orange-200', text: 'text-orange-700', icon: <HelpCircle size={14} /> },
  'Not Interested': { bg: 'bg-red-50 border-red-200', text: 'text-red-700', icon: <XCircle size={14} /> },
};

/* ───────── Property feedback card ───────── */

function FeedbackCard({ fb }: { fb: PropertyFeedback }) {
  const isPositive = fb.reaction === 'Interested';
  const borderColor = isPositive ? 'border-green-200' : fb.reaction === 'Maybe' ? 'border-amber-200' : 'border-red-200';
  const headerBg = isPositive ? 'bg-green-50' : fb.reaction === 'Maybe' ? 'bg-amber-50' : 'bg-red-50';
  const iconColor = isPositive ? 'text-green-600' : fb.reaction === 'Maybe' ? 'text-amber-600' : 'text-red-600';

  return (
    <div className={`rounded-xl border ${borderColor} overflow-hidden`}>
      <div className={`${headerBg} px-4 py-2.5 flex items-center justify-between`}>
        <span className="font-semibold text-sm text-gray-900">{fb.propertyName}</span>
        <span className={`inline-flex items-center gap-1 text-xs font-semibold ${iconColor}`}>
          {fb.reaction}
        </span>
      </div>
      <div className="p-4 space-y-3">
        {fb.likes !== '-' && (
          <div>
            <span className="text-xs font-semibold text-green-700 uppercase tracking-wider flex items-center gap-1 mb-1">
              <ThumbsUp size={12} /> Likes
            </span>
            <p className="text-sm text-gray-700">{fb.likes}</p>
          </div>
        )}
        {fb.concerns !== '-' && (
          <div>
            <span className="text-xs font-semibold text-red-600 uppercase tracking-wider flex items-center gap-1 mb-1">
              <XCircle size={12} /> Concerns
            </span>
            <p className="text-sm text-gray-700">{fb.concerns}</p>
          </div>
        )}
        {fb.proceed && (
          <div className="pt-2 border-t border-gray-100">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Proceed</span>
            <span className={`ml-2 text-sm font-semibold ${fb.proceed === 'Yes' ? 'text-green-600' : 'text-red-600'}`}>
              {fb.proceed === 'Yes' ? 'Yes' : 'No'}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

/* ───────── Stat card ───────── */

function StatCard({ icon, label, value, className = '' }: { icon: React.ReactNode; label: string; value: string; className?: string }) {
  return (
    <div className={`bg-gray-50 rounded-xl p-4 border border-gray-100 ${className}`}>
      <div className="flex items-center gap-2 text-gray-400 text-xs font-medium uppercase tracking-wider mb-1.5">
        {icon} {label}
      </div>
      <p className="text-sm font-semibold text-gray-900 whitespace-pre-line">{value}</p>
    </div>
  );
}

/* ───────── Property card (shortlisted) ───────── */

function PropertyCard({ property }: { property: any }) {
  const formatPrice = (p: number) =>
    p >= 10000000
      ? `₹${(p / 10000000).toFixed(1)}Cr`
      : p >= 100000
        ? `₹${(p / 100000).toFixed(0)}L`
        : `₹${p.toLocaleString('en-IN')}`;

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 hover:shadow-sm transition-shadow">
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-semibold text-gray-900">{property.propertyCode || `Property #${property.id}`}</span>
        <span className="text-xs text-gray-400">{property.type || '—'}</span>
      </div>
      <p className="text-xs text-gray-500 mb-2">{property.locality || '—'}</p>
      <div className="flex items-center gap-3 text-xs text-gray-600">
        {property.price && <span>{formatPrice(property.price)}</span>}
        {property.bedrooms && <span>{property.bedrooms} BHK</span>}
        {property.areaSqFt && <span>{property.areaSqFt} sqft</span>}
      </div>
    </div>
  );
}

/* ───────── Main component ───────── */

export default function VisitOutcomePage() {
  const { id } = useParams<{ id: string }>();
  const { token, user } = useAuth();
  const role = user?.roleName ?? '';
  const showPhotos = role === 'OpsHead';
  const [data, setData] = useState<{ visit: any; media: any[] } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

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
  const report = visit.remarks ? parseStructuredReport(visit.remarks) : null;
  const hasStructuredReport = report && (report.interest || report.summary || report.propertyFeedbacks.length > 0);

  /* Build property lookup from siteVisitProperties */
  const propertyLookup: Record<string, any> = {};
  for (const svp of visit.siteVisitProperties || []) {
    const p = svp.property;
    if (p) {
      propertyLookup[p.propertyCode || `Property #${p.id}`] = p;
      propertyLookup[String(p.id)] = p;
    }
  }

  /* Match top choice to a property */
  const topChoiceProperty = report?.topChoice ? propertyLookup[report.topChoice] : null;

  /* Group media by propertyId */
  const mediaByProperty: Record<number, any[]> = {};
  const mediaNoProperty: any[] = [];
  for (const m of media) {
    if (m.propertyId) {
      if (!mediaByProperty[m.propertyId]) mediaByProperty[m.propertyId] = [];
      mediaByProperty[m.propertyId].push(m);
    } else {
      mediaNoProperty.push(m);
    }
  }

  const formatDate = (d: string) =>
    new Date(d).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  return (
    <div className="max-w-4xl mx-auto space-y-5 pb-10">

      {/* ─── Back + header ─── */}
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
        <span className="ml-auto inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-full bg-green-50 text-green-700 border border-green-200">
          <CheckCircle size={13} />
          Completed
        </span>
      </div>

      {/* ─── Visit details ─── */}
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

        {/* Assigned by + Meeting point row */}
        <div className="mt-4 pt-4 border-t border-gray-100 space-y-2">
          {visit.assignedBy && (
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <User size={14} className="text-gray-400 shrink-0" />
              <span>Assigned by <span className="font-medium text-gray-700">{visit.assignedBy.fullName}</span></span>
              {visit.assignedBy.roleName && (
                <span className="bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded text-[10px] font-medium">
                  {visit.assignedBy.roleName}
                </span>
              )}
            </div>
          )}
          {visit.meetingPoint && (
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <MapPin size={14} className="text-gray-400 shrink-0" />
              <span>Meeting: {visit.meetingPoint}</span>
            </div>
          )}
          {visit.latitude && visit.longitude && (
            <div className="flex items-center gap-2 text-xs text-gray-400">
              <MapPin size={12} className="shrink-0" />
              GPS: {Number(visit.latitude).toFixed(4)}, {Number(visit.longitude).toFixed(4)}
            </div>
          )}
        </div>
      </div>

      {/* ─── Shortlisted properties ─── */}
      {visit.siteVisitProperties?.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center gap-2.5 mb-4">
            <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center">
              <Home size={16} className="text-blue-600" />
            </div>
            <div>
              <h2 className="text-base font-bold text-gray-900">Visited Properties</h2>
              <p className="text-xs text-gray-400">{visit.siteVisitProperties.length} shortlisted for this visit</p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {visit.siteVisitProperties.map((svp: any) => (
              <PropertyCard key={svp.propertyId} property={svp.property} />
            ))}
          </div>
        </div>
      )}

      {/* ─── Outcome Report (structured) ─── */}
      {hasStructuredReport && (
        <div className="space-y-4">
          {/* Interest + Top Choice + Summary grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Interest level */}
            {report.interest && (
              <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm">
                <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Interest Level</span>
                <div className="mt-2">
                  {(() => {
                    const style = INTEREST_STYLES[report.interest];
                    return style ? (
                      <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-semibold rounded-full border ${style.bg} ${style.text}`}>
                        {style.icon} {report.interest}
                      </span>
                    ) : (
                      <span className="text-sm font-semibold text-gray-800">{report.interest}</span>
                    );
                  })()}
                </div>
              </div>
            )}

            {/* Top choice */}
            {report.topChoice && (
              <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm">
                <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Top Choice</span>
                <p className="mt-1.5 text-sm font-semibold text-gray-900">{report.topChoice}</p>
                {topChoiceProperty && (
                  <div className="mt-2 text-xs text-gray-500">
                    {topChoiceProperty.locality && <p>{topChoiceProperty.locality}</p>}
                    <div className="flex items-center gap-2 mt-1">
                      {topChoiceProperty.type && <span>{topChoiceProperty.type}</span>}
                      {topChoiceProperty.price && (
                        <span>₹{(topChoiceProperty.price / 100000).toFixed(0)}L</span>
                      )}
                      {topChoiceProperty.bedrooms && <span>{topChoiceProperty.bedrooms} BHK</span>}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Summary */}
            {report.summary && (
              <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm lg:col-span-1">
                <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Summary</span>
                <p className="mt-1.5 text-sm text-gray-700 leading-relaxed">{report.summary}</p>
              </div>
            )}
          </div>

          {/* Requirements */}
          {report.requirements && (
            <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm">
              <div className="flex items-center gap-2 mb-2">
                <MessageSquare size={14} className="text-gray-400" />
                <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Specific Requirements</span>
              </div>
              <p className="text-sm text-gray-700">{report.requirements}</p>
            </div>
          )}

          {/* Property feedback cards */}
          {report.propertyFeedbacks.length > 0 && (
            <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
              <div className="flex items-center gap-2.5 mb-4">
                <div className="w-8 h-8 rounded-lg bg-orange-50 flex items-center justify-center">
                  <FileText size={16} className="text-orange-600" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-gray-900">Property Feedback</h2>
                  <p className="text-xs text-gray-400">Client reaction per property</p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {report.propertyFeedbacks.map((fb, i) => (
                  <FeedbackCard key={i} fb={fb} />
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ─── Fallback: simple key-value display for unstructured remarks ─── */}
      {!hasStructuredReport && visit.remarks && (
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center gap-2.5 mb-4">
            <div className="w-8 h-8 rounded-lg bg-orange-50 flex items-center justify-center">
              <FileText size={16} className="text-orange-600" />
            </div>
            <div>
              <h2 className="text-base font-bold text-gray-900">Outcome Report</h2>
              <p className="text-xs text-gray-400">Findings recorded by the Field Associate</p>
            </div>
          </div>
          <p className="text-sm text-gray-700 whitespace-pre-line leading-relaxed">{visit.remarks}</p>
        </div>
      )}

      {/* ─── Photos (OpsHead only) ─── */}
      {showPhotos && (
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center gap-2.5 mb-4">
            <div className="w-8 h-8 rounded-lg bg-orange-50 flex items-center justify-center">
              <Camera size={16} className="text-orange-600" />
            </div>
            <div>
              <h2 className="text-base font-bold text-gray-900">Visit Photos</h2>
              {media.length > 0 && (
                <p className="text-xs text-gray-400">{media.length} photo{media.length > 1 ? 's' : ''} captured during visit</p>
              )}
            </div>
          </div>

          {media.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-4">No property photos uploaded.</p>
          ) : (
            <>
              {/* Arrival Photo (media without propertyId) */}
              {mediaNoProperty.length > 0 && (
                <div className="mb-5">
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Arrival Photo</p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                    {mediaNoProperty.map((m: any) => {
                      const flatIdx = media.indexOf(m);
                      return (
                        <button
                          key={m.id}
                          onClick={() => setLightboxIndex(flatIdx)}
                          className="group block rounded-xl overflow-hidden bg-gray-50 border border-gray-200 hover:border-orange-300 hover:shadow-md transition-all"
                        >
                          <div className="aspect-[4/3]">
                            <img src={m.url} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" loading="lazy" />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Visit Photos (media with propertyId) */}
              {Object.keys(mediaByProperty).length > 0 && (
                <>
                  {mediaNoProperty.length > 0 && (
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Visit Photos</p>
                  )}
                  {Object.entries(mediaByProperty).map(([propertyId, photos]) => {
                    const svp = visit.siteVisitProperties?.find((s: any) => String(s.propertyId) === propertyId);
                    const propName = svp?.property?.locality || svp?.property?.propertyCode || `Property #${propertyId}`;
                    return (
                      <div key={propertyId} className="mb-4 last:mb-0">
                        {Object.keys(mediaByProperty).length > 1 && (
                          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">{propName}</p>
                        )}
                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                          {photos.map((m: any) => {
                            const flatIdx = media.indexOf(m);
                            return (
                              <button
                                key={m.id}
                                onClick={() => setLightboxIndex(flatIdx)}
                                className="group block rounded-xl overflow-hidden bg-gray-50 border border-gray-200 hover:border-orange-300 hover:shadow-md transition-all"
                              >
                                <div className="aspect-[4/3]">
                                  <img src={m.url} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" loading="lazy" />
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </>
              )}
            </>
          )}
        </div>
      )}

      {/* ─── Photo Lightbox ─── */}
      {lightboxIndex !== null && media[lightboxIndex] && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm"
          onClick={() => setLightboxIndex(null)}
        >
          <button
            className="absolute top-4 right-4 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors z-50"
            onClick={() => setLightboxIndex(null)}
          >
            <X size={24} />
          </button>
          {lightboxIndex > 0 && (
            <button
              className="absolute left-4 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors z-50"
              onClick={(e) => { e.stopPropagation(); setLightboxIndex(lightboxIndex - 1); }}
            >
              <ChevronLeft size={24} />
            </button>
          )}
          {lightboxIndex < media.length - 1 && (
            <button
              className="absolute right-12 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors z-50"
              onClick={(e) => { e.stopPropagation(); setLightboxIndex(lightboxIndex + 1); }}
            >
              <ChevronRight size={24} />
            </button>
          )}
          <div className="max-w-[90vw] max-h-[85vh]" onClick={(e) => e.stopPropagation()}>
            <img
              src={media[lightboxIndex].url}
              alt=""
              className="max-w-full max-h-[85vh] object-contain rounded-lg"
            />
            <p className="text-center text-white/70 text-sm mt-3">
              {lightboxIndex + 1} / {media.length}
            </p>
          </div>
        </div>
      )}

      {/* ─── Photo notice for other roles ─── */}
      {!showPhotos && media.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gray-50 flex items-center justify-center">
              <Camera size={16} className="text-gray-400" />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-600">
                {media.length} photo{media.length > 1 ? 's' : ''} captured during visit
              </p>
              <p className="text-xs text-gray-400">Photos are available for Ops Head only</p>
            </div>
          </div>
        </div>
      )}

      {/* ─── Empty state ─── */}
      {!hasStructuredReport && !visit.remarks && media.length === 0 && (
        <div className="bg-white rounded-2xl border border-gray-200 p-8 text-center shadow-sm">
          <div className="w-14 h-14 mx-auto mb-3 rounded-full bg-gray-50 flex items-center justify-center">
            <FileText size={24} className="text-gray-300" />
          </div>
          <p className="text-gray-500 font-medium">No outcome data recorded</p>
          <p className="text-gray-400 text-sm mt-0.5">This visit was marked complete but no report was submitted.</p>
        </div>
      )}

      {/* ─── Bottom back link ─── */}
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
