import React from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FaArrowRight,
  FaClock,
  FaEnvelope,
  FaFacebookF,
  FaHeadset,
  FaInstagram,
  FaLinkedinIn,
  FaMapMarkerAlt,
  FaPhoneAlt,
  FaYoutube,
} from "react-icons/fa";
import { IoArrowBack } from "react-icons/io5";
import logo from "../../assets/logo.png";
import "../../styles/ContactUs.css";

const primaryContacts = [
  {
    title: "Call us",
    value: "82771 00727",
    href: "tel:+918277100727",
    icon: <FaPhoneAlt />,
  },
  {
    title: "Email support",
    value: "info@mymane.in",
    href: "mailto:info@mymane.in",
    icon: <FaEnvelope />,
  },
  {
    title: "Enquiry email",
    value: "enquiry@mymane.in",
    href: "mailto:enquiry@mymane.in",
    icon: <FaHeadset />,
  },
  {
    title: "Alternate phone",
    value: "70197 27673",
    href: "tel:+917019727673",
    icon: <FaPhoneAlt />,
  },
];

const businessHours = [
  { day: "Monday - Friday", time: "9:00 AM - 6:00 PM" },
  { day: "Saturday", time: "9:00 AM - 2:00 PM" },
  { day: "Sunday", time: "Closed" },
];

const socialLinks = [
  {
    label: "Instagram",
    href: "https://www.instagram.com/mymane.in_belagavi",
    icon: <FaInstagram />,
  },
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/company/mymane-realestate-solutions-my%E0%B2%AE%E0%B2%A8%E0%B3%86/",
    icon: <FaLinkedinIn />,
  },
  {
    label: "Facebook",
    href: "https://www.facebook.com/share/1BtxAVsh8s/",
    icon: <FaFacebookF />,
  },
  {
    label: "YouTube",
    href: "https://youtube.com/@mymane_belagavi",
    icon: <FaYoutube />,
  },
];

const quickActions = [
  {
    title: "Open Help Center",
    description: "Go back to the support overview for guided help and platform resources.",
    to: "/help-center",
  },
  {
    title: "Browse FAQs",
    description: "Check quick answers to common property, account, and support questions.",
    to: "/faqs",
  },
];

const ContactUs = () => {
  const navigate = useNavigate();

  return (
    <div className="contact-shell">
      <header className="contact-header">
        <button
          className="contact-back-button"
          onClick={() => navigate(-1)}
          aria-label="Go back"
        >
          <IoArrowBack />
        </button>

        <Link className="contact-logo-link" to="/home" aria-label="Go to home">
          <img className="contact-logo" src={logo} alt="MyMane" />
        </Link>

        <div className="contact-header-spacer" aria-hidden="true" />
      </header>

      <div className="contact-header-copy">
        <p className="contact-page-kicker">Customer Support</p>
        <h1>Contact Us</h1>
        <p>
          Reach the MyMane team for account help, listing support, platform
          guidance, or general questions.
        </p>
      </div>

      <div className="contact-page">
        <section className="contact-hero">
          <div className="contact-badge">
            <FaHeadset />
            <span>Connect with the support team directly</span>
          </div>

          <div className="contact-hero-grid">
            <div className="contact-hero-copy">
              <h2>We are here to help you move forward with confidence.</h2>
              <p>
                Whether you need help with your account, a property listing, or
                platform guidance, you can reach out through phone, email, or
                our support resources.
              </p>

              <div className="contact-hero-actions">
                <a className="contact-primary-link" href="tel:+918277100727">
                  Call Support
                  <FaArrowRight />
                </a>
                <a className="contact-secondary-link" href="mailto:info@mymane.in">
                  Email Us
                </a>
              </div>

              <div className="contact-hero-points">
                <div className="contact-hero-point">
                  <strong>Fast support paths</strong>
                  <span>Choose phone or email based on how quickly you need help.</span>
                </div>
                <div className="contact-hero-point">
                  <strong>Simple follow-up</strong>
                  <span>Use Help Center and FAQs if you want answers before contacting the team.</span>
                </div>
              </div>
            </div>

            <div className="contact-summary-card">
              <span className="contact-summary-pill">Office details</span>
              <h3>Where we are based</h3>
              <div className="contact-address-row">
                <FaMapMarkerAlt />
                <p>Srinagar 2nd Cross, Bailhongal, Belagavi, Karnataka, India</p>
              </div>

              <div className="contact-address-row">
                <FaClock />
                <p>Support is available during listed business hours.</p>
              </div>
            </div>
          </div>
        </section>

        <section className="contact-section">
          <div className="contact-section-heading">
            <p className="contact-eyebrow">Contact options</p>
            <h2>Reach us through the channel that works best for you</h2>
          </div>

          <div className="contact-cards-grid">
            {primaryContacts.map((item) => (
              <a className="contact-info-card" key={item.title} href={item.href}>
                <div className="contact-icon-wrap">{item.icon}</div>
                <h3>{item.title}</h3>
                <p>{item.value}</p>
              </a>
            ))}
          </div>
        </section>

        <section className="contact-section contact-section-soft">
          <div className="contact-section-heading">
            <p className="contact-eyebrow">Business hours</p>
            <h2>When the team is available</h2>
          </div>

          <div className="contact-hours-card">
            {businessHours.map((item) => (
              <div className="contact-hours-row" key={item.day}>
                <span>{item.day}</span>
                <strong>{item.time}</strong>
              </div>
            ))}
          </div>
        </section>

        <section className="contact-section">
          <div className="contact-section-heading">
            <p className="contact-eyebrow">Stay connected</p>
            <h2>Follow MyMane on social platforms</h2>
          </div>

          <div className="contact-social-grid">
            {socialLinks.map((item) => (
              <a
                className="contact-social-card"
                key={item.label}
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
              >
                <div className="contact-icon-wrap">{item.icon}</div>
                <div>
                  <h3>{item.label}</h3>
                  <p>Stay updated and connected with MyMane online.</p>
                </div>
              </a>
            ))}
          </div>
        </section>

        <section className="contact-bottom-card">
          <div>
            <p className="contact-eyebrow">Still need help?</p>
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

export default ContactUs;
