import React from "react";

import { BrowserRouter, Routes, Route } from "react-router-dom";

import Navbar from "./components/Navbar";

import Home from "./pages/Home";

import Login from "./pages/Login";

import Register from "./pages/Register";

import EventDetails from "./pages/EventDetails";

import Events from "./pages/Events";

import MyBookings from "./pages/MyBookings";

import BookingDetails from "./pages/BookingDetails";

import OrganizerDashboard from "./pages/OrganizerDashboard";

import AdminDashboard from "./pages/AdminDashboard";

import CreateEvent from "./pages/CreateEvent";

import ProtectedRoute from "./components/ProtectedRoute";

import RoleRoute from "./components/RoleRoute";

import { AuthProvider } from "./context/AuthContext";
import EditEvents from "./pages/EditEvents";
import OrganizerBookings from "./pages/OrganizerBookings";
import AdminUsers from "./pages/AdminUsers";
const App = () => {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Navbar />

        <Routes>
          <Route path="/" element={<Home />} />

          <Route path="/login" element={<Login />} />

          <Route path="/register" element={<Register />} />

          <Route path="/events" element={<Events />} />

          <Route path="/events/:event_id" element={<EventDetails />} />

          <Route
            path="/my-bookings"
            element={
              <ProtectedRoute>
                <MyBookings />
              </ProtectedRoute>
            }
          />

          <Route
            path="/bookings/:booking_id"
            element={
              <ProtectedRoute>
                <BookingDetails />
              </ProtectedRoute>
            }
          />
          <Route
            path="/amdin"
            element={
              <RoleRoute allowedRoles={["admin"]}>
                <AdminDashboard />
              </RoleRoute>
            }
          />
          <Route
            path="/admin/users"
            element={
              <RoleRoute allowedRoles={["admin"]}>
                <AdminUsers />
              </RoleRoute>
            }
          />

          <Route
            path="/organizer"
            element={
              <RoleRoute allowedRoles={["organizer"]}>
                <OrganizerDashboard />
              </RoleRoute>
            }
          />

          <Route
            path="/organizer/create-event"
            element={
              <RoleRoute allowedRoles={["organizer"]}>
                <CreateEvent />
              </RoleRoute>
            }
          />
          <Route
            path="/organizer/edit-event/:event_id"
            element={
              <RoleRoute allowedRoles={["organizer"]}>
                <EditEvents />
              </RoleRoute>
            }
          />

          <Route
            path="/admin"
            element={
              <RoleRoute allowedRoles={["admin"]}>
                <AdminDashboard />
              </RoleRoute>
            }
          />

          <Route
            path="/organizer/bookings"
            element={
              <RoleRoute allowedRoles={["organizer"]}>
                <OrganizerBookings />
              </RoleRoute>
            }
          />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
};

export default App;
