import React from 'react';
import '../../styles/Footer.css';
import footerLogo from '../../assets/FooterLogo.png';

const Footer = () => {
  const phonePrimaryDisplay = '82771 00727';
  const phonePrimaryTel = '+918277100727';
  const phoneSecondaryDisplay = '70197 27673';
  const phoneSecondaryTel = '+917019727673';
  const emailPrimary = 'info@mymane.in';
  const emailSecondary = 'enquiry@mymane.in';

  return (
    <footer className="footer">
      <div className="footer-container">
        <div className="footer-brand">
          <img src={footerLogo} alt="MyMane" />
          <p>
            Simple property discovery and real estate support for a smoother
            home journey.
          </p>
          <p className="footer-service-line">
            <strong>Services:</strong> Real Estate Marketing
          </p>
        </div>

        {/* Contact Details Section */}
        <div className="footer-section footer-contact-section">
          <h3>Contact Us</h3>
          <p>
            <strong>Phone:</strong>{' '}
            <a className="footer-inline-link" href={`tel:${phonePrimaryTel}`} aria-label={`Call ${phonePrimaryDisplay}`}>
              {phonePrimaryDisplay}
            </a>
          </p>
          <p>
            <strong>Email:</strong>{' '}
            <a className="footer-inline-link" href={`mailto:${emailPrimary}`} aria-label={`Email ${emailPrimary}`}>
              {emailPrimary}
            </a>
          </p>
          <div className="support-links">
            <a href="/help-center">Help Center</a>
            <a href="/faqs">FAQs</a>
            <a href="/contact-us">Contact Us</a>
          </div>
        </div>

        {/* Social Media Links */}
        <div className="footer-section social-section">
          <h3>Follow Us</h3>
          <div className="social-links">
            <a href="https://www.instagram.com/mymane.in_belagavi?igsh=MTY2b3l2NnhoMTM1Nw==" target="_blank" rel="noopener noreferrer">
              <i className="fab fa-instagram"></i> Instagram
            </a>
            <a href="https://www.linkedin.com/company/mymane-realestate-solutions-my%E0%B2%AE%E0%B2%A8%E0%B3%86/" target="_blank" rel="noopener noreferrer">
              <i className="fab fa-linkedin"></i> LinkedIn
            </a>
            <a href="https://www.facebook.com/share/1BtxAVsh8s/" target="_blank" rel="noopener noreferrer">
              <i className="fab fa-facebook"></i> Facebook
            </a>
            <a href="https://youtube.com/@mymane_belagavi?si=tPzExEjk0yzuXmbI" target="_blank" rel="noopener noreferrer">
              <i className="fab fa-youtube"></i> YouTube
            </a>
          </div>
        </div>

        {/* Legal & Compliance Links */}
        <div className="footer-section legal-section">
          <h3>Legal</h3>
          <a href="/terms">Terms & Conditions</a>
          <a href="/privacy">Privacy Policy</a>
          <a href="/cookies">Cookie Policy</a>
        </div>

        {/* Company Info */}
        <div className="footer-section company-section">
          <h3>About MyMane</h3>
          <p>Zameendeko Tech Ventures</p>
          <p>Srinagar 2nd Cross, Bailhongal, Belagavi, Karnataka, India</p>
          <p>
            <strong>Email:</strong>{' '}
            <a className="footer-inline-link" href={`mailto:${emailSecondary}`} aria-label={`Email ${emailSecondary}`}>
              {emailSecondary}
            </a>
          </p>
          <p>
            <strong>Phone:</strong>{' '}
            <a className="footer-inline-link" href={`tel:${phoneSecondaryTel}`} aria-label={`Call ${phoneSecondaryDisplay}`}>
              {phoneSecondaryDisplay}
            </a>
          </p>
        </div>
      </div>

      {/* Copyright */}
      <div className="footer-bottom">
        <p>&copy; 2026 Zameendeko Tech Ventures. All rights reserved.</p>
        <a href="/privacy">Privacy</a>
        <a href="/terms">Terms</a>
      </div>
    </footer>
  );
};

export default Footer;
