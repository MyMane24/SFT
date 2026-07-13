import React from "react";
import "../styles/ConfirmModal.css";

const ConfirmModal = ({ 
  open, 
  title, 
  message, 
  onConfirm, 
  onCancel,
  confirmText = "Delete", 
  confirmClass = "danger",
  cancelText = "Cancel",
  children
}) => {
  if (!open) return null;

  return (
    <div className="modal-backdrop">
      <div className="modal">
        <h3>{title}</h3>
        <p>{message}</p>
        {children}

        <div className="modal-actions">
          <button className="btn ghost" onClick={onCancel}>
            {cancelText} {/* Use dynamic text */}
          </button>
          <button className={`btn ${confirmClass}`} onClick={onConfirm}>
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmModal;
