import { useEffect, useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { apiService } from '../services/api';
import { Escalation, EscalationPriorityLabels, EscalationStatusLabels } from '../types';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Alert } from '../components/ui/Alert';

export default function Escalations() {
  const { token, user } = useAuth();
  const [escalations, setEscalations] = useState<Escalation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showCreate, setShowCreate] = useState(false);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [entityType, setEntityType] = useState('');
  const [entityId, setEntityId] = useState('');
  const [priority, setPriority] = useState(1);

  const canManage = user?.roleName === 'OpsHead' || user?.roleName === 'Founder';

  useEffect(() => {
    if (!token) return;
    apiService.getEscalations(token)
      .then(setEscalations)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [token]);

  const handleCreate = async () => {
    if (!token || !title) return;
    setError('');
    setSuccess('');
    try {
      await apiService.createEscalation(token, {
        title,
        description: description || null,
        entityType: entityType || null,
        entityId: entityId || null,
        priority,
      });
      setSuccess('Escalation raised');
      setShowCreate(false);
      setTitle('');
      setDescription('');
      setEntityType('');
      setEntityId('');
      setPriority(1);
      const es = await apiService.getEscalations(token);
      setEscalations(es);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleResolve = async (id: number) => {
    if (!token) return;
    try {
      await apiService.resolveEscalation(token, id, 'Resolved by ' + user?.fullName);
      setSuccess('Escalation resolved');
      const es = await apiService.getEscalations(token);
      setEscalations(es);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleClose = async (id: number) => {
    if (!token) return;
    try {
      await apiService.closeEscalation(token, id);
      setSuccess('Escalation closed');
      const es = await apiService.getEscalations(token);
      setEscalations(es);
    } catch (err: any) {
      setError(err.message);
    }
  };

  if (loading) return <div className="p-6 text-gray-500">Loading...</div>;

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Escalations</h1>
        <Button onClick={() => setShowCreate(!showCreate)}>Raise Escalation</Button>
      </div>

      {error && <Alert type="error" message={error} onClose={() => setError('')} />}
      {success && <Alert type="success" message={success} onClose={() => setSuccess('')} />}

      {showCreate && (
        <Card>
          <h2 className="text-lg font-semibold mb-4">Raise New Escalation</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Title *</label>
              <input value={title} onChange={e => setTitle(e.target.value)} className="border border-gray-300 rounded px-3 py-2 w-full" placeholder="Brief title" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <textarea value={description} onChange={e => setDescription(e.target.value)} className="border border-gray-300 rounded px-3 py-2 w-full h-20" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Entity Type</label>
                <select value={entityType} onChange={e => setEntityType(e.target.value)} className="border border-gray-300 rounded px-3 py-2 w-full">
                  <option value="">None</option>
                  <option value="Lead">Lead</option>
                  <option value="Property">Property</option>
                  <option value="Payment">Payment</option>
                  <option value="Document">Document</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Entity ID</label>
                <input value={entityId} onChange={e => setEntityId(e.target.value)} className="border border-gray-300 rounded px-3 py-2 w-full" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Priority</label>
              <select value={priority} onChange={e => setPriority(parseInt(e.target.value))} className="border border-gray-300 rounded px-3 py-2 w-full">
                <option value={1}>Normal</option>
                <option value={2}>High</option>
                <option value={3}>Critical</option>
              </select>
            </div>
            <Button onClick={handleCreate}>Raise Escalation</Button>
          </div>
        </Card>
      )}

      <div className="space-y-4">
        {escalations.length === 0 && <p className="text-gray-500">No escalations yet.</p>}
        {escalations.map(e => (
          <Card key={e.id}>
            <div className="flex justify-between items-start">
              <div className="flex-1">
                <div className="flex items-center gap-3">
                  <h3 className="font-medium">{e.title}</h3>
                  <span className={`px-2 py-0.5 text-xs font-medium rounded ${e.priority === 3 ? 'bg-red-100 text-red-700' : e.priority === 2 ? 'bg-orange-100 text-orange-700' : 'bg-gray-100 text-gray-600'}`}>
                    {EscalationPriorityLabels[e.priority]}
                  </span>
                  <span className={`px-2 py-0.5 text-xs font-medium rounded ${e.status === 1 ? 'bg-yellow-100 text-yellow-700' : e.status === 2 ? 'bg-blue-100 text-blue-700' : e.status === 3 ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                    {EscalationStatusLabels[e.status]}
                  </span>
                </div>
                {e.description && <p className="text-sm text-gray-600 mt-1">{e.description}</p>}
                <div className="flex gap-4 mt-2 text-xs text-gray-500">
                  <span>Raised by: {e.raisedBy?.fullName ?? `#${e.raisedById}`}</span>
                  {e.assignedTo && <span>Assigned to: {e.assignedTo.fullName}</span>}
                  {e.entityType && <span>{e.entityType}: {e.entityId}</span>}
                  <span>{new Date(e.createdAt).toLocaleString()}</span>
                </div>
                {e.resolution && <p className="text-sm text-gray-700 mt-2 italic">Resolution: {e.resolution}</p>}
              </div>
              <div className="flex gap-2 ml-4">
                {canManage && e.status === 1 && (
                  <Button onClick={() => handleResolve(e.id)} className="text-xs px-2 py-1">Resolve</Button>
                )}
                {canManage && (e.status === 2 || e.status === 3) && (
                  <Button onClick={() => handleClose(e.id)} className="text-xs px-2 py-1">Close</Button>
                )}
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
