import React, { useEffect, useRef } from 'react';
import '../styles/Auth.css';

const CctvCamera = ({ lookAway }) => {
  const lensRef = useRef(null);
  const domeRef = useRef(null);

  useEffect(() => {
    const lens = lensRef.current;
    const dome = domeRef.current;
    if (!lens || !dome) return;

    if (lookAway) {
      // Look away only when "Show password" is enabled
      lens.style.setProperty('--lens-x', '-10px');
      lens.style.setProperty('--lens-y', '-8px');
      return;
    }

    const handleMouseMove = (e) => {
      const rect = dome.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const dx = e.clientX - centerX;
      const dy = e.clientY - centerY;

      const maxMove = 8;
      const dist = Math.hypot(dx, dy) || 1;
      const moveX = (dx / dist) * maxMove;
      const moveY = (dy / dist) * maxMove;

      lens.style.setProperty('--lens-x', `${moveX}px`);
      lens.style.setProperty('--lens-y', `${moveY}px`);
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [lookAway]);

  return (
    <div className="cctv-wrapper auth-cctv-top" aria-hidden="true">
      <div className="cctv-head">
        <div className="cctv-ring"></div>
      </div>
      <div className="cctv-dome" ref={domeRef}>
        <div ref={lensRef} className="cctv-lens">
          <div className="lens-inner"></div>
        </div>
      </div>
    </div>
  );
};

/**
 * 1. HouseBuilder Animation (For Signup)
 * Steps: Foundation -> Walls -> Human -> Roof -> Windows -> Decor
 */
export const HouseBuilder = ({ progress }) => {
  return (
    <div className="visual-content">
      <div className="house-svg-container">
        <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
          {/* 1. Foundation */}
          <path 
            className={`house-part ${progress >= 1 ? 'active' : ''}`} 
            d="M20,180 L180,180 L180,190 L20,190 Z" 
          />
          
          {/* 2. Walls */}
          <path 
            className={`house-part ${progress >= 2 ? 'active' : ''}`} 
            d="M40,180 L40,80 L160,80 L160,180 Z" 
          />
          
          {/* 3. Human (Builder) */}
          <g className={`house-part ${progress >= 3 ? 'active' : ''}`} style={{ transitionDelay: '0.2s' }}>
            <circle cx="150" cy="170" r="5" fill="white" />
            <line x1="150" y1="175" x2="150" y2="185" stroke="white" strokeWidth="2" />
            <line x1="150" y1="185" x2="145" y2="195" stroke="white" strokeWidth="2" />
            <line x1="150" y1="185" x2="155" y2="195" stroke="white" strokeWidth="2" />
            <line x1="150" y1="178" x2="145" y2="183" stroke="white" strokeWidth="2" />
            <line x1="150" y1="178" x2="158" y2="175" stroke="white" strokeWidth="2" />
            <path d="M145,166 Q150,160 155,166 Z" fill="#ffd700" />
          </g>

          {/* 4. Roof */}
          <path 
            className={`house-part ${progress >= 4 ? 'active' : ''}`} 
            d="M20,80 L100,10 L180,80 Z" 
          />

          {/* 5. Windows & Door */}
          <g className={`house-part ${progress >= 5 ? 'active' : ''}`}>
             <rect x="60" y="100" width="30" height="30" rx="2" stroke="white" strokeWidth="2" fill="none"/>
             <rect x="110" y="100" width="30" height="30" rx="2" stroke="white" strokeWidth="2" fill="none"/>
             <rect x="85" y="140" width="30" height="40" stroke="white" strokeWidth="2" fill="none"/>
          </g>
          
          {/* 6. Final Touches */}
          <g className={`house-part ${progress >= 6 ? 'active' : ''}`}>
            <path d="M140,60 L140,30 L160,30 L160,80" fill="white" opacity="0.8"/>
            <circle cx="30" cy="185" r="8" fill="#4caf50" />
            <circle cx="170" cy="185" r="8" fill="#4caf50" />
          </g>
        </svg>
      </div>
      
      <div className="visual-text">
        <h3>Building Your Profile</h3>
        <p>Step {progress} of 6 completed</p>
      </div>
    </div>
  );
};

/**
 * 2. DoorUnlock (For Password Setup / Generic Use)
 */
export const DoorUnlock = ({ animState, isShowPassword }) => {
  return (
    <div className="visual-content">
      <CctvCamera lookAway={isShowPassword} />
      <div className="door-scene">
        <div className="door-frame"></div>
        <div className={`door ${animState === 'open' ? 'open' : ''}`}>
          <div className="door-handle"></div>
        </div>
        {/* Simple Static Key for this view */}
        <div className="magic-key-wrapper hovering" style={{ left: '-20%', top: '45%' }}>
          <svg viewBox="0 0 60 30" className="magic-key">
             <path d="M10,15 C10,9.48 14.48,5 20,5 C25.52,5 30,9.48 30,15 C30,20.52 25.52,25 20,25 C14.48,25 10,20.52 10,15 Z M30,12 L55,12 L55,18 L30,18 Z M42,18 L42,24 M50,18 L50,22" fill="#fbbf24" />
          </svg>
        </div>
      </div>
      <h3>
        {animState === 'setup' ? "Secure Your Account" : "Welcome"}
      </h3>
      {animState === 'setup' && <p>Set a strong password to protect your data</p>}
    </div>
  );
};

/**
 * 3. LoginVisuals (For Login Page)
 */
export const LoginVisuals = ({ animState, isPasswordMode, isPasswordFocused, isShowPassword }) => {
  return (
    <div className="visual-content">
      <CctvCamera lookAway={isShowPassword} />

      <div className={`door-scene ${animState === 'open' ? 'entering' : ''}`}>
        <div className="door-frame"></div>
        
        {/* The Door */}
        <div className={`door ${animState === 'open' ? 'open' : ''}`}>
          <div className="door-handle"></div>
          {/* Keyhole Glow */}
          <div 
            className="keyhole-light" 
            style={{ 
              opacity: isPasswordMode && animState !== 'open' ? 1 : 0,
              boxShadow: isPasswordMode ? '0 0 15px 5px #facc15' : 'none'
            }} 
          />
        </div>

        {/* The Magic Key */}
        <div className={`magic-key-wrapper ${isPasswordMode ? 'in-lock' : 'hovering'}`}>
          <svg 
            viewBox="0 0 60 30" 
            className={`magic-key ${animState === 'typing' ? 'shaking' : ''} ${animState === 'open' ? 'turning' : ''}`}
          >
             <path d="M10,15 C10,9.48 14.48,5 20,5 C25.52,5 30,9.48 30,15 C30,20.52 25.52,25 20,25 C14.48,25 10,20.52 10,15 Z M30,12 L55,12 L55,18 L30,18 Z M42,18 L42,24 M50,18 L50,22" fill="#fbbf24" />
             <path d="M15,12 Q20,10 25,12" stroke="white" strokeWidth="2" strokeLinecap="round" opacity="0.5" />
          </svg>
        </div>
      </div>

      <div className="visual-text">
        <h3>
          {animState === 'open' ? "Welcome Home" : (isPasswordMode ? "Unlock Your Space" : "Knock Knock")}
        </h3>
        <p>
          {animState === 'open' 
            ? "Entering..." 
            : (isPasswordMode 
                ? (animState === 'typing' ? "Turning the key..." : "Enter password to open") 
                : "Enter your number to find your door")}
        </p>
      </div>
    </div>
  );
};
