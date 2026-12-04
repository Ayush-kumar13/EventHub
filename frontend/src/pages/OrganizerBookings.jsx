import React, { useState, useEffect } from "react";

import api from "../services/api";

const OrganizerBookings = () => {
  // Store all bookings

  const [bookings, setBookings] = useState([]);

  // Store booking summary

  const [summary, setSummary] = useState(null);

  // Loading state

  const [loading, setLoading] = useState(true);

  // Error state

  const [error, setError] = useState("");

  // Fetch organizer bookings

  const fetchOrganizerBookings = async () => {
    try {
      const response = await api.get("/organizer/bookings");

      console.log(response.data);

      setBookings(response.data.bookings || []);

      setSummary(response.data);
    } catch (error) {
      console.log(error.response?.data);

      setError(
        error.response?.data?.detail || "Unable to fetch organizer bookings",
      );
    } finally {
      setLoading(false);
    }
  };

  // Call API when component loads

  useEffect(() => {
    fetchOrganizerBookings();
  }, []);

  // Loading screen

  if (loading) {
    return (
      <h2 className="min-h-screen bg-slate-950 p-6 text-lg font-medium text-slate-100">
        Loading bookings...
      </h2>
    );
  }

  // Error screen

  if (error) {
    return (
      <h2 className="min-h-screen bg-slate-950 p-6 text-lg font-medium text-rose-400">
        {error}
      </h2>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6 space-y-6">
      <h1 className="max-w-5xl mx-auto text-2xl font-bold text-white">
        Organizer Bookings Dashboard
      </h1>

      {/* Booking Summary */}

      {summary && (
        <div className="max-w-5xl mx-auto bg-slate-900 text-slate-100 border border-slate-800 rounded-xl p-5 space-y-1.5 text-sm">
          <h2 className="text-lg font-semibold text-indigo-400 mb-2">
            Booking Summary
          </h2>

          <p className="text-slate-200">Total Events: {summary.total_events}</p>

          <p className="text-slate-200">Total Bookings: {summary.total_bookings}</p>

          <p className="text-emerald-400">
            Confirmed Bookings: {summary.confirmed_bookings}
          </p>

          <p className="text-rose-400">
            Cancelled Bookings: {summary.cancelled_bookings}
          </p>

          <p className="text-slate-200">
            Total Tickets Sold: {summary.total_tickets_sold}
          </p>

          <p className="font-semibold text-white">
            Total Revenue: ₹{summary.total_revenue}
          </p>
        </div>
      )}

      <hr className="max-w-5xl mx-auto border-slate-800" />

      {/* Individual Bookings */}

      <h2 className="max-w-5xl mx-auto text-xl font-semibold text-white">
        All Event Bookings
      </h2>

      {bookings.length === 0 ? (
        <p className="max-w-5xl mx-auto text-sm text-slate-400">
          No bookings available.
        </p>
      ) : (
        <div className="max-w-5xl mx-auto space-y-4">
          {bookings.map((booking) => (
            <div
              key={booking.booking_id}
              className="bg-slate-900 text-slate-100 border border-slate-800 rounded-xl p-5 space-y-1.5 text-sm"
            >
              <h3 className="text-lg font-semibold text-indigo-400 mb-1">
                {booking.event_title}
              </h3>

              <p className="text-slate-200">Booking ID: {booking.booking_id}</p>

              <p className="text-slate-200">Event ID: {booking.event_id}</p>

              <p className="text-slate-200">
                Attendee Name: {booking.attendee_name}
              </p>

              <p className="text-slate-200">
                Attendee Email: {booking.attendee_email}
              </p>

              <p className="text-slate-200">Tickets: {booking.quantity}</p>

              <p className="font-semibold text-white">
                Total Price: ₹{booking.total_price}
              </p>

              <p className="text-slate-200">
                Booking Status: {booking.booking_status}
              </p>

              <p className="text-slate-400">
                Booking Date: {booking.booking_date}
              </p>

              <hr className="border-slate-800 mt-3" />
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default OrganizerBookings;