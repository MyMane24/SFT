import React from 'react';
import '../styles/ManeLoader.css';
// If logo is in src/assets, import it: 
import logoImg from "../assets/logo.png";

const ManeLoader = () => {
  // If using public folder:
  //const logoSrc = "/logo.png"; 
const logoSrc = logoImg;
return (
    <div className="mane-loader-container">
      <div className="loader-content">
        
        {/* Layer 1: Animated SVG */}
        <svg 
          className="house-svg" 
          viewBox="0 0 64 64" 
          xmlns="http://www.w3.org/2000/svg"
        >
          <path className="house-path house-roof" d="M32 4 L4 28 L10 28 L32 10 L54 28 L60 28 Z" />
          <path className="house-path house-body" d="M12 28 H52 V56 H36 V40 H28 V56 H12 Z" />
        </svg>

        {/* Layer 2: Real Logo with Shimmer Wrapper */}
        <div className="logo-wrapper">
          <img src={logoSrc} alt="My Mane" className="real-logo" />
        </div>

        {/* Layer 3: Tagline */}
        <div className="tagline">Your Home Journey</div>
        
      </div>
    </div>
  );
};

export default ManeLoader;