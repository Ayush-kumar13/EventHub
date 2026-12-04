import React, { useState } from "react";
import api from "../services/api";
import { useNavigate } from "react-router-dom";

const CreateEvent = () => {
  const navigate = useNavigate();

  // States
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [price, setPrice] = useState("");
  const [totalSeats, setTotalSeats] = useState("");

  // Handle Create Event
  const handleCreateEvent = async (event) => {
    event.preventDefault();

    setError("");
    setLoading(true);

    try {
      // Event data schema
      const eventDetail = {
        title: title,
        description: description,
        location: location,
        event_date: new Date(eventDate).toISOString(),
        price: Number(price),
        total_seats: Number(totalSeats),
      };

      const response = await api.post("/events", eventDetail);

      console.log("Created Event:", response.data);

      alert("Event created successfully!");

      navigate("/organizer");
    } catch (error) {
      console.log("Create Event Error:", error.response?.data);

      setError(error.response?.data?.detail || "Unable to create event");
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "w-full rounded-lg bg-slate-800 border border-slate-700 px-3.5 py-2.5 text-sm text-white placeholder-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/30 transition";

  const labelClass = "block text-sm font-medium text-slate-300 mb-1.5";

  return (
    <main className="min-h-screen bg-slate-950 text-white py-10 px-4 sm:px-6">
      <div className="max-w-2xl mx-auto rounded-2xl bg-slate-900 border border-slate-800 p-6 sm:p-8 shadow-xl space-y-6">
        <div className="border-b border-slate-800 pb-4">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Create New Event
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Add event details, schedule, ticket pricing, and seat capacity.
          </p>
        </div>

        <form onSubmit={handleCreateEvent} className="space-y-4">
          <div>
            <label className={labelClass}>Enter Title</label>
            <input
              type="text"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Enter title"
              required
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>Description</label>
            <textarea
              rows="4"
              placeholder="Enter your description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              minLength={10}
              required
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>Location</label>
            <input
              type="text"
              placeholder="Enter event location"
              value={location}
              onChange={(event) => setLocation(event.target.value)}
              required
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>Event Date and Time</label>
            <input
              type="datetime-local"
              value={eventDate}
              onChange={(event) => setEventDate(event.target.value)}
              required
              className={inputClass}
            />
          </div>

          {/* Price & Total Seats Row */}
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <label className={labelClass}>Price</label>
              <input
                type="number"
                value={price}
                onChange={(event) => setPrice(event.target.value)}
                min="0"
                placeholder="Enter ticket price"
                required
                className={inputClass}
              />
            </div>

            <div className="flex-1">
              <label className={labelClass}>Total Seats</label>
              <input
                type="number"
                value={totalSeats}
                onChange={(event) => setTotalSeats(event.target.value)}
                min="1"
                placeholder="Enter total seats"
                required
                className={inputClass}
              />
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="rounded-lg bg-rose-500/15 border border-rose-500/40 px-4 py-3 text-sm text-rose-300">
              {error}
            </div>
          )}

          {/* Form Actions */}
          <div className="pt-3 flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              {loading ? "Creating Event..." : "Create Event"}
            </button>

            <button
              type="button"
              onClick={() => navigate("/organizer")}
              className="rounded-lg border border-slate-700 bg-slate-800 px-5 py-2.5 text-sm font-medium text-slate-200 hover:border-slate-600 hover:text-white transition-colors cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </main>
  );
};

export default CreateEvent;