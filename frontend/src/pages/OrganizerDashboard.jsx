import React, { useState, useEffect } from "react";
import api from "../services/api";
import { Link } from "react-router-dom";

const OrganizerDashboard = () => {
  // Store organizer events
  const [events, setEvents] = useState([]);

  // Loading state
  const [loading, setLoading] = useState(true);

  // Error state
  const [error, setError] = useState("");

  // Track which event is being deleted
  const [deletingEventId, setDeletingEventId] = useState(null);

  // Fetch organizer events
  const fetchOrganizerEvents = async () => {
    try {
      const response = await api.get("/organizer/events");

      console.log(response.data);

      setEvents(response.data.events);
    } catch (error) {
      console.log(error.response?.data);

      setError(
        error.response?.data?.detail || "Unable to fetch organizer events",
      );
    } finally {
      setLoading(false);
    }
  };

  // Run API when component loads
  useEffect(() => {
    fetchOrganizerEvents();
  }, []);

  // Delete / Deactivate event
  const handleDeleteEvent = async (event_id) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to deactivate this event?",
    );

    if (!confirmDelete) {
      return;
    }

    setDeletingEventId(event_id);

    setError("");

    try {
      const response = await api.delete(`/events/${event_id}`);

      console.log(response.data);

      // Remove event from frontend list
      setEvents((previousEvents) => {
        return previousEvents.filter((event) => {
          return event.event_id !== event_id;
        });
      });

      alert("Event deactivated successfully!");
    } catch (error) {
      console.log(error.response?.data);

      setError(error.response?.data?.detail || "Unable to deactivate event");
    } finally {
      setDeletingEventId(null);
    }
  };

  // Loading screen
  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-300 flex items-center justify-center px-4">
        <h2 className="text-lg font-medium animate-pulse">
          Loading Organizer Dashboard...
        </h2>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-slate-950 text-white py-10 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-800 pb-6">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-white">
              Organizer Dashboard
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Manage your events, seat availability, and bookings.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/organizer/bookings"
              className="inline-block rounded-lg border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm font-medium text-slate-200 hover:border-indigo-500 hover:text-white transition-colors"
            >
              View Bookings
            </Link>

            <Link
              to="/organizer/create-event"
              className="inline-block rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 transition-colors"
            >
              Create New Event
            </Link>
          </div>
        </div>

        {/* Section Title & Total Count */}
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xl font-semibold text-white">My Events</h2>
          <span className="rounded-full bg-slate-900 border border-slate-800 px-3 py-1 text-xs font-medium text-indigo-300">
            Total Events: {events.length}
          </span>
        </div>

        {/* Error Message */}
        {error && (
          <div className="rounded-lg bg-rose-500/15 border border-rose-500/40 px-4 py-3 text-sm text-rose-300">
            {error}
          </div>
        )}

        {/* Events List */}
        {events.length === 0 ? (
          <div className="rounded-xl bg-slate-900 border border-slate-800 p-6 text-sm text-slate-400">
            You have not created any events yet.
          </div>
        ) : (
          <div className="flex flex-wrap gap-5">
            {events.map((event) => (
              <div
                key={event.event_id}
                className="w-full md:w-[calc(50%-10px)] rounded-xl bg-slate-900 border border-slate-800 p-5 flex flex-col justify-between gap-4 shadow-md hover:border-slate-700 transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-lg font-bold text-white">
                      {event.title}
                    </h3>

                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold shrink-0 border ${
                        event.is_active
                          ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/40"
                          : "bg-slate-800 text-slate-400 border-slate-700"
                      }`}
                    >
                      {event.is_active ? "Active" : "Inactive"}
                    </span>
                  </div>

                  <p className="text-sm text-slate-400 leading-relaxed">
                    {event.description}
                  </p>

                  <div className="pt-2 border-t border-slate-800 space-y-1 text-sm text-slate-300">
                    <p>
                      <span className="text-slate-400">Location:</span>{" "}
                      {event.location}
                    </p>
                    <p>
                      <span className="text-slate-400">Event Date:</span>{" "}
                      {event.event_date}
                    </p>
                    <p>
                      <span className="text-slate-400">Price:</span> ₹
                      {event.price}
                    </p>
                    <p>
                      <span className="text-slate-400">Total Seats:</span>{" "}
                      {event.total_seats}
                    </p>
                    <p>
                      <span className="text-slate-400">Available Seats:</span>{" "}
                      {event.available_seats}
                    </p>
                  </div>
                </div>

                {/* Card Actions */}
                <div className="pt-3 border-t border-slate-800 flex flex-wrap items-center gap-2.5">
                  <Link
                    to={`/organizer/edit-event/${event.event_id}`}
                    className="inline-block rounded-lg bg-indigo-600 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-indigo-500 transition-colors"
                  >
                    Edit Event
                  </Link>

                  <button
                    type="button"
                    onClick={() => handleDeleteEvent(event.event_id)}
                    disabled={deletingEventId === event.event_id}
                    className="rounded-lg bg-rose-600 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-rose-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  >
                    {deletingEventId === event.event_id
                      ? "Deleting..."
                      : "Delete Event"}
                  </button>

                  <Link
                    to="/organizer/bookings"
                    className="inline-block rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-200 hover:border-indigo-500 hover:text-white transition-colors"
                  >
                    View Bookings
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
};

export default OrganizerDashboard;