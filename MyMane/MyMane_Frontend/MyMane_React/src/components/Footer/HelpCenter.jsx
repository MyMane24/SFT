import React from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FaArrowRight,
  FaHeadset,
  FaHome,
  FaListAlt,
  FaPhoneAlt,
  FaQuestionCircle,
  FaUserCog,
} from "react-icons/fa";
import { IoArrowBack } from "react-icons/io5";
import logo from "../../assets/logo.png";
import "../../styles/HelpCenter.css";

const supportHighlights = [
  {
    icon: <FaHome />,
    title: "Property Search",
    description:
      "Browse homes, compare listings, and discover the right place with better confidence.",
  },
  {
    icon: <FaListAlt />,
    title: "Listing Guidance",
    description:
      "Get help posting, updating, and managing your property details the right way.",
  },
  {
    icon: <FaUserCog />,
    title: "Account Support",
    description:
      "Understand profile setup, login flow, and account preferences without the guesswork.",
  },
];

const quickLinks = [
  {
    title: "Browse FAQs",
    description: "Jump into common questions and faster self-serve answers.",
    to: "/faqs",
  },
  {
    title: "Contact Support",
    description: "Reach the MyMane team if you need personal help with your issue.",
    to: "/contact-us",
  },
  {
    title: "Read Privacy Policy",
    description: "See how account and platform information is handled across the app.",
    to: "/privacy",
  },
];

const supportTracks = [
  {
    title: "Getting Started",
    points: [
      "Create your account and complete your first login flow.",
      "Explore the home page, search filters, and listing cards.",
      "Understand how to move from discovery to enquiry smoothly.",
    ],
  },
  {
    title: "Managing Your Property Journey",
    points: [
      "Post new properties with accurate information and quality media.",
      "Review listing details before sharing them with interested users.",
      "Stay organized with clear updates, edits, and contact follow-ups.",
    ],
  },
  {
    title: "Need Human Help?",
    points: [
      "Use Contact Us for account, listing, or support-related issues.",
      "Check FAQs first for quick fixes and commonly asked topics.",
      "Reach out if something on the platform feels unclear or stuck.",
    ],
  },
];

const HelpCenter = () => {
  const navigate = useNavigate();

  return (
    <div className="help-center-shell">
      <header className="help-center-header">
        <button
          className="help-center-back-button"
          onClick={() => navigate(-1)}
          aria-label="Go back"
        >
          <IoArrowBack />
        </button>

        <Link className="help-center-logo-link" to="/home" aria-label="Go to home">
          <img className="help-center-logo" src={logo} alt="MyMane" />
        </Link>

        <div className="help-center-header-spacer" aria-hidden="true" />
      </header>

      <div className="help-center-header-copy">
        <p className="help-center-page-kicker">Customer Support</p>
        <h1>Help Center</h1>
      </div>

      <div className="help-center-page">
        <section className="help-center-hero">
          <div className="help-center-badge">
            <FaHeadset />
            <span>Support for buyers, renters, and property owners</span>
          </div>

          <div className="help-center-hero-grid">
            <div className="help-center-hero-copy">
              <h1>Everything you need to move through MyMane with confidence.</h1>
              <p>
                Whether you are exploring properties, creating a listing, or
                managing your account, the Help Center gives you one clear place
                to start.
              </p>

              <div className="help-center-hero-actions">
                <Link className="help-center-primary-link" to="/faqs">
                  Explore FAQs
                  <FaArrowRight />
                </Link>
                <Link className="help-center-secondary-link" to="/contact-us">
                  Talk to Support
                </Link>
              </div>

              <div className="help-center-hero-points">
                <div className="help-center-hero-point">
                  <strong>Quick answers</strong>
                  <span>Find help for search, listings, and account questions.</span>
                </div>
                <div className="help-center-hero-point">
                  <strong>Simple next steps</strong>
                  <span>Choose FAQs, contact support, or continue exploring the platform.</span>
                </div>
              </div>
            </div>

            <div className="help-center-contact-card">
              <div className="help-center-contact-header">
                <span className="help-center-contact-pill">Direct support</span>
                <h2>Need assistance right now?</h2>
              </div>

              <div className="help-center-contact-list">
                <a href="tel:+918277100727">
                  <FaPhoneAlt />
                  <div>
                    <strong>Call us</strong>
                    <span>82771 00727</span>
                  </div>
                </a>

                <a href="mailto:info@mymane.in">
                  <FaHeadset />
                  <div>
                    <strong>Email support</strong>
                    <span>info@mymane.in</span>
                  </div>
                </a>
              </div>

              <p className="help-center-contact-note">
                For detailed queries, our team can guide you to the right next
                step quickly.
              </p>
            </div>
          </div>
        </section>

        <section className="help-center-section">
          <div className="help-center-section-heading">
            <p className="help-center-eyebrow">How we can help</p>
            <h2>Support areas built around your journey</h2>
          </div>

          <div className="help-center-highlights">
            {supportHighlights.map((item) => (
              <article className="help-center-highlight-card" key={item.title}>
                <div className="help-center-icon-wrap">{item.icon}</div>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="help-center-bottom-card">
          <div>
            <p className="help-center-eyebrow">Still need help?</p>
            <h2>We are here to keep your property journey moving.</h2>
            <p>
              Start with the FAQ page for quick answers, or contact the team if
              you want direct support for a specific issue.
            </p>
          </div>

          <div className="help-center-bottom-actions">
            <Link to="/faqs">
              <FaQuestionCircle />
              <span>Open FAQs</span>
            </Link>
            <Link to="/contact-us">
              <FaHeadset />
              <span>Contact Us</span>
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
};

export default HelpCenter;
