import React, { useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { useProperties } from '../hooks/useProperties';
import { Property, PropertyStatusLabels } from '../types';
import { Card } from '../components/ui/Card';
import { Alert } from '../components/ui/Alert';
import { Button } from '../components/ui/Button';
import AddPropertyModal from '../components/AddPropertyModal';
import { Eye, EyeOff, MapPin, Building2, Ruler, Star, CheckCircle, Clock } from 'lucide-react';

export default function PropertiesPage() {
  const { user } = useAuth();
  const { data: properties, isLoading, error, refetch } = useProperties();
  const [showModal, setShowModal] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const role = user?.roleName ?? '';
  const isFA = role === 'FieldAssociate';
  const canSeeOwnerData = role === 'OpsHead' || role === 'Founder' || role === 'DocExecutive' || role === 'DocTeamHead';
  const canAddProperty = role === 'SalesAssociate' || role === 'OpsHead' || role === 'Founder' || role === 'CoreTeam' || role === 'CRS';
  const [showOwnerData, setShowOwnerData] = useState(false);

  function handleSearch() {
    const params: Record<string, string> = {};
    if (search.trim()) params.search = search.trim();
    if (statusFilter) params.status = statusFilter;
    refetch(params);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Properties</h1>
          <p className="text-gray-600 mt-1">{isFA ? 'View properties for site visits' : role === 'CRS' ? 'View available properties and owner details for pitching' : 'Manage your property listings'}</p>
        </div>
        {canAddProperty && (
          <Button variant="primary" size="lg" onClick={() => setShowModal(true)}>
            + Add Property
          </Button>
        )}
      </div>

      <div className="flex gap-4">
        <input
          type="text"
          placeholder="Search by locality, owner, code..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleSearch()}
          className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
        />
        <select
          value={statusFilter}
          onChange={e => { setStatusFilter(e.target.value); setTimeout(handleSearch, 0); }}
          className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 text-gray-900"
        >
          <option value="">All Status</option>
          <option value="Draft">Draft</option>
          <option value="VerificationPending">Verification Pending</option>
          <option value="Verified">Verified</option>
          <option value="Published">Published</option>
          <option value="SoldRented">Sold/Rented</option>
          <option value="Archived">Archived</option>
        </select>
        <Button variant="secondary" size="md" onClick={handleSearch}>Search</Button>
      </div>

      {!canSeeOwnerData && (
        <div className="flex items-center gap-2 text-sm text-gray-500 bg-blue-50 border border-blue-200 rounded-lg px-4 py-2">
          <EyeOff size={16} />
          Owner details are masked. Payment unlocks full contact info.
        </div>
      )}

      {isLoading ? (
        <Card><div className="space-y-4">{[1, 2, 3].map(i => <div key={i} className="h-16 bg-gray-200 rounded animate-pulse" />)}</div></Card>
      ) : error ? (
        <Alert type="error" title="Failed to load" message={error.message} />
      ) : properties && properties.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {properties.map((property: Property) => (
            <Card key={property.id} title={`${property.propertyCode}`}>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-medium rounded-full ${
                    property.status === 4 ? 'bg-green-100 text-green-800' :
                    property.status === 3 ? 'bg-blue-100 text-blue-800' :
                    property.status === 5 ? 'bg-purple-100 text-purple-800' :
                    property.status === 6 ? 'bg-red-100 text-red-800' :
                    'bg-gray-100 text-gray-800'
                  }`}>
                    {PropertyStatusLabels[property.status] ?? 'Unknown'}
                  </span>
                  {property.isPublished && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded-full bg-emerald-50 text-emerald-700">
                      <CheckCircle size={11} /> Live
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5 text-sm text-gray-700">
                  <MapPin size={14} className="text-orange-500 shrink-0" />
                  <span className="font-medium">{property.locality}</span>
                </div>

                <div className="flex items-center gap-4 text-sm text-gray-600">
                  <span className="inline-flex items-center gap-1">
                    <Building2 size={13} className="text-gray-400" />
                    {property.type}{property.bedrooms ? ` · ${property.bedrooms} BHK` : ''}
                  </span>
                  {property.areaSqFt && (
                    <span className="inline-flex items-center gap-1">
                      <Ruler size={13} className="text-gray-400" />
                      {property.areaSqFt} sq.ft.
                    </span>
                  )}
                </div>

                <div className="flex justify-between items-baseline">
                  <p className="text-lg font-bold text-gray-900">₹{Number(property.price).toLocaleString('en-IN')}</p>
                  {property.urgencyScore > 0 && (
                    <span className={`inline-flex items-center gap-0.5 text-xs font-semibold ${property.urgencyScore >= 7 ? 'text-red-600' : property.urgencyScore >= 4 ? 'text-amber-600' : 'text-gray-500'}`}>
                      <Star size={12} className={property.urgencyScore >= 7 ? 'fill-red-400 text-red-400' : property.urgencyScore >= 4 ? 'fill-amber-400 text-amber-400' : ''} />
                      {property.urgencyScore}/10
                    </span>
                  )}
                </div>

                {property.description && (
                  <p className="text-xs text-gray-500 line-clamp-2 leading-relaxed">{property.description}</p>
                )}

                <div className="border-t border-gray-100 pt-2.5 text-xs text-gray-400 flex items-center justify-between">
                  <div>
                    {canSeeOwnerData ? (
                      <span>{property.ownerName} · {property.ownerMobile}</span>
                    ) : (
                      <span className="flex items-center gap-1">
                        <EyeOff size={11} />
                        {property.ownerName?.charAt(0)}*** · XX-XXXX
                      </span>
                    )}
                  </div>
                  <span className="flex items-center gap-1">
                    <Clock size={11} />
                    {new Date(property.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                  </span>
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card><div className="text-center py-12">
          <p className="text-gray-600">No properties found.</p>
          {canAddProperty && (
            <Button variant="primary" size="md" className="mt-4" onClick={() => setShowModal(true)}>
              + Add Property
            </Button>
          )}
        </div></Card>
      )}

      {showModal && (
        <AddPropertyModal onClose={() => setShowModal(false)} onSuccess={() => { setShowModal(false); refetch(); }} />
      )}
    </div>
  );
}
