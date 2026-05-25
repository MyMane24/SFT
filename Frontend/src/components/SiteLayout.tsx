import React from 'react';
import { Link, Outlet } from 'react-router-dom';
import { Menu } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

export function SiteLayout() {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      {/* Topbar */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <Link to="/" className="flex items-center gap-2 text-2xl font-bold">
              <span className="text-blue-600">my</span>
              <span className="text-orange-500">mane</span>
            </Link>

            {/* Search Bar */}
            <div className="hidden md:flex flex-1 max-w-md mx-8">
              <div className="w-full relative">
                <input
                  type="text"
                  placeholder="Search properties..."
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
            </div>

            {/* Navigation */}
            <nav className="flex items-center gap-4">
              <Link
                to="/dashboard"
                className="px-4 py-2 text-gray-700 hover:text-orange-500 transition-colors"
              >
                Dashboard
              </Link>
              <Link
                to="/leads"
                className="px-4 py-2 text-gray-700 hover:text-orange-500 transition-colors"
              >
                Leads
              </Link>
              <Link
                to="/properties"
                className="px-4 py-2 text-gray-700 hover:text-orange-500 transition-colors"
              >
                Properties
              </Link>
              <Link
                to="/sitevisits"
                className="px-4 py-2 text-gray-700 hover:text-orange-500 transition-colors"
              >
                Site Visits
              </Link>
              <Link
                to="/payments"
                className="px-4 py-2 text-gray-700 hover:text-orange-500 transition-colors"
              >
                Payments
              </Link>
              {user ? (
                <button
                  onClick={logout}
                  className="px-4 py-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                >
                  Logout
                </button>
              ) : (
                <Link
                  to="/login"
                  className="px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors"
                >
                  Login
                </Link>
              )}
            </nav>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Outlet />
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-gray-900 text-gray-300 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            {/* Brand */}
            <div>
              <div className="flex items-center gap-2 text-2xl font-bold mb-4">
                <span className="text-blue-400">my</span>
                <span className="text-orange-500">mane</span>
              </div>
              <p className="text-sm">
                Simple property discovery and real estate support for a smoother home journey.
              </p>
              <p className="text-sm mt-4">
                <strong>Services:</strong> Real Estate Marketing
              </p>
            </div>

            {/* Contact */}
            <div>
              <h3 className="font-semibold text-white mb-4">Contact Us</h3>
              <div className="space-y-2 text-sm">
                <p>Phone: 82771 00727</p>
                <p>Email: info@mymane.in</p>
                <p>Help Center</p>
                <p>FAQs</p>
              </div>
            </div>

            {/* Follow */}
            <div>
              <h3 className="font-semibold text-white mb-4">Follow Us</h3>
              <div className="space-y-2 text-sm">
                <p>Instagram</p>
                <p>LinkedIn</p>
                <p>Facebook</p>
                <p>YouTube</p>
              </div>
            </div>

            {/* Legal */}
            <div>
              <h3 className="font-semibold text-white mb-4">Legal</h3>
              <div className="space-y-2 text-sm">
                <p>Terms & Conditions</p>
                <p>Privacy Policy</p>
                <p>Cookie Policy</p>
              </div>
            </div>
          </div>

          <div className="border-t border-gray-700 mt-8 pt-8 flex justify-between items-center text-sm">
            <p>© 2026 Zameendeko Tech Ventures. All rights reserved.</p>
            <div className="flex gap-4">
              <a href="#" className="hover:text-gray-100">
                Privacy
              </a>
              <a href="#" className="hover:text-gray-100">
                Terms
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
