import React from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FaArrowRight,
  FaBalanceScale,
  FaEnvelope,
  FaHeadset,
  FaPhoneAlt,
} from "react-icons/fa";
import { IoArrowBack } from "react-icons/io5";
import logo from "../../assets/logo.png";
import "../../styles/Terms.css";

const termsSections = [
  {
    number: "01",
    title: "Introduction",
    points: [
      'Welcome to mymane.in, operated by Zameendeko Tech Ventures ("Company", "we", "us", "our"). These Terms govern your use of our website and services ("Services").',
      "By accessing or using our Services, you agree to comply with and be bound by these Terms.",
    ],
  },
  {
    number: "02",
    title: "Company Information",
    points: [
      "Business Name: Zameendeko Tech Ventures",
      "Business Address: Srinagar 2nd Cross, Bailhongal, Belagavi, Karnataka, India",
      "Contact Email: enquiry@mymane.in",
      "Contact Phone: 70197 27673",
    ],
  },
  {
    number: "03",
    title: "Acceptance of Terms",
    points: [
      "By accessing and using the Services, you accept and agree to be bound by these Terms and our Privacy Policy. If you do not agree, you should not use our Services.",
    ],
  },
  {
    number: "04",
    title: "Account Creation",
    points: [
      "Users can create accounts on our website and are responsible for maintaining the confidentiality of their account information.",
      "You must provide accurate and complete information and update it whenever needed.",
    ],
  },
  {
    number: "05",
    title: "User Content",
    points: [
      "Users may create and upload content such as text and images on our website.",
      "By uploading content, you grant us a non-exclusive, worldwide, royalty-free license to use, display, and distribute that content.",
      "You represent that you own or have the necessary rights to the content you upload and that it does not violate any law or third-party right.",
    ],
  },
  {
    number: "06",
    title: "Purchases and Payments",
    points: [
      "Users can buy goods, items, or services through our website. All purchases are one-time payments unless stated otherwise.",
      "Prices for products and services may change without notice, and we may modify or discontinue offerings without notice.",
      "We use secure payment gateways, but we are not responsible for issues that arise during payment processing.",
    ],
  },
  {
    number: "07",
    title: "Subscription Plans",
    points: [
      "We may offer subscription plans. Pricing, duration, and other details are available on the website.",
      "Subscription fees are non-refundable except where required by law or specifically stated in the subscription terms.",
    ],
  },
  {
    number: "08",
    title: "Free Trial",
    points: [
      "We may also offer free trials, and the applicable trial period and terms are described on the website.",
    ],
  },
  {
    number: "09",
    title: "Proprietary Rights",
    points: [
      "Our content, including our logo, visual design, and trademarks, is our exclusive property.",
      "You agree not to use our trademarks or similar marks without prior written consent.",
    ],
  },
  {
    number: "10",
    title: "Feedback and Suggestions",
    points: [
      "If you provide feedback or suggestions, you agree that we may use them without compensation or credit to you.",
    ],
  },
  {
    number: "11",
    title: "Promotions, Contests, and Sweepstakes",
    points: [
      "We may run promotions, contests, or sweepstakes from time to time, and those will be governed by separate rules.",
    ],
  },
  {
    number: "12",
    title: "Intellectual Property Infringement",
    points: [
      "If you believe your intellectual property rights have been infringed, contact enquiry@mymane.in with the details of your claim.",
    ],
  },
  {
    number: "13",
    title: "Privacy Policy",
    points: [
      "We respect your privacy and are committed to protecting your personal information. Please refer to our Privacy Policy for more details.",
    ],
  },
  {
    number: "14",
    title: "Governing Law",
    points: [
      "These Terms are governed by the laws of India, and disputes are subject to the exclusive jurisdiction of the courts of Bailhongal, Belagavi, Karnataka, India.",
    ],
  },
  {
    number: "15",
    title: "Amendments",
    points: [
      "We may amend these Terms at any time by posting updated terms on this page.",
    ],
  },
  {
    number: "16",
    title: "Limitation of Liability",
    points: [
      "To the maximum extent permitted by law, Zameendeko Tech Ventures is not liable for indirect, incidental, special, consequential, or punitive damages arising from your use of the Services.",
    ],
  },
  {
    number: "17",
    title: "Indemnification",
    points: [
      "You agree to indemnify and hold harmless Zameendeko Tech Ventures and its affiliates, directors, officers, employees, and agents from claims or expenses related to your use of the Services or violation of these Terms.",
    ],
  },
  {
    number: "18",
    title: "Termination",
    points: [
      "We may terminate or suspend your account and access to our Services at our sole discretion, without notice, if you breach these Terms or for any other valid reason.",
    ],
  },
  {
    number: "19",
    title: "Miscellaneous",
    points: [
      "These Terms form the entire agreement between you and Zameendeko Tech Ventures regarding your use of our Services.",
      "If any provision is found invalid, the remaining provisions remain in full force and effect.",
      "Failure to enforce any right under these Terms does not amount to a waiver of that right.",
      "You may not assign or transfer your rights or obligations under these Terms without prior written consent. We may assign or transfer our rights under these Terms without your consent.",
    ],
  },
  {
    number: "20",
    title: "Contact Information",
    points: [
      "For any questions regarding these Terms, you can contact us using the official support details.",
      "By email: info@mymane.in",
      {
        label: "By visiting our website:",
        href: "https://www.mymane.in",
        text: "MyMane.in",
      },
      "By phone: 82771 00727",
    ],
  },
];

const quickLinks = [
  {
    title: "Privacy Policy",
    description: "Read how MyMane handles personal information and platform data.",
    to: "/privacy",
  },
  {
    title: "Contact Support",
    description: "Reach the team directly if you need clarification on any policy point.",
    to: "/contact-us",
  },
];

const Terms = () => {
  const navigate = useNavigate();

  return (
    <div className="terms-shell">
      <header className="terms-header">
        <button
          className="terms-back-button"
          onClick={() => navigate(-1)}
          aria-label="Go back"
        >
          <IoArrowBack />
        </button>

        <Link className="terms-logo-link" to="/home" aria-label="Go to home">
          <img className="terms-logo" src={logo} alt="MyMane" />
        </Link>

        <div className="terms-header-spacer" aria-hidden="true" />
      </header>

      <div className="terms-header-copy">
        <p className="terms-page-kicker">Legal Information</p>
        <h1>Terms &amp; Conditions</h1>
        <p>
          A clear overview of the terms that apply when using MyMane, creating
          an account, or accessing platform services.
        </p>
      </div>

      <div className="terms-page">
        <section className="terms-hero">
          <div className="terms-badge">
            <FaBalanceScale />
            <span>Simple legal overview for users and customers</span>
          </div>

          <div className="terms-hero-grid">
            <div className="terms-hero-copy">
              <h2>Important platform terms, presented in a cleaner and easier format.</h2>
              <p>
                This page explains the key rules, responsibilities, and legal
                details that apply when people use MyMane and its related
                services.
              </p>

              <div className="terms-hero-actions">
                <Link className="terms-primary-link" to="/contact-us">
                  Contact Support
                  <FaArrowRight />
                </Link>
                <Link className="terms-secondary-link" to="/privacy">
                  View Privacy Policy
                </Link>
              </div>

              <div className="terms-hero-points">
                <div className="terms-hero-point">
                  <strong>Clear structure</strong>
                  <span>Core legal points are grouped so users can scan them faster.</span>
                </div>
                <div className="terms-hero-point">
                  <strong>Support available</strong>
                  <span>Users can reach out directly if they need help understanding any section.</span>
                </div>
              </div>
            </div>

            <div className="terms-summary-card">
              <span className="terms-summary-pill">Quick summary</span>
              <h3>What this page covers</h3>
              <ul>
                <li>Account and content responsibilities</li>
                <li>Purchases, plans, and trial terms</li>
                <li>Privacy, liability, and disputes</li>
                <li>Contact and support information</li>
              </ul>
            </div>
          </div>
        </section>

        <section className="terms-section">
          <div className="terms-section-heading">
            <p className="terms-eyebrow">Legal sections</p>
            <h2>Read the main Terms &amp; Conditions by topic</h2>
          </div>

          <div className="terms-grid">
            {termsSections.map((section) => (
              <article className="terms-card" key={section.number}>
                <div className="terms-card-head">
                  <span>{section.number}</span>
                  <h3>{section.title}</h3>
                </div>

                <div className="terms-points">
                  {section.points.map((point, index) => (
                    <p key={`${section.number}-${index}`}>
                      {typeof point === "string" ? (
                        point
                      ) : (
                        <>
                          {point.label}{" "}
                          <a
                            href={point.href}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            {point.text}
                          </a>
                        </>
                      )}
                    </p>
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

export default Terms;
