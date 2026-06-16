import { useEffect, useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { apiService } from '../services/api';
import { PropertyEvaluation, EvaluationRecommendationLabels, PropertyStatusLabels } from '../types';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Alert } from '../components/ui/Alert';

export default function OpsHeadApprovals() {
  const { token, user } = useAuth();
  const [evaluations, setEvaluations] = useState<PropertyEvaluation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (!token) return;
    apiService.getEvaluations(token, { reviewed: 'false' })
      .then(setEvaluations)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [token]);

  const handleReview = async (id: number, decision: number) => {
    if (!token) return;
    setError('');
    setSuccess('');
    try {
      await apiService.reviewEvaluation(token, id, { evaluationId: id, decision });
      setSuccess(`Evaluation ${id}: ${EvaluationRecommendationLabels[decision]}`);
      setEvaluations(prev => prev.filter(e => e.id !== id));
    } catch (err: any) {
      setError(err.message);
    }
  };

  if (loading) return <div className="p-6 text-gray-500">Loading...</div>;

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Ops Head — Approvals Dashboard</h1>
      </div>

      {error && <Alert type="error" message={error} onClose={() => setError('')} />}
      {success && <Alert type="success" message={success} onClose={() => setSuccess('')} />}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <h2 className="text-lg font-semibold mb-4">Pending Property Evaluations</h2>
          {evaluations.length === 0 ? (
            <p className="text-gray-500">No pending evaluations. All caught up!</p>
          ) : (
            <div className="space-y-4">
              {evaluations.map(e => (
                <div key={e.id} className="border rounded p-4 space-y-2">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-medium">{e.property?.propertyCode ?? `Property #${e.propertyId}`}</p>
                      <p className="text-sm text-gray-600">{e.property?.locality} — ₹{e.property?.price?.toLocaleString()}</p>
                    </div>
                    <span className={`px-2 py-1 text-xs font-medium rounded ${e.recommendation === 1 ? 'bg-green-100 text-green-700' : e.recommendation === 2 ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700'}`}>
                      {EvaluationRecommendationLabels[e.recommendation]}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500">Evaluated by: {e.evaluatedBy?.fullName ?? `User #${e.evaluatedById}`}</p>
                  {e.notes && <p className="text-sm text-gray-700 italic">"{e.notes}"</p>}
                  <div className="flex gap-2 pt-2">
                    <Button onClick={() => handleReview(e.id, 1)} className="bg-green-600 hover:bg-green-700 text-xs px-3 py-1">Proceed</Button>
                    <Button onClick={() => handleReview(e.id, 2)} className="bg-yellow-500 hover:bg-yellow-600 text-xs px-3 py-1">On Hold</Button>
                    <Button onClick={() => handleReview(e.id, 3)} className="bg-red-600 hover:bg-red-700 text-xs px-3 py-1">Decline</Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <div className="space-y-6">
          <Card>
            <h2 className="text-lg font-semibold mb-4">Buyer/Tenant Site Visit Requests</h2>
            <p className="text-gray-500">Coming in next phase — integrates with CRS lead intake.</p>
          </Card>

          <Card>
            <h2 className="text-lg font-semibold mb-4">Quick Actions</h2>
            <div className="space-y-2 text-sm">
              <p>• Review CORE TEAM evaluations above</p>
              <p>• Assign Field Executives for client visits</p>
              <p>• Monitor documentation pipeline</p>
              <p>• Escalate red flags to Founder</p>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
