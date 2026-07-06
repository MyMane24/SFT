import React, { useEffect, useRef, useState } from "react";
import "../../styles/ExportMenu.css";

const ExportMenu = ({ onExportCSV, onExportPDF, disabled = false }) => {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleExport = (handler) => {
    if (disabled) return;
    setOpen(false);
    handler();
  };

  return (
    <div className="export-menu" ref={wrapperRef}>
      <button
        type="button"
        className="export-btn"
        onClick={() => setOpen((prev) => !prev)}
        disabled={disabled}
      >
        Export
      </button>
      {open && (
        <div className="export-dropdown">
          <button
            type="button"
            className="export-option"
            onClick={() => handleExport(onExportCSV)}
          >
            Export CSV
          </button>
          <button
            type="button"
            className="export-option"
            onClick={() => handleExport(onExportPDF)}
          >
            Export PDF
          </button>
        </div>
      )}
    </div>
  );
};

export default ExportMenu;
