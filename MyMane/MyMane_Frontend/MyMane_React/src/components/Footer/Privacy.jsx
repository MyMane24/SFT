import React from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FaArrowRight,
  FaEnvelope,
  FaHeadset,
  FaPhoneAlt,
  FaShieldAlt,
} from "react-icons/fa";
import { IoArrowBack } from "react-icons/io5";
import logo from "../../assets/logo.png";
import "../../styles/Privacy.css";

const privacySections = [
  {
    number: "01",
    title: "Introduction",
    points: [
      "At Zameendeko Tech Ventures, we are committed to protecting your privacy and ensuring the security of your personal information.",
      "This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our website and services.",
    ],
  },
  {
    number: "02",
    title: "Information We Collect",
    points: [
      "We may collect personal information such as your name, email address, phone number, and other details you provide when creating an account or using our services.",
    ],
  },
  {
    number: "03",
    title: "How We Use Your Information",
    points: [
      "We use your information to provide and improve our services, communicate with you, and comply with legal obligations.",
    ],
  },
  {
    number: "04",
    title: "Information Sharing",
    points: [
      "We do not sell or rent your personal information to third parties.",
      "We may share information only as necessary to provide our services or as required by law.",
    ],
  },
  {
    number: "05",
    title: "Data Security",
    points: [
      "We implement appropriate security measures to protect your personal information against unauthorized access, alteration, disclosure, or destruction.",
    ],
  },
  {
    number: "06",
    title: "Your Rights",
    points: [
      "You have the right to access, update, or delete your personal information.",
      "Please contact us if you wish to exercise these rights.",
    ],
  },
  {
    number: "07",
    title: "Changes to This Policy",
    points: [
      "We may update this Privacy Policy from time to time.",
      "We will notify you of any changes by posting the new policy on this page.",
    ],
  },
  {
    number: "08",
    title: "Contact Us",
    points: [
      "If you have any questions about this Privacy Policy, please contact us.",
      "Email: info@mymane.in",
      "Phone: 82771 00727",
    ],
  },
];

const relatedLinks = [
  {
    title: "Terms & Conditions",
    description: "Review the main platform terms that apply when using MyMane services.",
    to: "/terms",
  },
  {
    title: "Contact Support",
    description: "Reach the MyMane team if you want clarification on any privacy point.",
    to: "/contact-us",
  },
];

const Privacy = () => {
  const navigate = useNavigate();

  return (
    <div className="privacy-shell">
      <header className="privacy-header">
        <button
          className="privacy-back-button"
          onClick={() => navigate(-1)}
          aria-label="Go back"
        >
          <IoArrowBack />
        </button>

        <Link className="privacy-logo-link" to="/home" aria-label="Go to home">
          <img className="privacy-logo" src={logo} alt="MyMane" />
        </Link>

        <div className="privacy-header-spacer" aria-hidden="true" />
      </header>

      <div className="privacy-header-copy">
        <p className="privacy-page-kicker">Legal Information</p>
        <h1>Privacy Policy</h1>
        <p>
          A clear explanation of how MyMane collects, uses, protects, and
          handles personal information across the platform.
        </p>
      </div>

      <div className="privacy-page">
        <section className="privacy-hero">
          <div className="privacy-badge">
            <FaShieldAlt />
            <span>Simple privacy overview for users and customers</span>
          </div>

          <div className="privacy-hero-grid">
            <div className="privacy-hero-copy">
              <h2>Your data and privacy explained in a cleaner, easier format.</h2>
              <p>
                This page outlines what information MyMane may collect, how it
                is used, when it may be shared, and what rights users have over
                their personal information.
              </p>

              <div className="privacy-hero-actions">
                <Link className="privacy-primary-link" to="/contact-us">
                  Contact Support
                  <FaArrowRight />
                </Link>
                <Link className="privacy-secondary-link" to="/terms">
                  View Terms &amp; Conditions
                </Link>
              </div>

              <div className="privacy-hero-points">
                <div className="privacy-hero-point">
                  <strong>Clear structure</strong>
                  <span>Each privacy topic is broken into focused sections for faster reading.</span>
                </div>
                <div className="privacy-hero-point">
                  <strong>Security first</strong>
                  <span>Data handling, user rights, and support details stay easy to find.</span>
                </div>
              </div>
            </div>

            <div className="privacy-summary-card">
              <span className="privacy-summary-pill">Quick summary</span>
              <h3>What this page covers</h3>
              <ul>
                <li>What information may be collected</li>
                <li>How personal data may be used</li>
                <li>Sharing and security practices</li>
                <li>User rights and contact details</li>
              </ul>
            </div>
          </div>
        </section>

        <section className="privacy-section">
          <div className="privacy-section-heading">
            <p className="privacy-eyebrow">Privacy sections</p>
            <h2>Read the Privacy Policy by topic</h2>
          </div>

          <div className="privacy-grid">
            {privacySections.map((section) => (
              <article className="privacy-card" key={section.number}>
                <div className="privacy-card-head">
                  <span>{section.number}</span>
                  <h3>{section.title}</h3>
                </div>

                <div className="privacy-points">
                  {section.points.map((point) => (
                    <p key={point}>{point}</p>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="contact-bottom-card">
            <div>
              <p className="contact-eyebrow">Need clarification?</p>
              <h2>Our team is ready when you are.</h2>
              <p>
                Use phone or email for direct help, or continue through the Help
                Center and FAQ pages for quicker self-serve support.
              </p>
            </div>
  
            <div className="contact-bottom-actions">
              <Link to="/help-center">
                <FaHeadset />
                <span>Help Center</span>
              </Link>
              <Link to="/faqs">
                <FaArrowRight />
                <span>Open FAQs</span>
              </Link>
            </div>
         </section>
      </div>
    </div>
  );
};

export default Privacy;
