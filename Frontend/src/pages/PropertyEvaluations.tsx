import { useEffect, useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { apiService } from '../services/api';
import { Property, PropertyEvaluation, EvaluationRecommendationLabels } from '../types';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Alert } from '../components/ui/Alert';

const PARAMETERS = [
  { key: 'locationConnectivityScore', label: 'Location & Connectivity' },
  { key: 'localityDemandScore', label: 'Locality Demand' },
  { key: 'propertyTypeMarketFitScore', label: 'Property Type & Market Fit' },
  { key: 'pricingVsMarketRateScore', label: 'Pricing vs Market Rate' },
  { key: 'constructionQualityScore', label: 'Construction Quality' },
  { key: 'floorFacingScore', label: 'Floor & Facing' },
  { key: 'configurationScore', label: 'Configuration' },
  { key: 'amenitiesFacilitiesScore', label: 'Amenities & Facilities' },
  { key: 'legalStatusPotentialScore', label: 'Legal Status Potential' },
  { key: 'rentalYieldPotentialScore', label: 'Rental Yield Potential' },
  { key: 'neighbourhoodProfileScore', label: 'Neighbourhood Profile' },
  { key: 'dealSpeedPotentialScore', label: 'Deal Speed Potential' },
  { key: 'uniqueSellingPointsScore', label: 'Unique Selling Points' },
  { key: 'competitionInAreaScore', label: 'Competition in Area' },
];

export default function PropertyEvaluations() {
  const { token } = useAuth();
  const [properties, setProperties] = useState<Property[]>([]);
  const [evaluations, setEvaluations] = useState<PropertyEvaluation[]>([]);
  const [selectedPropertyId, setSelectedPropertyId] = useState<number | null>(null);
  const [scores, setScores] = useState<Record<string, number>>({});
  const [recommendation, setRecommendation] = useState<number>(1);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) return;
    Promise.all([
      apiService.getProperties(token),
      apiService.getEvaluations(token),
    ]).then(([props, evals]) => {
      setProperties(props.filter((p: Property) => p.status === 1 || p.status === 5));
      setEvaluations(evals);
    }).catch(() => {}).finally(() => setLoading(false));
  }, [token]);

  const handleSubmit = async () => {
    if (!token || !selectedPropertyId) return;
    setError('');
    setSuccess('');

    const missing = PARAMETERS.some(p => !scores[p.key] || scores[p.key] < 1 || scores[p.key] > 5);
    if (missing) {
      setError('Please score all 14 parameters (1-5)');
      return;
    }

    try {
      await apiService.createEvaluation(token, {
        propertyId: selectedPropertyId,
        ...scores,
        notes: notes || null,
        recommendation,
      });
      setSuccess('Evaluation submitted successfully');
      setSelectedPropertyId(null);
      setScores({});
      setNotes('');
      const evals = await apiService.getEvaluations(token);
      setEvaluations(evals);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleScoreChange = (key: string, value: string) => {
    const num = parseInt(value);
    if (num >= 1 && num <= 5) {
      setScores(prev => ({ ...prev, [key]: num }));
    }
  };

  if (loading) return <div className="p-6 text-gray-500">Loading...</div>;

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">CORE TEAM — Property Evaluation</h1>
      </div>

      {error && <Alert type="error" message={error} onClose={() => setError('')} />}
      {success && <Alert type="success" message={success} onClose={() => setSuccess('')} />}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 space-y-4">
          <h2 className="text-lg font-semibold">Properties to Evaluate</h2>
          {properties.length === 0 && <p className="text-gray-500">No properties pending evaluation.</p>}
          {properties.map(p => {
            const evaluated = evaluations.some(e => e.propertyId === p.id);
            return (
              <Card key={p.id} className={`cursor-pointer ${selectedPropertyId === p.id ? 'ring-2 ring-blue-500' : ''} ${evaluated ? 'opacity-60' : ''}`} onClick={() => !evaluated && setSelectedPropertyId(p.id)}>
                <h3 className="font-medium">{p.propertyCode}</h3>
                <p className="text-sm text-gray-600">{p.locality} — ₹{p.price.toLocaleString()}</p>
                <p className="text-sm text-gray-500">Owner: {p.ownerName}</p>
                {evaluated && <span className="text-xs text-green-600 font-medium">Evaluated</span>}
              </Card>
            );
          })}
        </div>

        <div className="lg:col-span-2">
          {!selectedPropertyId ? (
            <p className="text-gray-500">Select a property from the left to begin evaluation.</p>
          ) : (
            <div className="space-y-6">
              <h2 className="text-lg font-semibold">14-Parameter Evaluation</h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {PARAMETERS.map(p => (
                  <div key={p.key}>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{p.label}</label>
                    <div className="flex gap-2">
                      {[1, 2, 3, 4, 5].map(v => (
                        <button
                          key={v}
                          type="button"
                          onClick={() => handleScoreChange(p.key, v.toString())}
                          className={`w-8 h-8 rounded-full text-sm font-medium ${scores[p.key] === v ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
                        >
                          {v}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Recommendation</label>
                <select
                  value={recommendation}
                  onChange={e => setRecommendation(parseInt(e.target.value))}
                  className="border border-gray-300 rounded px-3 py-2 w-full"
                >
                  <option value={1}>Proceed</option>
                  <option value={2}>On Hold</option>
                  <option value={3}>Decline</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
                <textarea
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  className="border border-gray-300 rounded px-3 py-2 w-full h-24"
                  placeholder="Any observations from the site visit..."
                />
              </div>

              <Button onClick={handleSubmit}>Submit Evaluation Report</Button>
            </div>
          )}
        </div>
      </div>

      <div className="mt-8">
        <h2 className="text-lg font-semibold mb-4">Past Evaluations</h2>
        {evaluations.length === 0 ? <p className="text-gray-500">No evaluations yet.</p> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left border-b">
                  <th className="pb-2">Property</th>
                  <th className="pb-2">Recommendation</th>
                  <th className="pb-2">Reviewed</th>
                  <th className="pb-2">Date</th>
                </tr>
              </thead>
              <tbody>
                {evaluations.map(e => (
                  <tr key={e.id} className="border-b">
                    <td className="py-2">{e.property?.propertyCode ?? `#${e.propertyId}`}</td>
                    <td className="py-2">{EvaluationRecommendationLabels[e.recommendation]}</td>
                    <td className="py-2">{e.reviewedById ? 'Yes' : 'Pending'}</td>
                    <td className="py-2">{new Date(e.createdAt).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
