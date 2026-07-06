import React, { useState, useRef, useEffect } from "react";

const CustomSelect = ({ value, onChange, options, name, placeholder, style }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const handleClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const selected = options.find(o => o.value === value);

  return (
    <div ref={ref} style={{ position: "relative", ...style }}>
      <div
        onClick={() => setOpen(!open)}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setOpen(!open); } }}
        tabIndex={0}
        role="combobox"
        aria-expanded={open}
        style={{
          width: "100%",
          border: "1.5px solid var(--pr-border, #e2e8f0)",
          borderRadius: "var(--pr-radius-sm, 12px)",
          padding: "15px 16px",
          paddingRight: 40,
          fontSize: 15,
          fontWeight: selected ? 500 : 400,
          color: selected ? "var(--pr-text, #0b1a2e)" : "var(--pr-text-muted, #94a3b8)",
          background: "var(--pr-card-bg, #ffffff)",
          cursor: "pointer",
          boxSizing: "border-box",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          fontFamily: "inherit",
          outline: "none",
          transition: "0.25s cubic-bezier(0.4, 0, 0.2, 1)",
          userSelect: "none",
        }}
      >
        <span>{selected ? selected.label : placeholder || "Select..."}</span>
        <svg width="12" height="8" viewBox="0 0 12 8" fill="none" style={{ transform: open ? "rotate(180deg)" : "none", transition: "0.2s", flexShrink: 0 }}>
          <path d="M1 1.5L6 6.5L11 1.5" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </div>
      {open && (
        <div
          style={{
            position: "absolute",
            top: "100%",
            left: 0,
            right: 0,
            marginTop: 4,
            background: "#fff",
            border: "1.5px solid var(--pr-border, #e2e8f0)",
            borderRadius: "var(--pr-radius-sm, 12px)",
            boxShadow: "0 8px 24px rgba(0,0,0,0.1)",
            zIndex: 100,
            overflow: "hidden",
          }}
        >
          {options.map(opt => (
            <div
              key={opt.value}
              onClick={() => { onChange({ target: { name, value: opt.value } }); setOpen(false); }}
              style={{
                padding: "12px 16px",
                fontSize: 14,
                fontWeight: value === opt.value ? 600 : 400,
                color: "var(--pr-text, #0b1a2e)",
                background: value === opt.value ? "var(--pr-primary-subtle, #f3f8fd)" : "#fff",
                cursor: "pointer",
                borderBottom: "1px solid var(--pr-border, #e2e8f0)",
                transition: "0.15s",
              }}
              onMouseEnter={(e) => { if (value !== opt.value) e.currentTarget.style.background = "#f8fafc"; }}
              onMouseLeave={(e) => { if (value !== opt.value) e.currentTarget.style.background = "#fff"; }}
            >
              {opt.label}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default CustomSelect;
