import React, { useState, useEffect } from "react";

import api from "../services/api";

const MyBookings = () => {
  const [bookings, setBookings] = useState([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  useEffect(() => {
    const fetchBookings = async () => {
      try {
        const response = await api.get("/my-bookings");

        console.log(response.data);

        setBookings(response.data.bookings);
      } catch (error) {
        console.log(error.response?.data);

        setError("Unable to fetch your bookings");
      } finally {
        setLoading(false);
      }
    };

    fetchBookings();
  }, []);

  if (loading) {
    return <h2>Loading your bookings...</h2>;
  }

  if (error) {
    return <h2>{error}</h2>;
  }

  return (
    <div>
      <h1>My Bookings</h1>

      {bookings.length === 0 ? (
        <p>You have not booked any events yet.</p>
      ) : (
        <div>
          {bookings.map((booking) => (
            <div key={booking.booking_id}>
              <h2>{booking.event_title}</h2>

              <p>Location: {booking.event_location}</p>

              <p>Event Date: {booking.event_date}</p>

              <p>Quantity: {booking.quantity}</p>

              <p>Total Price: ₹{booking.total_price}</p>

              <p>Status: {booking.booking_status}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default MyBookings;
