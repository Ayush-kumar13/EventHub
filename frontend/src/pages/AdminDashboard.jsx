import React, { useState, useEffect } from "react";
import api from "../services/api";
import { Link } from "react-router-dom";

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
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center">
        <h2 className="text-xl font-semibold text-slate-300 animate-pulse">
          Loading Admin Dashboard...
        </h2>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-slate-950 text-white py-10 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header & Navigation */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-800 pb-6">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-white">
              Admin Dashboard
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Monitor platform metrics and review pending organizer requests.
            </p>
          </div>

          <Link
            to="/admin/users"
            className="inline-flex items-center justify-center rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 transition-colors shrink-0"
          >
            Manage Users
          </Link>
        </div>

        {/* Success Message */}
        {message && (
          <div className="rounded-lg bg-emerald-500/15 border border-emerald-500/40 px-4 py-3 text-sm text-emerald-300">
            {message}
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="rounded-lg bg-rose-500/15 border border-rose-500/40 px-4 py-3 text-sm text-rose-300">
            {error}
          </div>
        )}

        {/* Dashboard Statistics */}
        {dashboard && (
          <section className="space-y-6">
            <h2 className="text-xl font-semibold text-white">
              Platform Statistics
            </h2>

            {/* Top Overview Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="rounded-xl bg-slate-900 border border-slate-800 p-5">
                <p className="text-sm text-slate-400">Total Users</p>
                <p className="mt-1 text-3xl font-bold text-white">
                  {dashboard.total_users}
                </p>
              </div>

              <div className="rounded-xl bg-slate-900 border border-slate-800 p-5">
                <p className="text-sm text-slate-400">Total Attendees</p>
                <p className="mt-1 text-3xl font-bold text-indigo-400">
                  {dashboard.total_attendees}
                </p>
              </div>

              <div className="rounded-xl bg-slate-900 border border-slate-800 p-5">
                <p className="text-sm text-slate-400">Total Organizers</p>
                <p className="mt-1 text-3xl font-bold text-emerald-400">
                  {dashboard.total_organizers}
                </p>
              </div>
            </div>

            {/* Detailed Breakdown Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="rounded-xl bg-slate-900 border border-slate-800 p-6 space-y-3">
                <h3 className="text-lg font-semibold text-white">
                  Organizer Statistics
                </h3>
                <div className="divide-y divide-slate-800 text-sm">
                  <div className="py-2.5 flex items-center justify-between">
                    <span className="text-slate-400">Pending</span>
                    <span className="font-semibold text-amber-400">
                      {dashboard.organizers.pending}
                    </span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between">
                    <span className="text-slate-400">Approved</span>
                    <span className="font-semibold text-emerald-400">
                      {dashboard.organizers.approved}
                    </span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between">
                    <span className="text-slate-400">Rejected</span>
                    <span className="font-semibold text-rose-400">
                      {dashboard.organizers.rejected}
                    </span>
                  </div>
                </div>
              </div>

              <div className="rounded-xl bg-slate-900 border border-slate-800 p-6 space-y-3">
                <h3 className="text-lg font-semibold text-white">
                  Event Statistics
                </h3>
                <div className="divide-y divide-slate-800 text-sm">
                  <div className="py-2.5 flex items-center justify-between">
                    <span className="text-slate-400">Total Events</span>
                    <span className="font-semibold text-white">
                      {dashboard.events.total}
                    </span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between">
                    <span className="text-slate-400">Active Events</span>
                    <span className="font-semibold text-emerald-400">
                      {dashboard.events.active}
                    </span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between">
                    <span className="text-slate-400">Inactive Events</span>
                    <span className="font-semibold text-slate-300">
                      {dashboard.events.inactive}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Pending Organizers */}
        <section className="space-y-4 pt-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-semibold text-white">
              Pending Organizer Approvals
            </h2>
            <span className="rounded-full bg-amber-500/15 border border-amber-500/40 px-3 py-1 text-xs font-medium text-amber-300">
              Total Pending: {organizers.length}
            </span>
          </div>

          {organizers.length === 0 ? (
            <div className="rounded-xl bg-slate-900 border border-slate-800 p-6 text-center text-sm text-slate-400">
              No pending organizer requests.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {organizers.map((organizer) => (
                <div
                  key={organizer.organizer_id}
                  className="rounded-xl bg-slate-900 border border-slate-800 p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-lg font-semibold text-white">
                        {organizer.name}
                      </h3>
                      <span className="rounded-md bg-slate-800 px-2.5 py-0.5 text-xs font-medium text-amber-300 capitalize">
                        {organizer.organizer_status}
                      </span>
                    </div>
                    <p className="text-sm text-slate-400">
                      Email: <span className="text-slate-200">{organizer.email}</span>
                    </p>
                  </div>

                  <div className="flex items-center gap-3 pt-2 border-t border-slate-800">
                    {/* Approve Button */}
                    <button
                      type="button"
                      onClick={() =>
                        handleOrganizerAction(organizer.organizer_id, "approve")
                      }
                      disabled={actionLoading !== null}
                      className="flex-1 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
                    >
                      {actionLoading === organizer.organizer_id
                        ? "Processing..."
                        : "Approve"}
                    </button>

                    {/* Reject Button */}
                    <button
                      type="button"
                      onClick={() =>
                        handleOrganizerAction(organizer.organizer_id, "reject")
                      }
                      disabled={actionLoading !== null}
                      className="flex-1 rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
};

export default AdminDashboard;