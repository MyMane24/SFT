import { useState, useEffect } from 'react';
import { SiteVisit } from '../types';
import { Button } from './ui/Button';
import {
  X, MapPin, ThumbsUp, ThumbsDown, Minus, CheckCircle, AlertTriangle, Camera,
} from 'lucide-react';

interface Props {
  visit: SiteVisit;
  onClose: () => void;
  onSubmit: (remarks: string, lat: number | null, lng: number | null) => Promise<void>;
}

type Reaction = 'Interested' | 'Not Interested' | 'Maybe';
type Proceed = 'Yes' | 'No';

interface PropertyFeedback {
  propertyId: number;
  propertyName: string;
  propertyLabel: string;
  reaction: Reaction | null;
  likes: string;
  concerns: string;
  proceed: Proceed | null;
}

function buildRemarks(
  interest: string,
  topChoice: string,
  summary: string,
  requirements: string,
  feedbacks: PropertyFeedback[],
): string {
  const lines: string[] = [];
  lines.push(`Interest: ${interest}`);
  if (topChoice) lines.push(`Top: ${topChoice}`);
  if (summary) lines.push(`Summary: ${summary}`);
  if (requirements) lines.push(`Req: ${requirements}`);
  for (const fb of feedbacks) {
    if (fb.reaction) {
      const likes = fb.likes || '-';
      const concerns = fb.concerns || '-';
      const proceed = fb.proceed || 'No';
      lines.push(`${fb.propertyLabel}: ${fb.reaction} Likes="${likes}" Concerns="${concerns}" Proceed=${proceed}`);
    }
  }
  return lines.join('\n');
}

const REACTIONS: { value: Reaction; label: string; icon: typeof ThumbsUp; color: string; activeColor: string }[] = [
  { value: 'Interested', label: 'Interested', icon: ThumbsUp, color: 'border-gray-200 text-gray-600', activeColor: 'border-green-500 bg-green-50 text-green-700 ring-2 ring-green-200' },
  { value: 'Maybe', label: 'Maybe', icon: Minus, color: 'border-gray-200 text-gray-600', activeColor: 'border-amber-500 bg-amber-50 text-amber-700 ring-2 ring-amber-200' },
  { value: 'Not Interested', label: 'No', icon: ThumbsDown, color: 'border-gray-200 text-gray-600', activeColor: 'border-red-500 bg-red-50 text-red-700 ring-2 ring-red-200' },
];

const INTEREST_LEVELS = ['High', 'Medium', 'Low', 'Not Interested'];

export default function VisitFeedbackModal({ visit, onClose, onSubmit }: Props) {
  const [interest, setInterest] = useState<string>('');
  const [topChoice, setTopChoice] = useState<string>('');
  const [summary, setSummary] = useState('');
  const [requirements, setRequirements] = useState('');
  const [feedbacks, setFeedbacks] = useState<PropertyFeedback[]>([]);
  const [gps, setGps] = useState<{ lat: number; lng: number } | null>(null);
  const [gpsError, setGpsError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [step, setStep] = useState(0);

  useEffect(() => {
    const props = (visit.siteVisitProperties ?? []).map(svp => {
      const p = svp.property;
      const loc = p?.locality ?? `Property #${svp.propertyId}`;
      const type = p?.bedrooms ? `${p.bedrooms}BHK` : p?.type ?? '';
      const label = type ? `${loc} - ${type}` : loc;
      return {
        propertyId: svp.propertyId,
        propertyName: label,
        propertyLabel: label,
        reaction: null as Reaction | null,
        likes: '',
        concerns: '',
        proceed: null as Proceed | null,
      };
    });
    setFeedbacks(props);

    if (props.length === 1) {
      setTopChoice(props[0].propertyLabel);
    }

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        pos => setGps({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        () => setGpsError('Unable to fetch location'),
        { enableHighAccuracy: true, timeout: 10000 },
      );
    }
  }, [visit]);

  const updateFb = (idx: number, patch: Partial<PropertyFeedback>) => {
    setFeedbacks(prev => prev.map((f, i) => i === idx ? { ...f, ...patch } : f));
  };

  const totalSteps = 1 + feedbacks.length;
  const canNext = step === 0 ? interest !== '' : true;

  const handleSubmit = async () => {
    const remarks = buildRemarks(interest, topChoice, summary, requirements, feedbacks);
    setSubmitting(true);
    try {
      await onSubmit(remarks, gps?.lat ?? null, gps?.lng ?? null);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <div>
            <h2 className="text-lg font-bold text-gray-900">Complete Site Visit</h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Visit #{visit.id} &middot; {visit.lead?.name ?? 'Lead'}
              {visit.siteVisitProperties?.length ? ` &middot; ${visit.siteVisitProperties.length} properties` : ''}
            </p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-700">
            <X size={20} />
          </button>
        </div>

        {/* GPS status */}
        {gps && (
          <div className="mx-6 mt-3 flex items-center gap-1.5 text-xs text-green-600 bg-green-50 rounded-lg px-3 py-1.5">
            <MapPin size={13} /> Location captured ({gps.lat.toFixed(5)}, {gps.lng.toFixed(5)})
          </div>
        )}
        {gpsError && (
          <div className="mx-6 mt-3 flex items-center gap-1.5 text-xs text-amber-600 bg-amber-50 rounded-lg px-3 py-1.5">
            <AlertTriangle size={13} /> {gpsError}
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-5">
          {/* Step 0: Overall Interest */}
          {step === 0 && (
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-gray-800">Overall Interest Level</h3>
              <div className="grid grid-cols-2 gap-2">
                {INTEREST_LEVELS.map(level => (
                  <button key={level} onClick={() => setInterest(level)}
                    className={`px-4 py-3 rounded-xl border text-sm font-medium transition-all ${
                      interest === level
                        ? 'border-orange-500 bg-orange-50 text-orange-700 ring-2 ring-orange-200'
                        : 'border-gray-200 text-gray-600 hover:border-gray-300'
                    }`}>
                    {level}
                  </button>
                ))}
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Summary</label>
                <textarea rows={3} value={summary} onChange={e => setSummary(e.target.value)}
                  placeholder="How did the visit go overall?"
                  className="w-full border border-gray-300 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 resize-none" />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Any changed requirements?</label>
                <textarea rows={2} value={requirements} onChange={e => setRequirements(e.target.value)}
                  placeholder="e.g. Now wants 3BHK instead of 2BHK, budget increased..."
                  className="w-full border border-gray-300 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 resize-none" />
              </div>

              {feedbacks.length > 1 && (
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Top Choice</label>
                  <select value={topChoice} onChange={e => setTopChoice(e.target.value)}
                    className="w-full border border-gray-300 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500">
                    <option value="">Select top choice</option>
                    {feedbacks.map(fb => (
                      <option key={fb.propertyId} value={fb.propertyLabel}>{fb.propertyLabel}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}

          {/* Step 1+: Per-property feedback */}
          {step > 0 && feedbacks[step - 1] && (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-400 font-mono">Property {step}/{feedbacks.length}</span>
                <h3 className="text-sm font-semibold text-gray-800">{feedbacks[step - 1].propertyLabel}</h3>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Reaction</label>
                <div className="grid grid-cols-3 gap-2">
                  {REACTIONS.map(r => {
                    const Icon = r.icon;
                    const active = feedbacks[step - 1].reaction === r.value;
                    return (
                      <button key={r.value} onClick={() => updateFb(step - 1, { reaction: r.value })}
                        className={`flex flex-col items-center gap-1.5 px-3 py-3 rounded-xl border text-xs font-medium transition-all ${
                          active ? r.activeColor : r.color + ' hover:border-gray-300'
                        }`}>
                        <Icon size={18} />
                        {r.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">What did they like?</label>
                <textarea rows={2} value={feedbacks[step - 1].likes} onChange={e => updateFb(step - 1, { likes: e.target.value })}
                  placeholder="e.g. Location, ventilation, price..."
                  className="w-full border border-gray-300 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 resize-none" />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Concerns</label>
                <textarea rows={2} value={feedbacks[step - 1].concerns} onChange={e => updateFb(step - 1, { concerns: e.target.value })}
                  placeholder="e.g. Too far from office, small kitchen..."
                  className="w-full border border-gray-300 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 resize-none" />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Would they proceed?</label>
                <div className="grid grid-cols-2 gap-2">
                  <button onClick={() => updateFb(step - 1, { proceed: 'Yes' })}
                    className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-medium transition-all ${
                      feedbacks[step - 1].proceed === 'Yes'
                        ? 'border-green-500 bg-green-50 text-green-700 ring-2 ring-green-200'
                        : 'border-gray-200 text-gray-600 hover:border-gray-300'
                    }`}>
                    <CheckCircle size={16} /> Yes
                  </button>
                  <button onClick={() => updateFb(step - 1, { proceed: 'No' })}
                    className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-medium transition-all ${
                      feedbacks[step - 1].proceed === 'No'
                        ? 'border-red-500 bg-red-50 text-red-700 ring-2 ring-red-200'
                        : 'border-gray-200 text-gray-600 hover:border-gray-300'
                    }`}>
                    <X size={16} /> No
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-gray-200 bg-gray-50/50">
          <div className="flex items-center gap-2">
            {Array.from({ length: totalSteps }).map((_, i) => (
              <div key={i} className={`w-2 h-2 rounded-full transition-colors ${i === step ? 'bg-orange-500' : i < step ? 'bg-green-400' : 'bg-gray-200'}`} />
            ))}
          </div>

          <div className="flex items-center gap-2">
            {step > 0 && (
              <Button variant="outline" onClick={() => setStep(step - 1)}>Back</Button>
            )}
            {step < totalSteps - 1 ? (
              <Button variant="primary" onClick={() => setStep(step + 1)} disabled={step === 0 && !interest}>
                Next
              </Button>
            ) : (
              <Button variant="primary" onClick={handleSubmit} isLoading={submitting} disabled={!interest}>
                <CheckCircle size={14} /> Submit Feedback
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
