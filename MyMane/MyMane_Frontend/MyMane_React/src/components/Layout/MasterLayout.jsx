import React from "react";
import { Link } from "react-router-dom";
import "../../styles/MasterLayout.css";
import logo from "../../assets/logo.png";
import Footer from "../Footer/Footer";

const MasterLayout = ({ 
  title, 
  children, 
  onClose,   
  onBack,    
  onSaveDraft, 
  onCancelSession, 
  onNext, 
  nextDisabled = false,
  nextLabel = "Next",
  showNextButton = true
}) => {
  return (
    <div className="master-container">
      {/* Header */}
      <header className="master-header">
        <div className="brand-row">
          {/* Wrapped Logo in Link */}
          <Link to="/home" style={{ display: 'flex', alignItems: 'center' }}>
            <img src={logo} alt="MyMane" className="logo" />
          </Link>
        </div>

        <div className="title-row">
          {/* LEFT SIDE: Back or Close */}
          <div className="left-action">
            {onBack ? (
              <button className="nav-icon-btn" onClick={onBack} aria-label="Go Back">
                <span className="back-icon">←</span>
              </button>
            ) : onClose ? (
              <button className="nav-icon-btn" onClick={onClose} aria-label="Close">
                <span className="cancel-icon">✕</span>
              </button>
            ) : (
              <div style={{ width: "32px" }}></div> 
            )}
          </div>

          {/* MIDDLE: Title */}
          <h2 className="header-title">{title}</h2>

          {/* RIGHT SIDE: Save Draft OR Cancel Session */}
          <div className="right-action" style={{ justifySelf: 'end' }}>
            {onSaveDraft ? (
              <button className="save-draft-btn" onClick={onSaveDraft}>Save Draft</button>
            ) : onCancelSession ? (
              <button className="cancel-session-btn" onClick={onCancelSession}>Cancel</button>
            ) : (
              <div style={{ width: '32px' }}></div> 
            )}
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="master-content">{children}</main>
      {showNextButton && (
        <footer className="master-footer">
          <button 
            className="next-btn" 
            onClick={onNext} 
            disabled={nextDisabled} 
          >
            {nextLabel}
          </button>
        </footer>
      )}
    </div>
  );
};

export default MasterLayout;
