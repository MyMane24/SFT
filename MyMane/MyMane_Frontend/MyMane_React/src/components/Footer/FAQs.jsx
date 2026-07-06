import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { FaArrowRight, FaHeadset, FaQuestionCircle } from "react-icons/fa";
import { IoArrowBack } from "react-icons/io5";
import logo from "../../assets/logo.png";
import "../../styles/FAQs.css";

const faqGroups = [
  {
    title: "General Questions",
    items: [
      {
        question: "What is MyMane?",
        answer:
          "MyMane is a real estate platform that helps users discover, buy, rent, and explore properties with a smoother digital experience.",
      },
      {
        question: "How do I create an account?",
        answer:
          "You can sign up using your phone number and email, then follow the registration flow shown on the signup page.",
      },
    ],
  },
  {
    title: "Property Listings",
    items: [
      {
        question: "How do I post a property?",
        answer:
          "Log in to your account, open the Post Property flow, and complete each step with accurate details, pricing, and media.",
      },
      {
        question: "Is there a fee for listing properties?",
        answer:
          "MyMane may support both free and premium listing options depending on the offering available on the platform.",
      },
    ],
  },
  {
    title: "Buying & Renting",
    items: [
      {
        question: "How do I search for properties?",
        answer:
          "Use the search experience on the home page and apply filters to narrow results based on your needs and preferences.",
      },
      {
        question: "Can I save properties for later?",
        answer:
          "Yes, you can save properties to revisit later using the wishlist or save interactions available in the app.",
      },
    ],
  },
  {
    title: "Account & Support",
    items: [
      {
        question: "How do I reset my password?",
        answer:
          "Use the forgot password option on the login flow if available, or contact support for help recovering access.",
      },
      {
        question: "Who can I contact for help?",
        answer:
          "You can reach the support team from the Contact Us page or call the primary support number for direct assistance.",
      },
    ],
  },
];

const quickActions = [
  {
    title: "Open Help Center",
    description: "Go back to the support overview for guidance and key support paths.",
    to: "/help-center",
  },
  {
    title: "Contact Support",
    description: "Reach the MyMane team if your question needs a direct answer.",
    to: "/contact-us",
  },
];

const FAQs = () => {
  const navigate = useNavigate();

  return (
    <div className="faq-shell">
      <header className="faq-header">
        <button
          className="faq-back-button"
          onClick={() => navigate(-1)}
          aria-label="Go back"
        >
          <IoArrowBack />
        </button>

        <Link className="faq-logo-link" to="/home" aria-label="Go to home">
          <img className="faq-logo" src={logo} alt="MyMane" />
        </Link>

        <div className="faq-header-spacer" aria-hidden="true" />
      </header>

      <div className="faq-header-copy">
        <p className="faq-page-kicker">Customer Support</p>
        <h1>Frequently Asked Questions</h1>
        <p>
          Quick answers to the questions users ask most often while exploring
        </p>
      </div>

      <div className="faq-page">
        <section className="faq-hero">
          <div className="faq-badge">
            <FaQuestionCircle />
            <span>Fast answers for common support questions</span>
          </div>

          <div className="faq-hero-grid">
            <div className="faq-hero-copy">
              <h2>Find the answer you need without digging through the platform.</h2>
              <p>
                These FAQs cover common questions about accounts, property
                listings, search, and support so users can move forward faster.
              </p>

              <div className="faq-hero-actions">
                <Link className="faq-primary-link" to="/contact-us">
                  Talk to Support
                  <FaArrowRight />
                </Link>
                <Link className="faq-secondary-link" to="/help-center">
                  Back to Help Center
                </Link>
              </div>
            </div>

            <div className="faq-summary-card">
              <span className="faq-summary-pill">Quick overview</span>
              <h3>What you will find here</h3>
              <ul>
                <li>Account and login help</li>
                <li>Listing and property questions</li>
                <li>Search and wishlist guidance</li>
                <li>Direct support next steps</li>
              </ul>
            </div>
          </div>
        </section>

        <section className="faq-section">
          <div className="faq-section-heading">
            <p className="faq-eyebrow">Question groups</p>
            <h2>Browse answers by topic</h2>
          </div>

          <div className="faq-groups">
            {faqGroups.map((group) => (
              <article className="faq-group-card" key={group.title}>
                <div className="faq-group-head">
                  <h3>{group.title}</h3>
                </div>

                <div className="faq-items">
                  {group.items.map((item) => (
                    <div className="faq-item" key={item.question}>
                      <h4>{item.question}</h4>
                      <p>{item.answer}</p>
                    </div>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="faq-bottom-card">
          <div>
            <p className="faq-eyebrow">Still need help?</p>
            <h2>Support is one step away.</h2>
            <p>
              If your question is not covered here, go to the Help Center or
              contact the team directly for more support.
            </p>
          </div>

          <div className="faq-bottom-actions">
            <Link to="/help-center">
              <FaQuestionCircle />
              <span>Help Center</span>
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

export default FAQs;
