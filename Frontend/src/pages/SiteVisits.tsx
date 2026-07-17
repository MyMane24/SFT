import { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { SiteVisit, SiteVisitStatusLabels, RoleLabels } from '../types';
import { Alert } from '../components/ui/Alert';
import { Button } from '../components/ui/Button';
import { apiService } from '../services/api';
import VisitFeedbackModal from '../components/VisitFeedbackModal';
import {
  MapPin, CheckCircle, Play, Clock, FileText, ArrowRight, User,
  Calendar, Building2, ChevronRight, Plus, Search, X,
  MoreHorizontal, ChevronLeft, ChevronRight as ChevronRightIcon, Eye,
  Phone, Mail, Hash, List
} from 'lucide-react';

type TabValue = 'assigned' | 'inprogress' | 'completed' | 'cancelled';

const TAB_LABELS: Record<TabValue, string> = {
  assigned: 'Assigned',
  inprogress: 'In Progress',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

const TAB_STATUSES: Record<TabValue, number> = {
  assigned: 2,
  inprogress: 3,
  completed: 4,
  cancelled: 5,
};

const STATUS_STYLES: Record<number | string, { bg: string; dot: string }> = {
  1: { bg: 'bg-amber-50 text-amber-700 ring-amber-600/20', dot: 'bg-amber-500' },
  2: { bg: 'bg-blue-50 text-blue-700 ring-blue-600/20', dot: 'bg-blue-500' },
  3: { bg: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20', dot: 'bg-indigo-500' },
  4: { bg: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20', dot: 'bg-emerald-500' },
  5: { bg: 'bg-red-50 text-red-700 ring-red-600/20', dot: 'bg-red-500' },
  Assigned: { bg: 'bg-blue-50 text-blue-700 ring-blue-600/20', dot: 'bg-blue-500' },
  Scheduled: { bg: 'bg-amber-50 text-amber-700 ring-amber-600/20', dot: 'bg-amber-500' },
  InProgress: { bg: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20', dot: 'bg-indigo-500' },
  Completed: { bg: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20', dot: 'bg-emerald-500' },
  Cancelled: { bg: 'bg-red-50 text-red-700 ring-red-600/20', dot: 'bg-red-500' },
};

function fmtDate(iso: string) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export default function SiteVisitsPage() {
  const { user, token } = useAuth();
  const navigate = useNavigate();

  const [visits, setVisits] = useState<SiteVisit[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [statusCounts, setStatusCounts] = useState<Record<number, number>>({});
  const [page, setPage] = useState(1);
  const [pageSize] = useState(10);
  const [tab, setTab] = useState<TabValue>('assigned');
  const [search, setSearch] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [faFilter, setFaFilter] = useState('');
  const [faList, setFaList] = useState<{ id: number; fullName: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionLoading, setActionLoading] = useState<number | null>(null);
  const [openDropdownId, setOpenDropdownId] = useState<number | null>(null);
  const [detailVisit, setDetailVisit] = useState<SiteVisit | null>(null);
  const [completingVisit, setCompletingVisit] = useState<SiteVisit | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const role = user?.roleName ?? '';
  const isFA = role === 'FieldAssociate';
  const isAssigner = role === 'OpsHead' || role === 'Founder' || role === 'CRS' || role === 'SalesAssociate';

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) setOpenDropdownId(null);
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  useEffect(() => {
    if (!token || isFA) return;
    apiService.getUsers(token).then((u: any[]) => {
      setFaList(u.filter((x: any) => x.roleName === 'FieldAssociate').map((x: any) => ({ id: x.id, fullName: x.fullName })));
    }).catch(() => {});
  }, [token, isFA]);

  const loadVisits = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const params: Record<string, string> = {
        page: String(page),
        pageSize: String(pageSize),
        status: String(TAB_STATUSES[tab]),
      };
      if (search) params.search = search;
      if (dateFrom) {
        const d = new Date(dateFrom);
        d.setHours(0, 0, 0, 0);
        params.dateFrom = d.toISOString();
      }
      if (dateTo) {
        const d = new Date(dateTo);
        d.setHours(23, 59, 59, 999);
        params.dateTo = d.toISOString();
      }
      if (faFilter) params.fieldAssociateId = faFilter;

      const result = await apiService.getSiteVisits(token, params);
      if (Array.isArray(result)) {
        setVisits(result);
        setTotalCount(result.length);
        setStatusCounts({});
      } else {
        setVisits(result.visits ?? []);
        setTotalCount(result.totalCount ?? 0);
        setStatusCounts(result.statusCounts ?? {});
      }
    } catch {
      setError('Failed to load visits');
    } finally {
      setLoading(false);
    }
  }, [token, page, pageSize, tab, search, dateFrom, dateTo, faFilter]);

  useEffect(() => { loadVisits(); }, [loadVisits]);

  const handleStart = async (id: number) => {
    if (!token) return;
    setActionLoading(id);
    try { await apiService.startSiteVisit(token, id); loadVisits(); }
    catch { setError('Failed to start visit'); }
    finally { setActionLoading(null); setOpenDropdownId(null); }
  };

  const handleComplete = async (visit: SiteVisit) => {
    setOpenDropdownId(null);
    setDetailVisit(null);
    setCompletingVisit(visit);
  };

  const handleSubmitFeedback = async (remarks: string, lat: number | null, lng: number | null) => {
    if (!token || !completingVisit) return;
    try {
      await apiService.completeSiteVisit(token, completingVisit.id, { remarks, latitude: lat, longitude: lng });
      setCompletingVisit(null);
      loadVisits();
    } catch { setError('Failed to complete visit'); }
  };

  const totalPages = Math.ceil(totalCount / pageSize);
  const pages: number[] = [];
  for (let i = Math.max(1, page - 2); i <= Math.min(totalPages, page + 2); i++) pages.push(i);

  const handleTabChange = (t: TabValue) => { setTab(t); setPage(1); setSearch(''); setDateFrom(''); setDateTo(''); setFaFilter(''); };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">{isFA ? 'My Visits' : 'Site Visits'}</h1>
          <p className="text-gray-500 mt-0.5 text-sm">{isFA ? 'Your assigned site visits' : 'Track and manage field visits'}</p>
        </div>
        {isAssigner && (
          <Button variant="primary" onClick={() => navigate('/sitevisits/assign')} className="shadow-sm">
            <Plus size={16} /> Assign New Visit
          </Button>
        )}
      </div>

      {error && <Alert type="error" message={error} onClose={() => setError('')} />}

      <div className="flex gap-1 border-b border-gray-200">
        {(Object.keys(TAB_LABELS) as TabValue[]).map(t => {
          const statusVal = TAB_STATUSES[t];
          const count = statusCounts[statusVal] ?? 0;
          return (
            <button key={t} onClick={() => handleTabChange(t)}
              className={`px-5 py-2.5 text-sm font-medium relative transition-colors ${tab === t ? 'text-orange-600' : 'text-gray-500 hover:text-gray-700'}`}>
              {TAB_LABELS[t]}
              {count > 0 && <span className="ml-1.5 text-xs text-gray-400">({count})</span>}
              {tab === t && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-orange-500 rounded-full" />}
            </button>
          );
        })}
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input placeholder="Search lead, FA, meeting point..." value={search}
              onChange={e => { setSearch(e.target.value); setPage(1); }}
              className="w-full border border-gray-300 rounded-lg pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500" />
          </div>
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <Calendar size={14} className="text-gray-400 shrink-0" />
            <input type="date" value={dateFrom} onChange={e => { setDateFrom(e.target.value); setPage(1); }}
              className="border border-gray-300 rounded-lg px-2 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 w-[140px]" />
            <span className="text-gray-300">—</span>
            <input type="date" value={dateTo} onChange={e => { setDateTo(e.target.value); setPage(1); }}
              className="border border-gray-300 rounded-lg px-2 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 w-[140px]" />
          </div>
          {!isFA && (
            <select value={faFilter} onChange={e => { setFaFilter(e.target.value); setPage(1); }}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500">
              <option value="">All FAs</option>
              {faList.map(fa => <option key={fa.id} value={fa.id}>{fa.fullName}</option>)}
            </select>
          )}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-4">{[1,2,3,4,5].map(i => <div key={i} className="h-12 bg-gray-100 rounded animate-pulse" />)}</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50/50">
                  <th className="text-left px-4 py-3 font-semibold text-gray-900 text-xs uppercase tracking-wider">ID</th>
                  <th className="text-left px-4 py-3 font-semibold text-gray-900 text-xs uppercase tracking-wider">Lead</th>
                  <th className="text-left px-4 py-3 font-semibold text-gray-900 text-xs uppercase tracking-wider">Field Associate</th>
                  <th className="text-center px-4 py-3 font-semibold text-gray-900 text-xs uppercase tracking-wider">Props</th>
                  <th className="text-left px-4 py-3 font-semibold text-gray-900 text-xs uppercase tracking-wider">Scheduled</th>
                  <th className="text-left px-4 py-3 font-semibold text-gray-900 text-xs uppercase tracking-wider">Meeting</th>
                  <th className="text-left px-4 py-3 font-semibold text-gray-900 text-xs uppercase tracking-wider">Status</th>
                  <th className="text-right px-4 py-3 font-semibold text-gray-900 text-xs uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody>
                {visits.length === 0 ? (
                  <tr><td colSpan={8} className="px-4 py-10 text-center text-gray-500">No visits found.</td></tr>
                ) : visits.map(v => {
                  const st = STATUS_STYLES[v.status] ?? STATUS_STYLES[1];
                  const propCount = v.siteVisitProperties?.length ?? 0;
                  return (
                    <tr key={v.id} className="border-b border-gray-100 hover:bg-gray-50 transition-colors cursor-pointer"
                      onClick={() => setDetailVisit(v)}>
                      <td className="px-4 py-3 text-gray-400 font-mono text-xs">#{v.id}</td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-gray-900">{v.lead?.name ?? '—'}</div>
                        {v.lead?.mobileNumber && <div className="text-xs text-gray-400">{v.lead.mobileNumber}</div>}
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-gray-900">{v.fieldAssociate?.fullName ?? '—'}</div>
                        {v.fieldAssociate?.mobileNumber && <div className="text-xs text-gray-400">{v.fieldAssociate.mobileNumber}</div>}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className="inline-flex items-center justify-center w-7 h-6 rounded-md bg-gray-100 text-xs font-semibold text-gray-600">{propCount}</span>
                      </td>
                      <td className="px-4 py-3 text-gray-600 text-xs">{fmtDate(v.scheduledAt)}</td>
                      <td className="px-4 py-3 text-gray-500 text-xs max-w-[140px] truncate">{v.meetingPoint ?? '—'}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ring-1 ${st.bg}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
                          {SiteVisitStatusLabels[v.status] ?? 'Unknown'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right relative" onClick={e => e.stopPropagation()}>
                        <div ref={openDropdownId === v.id ? dropdownRef : undefined}>
                          <button onClick={() => setOpenDropdownId(openDropdownId === v.id ? null : v.id)}
                            className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-700 transition-colors">
                            <MoreHorizontal size={16} />
                          </button>
                          {openDropdownId === v.id && (
                            <div className="absolute right-4 top-full mt-1 z-20 w-44 bg-white border border-gray-200 rounded-lg shadow-lg py-1">
                              <button onClick={() => { setDetailVisit(v); setOpenDropdownId(null); }}
                                className="w-full text-left px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2">
                                <Eye size={15} className="text-gray-400" /> View Details
                              </button>
                              {isFA && (v.status === 'Assigned' || v.status === 2) && (
                                <button onClick={() => handleStart(v.id)}
                                  className="w-full text-left px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                                  disabled={actionLoading === v.id}>
                                  <Play size={15} className="text-indigo-500" /> Start Visit
                                </button>
                              )}
                              {isFA && (v.status === 'InProgress' || v.status === 3) && (
                                <button onClick={() => handleComplete(v)}
                                  className="w-full text-left px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                                  disabled={actionLoading === v.id}>
                                  <CheckCircle size={15} className="text-emerald-500" /> Complete Visit
                                </button>
                              )}
                              {(v.status === 'Completed' || v.status === 4) && (
                                <Link to={`/sitevisits/${v.id}/outcome`}
                                  className="w-full text-left px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2">
                                  <FileText size={15} className="text-blue-500" /> View Report
                                </Link>
                              )}
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-200 bg-gray-50/50">
            <div className="text-sm text-gray-500">
              <span className="font-medium text-gray-700">{Math.min((page - 1) * pageSize + 1, totalCount)}</span>
              {' — '}
              <span className="font-medium text-gray-700">{Math.min(page * pageSize, totalCount)}</span>
              {' of '}
              <span className="font-medium text-gray-700">{totalCount}</span>
            </div>
            <div className="flex items-center gap-1">
              <button disabled={page === 1} onClick={() => setPage(page - 1)}
                className="p-1.5 rounded-lg hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed">
                <ChevronLeft size={16} className="text-gray-600" />
              </button>
              {pages.map(p => (
                <button key={p} onClick={() => setPage(p)}
                  className={`min-w-[32px] h-8 rounded-lg text-sm font-medium transition-colors ${p === page ? 'bg-orange-500 text-white' : 'text-gray-600 hover:bg-gray-100'}`}>
                  {p}
                </button>
              ))}
              <button disabled={page >= totalPages} onClick={() => setPage(page + 1)}
                className="p-1.5 rounded-lg hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed">
                <ChevronRightIcon size={16} className="text-gray-600" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Detail Drawer */}
      {detailVisit && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/30" onClick={() => setDetailVisit(null)}>
          <div className="w-full max-w-lg bg-white h-full overflow-y-auto shadow-xl" onClick={e => e.stopPropagation()}>
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between z-10">
              <h2 className="text-lg font-bold text-gray-900">Visit #{detailVisit.id}</h2>
              <button onClick={() => setDetailVisit(null)} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-700">
                <X size={20} />
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div className="flex items-center gap-3">
                <span className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-full border ring-1 ${(STATUS_STYLES[detailVisit.status] ?? STATUS_STYLES[1]).bg}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${(STATUS_STYLES[detailVisit.status] ?? STATUS_STYLES[1]).dot}`} />
                  {SiteVisitStatusLabels[detailVisit.status] ?? 'Unknown'}
                </span>
                <span className="text-xs text-gray-400"><Calendar size={13} className="inline mr-1" />{fmtDate(detailVisit.scheduledAt)}</span>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Lead</h3>
                <div className="bg-gray-50 rounded-lg p-3">
                  <div className="font-medium text-gray-900">{detailVisit.lead?.name ?? '—'}</div>
                  {detailVisit.lead?.mobileNumber && (
                    <div className="text-sm text-gray-500 flex items-center gap-1.5 mt-1">
                      <Phone size={13} /> {detailVisit.lead.mobileNumber}
                    </div>
                  )}
                </div>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Field Associate</h3>
                <div className="bg-gray-50 rounded-lg p-3">
                  <div className="font-medium text-gray-900">{detailVisit.fieldAssociate?.fullName ?? '—'}</div>
                  {detailVisit.fieldAssociate?.mobileNumber && (
                    <div className="text-sm text-gray-500 flex items-center gap-1.5 mt-1">
                      <Phone size={13} /> {detailVisit.fieldAssociate.mobileNumber}
                    </div>
                  )}
                </div>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                  Properties ({detailVisit.siteVisitProperties?.length ?? 0})
                </h3>
                <div className="space-y-2">
                  {detailVisit.siteVisitProperties?.map(svp => (
                    <div key={svp.propertyId} className="bg-gray-50 rounded-lg p-3">
                      <div className="font-medium text-gray-900">{svp.property?.ownerName ?? `Property #${svp.propertyId}`}</div>
                      <div className="text-xs text-gray-500 mt-0.5">
                        {svp.property?.propertyCode && <span>{svp.property.propertyCode} · </span>}
                        {svp.property?.locality && <span>{svp.property.locality} · </span>}
                        {svp.property?.price != null && <span>₹{Number(svp.property.price).toLocaleString('en-IN')}</span>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Details</h3>
                <div className="bg-gray-50 rounded-lg p-3 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Meeting Point</span>
                    <span className="font-medium text-gray-900">{detailVisit.meetingPoint ?? '—'}</span>
                  </div>
                  {detailVisit.remarks && (
                    <div className="flex justify-between">
                      <span className="text-gray-500">Remarks</span>
                      <span className="font-medium text-gray-900 text-right max-w-[60%]">{detailVisit.remarks}</span>
                    </div>
                  )}
                  {detailVisit.assignedBy && (
                    <div className="flex justify-between">
                      <span className="text-gray-500">Assigned By</span>
                      <span className="font-medium text-gray-900">{detailVisit.assignedBy.fullName}</span>
                    </div>
                  )}
                  {detailVisit.completedAt && (
                    <div className="flex justify-between">
                      <span className="text-gray-500">Completed At</span>
                      <span className="font-medium text-gray-900">{fmtDate(detailVisit.completedAt)}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                {isFA && (detailVisit.status === 'Assigned' || detailVisit.status === 2) && (
                  <Button className="flex-1" onClick={() => { handleStart(detailVisit.id); setDetailVisit(null); }} isLoading={actionLoading === detailVisit.id}>
                    <Play size={14} /> Start Visit
                  </Button>
                )}
                {isFA && (detailVisit.status === 'InProgress' || detailVisit.status === 3) && (
                  <Button className="flex-1" variant="primary" onClick={() => handleComplete(detailVisit)} isLoading={actionLoading === detailVisit.id}>
                    <CheckCircle size={14} /> Complete Visit
                  </Button>
                )}
                {(detailVisit.status === 'Completed' || detailVisit.status === 4) && (
                  <Link to={`/sitevisits/${detailVisit.id}/outcome`} className="flex-1"
                    onClick={() => setDetailVisit(null)}>
                    <Button className="w-full"><FileText size={14} /> View Report</Button>
                  </Link>
                )}
                <Button variant="outline" onClick={() => setDetailVisit(null)}>Close</Button>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Feedback Modal */}
      {completingVisit && (
        <VisitFeedbackModal
          visit={completingVisit}
          onClose={() => setCompletingVisit(null)}
          onSubmit={handleSubmitFeedback}
        />
      )}
    </div>
  );
}
