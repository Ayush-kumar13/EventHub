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
    return (
      <div className="min-h-screen bg-slate-950 text-slate-300 flex items-center justify-center px-4">
        <h2 className="text-lg font-medium animate-pulse">
          Loading your bookings...
        </h2>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-950 text-white py-10 px-4">
        <div className="max-w-3xl mx-auto rounded-xl bg-slate-900 border border-slate-800 p-6">
          <h2 className="text-lg font-semibold text-rose-400">{error}</h2>
        </div>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-slate-950 text-white py-10 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="border-b border-slate-800 pb-4">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            My Bookings
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            View your booked events, ticket counts, and status.
          </p>
        </div>

        {bookings.length === 0 ? (
          <div className="rounded-xl bg-slate-900 border border-slate-800 p-6 text-sm text-slate-400">
            You have not booked any events yet.
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {bookings.map((booking) => {
              const isCancelled =
                booking.booking_status?.toLowerCase() === "cancelled";

              return (
                <div
                  key={booking.booking_id}
                  className="p-5 sm:p-6 bg-slate-900 border border-slate-800 rounded-xl shadow-md hover:border-slate-700 transition-colors"
                >
                  <div className="flex items-center justify-between gap-3 pb-3 mb-3 border-b border-slate-800">
                    <h2 className="text-lg font-semibold text-white">
                      {booking.event_title}
                    </h2>
                    <span
                      className={`px-2.5 py-1 text-xs font-semibold capitalize rounded-full border shrink-0 ${
                        isCancelled
                          ? "bg-rose-500/15 text-rose-300 border-rose-500/40"
                          : "bg-indigo-500/15 text-indigo-300 border-indigo-500/40"
                      }`}
                    >
                      {booking.booking_status}
                    </span>
                  </div>

                  <div className="space-y-1.5 text-sm text-slate-300">
                    <p>
                      <span className="font-semibold text-slate-200">
                        Location:
                      </span>{" "}
                      {booking.event_location}
                    </p>
                    <p>
                      <span className="font-semibold text-slate-200">
                        Event Date:
                      </span>{" "}
                      {booking.event_date}
                    </p>
                    <p>
                      <span className="font-semibold text-slate-200">
                        Quantity:
                      </span>{" "}
                      {booking.quantity}
                    </p>
                    <p>
                      <span className="font-semibold text-slate-200">
                        Total Price:
                      </span>{" "}
                      <span className="font-semibold text-white">
                        ₹{booking.total_price}
                      </span>
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
};

export default MyBookings;