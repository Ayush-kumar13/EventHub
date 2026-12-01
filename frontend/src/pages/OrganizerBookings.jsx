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
    return <h2>Loading bookings...</h2>;
  }

  // Error screen

  if (error) {
    return <h2>{error}</h2>;
  }

  return (
    <div>
      <h1>Organizer Bookings Dashboard</h1>

      {/* Booking Summary */}

      {summary && (
        <div>
          <h2>Booking Summary</h2>

          <p>Total Events: {summary.total_events}</p>

          <p>Total Bookings: {summary.total_bookings}</p>

          <p>Confirmed Bookings: {summary.confirmed_bookings}</p>

          <p>Cancelled Bookings: {summary.cancelled_bookings}</p>

          <p>Total Tickets Sold: {summary.total_tickets_sold}</p>

          <p>Total Revenue: ₹{summary.total_revenue}</p>
        </div>
      )}

      <hr />

      {/* Individual Bookings */}

      <h2>All Event Bookings</h2>

      {bookings.length === 0 ? (
        <p>No bookings available.</p>
      ) : (
        <div>
          {bookings.map((booking) => (
            <div key={booking.booking_id}>
              <h3>{booking.event_title}</h3>

              <p>Booking ID: {booking.booking_id}</p>

              <p>Event ID: {booking.event_id}</p>

              <p>Attendee Name: {booking.attendee_name}</p>

              <p>Attendee Email: {booking.attendee_email}</p>

              <p>Tickets: {booking.quantity}</p>

              <p>Total Price: ₹{booking.total_price}</p>

              <p>Booking Status: {booking.booking_status}</p>

              <p>Booking Date: {booking.booking_date}</p>

              <hr />
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default OrganizerBookings;
