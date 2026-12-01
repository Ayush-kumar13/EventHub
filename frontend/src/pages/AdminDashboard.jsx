import React, { useState, useEffect } from "react";

import api from "../services/api";

const AdminDashboard = () => {
  // Dashboard statistics

  const [dashboard, setDashboard] = useState(null);

  // Pending organizers

  const [organizers, setOrganizers] = useState([]);

  // Loading states

  const [loading, setLoading] = useState(true);

  const [actionLoading, setActionLoading] = useState(null);

  // Error and success messages

  const [error, setError] = useState("");

  const [message, setMessage] = useState("");

  // Fetch dashboard statistics

  const fetchDashboard = async () => {
    try {
      const response = await api.get("/admin/dashboard");

      console.log(response.data);

      setDashboard(response.data);
    } catch (error) {
      console.log(error.response?.data);

      setError(error.response?.data?.detail || "Unable to fetch dashboard");
    }
  };

  // Fetch pending organizers

  const fetchPendingOrganizers = async () => {
    try {
      const response = await api.get("/admin/organizer/pending");

      console.log(response.data);

      setOrganizers(response.data.organizer);
    } catch (error) {
      console.log(error.response?.data);

      setError(
        error.response?.data?.detail || "Unable to fetch pending organizers",
      );
    }
  };

  // Fetch all admin data

  const fetchAdminData = async () => {
    setLoading(true);

    await Promise.all([fetchDashboard(), fetchPendingOrganizers()]);

    setLoading(false);
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  // Approve or reject organizer

  const handleOrganizerAction = async (organizer_id, action) => {
    const confirmAction = window.confirm(
      `Are you sure you want to ${action} this organizer?`,
    );

    if (!confirmAction) {
      return;
    }

    setActionLoading(organizer_id);

    setError("");

    setMessage("");

    try {
      const response = await api.patch(
        `/admin/organizers/${organizer_id}/${action}`,
      );

      console.log(response.data);

      setMessage(response.data.message);

      // Refresh dashboard and pending organizers

      await fetchAdminData();
    } catch (error) {
      console.log(error.response?.data);

      setError(error.response?.data?.detail || `Unable to ${action} organizer`);
    } finally {
      setActionLoading(null);
    }
  };

  if (loading) {
    return <h2>Loading Admin Dashboard...</h2>;
  }

  return (
    <div>
      <h1>Admin Dashboard</h1>

      {/* Success Message */}

      {message && <p>{message}</p>}

      {/* Error Message */}

      {error && <p>{error}</p>}

      {/* Dashboard Statistics */}

      {dashboard && (
        <div>
          <h2>Platform Statistics</h2>

          <p>Total Users: {dashboard.total_users}</p>

          <p>Total Attendees: {dashboard.total_attendees}</p>

          <p>Total Organizers: {dashboard.total_organizers}</p>

          <h3>Organizer Statistics</h3>

          <p>Pending: {dashboard.organizers.pending}</p>

          <p>Approved: {dashboard.organizers.approved}</p>

          <p>Rejected: {dashboard.organizers.rejected}</p>

          <h3>Event Statistics</h3>

          <p>Total Events: {dashboard.events.total}</p>

          <p>Active Events: {dashboard.events.active}</p>

          <p>Inactive Events: {dashboard.events.inactive}</p>
        </div>
      )}

      <hr />

      {/* Pending Organizers */}

      <h2>Pending Organizer Approvals</h2>

      <p>Total Pending: {organizers.length}</p>

      {organizers.length === 0 ? (
        <p>No pending organizer requests.</p>
      ) : (
        <div>
          {organizers.map((organizer) => (
            <div key={organizer.organizer_id}>
              <h3>{organizer.name}</h3>

              <p>Email: {organizer.email}</p>

              <p>Status: {organizer.organizer_status}</p>

              {/* Approve Button */}

              <button
                onClick={() =>
                  handleOrganizerAction(
                    organizer.organizer_id,

                    "approve",
                  )
                }
                disabled={actionLoading !== null}
              >
                {actionLoading === organizer.organizer_id
                  ? "Processing..."
                  : "Approve"}
              </button>

              {/* Reject Button */}

              <button
                onClick={() =>
                  handleOrganizerAction(
                    organizer.organizer_id,

                    "reject",
                  )
                }
                disabled={actionLoading !== null}
              >
                Reject
              </button>

              <hr />
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
