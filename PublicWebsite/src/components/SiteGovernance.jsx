import React, { useState, useEffect } from "react";
import "../styles/SiteGovernance.css";

const GA_MEASUREMENT_ID = "G-J8NL4DYQRE"; 

const SiteGovernance = () => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const consent = localStorage.getItem("cookieConsent");

    if (consent === "true") {
      loadGoogleAnalytics();
    } else if (consent === null) {
      setIsVisible(true);
    }
  }, []);

  const loadGoogleAnalytics = () => {
    if (window.gtag) return; 

    // Inject Google Script
    const script = document.createElement("script");
    script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`;
    script.async = true;

    script.onerror = () => {
      console.warn("Google Analytics was blocked by an AdBlocker. This is normal.");
    };

    document.head.appendChild(script);

    window.dataLayer = window.dataLayer || [];
    function gtag() { window.dataLayer.push(arguments); }
    gtag("js", new Date());
    gtag("config", GA_MEASUREMENT_ID);
    window.gtag = gtag;
  };

  const handleAccept = () => {
    localStorage.setItem("cookieConsent", "true");
    loadGoogleAnalytics();
    setIsVisible(false);
  };

  const handleDecline = () => {
    localStorage.setItem("cookieConsent", "false");
    setIsVisible(false);
  };

  if (!isVisible) return null;

  return (
    <div className="cookie-banner-overlay">
      <div className="cookie-banner">
        <div className="cookie-content">
          <h3>Help us improve your experience 🍪 We use cookies</h3>
          <p>
            We use anonymous insights to fix bugs and help you find properties faster. 
            Your privacy is our priority—your data remains completely safe and anonymous.
          </p>
        </div>
        <div className="cookie-actions">
          <button className="btn-decline" onClick={handleDecline}>Decline</button>
          <button className="btn-accept" onClick={handleAccept}>Accept & Continue</button>
        </div>
      </div>
    </div>
  );
};

export default SiteGovernance;