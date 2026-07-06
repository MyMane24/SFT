import { useEffect } from "react";
import { matchPath, useLocation } from "react-router-dom";

const HOME_TITLE = "MyMane | Buy, Sell & Rent Property in Belagavi";
const DEFAULT_DESCRIPTION =
  "Discover houses, flats, shops, PGs, and commercial properties to buy, sell, and rent in Belagavi with MyMane.";

const ROUTE_METADATA = [
  {
    path: "/home",
    title: HOME_TITLE,
    description:
      "Browse verified houses, flats, shops, PGs, and commercial properties for sale and rent in Belagavi on MyMane.",
  },
  {
    path: "/login",
    title: "Login | MyMane",
    description:
      "Log in to MyMane to explore saved properties, manage alerts, and continue your property journey in Belagavi.",
  },
  {
    path: "/signup",
    title: "Create Account | MyMane",
    description:
      "Create your MyMane account to buy, sell, rent, and manage property listings in Belagavi with ease.",
  },
  {
    path: "/password-setup",
    title: "Set Password | MyMane",
    description:
      "Secure your MyMane account by setting or updating your password to continue accessing property services in Belagavi.",
  },
  {
    path: "/post-property",
    title: "Post Property | MyMane",
    description:
      "Start listing your property on MyMane and reach buyers, tenants, and investors looking across Belagavi.",
  },
  {
    path: "/addproperty",
    title: "Add Property Details | MyMane",
    description:
      "Add location, configuration, and feature details for your MyMane property listing in Belagavi.",
  },
  {
    path: "/gmaps",
    title: "Set Property Location | MyMane",
    description:
      "Pin your property location accurately on MyMane so buyers and tenants can discover it easily in Belagavi.",
  },
  {
    path: "/preferences",
    title: "Property Preferences | MyMane",
    description:
      "Add amenities and tenant or buyer preferences to complete your MyMane property listing in Belagavi.",
  },
  {
    path: "/addphotos",
    title: "Upload Property Media | MyMane",
    description:
      "Upload property photos, videos, and virtual tour assets to showcase your listing on MyMane.",
  },
  {
    path: "/property/:id",
    title: "Property Details | MyMane",
    description:
      "View pricing, features, amenities, and location details for this MyMane property listing in Belagavi.",
  },
  {
    path: "/profile",
    title: "My Profile | MyMane",
    description:
      "Manage your MyMane profile, property activity, drafts, and account settings from your personal dashboard.",
  },
  {
    path: "/wishlist",
    title: "My Wishlist | MyMane",
    description:
      "Review your saved MyMane properties and quickly revisit homes, shops, PGs, and commercial listings you like.",
  },
  {
    path: "/notifications",
    title: "Notifications | MyMane",
    description:
      "Track MyMane alerts, listing updates, and account notifications in one dedicated notifications page.",
  },
  {
    path: "/whatsapp-chat",
    title: "WhatsApp Support | MyMane",
    description:
      "Chat with MyMane on WhatsApp for quick support and assistance with property search or listing questions.",
  },
  {
    path: "/terms",
    title: "Terms & Conditions | MyMane",
    description:
      "Read the MyMane terms and conditions for using our property buying, selling, and rental platform.",
  },
  {
    path: "/privacy",
    title: "Privacy Policy | MyMane",
    description:
      "Learn how MyMane collects, uses, and protects your personal information across our property platform.",
  },
  {
    path: "/cookies",
    title: "Cookie Policy | MyMane",
    description:
      "Understand how MyMane uses cookies and similar technologies to improve your browsing experience.",
  },
  {
    path: "/help-center",
    title: "Help Center | MyMane",
    description:
      "Find answers and guidance for using MyMane to search properties, manage accounts, and post listings.",
  },
  {
    path: "/faqs",
    title: "FAQs | MyMane",
    description:
      "Browse frequently asked questions about MyMane property listings, accounts, and rental or sale searches.",
  },
  {
    path: "/contact-us",
    title: "Contact Us | MyMane",
    description:
      "Contact MyMane for support, listing help, and property-related questions in Belagavi.",
  },
  {
    path: "/admin/login",
    title: "Admin Login | MyMane",
    description:
      "Admin sign-in page for managing MyMane property approvals, users, and platform operations.",
  },
  {
    path: "/admindashboard",
    title: "Admin Dashboard | MyMane",
    description:
      "Manage approvals, listings, user activity, and property operations from the MyMane admin dashboard.",
  },
  {
    path: "/admin/properties/:id",
    title: "Admin Property Review | MyMane",
    description:
      "Review and moderate property details, pricing, media, and status from the MyMane admin panel.",
  },
];

const ensureMetaTag = (name) => {
  let meta = document.head.querySelector(`meta[name="${name}"]`);
  if (!meta) {
    meta = document.createElement("meta");
    meta.setAttribute("name", name);
    document.head.appendChild(meta);
  }
  return meta;
};

const getMetadataForPath = (pathname) => {
  const normalizedPath =
    pathname.length > 1 && pathname.endsWith("/")
      ? pathname.slice(0, -1)
      : pathname;

  const match = ROUTE_METADATA.find((route) =>
    matchPath({ path: route.path, end: true }, normalizedPath)
  );

  if (match) {
    return {
      title: match.title,
      description: match.description,
    };
  }

  return {
    title: HOME_TITLE,
    description: DEFAULT_DESCRIPTION,
  };
};

const getRobotsContent = (location) => {
  const { pathname, search } = location;
  const searchParams = new URLSearchParams(search);

  const isLegacyFeaturePage = !!matchPath(
    { path: "/feature/:slug", end: true },
    pathname
  );
  const isFeatureFilterPage =
    pathname === "/home" && searchParams.has("feature");

  if (isLegacyFeaturePage || isFeatureFilterPage) {
    return "noindex,follow";
  }

  return "index,follow";
};

const SeoManager = () => {
  const location = useLocation();

  useEffect(() => {
    const { title, description } = getMetadataForPath(location.pathname);
    const robots = getRobotsContent(location);

    document.title = title;
    ensureMetaTag("description").setAttribute("content", description);
    ensureMetaTag("robots").setAttribute("content", robots);
  }, [location]);

  return null;
};

export default SeoManager;
