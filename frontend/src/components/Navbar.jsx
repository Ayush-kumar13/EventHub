import React from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import OrganizerDashboard from "../pages/OrganizerDashboard";
const Navbar = () => {
  const { user, logout } = useAuth();

  return (
    <nav>
      <h2>EventHub NAVBAR</h2>

      <div>
        <Link to="/">Home</Link>
        <Link to="/events">Events</Link>

        {!user && (
          <>
            <Link to="/login">Login</Link>
            <Link to="/register">Register</Link>
          </>
        )}
        {user && user.role === "organizer" && (
          <Link to="/organizer">Organizer Dashboard</Link>
        )}
        {user &&user.role==='admin'&&(
          <Link to='/admin'>
            Admin Dashboard
          </Link>
        )}

        {user && (
          <>
            <Link to="/events">Events</Link>

            <span>Welcome, {user.name}</span>
            <Link to="/my-bookings">My bookings</Link>

            <button onClick={logout}>Logout</button>
          </>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
