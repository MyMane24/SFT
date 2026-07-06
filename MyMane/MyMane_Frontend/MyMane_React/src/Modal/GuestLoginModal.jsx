import React from 'react';
import { useNavigate } from 'react-router-dom';
import '../styles/GuestLoginModal.css';

const GuestLoginModal = ({ isOpen, onClose, message, title = "Login Required", linkRequirementId }) => {
  const navigate = useNavigate();

  if (!isOpen) return null;

  const handleLogin = () => {
    if (linkRequirementId) {
      navigate('/login', { state: { linkRequirement: linkRequirementId } });
    } else {
      navigate('/login');
    }
  };

  return (
    <div className="guest-modal-overlay">
      <div className="guest-modal-container">
        <div className="guest-modal-icon">
          <i className="fa-solid fa-lock"></i>
        </div>
        <h3 className="guest-modal-title">{title}</h3>
        <p className="guest-modal-message">
          {message || "Please log in to access this feature."}
        </p>
        
        <div className="guest-modal-actions">
          <button className="guest-btn-cancel" onClick={onClose}>
            Cancel
          </button>
          <button className="guest-btn-login" onClick={handleLogin}>
            Log In
          </button>
        </div>
      </div>
    </div>
  );
};

export default GuestLoginModal;