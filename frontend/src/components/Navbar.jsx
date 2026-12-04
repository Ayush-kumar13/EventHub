import React from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const Navbar = () => {
  const { user, logout } = useAuth();

  const navLinkClass =
    "text-sm font-medium text-slate-300 hover:text-indigo-400 transition-colors duration-200 whitespace-nowrap";

  return (
    <nav className="sticky top-0 z-40 w-full bg-slate-950/95 backdrop-blur border-b border-slate-800 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link
          to="/"
          className="text-xl font-bold tracking-tight text-indigo-400 hover:text-indigo-300 transition-colors shrink-0"
        >
          EventHub
        </Link>

        <div className="flex items-center gap-5 overflow-x-auto">
          <Link to="/" className={navLinkClass}>
            Home
          </Link>

          {!user && (
            <>
              <Link to="/events" className={navLinkClass}>
                Explore Events
              </Link>
              <Link
                to="/login"
                className="inline-block rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 transition-colors duration-200 whitespace-nowrap"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="inline-block rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-sm font-medium text-slate-200 hover:border-indigo-500 hover:text-white transition-colors duration-200 whitespace-nowrap"
              >
                Register
              </Link>
            </>
          )}

          {user && user.role === "organizer" && (
            <Link to="/organizer" className={navLinkClass}>
              Organizer Dashboard
            </Link>
          )}

          {user && user.role === "admin" && (
            <Link to="/admin" className={navLinkClass}>
              Admin Dashboard
            </Link>
          )}

          {user && (
            <>
              <Link to="/events" className={navLinkClass}>
                Explore Events
              </Link>

              <Link to="/my-bookings" className={navLinkClass}>
                My Bookings
              </Link>

              <span className="hidden md:inline-block text-sm font-medium text-slate-400 border-l border-slate-800 pl-4 whitespace-nowrap">
                Welcome, {user.name}
              </span>

              <button
                type="button"
                onClick={logout}
                className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-500 active:scale-[0.98] transition-all duration-200 cursor-pointer whitespace-nowrap"
              >
                Logout
              </button>
            </>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;