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
    return <h2>Loading Organizer Dashboard...</h2>;
  }

  return (
    <div>
      <h1>Organizer Dashboard</h1>

      <h2>My Events</h2>

      <p>Total Events: {events.length}</p>

      {/* Create Event Button */}

      <Link to="/organizer/create-event">Create New Event</Link>

      {/* Error Message */}

      {error && <p>{error}</p>}

      {/* Events List */}

      {events.length === 0 ? (
        <p>You have not created any events yet.</p>
      ) : (
        <div>
          {events.map((event) => (
            <div key={event.event_id}>
              <h3>{event.title}</h3>

              <p>Description: {event.description}</p>

              <p>Location: {event.location}</p>

              <p>Event Date: {event.event_date}</p>

              <p>Price: ₹{event.price}</p>

              <p>Total Seats: {event.total_seats}</p>

              <p>Available Seats: {event.available_seats}</p>

              <p>Status: {event.is_active ? "Active" : "Inactive"}</p>

              {/* Delete Event Button */}
              <Link to={`/organizer/edit-event/${event.event_id}`}>
              <button>Edit Event </button>
              </Link>

              <button
                onClick={() => handleDeleteEvent(event.event_id)}
                disabled={deletingEventId === event.event_id}
              >
                {deletingEventId === event.event_id
                  ? "Deleting..."
                  : "Delete Event"}
              </button>
              <Link to={'/organizer/bookings'}>
              view bookings</Link>

              <hr />
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default OrganizerDashboard;
