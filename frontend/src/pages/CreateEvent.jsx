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

      setError
        (error.response?.data?.detail  || "Unable to create event"
      )
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h1>Create New Event</h1>

      <form onSubmit={handleCreateEvent}>
        <div>
          <label>Enter Title</label>

          <input
            type="text"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Enter title"
            required
          />
        </div>

        <div>
          <label>Description</label>

          <textarea
            placeholder="Enter your description"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            minLength={10}
            required
          />
        </div>

        <div>
          <label>Location</label>

          <input
            type="text"
            placeholder="Enter event location"
            value={location}
            onChange={(event) => setLocation(event.target.value)}
            required
          />
        </div>

        <div>
          <label>Event Date and Time</label>

          <input
            type="datetime-local"
            value={eventDate}
            onChange={(event) => setEventDate(event.target.value)}
            required
          />
        </div>

        <div>
          <label>Price</label>

          <input
            type="number"
            value={price}
            onChange={(event) => setPrice(event.target.value)}
            min="0"
            placeholder="Enter ticket price"
            required
          />
        </div>

     
        <div>
          <label>Total Seats</label>

          <input
            type="number"
            value={totalSeats}
            onChange={(event) => setTotalSeats(event.target.value)}
            min="1"
            placeholder="Enter total seats"
            required
          />
        </div>

        {/* Submit Button */}
        <button type="submit" disabled={loading}>
          {loading ? "Creating Event..." : "Create Event"}
        </button>
      </form>

      {/* Error Message */}
      {error && <p>{error}</p>}
    </div>
  );
};

export default CreateEvent;
