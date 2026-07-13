import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "../../styles/AdminApprovedCharts.css";
import { PROPERTY_TYPE_MAP, LISTING_TYPE_MAP } from "../../constants/enums";

const API_BASE = "/api";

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
      if (!retryRes.ok) throw new Error("Failed to load chart data");
      if (retryRes.status === 204) return null;
      return retryRes.json();
    }
    const err = new Error("Unauthorized");
    err.status = res.status;
    throw err;
  }
  if (!res.ok) throw new Error("Failed to load chart data");
  if (res.status === 204) return null;
  return res.json();
};

/* =======================
   1. DONUT PIE CHART 
   (For Property Types)
======================= */
const DonutPieChart = ({
  title,
  data,
  colors,
  onSliceClick,
  activeIds,
  onToggle
}) => {
  const activeData = data.filter(d => activeIds.includes(d.rawId));
  const total = activeData.reduce((s, d) => s + d.value, 0);

  // Common Legend Component to avoid duplication
  const Legend = () => (
    <div className="chart-legend">
      {data.map((item, index) => (
        <label key={item.rawId} className="legend-item">
          <input
            type="checkbox"
            checked={activeIds.includes(item.rawId)}
            onChange={() => onToggle(item.rawId)}
          />
          <span
            className="legend-color"
            style={{ background: colors[index % colors.length] }}
          />
          {item.name} <small style={{color: '#888', marginLeft: '2px'}}>({item.value})</small>
        </label>
      ))}
    </div>
  );

  if (!data || data.length === 0) {
    return (
      <div className="chart-container">
        <h4>{title}</h4>
        <div className="chart-empty">No data</div>
      </div>
    );
  }

  // Handle case where items exist but are unchecked
  if (total === 0 && data.length > 0) {
    return (
      <div className="chart-container">
        <h4>{title}</h4>
        <div className="chart-empty">Select items to view</div>
        <Legend />
      </div>
    );
  }

  let cumulative = 0;

  return (
    <div className="chart-container fade-in">
      <h4>{title}</h4>
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <svg width="200" height="200" viewBox="0 0 220 220" style={{ overflow: "visible" }}>
          {activeData.map((item, index) => {
            const percentVal = item.value / total;
            const angle = percentVal * 360;
            if (angle <= 0) return null;

            // 100% Circle Logic (Full Ring)
            if (percentVal >= 0.999) {
              const cx = 110, cy = 110, rOuter = 90, rInner = 50;
              return (
                <g key={item.rawId}>
                  <path
                    className="donut-slice"
                    d={`M ${cx}, ${cy - rOuter} A ${rOuter},${rOuter} 0 1,1 ${cx}, ${cy + rOuter} A ${rOuter},${rOuter} 0 1,1 ${cx}, ${cy - rOuter} M ${cx}, ${cy - rInner} A ${rInner},${rInner} 0 1,0 ${cx}, ${cy + rInner} A ${rInner},${rInner} 0 1,0 ${cx}, ${cy - rInner} Z`}
                    fill={colors[index % colors.length]}
                    stroke="#fff"
                    strokeWidth="2"
                    fillRule="evenodd"
                    onClick={() => onSliceClick(item)}
                  />
                  <text x={cx} y={cy} textAnchor="middle" dominantBaseline="middle" className="pie-percent">100%</text>
                </g>
              );
            }

            const startAngle = cumulative;
            cumulative += angle;
            const rOuter = 90, rInner = 50, cx = 110, cy = 110;
            const rad = Math.PI / 180;
            const largeArc = angle > 180 ? 1 : 0;
            
            const x1 = cx + rOuter * Math.cos(rad * startAngle);
            const y1 = cy + rOuter * Math.sin(rad * startAngle);
            const x2 = cx + rOuter * Math.cos(rad * cumulative);
            const y2 = cy + rOuter * Math.sin(rad * cumulative);
            const x3 = cx + rInner * Math.cos(rad * cumulative);
            const y3 = cy + rInner * Math.sin(rad * cumulative);
            const x4 = cx + rInner * Math.cos(rad * startAngle);
            const y4 = cy + rInner * Math.sin(rad * startAngle);

            const percentDisplay = Math.round(percentVal * 100);
            const midAngle = startAngle + angle / 2;
            const labelX = cx + 70 * Math.cos(rad * midAngle);
            const labelY = cy + 70 * Math.sin(rad * midAngle);

            // Get consistent color index from original data
            const originalIndex = data.findIndex(d => d.rawId === item.rawId);
            const color = colors[originalIndex % colors.length];

            return (
              <g key={item.rawId}>
                <path
                  className="donut-slice"
                  d={`M ${x1} ${y1} A ${rOuter} ${rOuter} 0 ${largeArc} 1 ${x2} ${y2} L ${x3} ${y3} A ${rInner} ${rInner} 0 ${largeArc} 0 ${x4} ${y4} Z`}
                  fill={color}
                  stroke="#fff"
                  strokeWidth="2"
                  onClick={() => onSliceClick(item)}
                >
                  <title>{item.name}: {item.value} ({percentDisplay}%)</title>
                </path>
                {percentDisplay >= 5 && (
                  <text x={labelX} y={labelY} textAnchor="middle" dominantBaseline="middle" className="pie-percent">
                    {percentDisplay}%
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
      
      <Legend />
    </div>
  );
};

/* =======================
   2. VERTICAL BAR CHART
   (For Listing Types)
======================= */
const VerticalBarChart = ({
  title,
  data,
  colors,
  onBarClick,
  activeIds,
  onToggle
}) => {
  const Legend = () => (
    <div className="chart-legend">
      {data.map((item, index) => (
        <label key={item.rawId} className="legend-item">
          <input
            type="checkbox"
            checked={activeIds.includes(item.rawId)}
            onChange={() => onToggle(item.rawId)}
          />
          <span
            className="legend-color"
            style={{ background: colors[index % colors.length] }}
          />
          {item.name} <small style={{ color: "#888", marginLeft: "2px" }}>({item.value})</small>
        </label>
      ))}
    </div>
  );

  if (!data || data.length === 0) {
    return (
      <div className="chart-container">
        <h4>{title}</h4>
        <div className="chart-empty">No data</div>
      </div>
    );
  }

  const activeData = data.filter(d => activeIds.includes(d.rawId));
  const maxValue = Math.max(...activeData.map(d => d.value)) || 1;

  if (activeData.length === 0) {
    return (
      <div className="chart-container">
        <h4>{title}</h4>
        <div className="chart-empty">Select items to view</div>
        <Legend />
      </div>
    );
  }

  return (
    <div className="chart-container fade-in">
      <h4>{title}</h4>
      <div className="vertical-bars-wrapper">
        {activeData.map((item) => {
          const percent = Math.round((item.value / maxValue) * 100);
          const originalIndex = data.findIndex(d => d.rawId === item.rawId);
          const color = colors[originalIndex % colors.length];

          return (
            <div
              key={item.rawId}
              className="vbar-column"
              onClick={() => onBarClick(item)}
            >
              <span className="vbar-value">{item.value}</span>
              <div className="vbar-track">
                <div
                  className="vbar-fill"
                  style={{ height: `${percent}%`, backgroundColor: color }}
                >
                  <span className="vbar-tooltip">{percent}% (Relative)</span>
                </div>
              </div>
              <span className="vbar-label">{item.name}</span>
            </div>
          );
        })}
      </div>
      <Legend />
    </div>
  );
};

/* =======================
   MAIN COMPONENT
======================= */
const AdminApprovedCharts = () => {
  const navigate = useNavigate();

  const [propertyTypes, setPropertyTypes] = useState([]);
  const [listingTypes, setListingTypes] = useState([]);

  const [activePropertyIds, setActivePropertyIds] = useState([]);
  const [activeListingIds, setActiveListingIds] = useState([]);

  // Vivid colors
  const colors = ["#0088FE", "#00C49F", "#FFBB28", "#FF8042", "#8884d8"];

  const handleAuthError = (err) => {
    if (err?.status === 401 || err?.status === 403) {
      localStorage.removeItem("adminUser");
      navigate("/admin/login", { replace: true });
      return true;
    }
    return false;
  };

  useEffect(() => {
    const loadCharts = async () => {
      try {
        const propertyRes = await fetchJson(`${API_BASE}/admin/stats/approved/property-types`);
        const listingRes = await fetchJson(`${API_BASE}/admin/stats/approved/listing-types`);

        const propData = propertyRes.map(p => ({
          rawId: p.label,
          name: PROPERTY_TYPE_MAP[p.label] || `Type ${p.label}`,
          value: p.value
        }));

        const listData = listingRes.map(l => ({
          rawId: l.label,
          name: LISTING_TYPE_MAP[l.label] || `Type ${l.label}`,
          value: l.value
        }));

        setPropertyTypes(propData);
        setListingTypes(listData);
        
        // Initialize checkboxes as checked
        setActivePropertyIds(propData.map(p => p.rawId));
        setActiveListingIds(listData.map(l => l.rawId));

      } catch (err) {
        if (handleAuthError(err)) return;
        console.warn("Chart API failed", err);
        setPropertyTypes([]);
        setListingTypes([]);
        setActivePropertyIds([]);
        setActiveListingIds([]);
      }
    };
    loadCharts();
  }, []);

  // Handlers
  const toggleProperty = (id) =>
    setActivePropertyIds(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );

  const toggleListing = (id) =>
    setActiveListingIds(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  return (
    // FIX: Using "charts-grid" instead of "chart-row" to match Dashboard behavior
    <div className="charts-grid">
      <div className="chart-card">
        <DonutPieChart
          title="Approved Property Type Distribution"
          data={propertyTypes}
          colors={colors}
          activeIds={activePropertyIds}
          onToggle={toggleProperty}
        />
      </div>

      <div className="chart-card">
        <VerticalBarChart
          title="Approved Listing Type Distribution"
          data={listingTypes}
          colors={colors}
          activeIds={activeListingIds}
          onToggle={toggleListing}
        />
      </div>
    </div>
  );
};

export default AdminApprovedCharts;
