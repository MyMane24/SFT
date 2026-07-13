import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { NotificationService } from '../services/NotificationService';
import ManeLoader from '../Modal/ManeLoader';
import "../styles/Notifications.css";

const API_BASE = "/api";

// --- Helper Component for Swipe Logic ---
const NotificationItem = ({ notif, onClick, onDelete }) => {
  const [touchStart, setTouchStart] = useState(null);
  const [touchEnd, setTouchEnd] = useState(null);
  const [isSwiped, setIsSwiped] = useState(false);
  
  // Define "High Priority" types that cannot be deleted
  const isHighPriority = notif.type === 'Alert' || notif.type === 'System';
  const isDeletable = !isHighPriority;

  // Touch Handlers
  const onTouchStart = (e) => {
    if (!isDeletable) return;
    setTouchEnd(null);
    setTouchStart(e.targetTouches[0].clientX);
  };

  const onTouchMove = (e) => setTouchEnd(e.targetTouches[0].clientX);

  const onTouchEnd = () => {
    if (!touchStart || !touchEnd || !isDeletable) return;
    const distance = touchStart - touchEnd;
    const isLeftSwipe = distance > 50;
    const isRightSwipe = distance < -50;

    if (isLeftSwipe) setIsSwiped(true);   // Reveal delete
    if (isRightSwipe) setIsSwiped(false); // Hide delete
  };

  const getIcon = (type) => {
    switch(type) {
      case 'Success': return 'fa-check';
      case 'Alert': return 'fa-exclamation';
      case 'Info': return 'fa-info';
      default: return 'fa-bell';
    }
  };

  return (
    <div className={`notif-wrapper ${isSwiped ? 'swiped' : ''}`}>
      <div 
        className={`notif-card ${notif.type} ${!notif.is_Read ? 'unread' : ''}`}
        onClick={() => onClick(notif)}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
      >
        <div className="notif-icon-box">
          <i className={`fa ${getIcon(notif.type)}`}></i>
        </div>
        <div className="notif-content">
          <div className="notif-header">
            <span className="notif-title">
              {notif.title}
              {!notif.is_Read && <span className="notif-badge"></span>}
            </span>
            <span className="notif-time">{notif.timeAgo}</span>
          </div>
          <p className="notif-message">{notif.message}</p>
        </div>
        
        {/* Desktop Delete Button (Trash Icon) */}
        {/* Rendered only if deletable; Hidden on mobile via CSS */}
        {isDeletable && (
          <button 
            className="desktop-delete-btn" 
            onClick={(e) => { e.stopPropagation(); onDelete(notif.id); }}
            title="Delete notification"
          >
            <i className="fa fa-trash"></i> 
          </button>
        )}
      </div>

      {/* Mobile Swipe Action Background */}
      <div className="swipe-action" onClick={() => onDelete(notif.id)}>
        <i className="fa fa-trash"></i>
      </div>
    </div>
  );
};

// --- Main Component ---
const Notifications = ({ userId, refreshCounts }) => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchNotifications();
  }, [userId]);

  const fetchNotifications = async () => {
    if (!userId) return;
    setLoading(true);
    const data = await NotificationService.getAll(userId);
    setNotifications(data);
    setLoading(false);
    updateBadge(data);
  };

  const updateBadge = (data) => {
    const unreadCount = data.filter(n => !n.is_Read).length;
    if (refreshCounts) refreshCounts(unreadCount);
  };

  const handleDraftNavigation = async (draftId) => {
    if (!draftId) { navigate('/post-property'); return; }
    try {
        const res = await fetch(`${API_BASE}/Drafts/${draftId}`);
        if (res.ok) {
            const draft = await res.json();
            const step = (draft.currentStep || 'step1').toLowerCase().replace(/\s/g, '');
            if (step.includes('step1') || step === '1') navigate('/post-property');
            else if (step.includes('step2') || step === '2') navigate('/addproperty');
            else if (step.includes('step3') || step === '3') navigate(`/gmaps`);
            else if (step.includes('step4') || step === '4') navigate(`/preferences`);
            else if (step.includes('step5') || step === '5') navigate('/addphotos');
            else navigate('/post-property');
        } else { navigate('/post-property'); }
    } catch (error) { navigate('/post-property'); }
  };

  const handleClick = async (notif) => {
    if (!notif.is_Read && notif.id > 0) {
      await NotificationService.markAsRead(notif.id);
      const updated = notifications.map(n => n.id === notif.id ? { ...n, is_Read: true } : n);
      setNotifications(updated);
      updateBadge(updated);
    }
    
    if (notif.title.includes("Draft") || (notif.type === 'Info' && notif.id < 0)) {
        await handleDraftNavigation(notif.reference_Id);
    } else if (notif.reference_Id) {
        navigate(`/property/${notif.reference_Id}`);
    }
  };

  const handleDelete = async (id) => {
    const updated = notifications.filter(n => n.id !== id);
    setNotifications(updated);
    updateBadge(updated);
    await NotificationService.delete(id);
  };

  if (loading) return <ManeLoader />;

  return (
    <div className="notifications-container">
      {notifications.length === 0 ? (
        <div className="empty-state">
          <i className="fa fa-bell-slash" style={{fontSize: '48px', marginBottom: '16px'}}></i>
          <p>No notifications yet.</p>
        </div>
      ) : (
        <div className="notification-list">
          {notifications.map(notif => (
            <NotificationItem 
              key={notif.id} 
              notif={notif} 
              onClick={handleClick}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default Notifications;
