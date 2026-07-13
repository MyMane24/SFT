import React, { useEffect, useMemo, useState } from "react";
import { FaTrash } from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import ConfirmModal from "../../Modal/ConfirmModal";
import ManeLoader from "../../Modal/ManeLoader";
import ExportMenu from "../../components/admin/ExportMenu";
import "../../styles/AdminProperties.css";
import { downloadCSV, downloadPDF } from "../../utils/exportUtils";

const API_BASE = "/api";

// --- HELPERS ---

const determineTypeId = (prop) => {
    const id = 
        prop.property_Type_Id ?? 
        prop.propertyTypeId ?? 
        prop.Property_Type_Id ?? 
        prop.property_type_id;

    if (id) return id;

    const typeStr = (prop.propertyType || prop.PropertyType || "").toLowerCase();
    
    if (typeStr.includes("house") || typeStr.includes("flat") || typeStr.includes("apartment") || typeStr.includes("villa") || typeStr.includes("builder-floor") || typeStr.includes("independent-house") || typeStr.includes("plot")) return 1;
    if (typeStr.includes("shop") || typeStr.includes("office-space")) return 2;
    if (typeStr.includes("commercial") || typeStr.includes("land") || typeStr.includes("warehouse") || typeStr.includes("industrial-plot")) return 3;
    if (typeStr.includes("pg") || typeStr.includes("guest")) return 4;

    return null;
};

const getSafeValue = (obj, key) => {
    if (!obj) return null;
    return obj[key] || obj[key.toLowerCase()] || obj[key.charAt(0).toUpperCase() + key.slice(1)] || null;
};

const fetchJson = async (url, options = {}) => {
    const merged = { credentials: "include", ...options };
    const res = await fetch(url, merged);
    if (res.status === 401 || res.status === 403) {
      const refreshRes = await fetch('/api/auth/refresh', { method: 'POST', credentials: 'include' });
      if (refreshRes.ok) {
        const retryRes = await fetch(url, merged);
        if (retryRes.status === 401 || retryRes.status === 403) {
          const err = new Error("Unauthorized");
          err.status = retryRes.status;
          throw err;
        }
        if (!retryRes.ok) throw new Error("Request failed");
        if (retryRes.status === 204) return null;
        return retryRes.json();
      }
      const err = new Error("Unauthorized");
      err.status = res.status;
      throw err;
    }
    if (!res.ok) throw new Error("Request failed");
    if (res.status === 204) return null;
    return res.json();
};

const fetchWithCreds = (url, options = {}) => fetch(url, { credentials: "include", ...options });

const toBoolean = (value) => {
    if (value === true || value === false) return value;
    if (value === 1 || value === "1") return true;
    if (value === 0 || value === "0") return false;
    if (typeof value === "string") {
        const normalized = value.trim().toLowerCase();
        if (normalized === "true" || normalized === "yes") return true;
        if (normalized === "false" || normalized === "no") return false;
    }
    return false;
};

const AdminProperties = ({
    initialStatus = "",
    initialListingType = "",
    initialPropertyTypes = [],
    resetToken = 0
}) => {
  const navigate = useNavigate();

    const [properties, setProperties] = useState([]);
    const [loading, setLoading] = useState(true);
    
    // Filters
    const [statusFilter, setStatusFilter] = useState(""); 
    // Changed to Array to match Profile.jsx logic
    const [selectedFilters, setSelectedFilters] = useState([]); 
    const [listingTypeFilter, setListingTypeFilter] = useState("");
    const [negotiableFilter, setNegotiableFilter] = useState("");
    const [dateSort, setDateSort] = useState("newest");
    const [priceSort, setPriceSort] = useState("");
    const [searchTerm, setSearchTerm] = useState(""); // Owner/Property/Listing/Location Search
    const [filterDate, setFilterDate] = useState(""); // Date Filter

    const [deleteId, setDeleteId] = useState(null);
    const [rejectId, setRejectId] = useState(null);
    const [rejectReason, setRejectReason] = useState("");

    // PDF upload modal
    const [pdfUploadPropertyId, setPdfUploadPropertyId] = useState(null);
    const [pdfFile, setPdfFile] = useState(null);
    const [pdfCode, setPdfCode] = useState("");        // editable WhatsApp code
    const [pdfUploading, setPdfUploading] = useState(false);

    const normalizeStatusFilter = (value) => {
        if (!value) return "";
        return String(value).trim();
    };

    const loadProperties = async () => {
        setLoading(true);
        try {
            const normalizedStatus = normalizeStatusFilter(statusFilter);
            const url = statusFilter === ""
                ? `${API_BASE}/admin/properties`
                : `${API_BASE}/admin/properties?status=${encodeURIComponent(normalizedStatus)}`;
            
            const basicProps = await fetchJson(url);

            const enriched = await Promise.all(basicProps.map(async (prop) => {
                try {
                    const ownerId = prop.owner_Id ?? prop.ownerId ?? prop.OwnerId ?? prop.owner_id;

                    // Try unified endpoint first (handles both legacy and new 6-step wizard data)
                    const unifiedRes = await fetchWithCreds(`${API_BASE}/propertydetails/${prop.id}`).catch(() => ({ ok: false }));

                    let pricing = null;
                    let detailData = null;
                    let locationData = null;
                    let propTypeId = null;

                    if (unifiedRes.ok) {
                        const unified = await unifiedRes.json();
                        pricing = unified.pricing;
                        detailData = unified.details
                            ? { ...unified.details, title: unified.property?.Title || unified.property?.title }
                            : null;
                        locationData = unified.location;
                        propTypeId = unified.property?.Property_Type_Id ?? determineTypeId(prop);
                    } else {
                        // Fall back to legacy detail tables
                        const typeId = determineTypeId(prop);
                        propTypeId = typeId;
                        const detailEndpoints = { 1: 'HouseFlatDetails', 2: 'ShopDetails', 3: 'CommercialLandDetails', 4: 'PgDetails' };
                        const detailEndpoint = detailEndpoints[typeId];

                        const [pricingRes, detailRes] = await Promise.all([
                            fetchWithCreds(`${API_BASE}/PropertyPricing/${prop.id}`).catch(() => ({ ok: false })),
                            detailEndpoint ? fetchWithCreds(`${API_BASE}/${detailEndpoint}/${prop.id}`).catch(() => ({ ok: false })) : { ok: false },
                        ]);

                        pricing = pricingRes.ok ? await pricingRes.json() : null;
                        detailData = detailRes.ok ? await detailRes.json() : null;

                        if (detailData) {
                            const locId = detailData.location_Id ?? detailData.Location_Id ?? detailData.locationId ?? detailData.LocationId;
                            if (locId) {
                                const locRes = await fetchWithCreds(`${API_BASE}/Locations/${locId}`);
                                if (locRes.ok) locationData = await locRes.json();
                            }
                        }
                    }

                    const ownerRes = ownerId ? await fetchWithCreds(`${API_BASE}/Users/${ownerId}`).catch(() => ({ ok: false })) : { ok: false };
                    const ownerData = ownerRes.ok ? await ownerRes.json() : null;

                    return { 
                        ...prop, 
                        property_Type_Id: propTypeId, 
                        pricing, 
                        detailData, 
                        location: locationData, 
                        ownerData 
                    };
                } catch (e) {
                    console.error(`Enrichment failed for prop ${prop.id}`, e);
                    return prop;
                }
            }));

            setProperties(enriched);
        } catch (err) {
            console.error(err);
            toast.error("Failed to load properties");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadProperties();
    }, [statusFilter]);

    useEffect(() => {
        setStatusFilter(initialStatus || "");
        const normalizedListing = String(initialListingType || "").trim().toLowerCase();
        setListingTypeFilter(normalizedListing);
        setNegotiableFilter("");

        const normalizedTypes = Array.isArray(initialPropertyTypes)
            ? initialPropertyTypes.filter(Boolean)
            : initialPropertyTypes
            ? [initialPropertyTypes]
            : [];
        setSelectedFilters(normalizedTypes);
    }, [initialStatus, initialListingType, initialPropertyTypes, resetToken]);

    // --- DISPLAY HELPERS ---

    const getPropertyTypeLabel = (prop) => {
        // Strict matching logic aligned with Profile.jsx
        const typeId = prop.property_Type_Id;
        return { 1: 'House', 2: 'Shop', 3: 'Commercial', 4: 'PG' }[typeId] || 'Property';
    };
    
    const getListingType = (prop) => {
        if (prop.listingType) return prop.listingType;
        if (prop.ListingType) return prop.ListingType;
        const listId = prop.listing_Type_Id ?? prop.listingTypeId;
        return { 1: "Rent", 2: "Lease", 3: "Sale" }[listId] || "Rent";
    };

    const getPropertyTitle = (prop) => {
        if (prop.detailData) {
            const t = getSafeValue(prop.detailData, 'title');
            if (t) return t;
        }
        if (prop.Title && prop.Title !== "Untitled") return prop.Title;
        if (prop.title && prop.title !== "Untitled") return prop.title;
        const typeId = prop.property_Type_Id ?? determineTypeId(prop);
        if (typeId === 3) return "Land";
        return "Untitled Property";
    };

    const getOwnerName = (prop) => {
        if (!prop.ownerData) return "Unknown";
        const first = getSafeValue(prop.ownerData, 'firstname') || "";
        const last = getSafeValue(prop.ownerData, 'lastname') || "";
        if (!first && !last) return `User ${prop.owner_Id || prop.ownerId}`;
        return `${first} ${last}`.trim();
    };

    const getCreatedAt = (prop) => {
        return (
            prop.createdAt ||
            prop.CreatedAt ||
            prop.created_At ||
            prop.Created_At ||
            prop.created_at ||
            null
        );
    };

    const getPriceValue = (prop) => {
        if (!prop.pricing) return null;
        const p = Array.isArray(prop.pricing) ? prop.pricing[0] : prop.pricing;
        if (!p) return null;

        const listingType = String(getListingType(prop)).toLowerCase();
        const getVal = (k) => p[k] || p[k.toLowerCase()] || p[k.charAt(0).toUpperCase() + k.slice(1)] || 0;

        let val = 0;
        if (listingType.includes('sale')) {
            val = p.sale_Price || p.Sale_Price || getVal('amount');
        } else if (listingType.includes('rent')) {
            val = p.rent || p.Rent || getVal('rent');
        } else if (listingType.includes('lease')) {
            val = p.lease_Amount || p.Lease_Amount || getVal('amount');
        } else {
            val = getVal('amount');
        }

        const num = Number(val);
        return Number.isFinite(num) ? num : null;
    };

    const getFullLocationString = (prop) => {
        const loc = prop.location;
        if (!loc) return 'Location not specified';
        
        const addr1 = getSafeValue(loc, 'address_Line_1');
        const city = getSafeValue(loc, 'city');
        const state = getSafeValue(loc, 'state');

        const parts = [addr1, city, state].filter(p => p && p.trim() !== '');
        return parts.length > 0 ? parts.join(', ') : 'Location not specified';
    };

    const renderPrice = (prop) => {
        if (!prop.pricing) return <span className="price-sub">N/A</span>;
        
        const p = Array.isArray(prop.pricing) ? prop.pricing[0] : prop.pricing;
        if (!p) return <span className="price-sub">N/A</span>;

        const listingType = String(getListingType(prop)).toLowerCase();
        const getVal = (k) => p[k] || p[k.toLowerCase()] || p[k.charAt(0).toUpperCase() + k.slice(1)] || 0;

        if (listingType.includes('sale')) {
            const val = p.sale_Price || p.Sale_Price || getVal('amount');
            return <span className="price-main">₹{val.toLocaleString('en-IN')}</span>;
        } 
        else if (listingType.includes('rent')) {
            const rent = p.rent || p.Rent || getVal('rent');
            const dep = p.deposit || p.Deposit || getVal('deposit');
            return (
                <div>
                    <span className="price-main">₹{rent.toLocaleString('en-IN')}/mo</span>
                    {dep > 0 && <span className="price-sub">Dep: ₹{dep.toLocaleString('en-IN')}</span>}
                </div>
            );
        } 
        else if (listingType.includes('lease')) {
            const lease = p.lease_Amount || p.Lease_Amount || getVal('amount');
            const dur = p.lease_Duration || p.Lease_Duration || getVal('lease_Duration');
            return (
                <div>
                    <span className="price-main">₹{lease.toLocaleString('en-IN')}</span>
                    {dur > 0 && <span className="price-sub">{dur} M</span>}
                </div>
            );
        }
        return <span className="price-main">₹{getVal('amount').toLocaleString('en-IN')}</span>;
    };

    const getPriceText = (prop) => {
        if (!prop.pricing) return "N/A";
        const p = Array.isArray(prop.pricing) ? prop.pricing[0] : prop.pricing;
        if (!p) return "N/A";

        const listingType = String(getListingType(prop)).toLowerCase();
        const getVal = (k) => p[k] || p[k.toLowerCase()] || p[k.charAt(0).toUpperCase() + k.slice(1)] || 0;

        if (listingType.includes('sale')) {
            const val = p.sale_Price || p.Sale_Price || getVal('amount');
            return `INR ${Number(val || 0).toLocaleString('en-IN')}`;
        } 
        if (listingType.includes('rent')) {
            const rent = p.rent || p.Rent || getVal('rent');
            const dep = p.deposit || p.Deposit || getVal('deposit');
            const base = `INR ${Number(rent || 0).toLocaleString('en-IN')}/mo`;
            return dep > 0 ? `${base} (Dep: INR ${Number(dep).toLocaleString('en-IN')})` : base;
        } 
        if (listingType.includes('lease')) {
            const lease = p.lease_Amount || p.Lease_Amount || getVal('amount');
            const dur = p.lease_Duration || p.Lease_Duration || getVal('lease_Duration');
            const base = `INR ${Number(lease || 0).toLocaleString('en-IN')}`;
            return dur > 0 ? `${base} (${dur} M)` : base;
        }
        return `INR ${Number(getVal('amount') || 0).toLocaleString('en-IN')}`;
    };

    const isNegotiableProperty = (prop) => {
        if (!prop?.pricing) return false;
        const pricing = Array.isArray(prop.pricing) ? prop.pricing[0] : prop.pricing;
        if (!pricing) return false;
        const value =
            pricing.is_negotiable ??
            pricing.isNegotiable ??
            pricing.Is_Negotiable ??
            pricing.IsNegotiable;
        return toBoolean(value);
    };

    // --- ACTIONS ---
    const approveProperty = async (id) => {
        try { await fetchJson(`${API_BASE}/admin/properties/${id}/approve`, { method: "PUT" }); toast.success("Approved"); loadProperties(); } catch { toast.error("Failed"); }
    };
    const rejectProperty = async (id, reason) => {
        const body = JSON.stringify({ reason });
        try { 
            await fetchJson(`${API_BASE}/admin/properties/${id}/reject`, { 
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body
            }); 
            toast.info("Rejected"); 
            loadProperties(); 
        } catch { 
            toast.error("Failed"); 
        }
    };
    const markSold = async (id) => {
        try { await fetchJson(`${API_BASE}/admin/properties/${id}/sold`, { method: "PUT" }); toast.info("Marked as Sold"); loadProperties(); } catch { toast.error("Failed"); }
    };
    const confirmDelete = async () => {
        try { await fetchJson(`${API_BASE}/Properties/${deleteId}`, { method: "DELETE" }); toast.success("Deleted"); setDeleteId(null); loadProperties(); } catch { toast.error("Failed"); }
    };

    // PDF upload handler
    const openPdfModal = (id) => {
        setPdfUploadPropertyId(id);
        setPdfFile(null);
        setPdfCode(`P${id}`);   // default code, admin can change it
    };

    const closePdfModal = () => {
        if (pdfUploading) return;
        setPdfUploadPropertyId(null);
        setPdfFile(null);
    };

    const handlePdfUpload = async () => {
        if (!pdfFile || !pdfUploadPropertyId) return;
        setPdfUploading(true);
        try {
            const formData = new FormData();
            formData.append("file", pdfFile);
            formData.append("propertyId", pdfUploadPropertyId);
            formData.append("whatsappCode", pdfCode.trim() || `P${pdfUploadPropertyId}`);

            const res = await fetch(`${API_BASE}/media/upload-pdf`, {
                method: "POST",
                credentials: "include",
                body: formData
            });

            const data = await res.json();
            if (!res.ok) throw new Error(data?.error || "Upload failed");

            toast.success(`✅ PDF uploaded! WhatsApp code: ${data.propertyCode}`);
            closePdfModal();
        } catch (err) {
            toast.error(err.message || "PDF upload failed");
        } finally {
            setPdfUploading(false);
        }
    };

    const openRejectModal = (id) => {
        setRejectId(id);
        setRejectReason("");
    };

    const confirmReject = async () => {
        const reason = rejectReason.trim();
        if (!reason) {
            toast.error("Please enter a rejection reason");
            return;
        }
        await rejectProperty(rejectId, reason);
        setRejectId(null);
        setRejectReason("");
    };

    // --- UPDATED FILTER LOGIC (Matches Profile.jsx) ---
    const toggleFilter = (type) => {
        if (type === "All") {
            setSelectedFilters([]);
            return;
        }
        setSelectedFilters(prev => {
            if (prev.includes(type)) return prev.filter(t => t !== type);
            return [...prev, type];
        });
    };

    const filteredProperties = properties.filter(p => {
        // 1. Type Filter (Multi-select Logic)
        let matchesType = true;
        if (selectedFilters.length > 0) {
            matchesType = selectedFilters.includes(getPropertyTypeLabel(p));
        }
        
        // 2. Listing Type Filter
        const listingType = getListingType(p);
        const listingTypeNormalized = String(listingType || "").toLowerCase();
        const matchesListingType =
            listingTypeFilter === "" ||
            listingTypeNormalized === String(listingTypeFilter || "").toLowerCase();

        // Negotiable filter
        const negotiable = isNegotiableProperty(p);
        const matchesNegotiable =
            negotiableFilter === "" ||
            (negotiableFilter === "yes" && negotiable) ||
            (negotiableFilter === "no" && !negotiable);

        // Status Filter
        const statusText = String(p.status || "").toLowerCase();
        const matchesStatus =
            statusFilter === "" ||
            statusText === String(statusFilter || "").toLowerCase();

        // 3. Unified Search Filter (Owner/Property/Listing/Location)
        const term = searchTerm.trim().toLowerCase();
        const ownerName = getOwnerName(p).toLowerCase();
        const ownerIdText = String(p.owner_Id ?? p.ownerId ?? "").toLowerCase();
        const propertyTitle = getPropertyTitle(p).toLowerCase();
        const propertyType = getPropertyTypeLabel(p).toLowerCase();
        const listingTypeText = String(listingType).toLowerCase();
        const locationText = getFullLocationString(p).toLowerCase();
        const propertyIdText = String(p.id ?? "").toLowerCase();

        const matchesSearch =
            term === "" ||
            ownerName.includes(term) ||
            ownerIdText.includes(term) ||
            propertyTitle.includes(term) ||
            propertyType.includes(term) ||
            listingTypeText.includes(term) ||
            locationText.includes(term) ||
            propertyIdText.includes(term);

        // 4. Date Filter
        let matchesDate = true;
        if (filterDate) {
            const createdAt = getCreatedAt(p);
            if (createdAt) {
                const propDate = new Date(createdAt).toISOString().split("T")[0];
                matchesDate = propDate === filterDate;
            } else {
                matchesDate = false;
            }
        }

        return matchesType && matchesListingType && matchesNegotiable && matchesStatus && matchesSearch && matchesDate;
    });

    const sortedProperties = [...filteredProperties].sort((a, b) => {
        if (priceSort) {
            const aPrice = getPriceValue(a);
            const bPrice = getPriceValue(b);
            if (aPrice == null && bPrice == null) return 0;
            if (aPrice == null) return 1;
            if (bPrice == null) return -1;
            const diff = priceSort === "low-high" ? aPrice - bPrice : bPrice - aPrice;
            if (diff !== 0) return diff;
        }

        if (dateSort) {
            const aDate = new Date(getCreatedAt(a) || 0).getTime();
            const bDate = new Date(getCreatedAt(b) || 0).getTime();
            return dateSort === "newest" ? bDate - aDate : aDate - bDate;
        }

        return 0;
    });

    const hasSearchTerm = searchTerm.trim() !== "";
    const hasDateFilter = filterDate.trim() !== "";
    const hasListingFilter = listingTypeFilter !== "";
    const hasDateSort = dateSort !== "newest";
    const hasPriceSort = priceSort !== "";
    const hasStatusFilter = statusFilter !== "";
    const hasNegotiableFilter = negotiableFilter !== "";

    const exportColumns = useMemo(
        () => [
            { header: "#", accessor: (_, index) => index + 1 },
            { header: "Property ID", accessor: (p) => p.id },
            { header: "Property", accessor: (p) => getPropertyTitle(p) },
            { header: "Type", accessor: (p) => getPropertyTypeLabel(p) },
            { header: "Listing", accessor: (p) => getListingType(p) },
            { header: "Location", accessor: (p) => getFullLocationString(p) },
            { header: "Pricing", accessor: (p) => getPriceText(p) },
            { header: "Negotiable", accessor: (p) => (isNegotiableProperty(p) ? "Yes" : "No") },
            { header: "Owner ID", accessor: (p) => p.owner_Id ?? p.ownerId ?? "" },
            { header: "Owner Name", accessor: (p) => getOwnerName(p) },
            { header: "Status", accessor: (p) => p.status }
        ],
        []
    );

    const handleExport = (type) => {
        const rows = sortedProperties;
        const common = {
            columns: exportColumns,
            rows,
            filename: "admin_properties"
        };
        if (type === "csv") downloadCSV(common);
        if (type === "pdf") {
            downloadPDF({ ...common, title: "Admin Properties" });
        }
    };

    if (loading) return <div className="section-content"><ManeLoader /></div>;

    return (
        <div className="section-content admin-properties-page" style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <h2>Property Management</h2>
                <ExportMenu
                    onExportCSV={() => handleExport("csv")}
                    onExportPDF={() => handleExport("pdf")}
                    disabled={sortedProperties.length === 0}
                />
            </div>

            <div className="filters-container">
                {/* Line 1: Type Pills */}
                <div className="filter-group-types">
                    <button 
                        className={`filter-pill ${selectedFilters.length === 0 ? 'active' : ''}`} 
                        onClick={() => toggleFilter("All")}
                    >
                        All Types
                    </button>
                    {["House", "Shop", "Commercial", "PG"].map(type => (
                        <button 
                            key={type} 
                            className={`filter-pill ${selectedFilters.includes(type) ? 'active has-dot' : ''}`} 
                            onClick={() => toggleFilter(type)}
                        >
                            {type}
                        </button>
                    ))}
                </div>
                
                {/* Line 2: Search & Status */}
                <div className="filter-group-secondary">
                    <div className="filter-control">
                        <input 
                            type="text" 
                            className="search-input" 
                            placeholder="Search..." 
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                        {hasSearchTerm && <span className="filter-dot" />}
                    </div>

                    <div className="filter-control">
                        <select value={listingTypeFilter} onChange={(e) => setListingTypeFilter(e.target.value)} className="status-select">
                            <option value="">All Listing Types</option>
                            <option value="rent">Rent</option>
                            <option value="lease">Lease</option>
                            <option value="sale">Sale</option>
                        </select>
                        {hasListingFilter && <span className="filter-dot" />}
                    </div>

                    <div className="filter-control">
                        <select value={negotiableFilter} onChange={(e) => setNegotiableFilter(e.target.value)} className="status-select">
                            <option value="">All Negotiable</option>
                            <option value="yes">Negotiable Only</option>
                            <option value="no">Non-Negotiable Only</option>
                        </select>
                        {hasNegotiableFilter && <span className="filter-dot" />}
                    </div>

                    <div className="filter-control">
                        <input
                            type="date"
                            className="search-input date-input"
                            value={filterDate}
                            onChange={(e) => setFilterDate(e.target.value)}
                        />
                        {hasDateFilter && <span className="filter-dot" />}
                    </div>

                    <div className="filter-control">
                        <select value={dateSort} onChange={(e) => setDateSort(e.target.value)} className="status-select">
                            <option value="newest">Newest First</option>
                            <option value="oldest">Oldest First</option>
                        </select>
                        {hasDateSort && <span className="filter-dot" />}
                    </div>

                    <div className="filter-control">
                        <select value={priceSort} onChange={(e) => setPriceSort(e.target.value)} className="status-select">
                            <option value="">Price (Default)</option>
                            <option value="low-high">Price: Low to High</option>
                            <option value="high-low">Price: High to Low</option>
                        </select>
                        {hasPriceSort && <span className="filter-dot" />}
                    </div>

                    <div className="filter-control">
                        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="status-select">
                            <option value="">All Status</option>
                            <option value="Pending">Pending</option>
                            <option value="Approved">Approved</option>
                            <option value="Rejected">Rejected</option>
                            <option value="Sold">Sold</option>
                        </select>
                        {hasStatusFilter && <span className="filter-dot" />}
                    </div>
                </div>
            </div>

            <div className="table-container">
                <table className="admin-table">
                    <thead>
                        <tr>
                            <th>#</th>
                            <th>Property ID</th>
                            <th>Property</th>
                            <th>Location</th>
                            <th>Pricing</th>
                            <th>Owner</th>
                            <th>Status</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {sortedProperties.length === 0 ? (
                            <tr><td colSpan="8" className="empty-cell">No properties found</td></tr>
                        ) : (
                            sortedProperties.map((p, index) => {
                                const typeLabel = getPropertyTypeLabel(p);
                                const listLabel = getListingType(p);
                                const title = getPropertyTitle(p);
                                const ownerName = getOwnerName(p);
                                const isNegotiable = isNegotiableProperty(p);

                                return (
                                    <tr key={p.id}>
                                        <td>{index + 1}</td>
                                        
                                        <td style={{fontWeight:'700', color:'#555'}}>
                                            {p.id}
                                        </td>

                                        <td>
                                            <span className="prop-title-text" title={title}>
                                                {title}
                                            </span>
                                            <span className="prop-type-sub">
                                                {typeLabel} for {listLabel}
                                            </span>
                                            {isNegotiable && (
                                                <span className="negotiable-chip">
                                                    Negotiable
                                                </span>
                                            )}
                                        </td>

                                        <td>
                                            <span className="prop-loc-full" title={getFullLocationString(p)}>{getFullLocationString(p)}</span>
                                        </td>
                                        <td>{renderPrice(p)}</td>
                                        <td>
                                            <span className="owner-id">ID: {p.owner_Id ?? p.ownerId}</span>
                                            <span className="owner-name">{ownerName}</span>
                                        </td>
                                        <td>
                                            <span className={`status-pill ${p.status ? p.status.toLowerCase() : 'pending'}`}>{p.status}</span>
                                        </td>
                                        <td className="actions-cell">
                                            <div className="actions-row">
                                                <button
                                                    className="btn outline"
                                                    onClick={() => navigate(`/admin/properties/${p.id}`)}
                                                >
                                                    View
                                                </button>
                                                {p.status === "Pending" && (
                                                    <>
                                                        <button
                                                            className="btn success"
                                                            onClick={() => approveProperty(p.id)}
                                                        >
                                                            Approve
                                                        </button>

                                                        <button
                                                            className="btn danger-outline"
                                                            onClick={() => openRejectModal(p.id)}
                                                        >
                                                            Reject
                                                        </button>
                                                    </>
                                                )}
                                                {p.status === "Approved" && (
                                                    <>
                                                        <button
                                                            className="onsold-button"
                                                            onClick={() => markSold(p.id)}
                                                        >
                                                            Mark Sold
                                                        </button>
                                                        <button
                                                            className="icon-btn outline"
                                                            title={`Upload PDF (Code: P${p.id})`}
                                                            onClick={() => openPdfModal(p.id)}
                                                        >
                                                            📄
                                                        </button>
                                                    </>
                                                )}

                                                <button
                                                    className="icon-btn danger"
                                                    title="Delete"
                                                    onClick={() => setDeleteId(p.id)}
                                                >
                                                    <FaTrash />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })
                        )}
                    </tbody>
                </table>
            </div>
            <ConfirmModal open={!!deleteId} title="Delete Property" message="Are you sure?" onCancel={() => setDeleteId(null)} onConfirm={confirmDelete} />
            <ConfirmModal
                open={!!rejectId}
                title="Reject Property"
                message="Please enter the reason for rejection."
                onCancel={() => { setRejectId(null); setRejectReason(""); }}
                onConfirm={confirmReject}
                confirmText="Reject"
                confirmClass="danger"
                cancelText="Cancel"
            >
                <textarea
                    className="modal-input"
                    placeholder="Write the reason..."
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                />
            </ConfirmModal>

            {/* ── PDF Upload Modal ─────────────────────────────────── */}
            {pdfUploadPropertyId && (
                <div className="modal-overlay" onClick={closePdfModal}>
                    <div
                        className="modal-box"
                        style={{ maxWidth: 440 }}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <h3 style={{ marginBottom: 8 }}>📄 Upload Property PDF</h3>

                        <div style={{ marginBottom: 14 }}>
                            <label style={{ fontSize: 12, color: "#444", display: "block", marginBottom: 4 }}>
                                WhatsApp Code <span style={{ color: "#888" }}>(clients type this to get the PDF)</span>
                            </label>
                            <input
                                type="text"
                                value={pdfCode}
                                onChange={(e) => setPdfCode(e.target.value.toUpperCase())}
                                placeholder={`P${pdfUploadPropertyId}`}
                                maxLength={50}
                                style={{
                                    width: "100%", padding: "8px 10px",
                                    border: "1.5px solid #1a56db", borderRadius: 6,
                                    fontSize: 15, fontWeight: 700, letterSpacing: 1,
                                    color: "#1a56db", boxSizing: "border-box"
                                }}
                            />
                            <p style={{ fontSize: 11, color: "#888", marginTop: 4 }}>
                                Default: P{pdfUploadPropertyId} — you can change it (e.g. VILLA-01)
                            </p>
                        </div>

                        <div style={{ marginBottom: 16 }}>
                            <label style={{ fontSize: 12, color: "#444", display: "block", marginBottom: 4 }}>
                                Select PDF file
                            </label>
                            <input
                                type="file"
                                accept="application/pdf"
                                style={{ display: "block", width: "100%" }}
                                onChange={(e) => setPdfFile(e.target.files?.[0] || null)}
                            />
                        </div>

                        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
                            <button
                                className="btn outline"
                                onClick={closePdfModal}
                                disabled={pdfUploading}
                            >
                                Cancel
                            </button>
                            <button
                                className="btn success"
                                onClick={handlePdfUpload}
                                disabled={!pdfFile || pdfUploading}
                            >
                                {pdfUploading ? "Uploading..." : "Upload"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminProperties;

