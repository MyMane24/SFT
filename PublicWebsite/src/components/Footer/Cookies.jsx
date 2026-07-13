import React from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FaArrowRight,
  FaChartLine,
  FaCookieBite,
  FaEnvelope,
  FaHeadset,
  FaShieldAlt,
  FaSlidersH,
} from "react-icons/fa";
import { IoArrowBack } from "react-icons/io5";
import logo from "../../assets/logo.png";
import "../../styles/Cookies.css";

const cookieSections = [
  {
    number: "01",
    title: "Introduction",
    points: [
      "This Cookie Policy explains how Zameendeko Tech Ventures uses cookies and similar technologies on our website.",
    ],
  },
  {
    number: "02",
    title: "What Are Cookies",
    points: [
      "Cookies are small text files that are stored on your device when you visit our website.",
      "They help us provide a better user experience.",
    ],
  },
  {
    number: "03",
    title: "How We Use Cookies",
    points: [
      "We use cookies to remember your preferences, analyze site traffic, and improve our services.",
    ],
  },
  {
    number: "04",
    title: "Types of Cookies",
    points: [
      "Essential Cookies: Necessary for the website to function properly.",
      "Analytics Cookies: Help us understand how visitors use our site.",
      "Marketing Cookies: Used to deliver relevant advertisements.",
    ],
  },
  {
    number: "05",
    title: "Managing Cookies",
    points: [
      "You can control and manage cookies through your browser settings.",
      "However, disabling certain cookies may affect the functionality of our website.",
    ],
  },
  {
    number: "06",
    title: "Third-Party Cookies",
    points: [
      "Some cookies may be set by third-party services that appear on our pages, such as social media plugins or analytics tools.",
    ],
  },
  {
    number: "07",
    title: "Updates to This Policy",
    points: [
      "We may update this Cookie Policy from time to time.",
      "Please check this page regularly for any changes.",
    ],
  },
  {
    number: "08",
    title: "Contact Us",
    points: [
      "If you have any questions about our use of cookies, please contact us at info@mymane.in.",
    ],
  },
];

const cookieTypes = [
  {
    title: "Essential Cookies",
    description: "Required for the website to function properly.",
    icon: <FaShieldAlt />,
  },
  {
    title: "Analytics Cookies",
    description: "Help us understand how visitors use the site.",
    icon: <FaChartLine />,
  },
  {
    title: "Marketing Cookies",
    description: "Used to deliver more relevant advertising experiences.",
    icon: <FaSlidersH />,
  },
];

const relatedLinks = [
  {
    title: "Privacy Policy",
    description: "Read how MyMane handles personal information and platform data.",
    to: "/privacy",
  },
  {
    title: "Terms & Conditions",
    description: "Review the main platform terms that apply when using MyMane.",
    to: "/terms",
  },
];

const Cookies = () => {
  const navigate = useNavigate();

  return (
    <div className="cookies-shell">
      <header className="cookies-header">
        <button
          className="cookies-back-button"
          onClick={() => navigate(-1)}
          aria-label="Go back"
        >
          <IoArrowBack />
        </button>

        <Link className="cookies-logo-link" to="/home" aria-label="Go to home">
          <img className="cookies-logo" src={logo} alt="MyMane" />
        </Link>

        <div className="cookies-header-spacer" aria-hidden="true" />
      </header>

      <div className="cookies-header-copy">
        <p className="cookies-page-kicker">Legal Information</p>
        <h1>Cookie Policy</h1>
        <p>
          A simple overview of how MyMane uses cookies and similar technologies
          to improve the website experience.
        </p>
      </div>

      <div className="cookies-page">
        <section className="cookies-hero">
          <div className="cookies-badge">
            <FaCookieBite />
            <span>Cookie usage explained in a clear and simple format</span>
          </div>

          <div className="cookies-hero-grid">
            <div className="cookies-hero-copy">
              <h2>Understand how cookies help MyMane work better for users.</h2>
              <p>
                This policy explains what cookies are, why they are used, how
                users can manage them, and how third-party services may use
                cookies on the platform.
              </p>

              <div className="cookies-hero-actions">
                <Link className="cookies-primary-link" to="/privacy">
                  View Privacy Policy
                  <FaArrowRight />
                </Link>
                <Link className="cookies-secondary-link" to="/contact-us">
                  Contact Support
                </Link>
              </div>
            </div>

            <div className="cookies-summary-card">
              <span className="cookies-summary-pill">Quick summary</span>
              <h3>What this page covers</h3>
              <ul>
                <li>What cookies are</li>
                <li>How MyMane uses cookies</li>
                <li>Types of cookies used</li>
                <li>Managing and third-party cookies</li>
              </ul>
            </div>
          </div>
        </section>

        <section className="cookies-section">
          <div className="cookies-section-heading">
            <p className="cookies-eyebrow">Cookie types</p>
            <h2>The main cookie categories explained</h2>
          </div>

          <div className="cookies-types-grid">
            {cookieTypes.map((type) => (
              <article className="cookies-type-card" key={type.title}>
                <div className="cookies-icon-wrap">{type.icon}</div>
                <h3>{type.title}</h3>
                <p>{type.description}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="cookies-section">
          <div className="cookies-section-heading">
            <p className="cookies-eyebrow">Policy sections</p>
            <h2>Read the Cookie Policy by topic</h2>
          </div>

          <div className="cookies-grid">
            {cookieSections.map((section) => (
              <article className="cookies-card" key={section.number}>
                <div className="cookies-card-head">
                  <span>{section.number}</span>
                  <h3>{section.title}</h3>
                </div>

                <div className="cookies-points">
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

export default Cookies;
