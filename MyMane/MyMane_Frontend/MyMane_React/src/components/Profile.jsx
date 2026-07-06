import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from "react-toastify";
import GuestLoginModal from '../Modal/GuestLoginModal';
import ManeLoader from '../Modal/ManeLoader';
import "../styles/Profile.css";

const API_BASE = "/api";

const Profile = ({ currentUser, triggerLogin, changeMainTab }) => {
  const navigate = useNavigate();

  // State
  const [profileUser, setProfileUser] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('dashboard');

  // Mobile Menu State
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Refs
  const menuRef = useRef(null);
  const toggleBtnRef = useRef(null);
  const draftSectionRef = useRef(null);

  // Data State
  const [userProperties, setUserProperties] = useState([]);
  const [propertiesLoading, setPropertiesLoading] = useState(false);
  const [userDrafts, setUserDrafts] = useState([]);

  // Edit State
  const [editData, setEditData] = useState({});
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  // Filters & Stats
  const [selectedFilters, setSelectedFilters] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All'); 
  const [searchQuery, setSearchQuery] = useState('');
  const [likedCount, setLikedCount] = useState(0);
  const [highlightDraft, setHighlightDraft] = useState(false);

  // --- AUTHENTICATION SYNC ---
  useEffect(() => {
    if (currentUser) {
      loadUserProfile();
      loadUserProperties();
      loadUserDrafts();
      loadUserLikedCount();
    } else {
      setProfileUser(null);
      setUserProperties([]);
      setUserDrafts([]);
      setLikedCount(0);
    }
  }, [currentUser]);

  // --- Click Outside to Close Menu ---
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        mobileMenuOpen &&
        menuRef.current &&
        !menuRef.current.contains(event.target) &&
        toggleBtnRef.current &&
        !toggleBtnRef.current.contains(event.target)
      ) {
        setMobileMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [mobileMenuOpen]);

  // --- Helpers ---
  const getUserId = () => currentUser?.Id ?? currentUser?.id ?? currentUser?.user_Id ?? null;

  const getUserRole = () => {
    if (!profileUser) return 'User';
    const role = profileUser.Role || profileUser.role || 'User';
    const normalizedRole = role.toLowerCase();
    if (normalizedRole === 'admin') return 'ADMIN';
    if (normalizedRole === 'owner') return 'OWNER';
    return 'USER';
  };

  const isOwner = () => {
    const role = getUserRole();
    return role === 'OWNER' || role === 'ADMIN';
  };

  const isVerified = () => {
    const v = profileUser?.Is_Verified ?? profileUser?.is_verified;
    return v === true || v === 1;
  };

  const getMemberSince = () => {
    if (!profileUser) return 'N/A';
    const dateStr = profileUser.Created_At || profileUser.created_At || profileUser.createdAt;
    return formatDate(dateStr);
  };

  const formatDate = (dateString) => {
    if (!dateString || dateString === '0001-01-01T00:00:00') return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric', month: 'short', day: 'numeric'
    });
  };

  const handleInputChange = (field, value) => {
    setEditData(prev => ({ ...prev, [field]: value }));
  };

  // --- LOGOUT LOGIC ---
  const handleLogout = () => {
    // 1. Clear User Data
    localStorage.removeItem('currentUser');
    localStorage.removeItem('user');
    
    // 2. FIX: Clear Draft Data to prevent cross-user conflicts
    localStorage.removeItem('draftId');
    localStorage.removeItem('draftOwnerId');

    if (triggerLogin) triggerLogin(null);
    setProfileUser(null);
    navigate('/login');
  };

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

  // --- Navigation & Interactions ---
  const handleNavClick = (tab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  const handleContinue = (draft) => {
    if (!draft) return;
    const step = (draft.currentStep || 'step1').toLowerCase().replace(/\s/g, '');
    const draftId = draft.Id ?? draft.id;
    const propertyType = draft.PropertyType ?? draft.propertyType;
    const listingType = draft.ListingType ?? draft.listingType;
    
    // FIX: Pass ownerId explicitly so PostProperty doesn't have to guess
    const navState = { 
        draftId, 
        propertyType, 
        listingType, 
        fromDraftFlow: true,
        ownerId: getUserId() 
    };

    if (step.includes('step1') || step === '1') navigate('/post-property', { state: navState });
    else if (step.includes('step2') || step === '2') navigate('/addproperty', { state: navState });
    else if (step.includes('step3') || step === '3') navigate(`/gmaps`, { state: navState });
    else if (step.includes('step4') || step === '4') navigate(`/preferences`, { state: navState });
    else if (step.includes('step5') || step === '5') navigate('/addphotos', { state: { ...navState, entityType: "property" } });
    else navigate('/post-property', { state: navState });
  };

  const handleStatClick = (type) => {
    if (type === 'listings') {
      setActiveTab('listings');
    }
    else if (type === 'drafts') {
      if (userDrafts.length > 0) {
        if (activeTab !== 'dashboard') setActiveTab('dashboard');
        setTimeout(() => {
          if (draftSectionRef.current) {
            draftSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
            setHighlightDraft(true);
            setTimeout(() => setHighlightDraft(false), 2000);
          }
        }, 100);
      }
    }
    else if (type === 'liked') {
      if (changeMainTab) changeMainTab('wishlist');
    }
  };

  // --- Data Loading ---
  const loadUserProfile = async () => {
    setProfileLoading(true);
    const id = getUserId();
    if (!id) { setProfileLoading(false); return; }

    try {
      const res = await fetch(`${API_BASE}/Users/${id}`);
      if (res.ok) {
        const data = await res.json();
        setProfileUser(data);
        setEditData({
          ...data,
          Firstname: data.Firstname || data.firstname || '',
          Lastname: data.Lastname || data.lastname || '',
          Email: data.Email || data.email || '',
          Phone: data.Phone || data.phone || '',
          Birth_Date: data.Birth_Date || data.birth_Date || ''
        });
      } else {
        setProfileUser(currentUser);
        setEditData(currentUser || {});
      }
    } catch {
      setProfileUser(currentUser);
      setEditData(currentUser || {});
    } finally {
      setProfileLoading(false);
    }
  };

  const loadUserDrafts = async () => {
    const id = getUserId();
    if (!id) return;
    try {
      const res = await fetch(`${API_BASE}/drafts/user/${id}`);
      if (res.ok) {
        const drafts = await res.json();
        setUserDrafts(drafts);
      }
    } catch (error) { console.error(error); }
  };

  const loadUserLikedCount = async () => {
    const id = getUserId();
    if (!id) return;
    try {
      const res = await fetch(`${API_BASE}/SavedItems`);
      if (res.ok) {
        const allItems = await res.json();
        const count = allItems.filter(item => item.user_Id === id).length;
        setLikedCount(count);
      }
    } catch (error) { console.error(error); }
  };

  const loadUserProperties = async () => {
    const id = getUserId();
    if (!id) return;

    setPropertiesLoading(true);
    try {
      const res = await fetch(`${API_BASE}/Properties`);
      if (!res.ok) { setUserProperties([]); return; }
      const allProperties = await res.json();
      const userProps = allProperties.filter(prop => (prop.owner_Id ?? prop.ownerId) === id);

      const enriched = await Promise.all(userProps.map(async (prop) => {
        try {
          const typeId = prop.property_Type_Id ?? prop.propertyTypeId ?? prop.property_type_id ?? prop.Property_Type_Id;
          const detailEndpoints = { 1: 'HouseFlatDetails', 2: 'ShopDetails', 3: 'CommercialLandDetails', 4: 'PgDetails' };
          const detailEndpoint = detailEndpoints[typeId];

          const propId = prop.id ?? prop.Id ?? prop.property_Id ?? prop.propertyId;

          const [pricingRes, detailRes, coverRes] = await Promise.all([
            propId ? fetch(`${API_BASE}/PropertyPricing/${propId}`).catch(() => ({ ok: false })) : { ok: false },
            detailEndpoint && propId ? fetch(`${API_BASE}/${detailEndpoint}/${propId}`).catch(() => ({ ok: false })) : { ok: false }
            ,
            propId ? fetch(`${API_BASE}/Media/property/${propId}/cover`).catch(() => ({ ok: false })) : { ok: false }
          ]);

          const pricing = pricingRes.ok ? await pricingRes.json() : null;
          let detailData = detailRes.ok ? await detailRes.json() : null;
          const coverMedia = coverRes.ok ? await coverRes.json() : null;
          const coverUrl = coverMedia?.url ?? coverMedia?.Url ?? null;
          let locationData = null;
          if (detailData && (detailData.location_Id || detailData.Location_Id)) {
            const locId = detailData.location_Id || detailData.Location_Id;
            const locRes = await fetch(`${API_BASE}/Locations/${locId}`);
            if (locRes.ok) locationData = await locRes.json();
          }
          return { ...prop, pricing, detailData, location: locationData, coverUrl };
        } catch { return prop; }
      }));
      setUserProperties(enriched);
    } catch (err) { console.error(err); }
    finally { setPropertiesLoading(false); }
  };

  const handleSave = async () => {
    setSaving(true);
    const id = getUserId();
    const payload = { ...editData, Email: editData.Email && editData.Email.trim() !== '' ? editData.Email : null };

    try {
      const res = await fetch(`${API_BASE}/Users/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        const updated = await res.json();
        setProfileUser(updated);
        setIsEditing(false);
        toast.success("Profile updated successfully!");
      } else {
        toast.error("Failed to update profile");
      }
    } catch {
      toast.error("Error saving profile");
    }
    finally { setSaving(false); }
  };

  const getUserPhone = () =>
    editData.Phone ||
    profileUser?.Phone ||
    profileUser?.phone ||
    currentUser?.Phone ||
    currentUser?.phone ||
    '';

  const handleChangePasswordClick = () => {
    const phone = getUserPhone();
    if (!phone) {
      toast.warn("Phone number missing. Please contact support to reset password.");
      return;
    }
    const returnUrl = '/home';
    navigate(`/password-setup?phone=${encodeURIComponent(phone)}&returnUrl=${encodeURIComponent(returnUrl)}&requireCurrent=1`);
  };

  // --- Formatters ---
  const getPropertyTypeLabel = (prop) => {
    const typeId = prop.property_Type_Id ?? prop.propertyTypeId ?? prop.property_type_id ?? prop.Property_Type_Id;
    return { 1: 'House', 2: 'Shop', 3: 'Commercial', 4: 'PG' }[typeId] || 'Property';
  };

  const getListingType = (prop) => {
    const listId = prop.listing_Type_Id ?? prop.listingTypeId ?? prop.listing_type_id ?? prop.Listing_Type_Id;
    return { 1: "Rent", 2: "Lease", 3: "Sale" }[listId] || "Rent";
  };

  const getPropertyTitle = (prop) => {
    if (prop.detailData?.Title) return prop.detailData.Title;
    if (prop.detailData?.title) return prop.detailData.title;
    if (prop.title && prop.title !== "Untitled") return prop.title;
    const type = getPropertyTypeLabel(prop);
    const listing = getListingType(prop);
    return `${type} for ${listing}`;
  };

  const getFullLocationString = (prop) => {
    const loc = prop.location;
    if (!loc) return 'Location not specified';
    const parts = [
      loc.address_Line_1 || loc.Address_Line_1,
      loc.address_Line_2 || loc.Address_Line_2,
      loc.city || loc.City,
      loc.state || loc.State,
      loc.pin_Code || loc.Pin_Code
    ].filter(p => p && p.trim() !== '');
    return parts.length > 0 ? parts.join(', ') : 'Location N/A';
  };

  // --- UPDATED FILTER LOGIC ---
  const filterUserProperties = (props) => {
    let filtered = props;

    // 1. Filter by Property Type (Existing)
    if (selectedFilters.length > 0) {
      filtered = filtered.filter(p => selectedFilters.includes(getPropertyTypeLabel(p)));
    }

    // 2. Filter by Status (New)
    if (statusFilter !== 'All') {
        filtered = filtered.filter(p => {
        const s = p.status;
        if (statusFilter === 'Live') return s === 1 || s === "Approved";
        if (statusFilter === 'Rejected') return s === 2 || s === "Rejected";
        if (statusFilter === 'Sold') return s === 3 || s === "Sold";
        // Default to Pending for anything else
        if (statusFilter === 'Pending') return !(s === 1 || s === "Approved" || s === 2 || s === "Rejected" || s === 3 || s === "Sold");
        return true;
        });
    }

    // 3. Search by name/title and property id (New)
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      filtered = filtered.filter((p) => {
        const propertyId = String(p.id ?? p.Id ?? p.property_Id ?? p.propertyId ?? '').toLowerCase();
        const title = getPropertyTitle(p).toLowerCase();
        return propertyId.includes(q) || title.includes(q);
      });
    }

    return filtered;
  };

  const renderPrice = (prop) => {
    if (!prop.pricing) return <span className="price-main">N/A</span>;
    const p = Array.isArray(prop.pricing) ? prop.pricing[0] : prop.pricing;
    const listingType = getListingType(prop).toLowerCase();

    if (listingType === 'sale') {
      return <span className="price-main">₹{(p.sale_Price || p.amount || 0).toLocaleString('en-IN')}</span>;
    }
    else if (listingType === 'rent') {
      return (
        <div>
          <span className="price-main">₹{(p.rent || 0).toLocaleString('en-IN')}/m</span>
          {p.deposit && <span className="price-sub">Dep: ₹{(p.deposit).toLocaleString('en-IN')}</span>}
        </div>
      );
    }
    else if (listingType === 'lease') {
      return (
        <div>
          <span className="price-main">₹{(p.lease_Amount || p.amount || 0).toLocaleString('en-IN')}</span>
          {p.lease_Duration && <span className="price-sub">{p.lease_Duration} Months</span>}
        </div>
      );
    }
    return <span className="price-main">₹{(p.amount || 0).toLocaleString('en-IN')}</span>;
  };

  const getStatusInfo = (prop) => {
    const status = prop?.status;
    if (status === 1 || status === "Approved") return { statusLabel: "Live", statusClass: "status-active" };
    if (status === 2 || status === "Rejected") return { statusLabel: "Rejected", statusClass: "status-rejected" };
    if (status === 3 || status === "Sold") return { statusLabel: "Sold", statusClass: "status-sold" };
    return { statusLabel: "Pending", statusClass: "status-pending" };
  };

  // --- RENDER ---
  if (profileLoading) return <ManeLoader />;

  // === GUEST VIEW ===
  if (!currentUser) {
    return (
      <div className="profile-container" style={{ minHeight: '80vh' }}>
        <GuestLoginModal
          isOpen={true}
          title="Profile Access"
          message="Log in to view your Properties, manage your properties, and update your personal details."
          onClose={() => navigate('/')}
        />
      </div>
    );
  }

  // === AUTHENTICATED VIEW ===
  const filteredProperties = filterUserProperties(userProperties);

  return (
    <div className="profile-container">
      <div className="profile-wrapper">

        {/* === SIDEBAR === */}
          <aside className="profile-sidebar">
            <div className="sidebar-widget user-mini-card">
              <button
                className="mobile-menu-toggle"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                ref={toggleBtnRef}
              >
                <i className={`fa ${mobileMenuOpen ? 'fa-times' : 'fa-bars'}`}></i>
              </button>

              <div className="avatar-large">
                {((editData.Firstname ?? profileUser?.Firstname ?? 'U')).charAt(0).toUpperCase()}
              </div>
              <div className="user-mini-info-block">
                <div className="user-name-row">
            <span className="user-mini-name">
              {((editData.Firstname ?? '') + ' ' + (editData.Lastname ?? '')).trim()}
            </span>
            {isVerified() && <span className="verified-icon" title="Verified"><i className="fa fa-check"></i></span>}
                </div>
                <span className="user-mini-role">{getUserRole()}</span>
              </div>
            </div>

            <div
              className={`sidebar-widget nav-widget ${mobileMenuOpen ? 'mobile-visible' : ''}`}
              ref={menuRef}
              style={{ padding: '12px' }}
            >
              <ul className="nav-menu">
                <li className={`nav-item ${activeTab === 'dashboard' ? 'active' : ''}`} onClick={() => handleNavClick('dashboard')}>
            <i className="fa fa-th-large"></i> Dashboard
                </li>
                <li className={`nav-item ${activeTab === 'listings' ? 'active' : ''}`} onClick={() => handleNavClick('listings')}>
            <i className="fa fa-list"></i> My Properties
                </li>
                <li className={`nav-item ${activeTab === 'settings' ? 'active' : ''}`} onClick={() => handleNavClick('settings')}>
            <i className="fa fa-user"></i> Personal Details
                </li>
                <li className="nav-item" onClick={() => { setMobileMenuOpen(false); navigate('/contact-us'); }}>
            <i className="fa fa-life-ring"></i> Need Help
                </li>
                <li className="nav-item logout" onClick={handleLogout}>
            <i className="fa fa-sign-out"></i> Sign Out
                </li>
              </ul>
            </div>

            <a href="/contact-us" className="sidebar-widget support-card">
              <div className="support-icon"><i className="fa fa-life-ring"></i></div>
              <div className="support-text">
                <h5>Need Help?</h5>
                <p>Contact support.</p>
              </div>
            </a>
          </aside>

          {/* === MAIN CONTENT === */}
        <main className="profile-content">

          {/* View: DASHBOARD */}
          {activeTab === 'dashboard' && (
            <>
              <div className="stats-row">
                {isOwner() ? (
                  <div className="stat-card clickable" onClick={() => handleStatClick('listings')}>
                    <div className="stat-icon-box icon-listings">
                      <i className="fa fa-building"></i>
                    </div>
                    <div className="stat-text-box">
                      <span className="stat-value">{userProperties.length}</span>
                      <span className="stat-label">Total Properties</span>
                    </div>
                  </div>
                ) : (
                  <div className="stat-card welcome-border">
                    <span className="stat-value">Welcome!</span>
                    <span className="stat-label">Start your journey today</span>
                  </div>
                )}

                {(isOwner() || userDrafts.length > 0 || userProperties.length > 0) && (
                  <div className="stat-card clickable" onClick={() => handleStatClick('drafts')}>
                    <div className="stat-icon-box icon-drafts">
                      <i className="fa fa-pencil-square-o"></i>
                    </div>
                    <div className="stat-text-box">
                      <span className="stat-value">{userDrafts.length}</span>
                      <span className="stat-label">Drafts</span>
                    </div>
                  </div>
                )}

                <div className="stat-card clickable" onClick={() => handleStatClick('liked')}>
                  <div className="stat-icon-box icon-liked">
                    <i className="fa fa-heart"></i>
                  </div>
                  <div className="stat-text-box">
                    <span className="stat-value">{likedCount}</span>
                    <span className="stat-label">Liked Properties</span>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-icon-box icon-active">
                    <i className="fa fa-shield"></i>
                  </div>
                  <div className="stat-text-box">
                    <span className="stat-value" style={{ fontSize: '20px' }}>Active</span>
                    <span className="stat-label">Account Status</span>
                  </div>
                </div>
              </div>

              {userDrafts.length > 0 && (
                <div className={`draft-section ${highlightDraft ? 'highlight-pulse' : ''}`} ref={draftSectionRef}>
                  <div className="draft-info">
                    <h3>
                      <span className="draft-pill">Draft</span>
                      Finish your {userDrafts[0].PropertyType || 'Property'} Property
                    </h3>
                    <p className="draft-desc">
                      {userDrafts[0].ListingType} Property saved on:
                      <strong> {formatDate(userDrafts[0].UpdatedAt || userDrafts[0].updatedAt || userDrafts[0].updated_at)}</strong>
                    </p>
                  </div>
                  <button className="btn-continue" onClick={() => handleContinue(userDrafts[0])}>
                    Continue Draft <i className="fa fa-arrow-right" style={{ marginLeft: '5px' }}></i>
                  </button>
                </div>
              )}

              <div className={`section-card full-height-section quick-actions-card ${isOwner() ? 'mobile-hidden' : ''}`}>
                <div className="section-header">
                  <h3>Quick Actions</h3>
                </div>
                {isOwner() ? (
                  <div className="cta-box">
                    <h3>Manage your Real Estate</h3>
                    <p>Go to the <b>My Properties</b> tab to view, edit, or promote your properties.</p>
                    <button className="cta-btn" onClick={() => setActiveTab('listings')}>Go to My Properties</button>
                  </div>
                ) : (
                  <div className="cta-box">
                    <h3>Ready to list your property?</h3>
                    <p>Become a host/owner on our platform to start listing your properties.</p>
                    <button className="cta-btn" onClick={() => navigate('/post-property', { state: { resetDraft: true, ownerId: getUserId() } })}>+ List Your Property</button>
                  </div>
                )}
              </div>
            </>
          )}

          {/* View: MY LISTINGS */}
          {activeTab === 'listings' && (
            <div className="section-card full-height-section listings-section-card">
              <div className="section-header">
                <div className="section-header-top">
                  <h3>My Properties</h3>
                  {(isOwner() || userDrafts.length > 0) && (
                    userDrafts.length > 0 ? (
                      <button className="btn-continue" style={{ padding: '8px 16px', fontSize: '13px' }} onClick={() => handleContinue(userDrafts[0])}>
                        Continue Draft <i className="fa fa-arrow-right" style={{ marginLeft: '5px' }}></i>
                      </button>
                    ) : (
                      <button
                        className="view-btn"
                        style={{ borderColor: 'var(--primary)', color: 'var(--primary)' }}
                        onClick={() => navigate('/post-property', { state: { resetDraft: true, ownerId: getUserId() } })}
                      >
                        <i className="fa fa-plus"></i> Add Property
                      </button>
                    )
                  )}
                </div>
                {(isOwner() || userDrafts.length > 0) && (
                  <div className="listing-header-actions">
                    {/* Line 1 (Mobile): Types */}
                    <div className="filter-group-types">
                      <button className={`filter-pill ${selectedFilters.length === 0 ? 'active' : ''}`} onClick={() => toggleFilter("All")}>All Types</button>
                      {["House", "Shop", "Commercial", "PG"].map(type => (
                        <button key={type} className={`filter-pill ${selectedFilters.includes(type) ? 'active' : ''}`} onClick={() => toggleFilter(type)}>{type}</button>
                      ))}
                    </div>

                    {/* Line 2: Search + Status + Actions */}
                    <div className="filter-group-actions">
                      <input
                        type="text"
                        className="form-input"
                        style={{ maxWidth: '460px' }}
                        placeholder="Search by Property Title or Property ID"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                      />
                      <div className="select-wrapper">
                        <select
                          className="filter-select"
                          value={statusFilter}
                          onChange={(e) => setStatusFilter(e.target.value)}
                        >
                          <option value="All">All Status</option>
                          <option value="Live">Live</option>
                          <option value="Pending">Pending</option>
                          <option value="Rejected">Rejected</option>
                          <option value="Sold">Sold</option>
                        </select>
                        <i className="fa fa-chevron-down select-arrow"></i>
                      </div>

                    </div>
                  </div>
                )}
              </div>

              {(!isOwner() && userDrafts.length === 0 && userProperties.length === 0) ? (
                <div className="empty-state-box">
                  <p>You have no Properties because you are not registered as an Owner yet.</p>
                  <button className="cta-btn" onClick={() => navigate('/post-property')}>Become an Owner</button>
                </div>
              ) : (
                <>  
                  {propertiesLoading ? (
                    <div className="empty-state-box">Loading properties...</div>
                  ) : filteredProperties.length > 0 ? (
                    <>
                      {/* Desktop/table view (unchanged) */}
                      <div className="properties-list properties-list-desktop">
                        <table className="list-table">
                          <thead>
                            <tr>
                              <th>SNo.</th>
                              <th>Property ID</th>
                              <th>Property Title</th>
                              <th>Location</th>
                              <th>Price</th>
                              <th>Status</th>
                              <th>Action</th>
                            </tr>
                          </thead>
                          <tbody>
                            {filteredProperties.map((prop, index) => {
                              const displayTitle = getPropertyTitle(prop);
                              const fullAddress = getFullLocationString(prop);
                              const typeLabel = getPropertyTypeLabel(prop);
                              const listingLabel = getListingType(prop);
                              const subtitle = `${typeLabel} for ${listingLabel}`;
                              const showSubtitle = displayTitle.toLowerCase() !== subtitle.toLowerCase();
                              const propertyId = prop.id ?? prop.Id ?? prop.property_Id ?? prop.propertyId ?? 'N/A';
                              const { statusLabel, statusClass } = getStatusInfo(prop);

                              return (
                                <tr key={propertyId ?? index}>
                                  <td>{index + 1}</td>
                                  <td>{propertyId}</td>
                                  <td>
                                    <span className="prop-title-text">{displayTitle}</span>
                                    {showSubtitle && (
                                      <span className="prop-type-sub">{subtitle}</span>
                                    )}
                                  </td>
                                  <td>
                                    <span className="prop-loc-full" title={fullAddress}>{fullAddress}</span>
                                  </td>
                                  <td>
                                    {renderPrice(prop)}
                                  </td>
                                  <td>
                                    <span className={`status-badge ${statusClass}`}>
                                      {statusLabel}
                                    </span>
                                  </td>
                                  <td>
                                    <button className="view-btn" onClick={() => navigate(`/property/${propertyId}`)}>Manage</button>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>

                      {/* Mobile/cards view */}
                      <div className="properties-list-mobile" role="list" aria-label="My Properties">
                        {filteredProperties.map((prop, index) => {
                          const displayTitle = getPropertyTitle(prop);
                          const propertyId = prop.id ?? prop.Id ?? prop.property_Id ?? prop.propertyId ?? 'N/A';
                          const typeLabel = getPropertyTypeLabel(prop);
                          const listingLabel = getListingType(prop);
                          const fullAddress = getFullLocationString(prop);
                          const { statusLabel, statusClass } = getStatusInfo(prop);
                          const coverUrl = prop.coverUrl ?? null;

                          return (
                            <div
                              className="property-mobile-card"
                              key={propertyId ?? index}
                              role="button"
                              tabIndex={0}
                              aria-label={`Open property ${displayTitle} #${propertyId}`}
                              onClick={() => navigate(`/property/${propertyId}`)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter" || e.key === " ") {
                                  e.preventDefault();
                                  navigate(`/property/${propertyId}`);
                                }
                              }}
                            >
                              <div className="property-mobile-row">
                                <div className="property-mobile-thumb" aria-hidden="true">
                                  {coverUrl ? (
                                    <img src={coverUrl} alt="" loading="lazy" />
                                  ) : (
                                    <div className="property-mobile-thumb-fallback">
                                      <i className="fa fa-home"></i>
                                    </div>
                                  )}
                                </div>

                                <div className="property-mobile-main">
                                  <div className="property-mobile-top">
                                    <div className="property-mobile-title">
                                      <span className="property-mobile-title-text">{displayTitle}</span>
                                      <span className="property-mobile-id">#{propertyId}</span>
                                    </div>
                                    <span className={`status-badge ${statusClass}`}>{statusLabel}</span>
                                  </div>

                                  <div className="property-mobile-subtitle">{`${typeLabel} for ${listingLabel}`}</div>
                                  <div className="property-mobile-location" title={fullAddress}>{fullAddress}</div>
                                  <div className="property-mobile-meta">
                                    <div className="property-mobile-price">{renderPrice(prop)}</div>
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </>
                  ) : (
                    <div className="empty-state-box empty-state-italic">
                      No Properties found matching filters.
                      {userDrafts.length > 0 ? (
                        <div className="empty-state-action">
                          <span>You have a saved draft. </span>
                          <span
                            className="text-link text-link-underline"
                            onClick={() => handleContinue(userDrafts[0])}
                          >
                            Continue Draft
                          </span>
                        </div>
                      ) : (
                        <span
                          className="text-link"
                          onClick={() => navigate('/post-property', { state: { resetDraft: true, ownerId: getUserId() } })}
                        >
                          Post a property now.
                        </span>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* View: SETTINGS */}
          {activeTab === 'settings' && (
            <div className="section-card fit-height-section">
              <div className="section-header">
                <h3>Personal Details</h3>
                {!isEditing && <button className="view-btn" onClick={() => setIsEditing(true)}><i className="fa fa-pencil"></i> Edit</button>}
              </div>

              <div className="form-grid-2">
                <div className="form-group">
                  <label className="form-label">First Name</label>
                  <input className="form-input" value={editData.Firstname || ''} onChange={(e) => handleInputChange('Firstname', e.target.value)} disabled={!isEditing} />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name</label>
                  <input className="form-input" value={editData.Lastname || ''} onChange={(e) => handleInputChange('Lastname', e.target.value)} disabled={!isEditing} />
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input className="form-input" value={editData.Email || ''} onChange={(e) => handleInputChange('Email', e.target.value)} disabled={!isEditing} />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input className="form-input" value={editData.Phone || ''} disabled={true} />
                </div>
                <div className="form-group">
                  <label className="form-label">Date of Birth</label>
                  <input type="date" className="form-input" value={editData.Birth_Date ? editData.Birth_Date.split('T')[0] : ''} onChange={(e) => handleInputChange('Birth_Date', e.target.value)} disabled={!isEditing} />
                </div>
                <div className="form-group">
                  <label className="form-label">Member Since</label>
                  <div style={{ padding: '10px 0', fontSize: '14px', color: '#333', flex: 1 }}>{getMemberSince()}</div>
                </div>
              </div>

              {isEditing && (
                <div className="form-actions">
                  <button className="save-btn" onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : 'Save Changes'}</button>
                  <button className="cancel-btn" onClick={() => { setIsEditing(false); loadUserProfile(); }}>Cancel</button>
                </div>
              )}

              <div className="password-card">
                <div className="password-text">
                  <h4>Change Password</h4>
                  <p className="password-hint">Update your password to keep your account secure.</p>
                </div>
                <div className="password-actions">
                  <button className="password-btn" onClick={handleChangePasswordClick}>
                    <i className="fa fa-lock"></i> Change Password
                  </button>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default Profile;
