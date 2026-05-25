import React, { useState } from 'react';
import { useProperties } from '../hooks/useProperties';
import { Property, PropertyStatusLabels } from '../types';
import { Card } from '../components/ui/Card';
import { Alert } from '../components/ui/Alert';
import { Button } from '../components/ui/Button';
import AddPropertyModal from '../components/AddPropertyModal';

export default function PropertiesPage() {
  const { data: properties, isLoading, error, refetch } = useProperties();
  const [showModal, setShowModal] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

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
          <p className="text-gray-600 mt-1">Manage your property listings</p>
        </div>
        <Button variant="primary" size="lg" onClick={() => setShowModal(true)}>
          + Add Property
        </Button>
      </div>

      {/* Search & Filter */}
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

      {isLoading ? (
        <Card><div className="space-y-4">{[1, 2, 3].map(i => <div key={i} className="h-16 bg-gray-200 rounded animate-pulse" />)}</div></Card>
      ) : error ? (
        <Alert type="error" title="Failed to load" message={error.message} />
      ) : properties && properties.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {properties.map((property: Property) => (
            <Card key={property.id} title={`${property.propertyCode} - ${property.locality}`}>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Price</p>
                    <p className="font-semibold text-gray-900">₹{Number(property.price).toLocaleString()}</p>
                  </div>
                  <span className={`inline-block px-3 py-1 text-xs font-medium rounded-full ${
                    property.status === 4 ? 'bg-green-100 text-green-800' :
                    property.status === 3 ? 'bg-blue-100 text-blue-800' :
                    'bg-gray-100 text-gray-800'
                  }`}>
                    {PropertyStatusLabels[property.status] ?? 'Unknown'}
                  </span>
                </div>
                <div className="text-sm text-gray-600">
                  <p>Type: {property.type} {property.bedrooms ? `• ${property.bedrooms} BHK` : ''}</p>
                  {property.areaSqFt && <p>Area: {property.areaSqFt} sq.ft.</p>}
                  <p className="text-xs text-gray-400 mt-2">Owner: {property.ownerName} | {property.ownerMobile}</p>
                </div>
                <p className="text-xs text-gray-500">Created {new Date(property.createdAt).toLocaleDateString()}</p>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card><div className="text-center py-12">
          <p className="text-gray-600">No properties found.</p>
          <Button variant="primary" size="md" className="mt-4" onClick={() => setShowModal(true)}>
            + Add Property
          </Button>
        </div></Card>
      )}

      {showModal && (
        <AddPropertyModal onClose={() => setShowModal(false)} onSuccess={() => { setShowModal(false); refetch(); }} />
      )}
    </div>
  );
}