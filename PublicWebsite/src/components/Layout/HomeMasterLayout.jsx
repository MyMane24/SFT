import React, { useState, useEffect, useRef } from "react";
import { Link, useNavigate, useLocation, Outlet } from "react-router-dom";
import logo from "../../assets/logo.png";
import "../../styles/HomeMasterLayout.css";
import Footer from "../Footer/Footer";
import GuestLoginModal from "../../Modal/GuestLoginModal";
import { useCity } from "../../context/CityContext";

const API_BASE = "/api";

const TAB_PATHS = {
  explore: "/home/",
  profile: "/profile/",
  wishlist: "/wishlist/",
  notifications: "/notifications/",
};

const normalizePath = (p = "") =>
  p.length > 1 && p.endsWith("/") ? p.slice(0, -1) : p;

const PATH_TABS = {
  "/home": "explore",
  "/profile": "profile",
  "/wishlist": "wishlist",
  "/notifications": "notifications",
};

const HomeMasterLayout = ({
  children,
  searchQuery = "",
  setSearchQuery = () => {},
  onFilterClick = () => {},
  isFilterApplied = false,
  activeTab: activeTabProp,
  onTabChange: onTabChangeProp,
  wishlistCount = 0,
  notificationCount = 0,
  currentUser: currentUserProp,
}) => {
  const { selectedCity, setSelectedCity } = useCity();
  const [isDesktopMenuOpen, setIsDesktopMenuOpen] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showMobileAddMenu, setShowMobileAddMenu] = useState(false);
  const [showCityDropdown, setShowCityDropdown] = useState(false);
  const [userDraft, setUserDraft] = useState(null);
  const [isMobileHeaderCompact, setIsMobileHeaderCompact] = useState(false);
  const [currentUser, setCurrentUser] = useState(currentUserProp || null);
  const menuRef = useRef(null);
  const mobileMenuRef = useRef(null);

  const headerRef = useRef(null);
  const layoutScrollRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();
  const [isMobile, setIsMobile] = useState(() => {
    if (typeof window === "undefined") return false;
    return window.innerWidth <= 767;
  });

  const activeTab = activeTabProp || PATH_TABS[normalizePath(location.pathname)] || "explore";

  const onTabChange = onTabChangeProp || ((tab) => {
    const path = TAB_PATHS[tab];
    if (path) navigate(path);
  });

  // Load currentUser from localStorage if not provided via prop
  useEffect(() => {
    if (!currentUserProp) {
      const data = localStorage.getItem("currentUser");
      if (data) {
        try { setCurrentUser(JSON.parse(data)); } catch {}
      }
    } else {
      setCurrentUser(currentUserProp);
    }
  }, [currentUserProp]);

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      const targetInDesktop = menuRef.current && menuRef.current.contains(event.target);
      const targetInMobile = mobileMenuRef.current && mobileMenuRef.current.contains(event.target);
      if (!targetInDesktop && !targetInMobile) {
        setIsDesktopMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Close mobile add menu on route change
  useEffect(() => {
    setShowMobileAddMenu(false);
  }, [location.pathname]);

  // Restore scroll position when coming back from another page
  useEffect(() => {
    const el = layoutScrollRef.current;
    if (!el) return;
    const saved = sessionStorage.getItem("home_scroll");
    if (saved) {
      const pos = parseInt(saved, 10);
      if (!isNaN(pos)) {
        requestAnimationFrame(() => { el.scrollTop = pos; });
      }
      sessionStorage.removeItem("home_scroll");
    }
  }, []);

  // Save scroll position on scroll
  useEffect(() => {
    const el = layoutScrollRef.current;
    if (!el) return;
    let timer;
    const save = () => {
      sessionStorage.setItem("home_scroll", String(el.scrollTop));
    };
    const handle = () => {
      clearTimeout(timer);
      timer = setTimeout(save, 200);
    };
    el.addEventListener("scroll", handle, { passive: true });
    return () => {
      el.removeEventListener("scroll", handle);
      clearTimeout(timer);
      save();
    };
  }, []);

  // Scroll to top when active tab changes
  useEffect(() => {
    if (layoutScrollRef.current) {
      layoutScrollRef.current.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [activeTab]);

  // Mobile-only: collapse the logo row once the user scrolls down,
  // keeping the search (+ filter) row visible.
  useEffect(() => {
    if (activeTab === "profile") {
      setIsMobileHeaderCompact(false);
      return;
    }

    if (typeof window === "undefined") return;

    const mq = window.matchMedia("(max-width: 767px)");
    const handleMobileChange = (e) => setIsMobile(e.matches);
    mq.addEventListener("change", handleMobileChange);
    let rafId = 0;
    const threshold = 12;

    const getScrollTop = () => {
      return window.scrollY || document.documentElement.scrollTop || 0;
    };

    const update = () => {
      rafId = 0;
      if (!mq.matches) {
        setIsMobileHeaderCompact(false);
        return;
      }

      const next = getScrollTop() > threshold;
      setIsMobileHeaderCompact((prev) => (prev === next ? prev : next));
    };

    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(update);
    };

    const onMediaChange = () => update();

    update();
    document.addEventListener("scroll", onScroll, true);

    if (mq.addEventListener) mq.addEventListener("change", onMediaChange);
    else mq.addListener(onMediaChange);

    return () => {
      document.removeEventListener("scroll", onScroll, true);
      if (rafId) window.cancelAnimationFrame(rafId);
      if (mq.removeEventListener) {
        mq.removeEventListener("change", onMediaChange);
        mq.removeEventListener("change", handleMobileChange);
      } else {
        mq.removeListener(onMediaChange);
      }
    };
  }, [activeTab]);

  // Ensure vertical wheel/trackpad scrolls the main container even when pointer is over a horizontal row.
  // (wheel forwarding disabled) use native browser scrolling for best responsiveness

  // set CSS variable --header-height to match header element height
  useEffect(() => {
    const el = headerRef.current;
    if (!el) return;

    const setHeaderHeight = () => {
      const h = el.offsetHeight || 0;
      document.documentElement.style.setProperty('--header-height', `${h}px`);
    };

    setHeaderHeight();

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(setHeaderHeight);
      ro.observe(el);
      return () => ro.disconnect();
    }

    window.addEventListener('resize', setHeaderHeight);
    return () => window.removeEventListener('resize', setHeaderHeight);
  }, []);

  // set CSS variable --filter-height based on the filter bar DOM element
  useEffect(() => {
    const findAndObserve = () => {
      const fb = document.querySelector('.filter-bar');
      if (!fb) return null;
      const setFilterHeight = () => {
        const h = fb.offsetHeight || 0;
        document.documentElement.style.setProperty('--filter-height', `${h}px`);
      };
      setFilterHeight();
      if (typeof ResizeObserver !== 'undefined') {
        const ro = new ResizeObserver(setFilterHeight);
        ro.observe(fb);
        return ro;
      }
      const onResize = () => setFilterHeight();
      window.addEventListener('resize', onResize);
      return { disconnect: () => window.removeEventListener('resize', onResize) };
    };

    // initial find
    let observerHandle = findAndObserve();

    // in case filter-bar is rendered later, watch for its insertion
    const mo = new MutationObserver(() => {
      if (!document.querySelector('.filter-bar')) return;
      if (observerHandle && observerHandle.disconnect) observerHandle.disconnect();
      observerHandle = findAndObserve();
    });
    mo.observe(document.body, { childList: true, subtree: true });

    return () => {
      if (observerHandle && observerHandle.disconnect) observerHandle.disconnect();
      mo.disconnect();
    };
  }, []);

  // --- Fetch Draft Logic ---
  useEffect(() => {
    const fetchDrafts = async () => {
      const userId = currentUser?.Id ?? currentUser?.id ?? currentUser?.user_Id;
      if (!userId) {
        setUserDraft(null);
        return;
      }
      try {
        const res = await fetch(`${API_BASE}/drafts/user/${userId}`);
        if (res.ok) {
          const drafts = await res.json();
          if (drafts && drafts.length > 0) {
            setUserDraft(drafts[0]);
          } else {
            setUserDraft(null);
          }
        }
      } catch (e) {
        console.error("Error fetching drafts", e);
      }
    };
    fetchDrafts();
  }, [currentUser]);

  const handleMenuClick = (tab) => {
    onTabChange(tab);
    setIsDesktopMenuOpen(false);
  };

  const handleRouteMenuClick = (path) => {
    navigate(path);
    setIsDesktopMenuOpen(false);
  };

  // --- Handle Action (Add Property vs Continue Draft) ---
  const handlePropertyAction = () => {
    // NEW: Trigger Login Modal if Guest
    if (!currentUser) {
      setShowLoginModal(true);
      setShowMobileAddMenu(false);
      return;
    }

    if (userDraft) {
        // Continue Draft Logic
        const draft = userDraft;
        const step = (draft.currentStep || 'step1').toLowerCase().replace(/\s/g, '');
        const draftId = draft.Id ?? draft.id;
        const propertyType = draft.PropertyType ?? draft.propertyType;
        const listingType = draft.ListingType ?? draft.listingType;
        const ownerId = currentUser?.Id ?? currentUser?.id ?? currentUser?.user_Id;

        const navState = { 
            draftId, 
            propertyType, 
            listingType, 
            fromDraftFlow: true,
            ownerId 
        };

        if (step.includes('step1') || step === '1') navigate('/post-property', { state: navState });
        else if (step.includes('step2') || step === '2') navigate('/addproperty', { state: navState });
        else if (step.includes('step3') || step === '3') navigate(`/gmaps`, { state: navState });
        else if (step.includes('step4') || step === '4') navigate(`/preferences`, { state: navState });
        else if (step.includes('step5') || step === '5') navigate('/addphotos', { state: { ...navState, entityType: "property" } });
        else navigate('/post-property', { state: navState });

    } else {
        // Add Property Logic (Clean Slate)
        navigate('/post-property', { state: { resetDraft: true } });
    }
    setShowMobileAddMenu(false);
  };

  return (
    <>
      {/* --- HEADER (Fixed at viewport top) --- */}
      <header
        className={`layout-header ${isMobileHeaderCompact ? "mobile-compact" : ""}`}
        ref={headerRef}
      >
        <div className="header-content">
          {/* 1. Left: Logo + City Selector */}
          <div className="logo-city-row">
            {location.pathname.includes("/search-results") && !isMobile && (
              <button type="button" className="search-back-btn" onClick={() => { console.log("back clicked"); window.location.assign("/home"); }} aria-label="Go back">
                <i className="fa fa-arrow-left"></i>
              </button>
            )}
            <Link to="/home" className="logo-link">
              <img src={logo} alt="MyMane Logo" className="logo logo-img" />
              <span className="logo logo-text">
                <span className="logo-prefix">my</span><span className="logo-suffix">mane</span>
              </span>
            </Link>
            <div className="nav-divider"></div>
            <div className="city-selector" onClick={() => setShowCityDropdown(prev => !prev)} style={{cursor:'pointer'}}>
              <span className="city-dropdown-label">{selectedCity}</span>
              <i className="fa fa-chevron-down city-chevron"></i>
              {showCityDropdown && (
                <>
                  <div className="city-dropdown-backdrop" onClick={(e) => { e.stopPropagation(); setShowCityDropdown(false); }} />
                  <div className="city-dropdown-menu" onClick={(e) => e.stopPropagation()}>
                    {["All Cities", "Belagavi", "Hubballi"].map((c) => (
                      <button
                        key={c}
                        className={`city-dropdown-item ${selectedCity === c ? "active" : ""}`}
                        onClick={(e) => { e.stopPropagation(); setSelectedCity(c); setShowCityDropdown(false); }}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* 2. Center: Search Bar */}
          {activeTab !== "profile" && activeTab !== "explore" && activeTab !== "wishlist" && activeTab !== "notifications" && (
            <div className="search-row">
              <div className="desktop-search-shell">
                <div className="search-bar">
                  <i className="fa fa-search"></i>
                  <input
                    type="text"
                    placeholder="Search by locality, property type, or builder..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                  <button className="filter-icon-btn" onClick={onFilterClick}>
                    <i className="fa fa-filter"></i>
                    {isFilterApplied && <div className="filter-notification-dot"></div>}
                  </button>
                </div>

                <button className="search-btn">
                  Find Properties
                </button>
              </div>

              <div className="mobile-simple-search-shell">
                <button
                  type="button"
                  className="mobile-simple-search-bar"
                  onClick={() => navigate("/mobile-search")}
                  aria-label="Open mobile search filters"
                >
                  <i className="fa fa-search mobile-simple-search-icon" aria-hidden="true"></i>
                  <span className="mobile-simple-search-text">Search properties</span>
                  {!location.pathname.includes("/search-results") && (
                    <span className="mobile-simple-search-action" aria-hidden="true">
                      <i className="fa fa-arrow-right"></i>
                    </span>
                  )}
                </button>
              </div>

            </div>
          )}

          {/* 3. Right: Desktop Actions */}
          <div className="header-right-actions">
            <button
              className={`mobile-hamburger-btn ${isDesktopMenuOpen ? 'active' : ''}`}
              onClick={() => setIsDesktopMenuOpen((s) => !s)}
              aria-label="Open menu"
              title="Menu"
            >
              {isDesktopMenuOpen ? (
                <i className="fa fa-times"></i>
              ) : (
                <div className="hamburger-icon">
                  <span className="hamburger-line"></span>
                  <span className="hamburger-line"></span>
                  <span className="hamburger-line"></span>
                </div>
              )}
            </button>
            <button 
              className="navbar-btn btn-orange" 
              onClick={handlePropertyAction}
              style={{ display: activeTab === 'profile' ? 'none' : 'block' }}
            >
              Post Property
            </button>
            <button 
              className="navbar-btn btn-orange" 
              onClick={() => navigate('/post-requirement')}
              style={{ display: activeTab === 'profile' ? 'none' : 'block' }}
            >
              Post Requirements
            </button>

            {currentUser ? (
              <div className="desktop-menu-wrapper" ref={menuRef}>
                <button className={`hamburger-btn ${isDesktopMenuOpen ? 'active' : ''}`} onClick={() => setIsDesktopMenuOpen(!isDesktopMenuOpen)}>
                  <i className={`fa ${isDesktopMenuOpen ? 'fa-times' : 'fa-bars'}`}></i>
                </button>
                {isDesktopMenuOpen && (
                  <div className="menu-dropdown">
                    <div className={`menu-item ${activeTab === "explore" ? "active" : ""}`} onClick={() => handleMenuClick("explore") }>
                      <i className="fa fa-compass"></i> <span>Explore</span>
                    </div>
                    <div className={`menu-item ${activeTab === "wishlist" ? "active" : ""}`} onClick={() => handleMenuClick("wishlist") }>
                      <i className="fa fa-heart"></i> <span>Wishlist</span>
                    </div>
                    <div className={`menu-item ${activeTab === "notifications" ? "active" : ""}`} onClick={() => handleMenuClick("notifications") }>
                      <i className="fa fa-bell"></i> <span>Notifications</span>
                      {notificationCount > 0 && <span className="menu-badge">{notificationCount}</span>}
                    </div>
                    <div className="menu-item" onClick={() => handleRouteMenuClick("/blog")}>
                      <i className="fa fa-newspaper"></i> <span>Blog</span>
                    </div>
                    <div className={`menu-item ${activeTab === "profile" ? "active" : ""}`} onClick={() => handleMenuClick("profile") }>
                      <i className="fa fa-user"></i> <span>Profile</span>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <button 
                className="navbar-btn btn-orange" 
                onClick={() => navigate('/login')}
              >
                Get Started
              </button>
            )}
            {/* Mobile menu dropdown (also shown when hamburger toggled) */}
            {isDesktopMenuOpen && (
              <div className="mobile-menu-dropdown" ref={mobileMenuRef}>
                <div className={`menu-item ${activeTab === "explore" ? "active" : ""}`} onClick={() => handleMenuClick("explore") }>
                  <i className="fa fa-compass"></i> <span>Explore</span>
                </div>
                <div className={`menu-item ${activeTab === "wishlist" ? "active" : ""}`} onClick={() => handleMenuClick("wishlist") }>
                  <i className="fa fa-heart"></i> <span>Wishlist</span>
                </div>
                <div className={`menu-item ${activeTab === "notifications" ? "active" : ""}`} onClick={() => handleMenuClick("notifications") }>
                  <i className="fa fa-bell"></i> <span>Notifications</span>
                  {notificationCount > 0 && <span className="menu-badge">{notificationCount}</span>}
                </div>
                <div className="menu-item" onClick={() => handleRouteMenuClick("/blog")}>
                  <i className="fa fa-newspaper"></i> <span>Blog</span>
                </div>
                {currentUser ? (
                  <div className={`menu-item ${activeTab === "profile" ? "active" : ""}`} onClick={() => handleMenuClick("profile") }>
                    <i className="fa fa-user"></i> <span>Profile</span>
                  </div>
                ) : (
                  <div className="menu-item" onClick={() => navigate('/login')}>
                    <i className="fa fa-sign-in-alt"></i> <span>Login</span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      <div className="layout-container" style={{ paddingTop: 'var(--header-height)' }}>
        {/* --- SCROLLABLE AREA --- */}
        <div className="layout-scroll" ref={layoutScrollRef}>
          {/* --- MAIN CONTENT --- */}
          {children || <Outlet />}

          {/* --- FOOTER --- */}
          <Footer />
        </div>

        {/* --- MODALS --- */}
        <GuestLoginModal 
          isOpen={showLoginModal} 
          onClose={() => setShowLoginModal(false)}
          title="Login Required"
          message="Log in to list your property and manage drafts."
        />

        {showMobileAddMenu && (
          <div className="post-modal-overlay" onClick={() => setShowMobileAddMenu(false)}>
            <div className="post-modal-container" onClick={(e) => e.stopPropagation()}>
              <div className="post-modal-card">
                <div className="post-modal-buttons">
                  <button className="post-modal-btn post-modal-btn-primary" onClick={handlePropertyAction}>
                    <div className="post-modal-btn-icon">
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" width="26" height="26" strokeWidth="1.8">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                      </svg>
                    </div>
                    <div className="post-modal-btn-text">
                      <span className="post-modal-btn-title">Add Property</span>
                      <span className="post-modal-btn-tagline">List your space to sell or rent</span>
                    </div>
                  </button>
                  <button className="post-modal-btn post-modal-btn-secondary" onClick={() => { navigate('/post-requirement'); setShowMobileAddMenu(false); }}>
                    <div className="post-modal-btn-icon">
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" width="26" height="26" strokeWidth="1.8">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                    </div>
                    <div className="post-modal-btn-text">
                      <span className="post-modal-btn-title">Post Requirement</span>
                      <span className="post-modal-btn-tagline">Find your perfect match faster</span>
                    </div>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* --- BOTTOM NAVIGATION (Mobile Only) --- */}
        <nav className="bottom-nav">
          <button
            type="button"
            className={`dock-item ${activeTab === "explore" ? "active" : ""}`}
            onClick={() => onTabChange("explore")}
          >
            <div className="dock-icon">
              <i className="fa fa-search"></i>
            </div>
            <span>Explore</span>
          </button>
          <button
            type="button"
            className={`dock-item ${activeTab === "wishlist" ? "active" : ""}`}
            onClick={() => onTabChange("wishlist")}
          >
            <div className="dock-icon">
              <i className="fa fa-heart"></i>
              {wishlistCount > 0 && <span className="wishlist-badge">{wishlistCount}</span>}
            </div>
            <span>Wishlist</span>
          </button>
          <div className="mobile-add-wrapper bottom-add-wrapper">
            <button
              type="button"
              className="dock-item dock-item-primary"
              onClick={() => setShowMobileAddMenu(true)}
              aria-label="Add"
            >
              <div className="center-btn-pill" aria-hidden="true">
                <i className="fa fa-plus"></i>
              </div>
              <span>Post</span>
            </button>
          </div>
          <button
            type="button"
            className={`dock-item ${activeTab === "notifications" ? "active" : ""}`}
            onClick={() => onTabChange("notifications")}
          >
            <div className="dock-icon">
              <i className="fa fa-bell"></i>
              {notificationCount > 0 && <span className="wishlist-badge">{notificationCount}</span>}
            </div>
            <span>Alerts</span>
          </button>
          <button
            type="button"
            className={`dock-item ${activeTab === "profile" ? "active" : ""}`}
            onClick={() => onTabChange("profile")}
          >
            <div className="dock-icon">
              <i className="fa fa-user-circle"></i>
            </div>
            <span>Profile</span>
          </button>
        </nav>
      </div>
    </>
  );
};

export default HomeMasterLayout;
