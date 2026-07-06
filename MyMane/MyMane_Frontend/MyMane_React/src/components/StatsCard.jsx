import React, { useEffect, useRef, useState } from "react";

const StatsCard = ({ value = 0, label = "", iconClass = "" }) => {
  const ref = useRef(null);
  const [count, setCount] = useState(0);
  const started = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) {
      setCount(Number(value) || 0);
      return;
    }

    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !started.current) {
            started.current = true;
            const from = 0;
            const to = Number(value) || 0;
            const duration = 800;
            const start = performance.now();

            const step = (ts) => {
              const t = Math.min(1, (ts - start) / duration);
              const v = Math.round(from + (to - from) * t);
              setCount(v);
              if (t < 1) requestAnimationFrame(step);
            };

            requestAnimationFrame(step);
          }
        });
      },
      { threshold: 0.25 }
    );

    obs.observe(el);
    return () => obs.disconnect();
  }, [value]);

  return (
    <div className="stats-card" ref={ref} role="group" aria-label={label}>
      <div className="stat-icon" aria-hidden>
        <i className={iconClass} />
      </div>
      <div className="stat-body">
        <div className="stat-value" aria-live="polite">{count}</div>
        <div className="stat-label">{label}</div>
      </div>
    </div>
  );
};

export default StatsCard;
