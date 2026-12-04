
import React, { useState, useEffect } from "react";
import api from "../services/api";

const AdminUsers = () => {
  // Store all users
  const [users, setUsers] = useState([]);

  // Store total users
  const [totalUsers, setTotalUsers] = useState(0);

  // Search state
  const [search, setSearch] = useState("");

  // Role filter state
  const [selectedRole, setSelectedRole] = useState("all");

  // Loading states
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null);

  // Error and success messages
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // Fetch all users
  const fetchUsers = async () => {
    try {
      const response = await api.get("/admin/users");
      console.log(response.data);
      setUsers(response.data.users);
      setTotalUsers(response.data.total_users);
    } catch (error) {
      console.log(error.response?.data);
      setError(error.response?.data?.detail || "Unable to fetch users");
    } finally {
      setLoading(false);
    }
  };

  // Fetch users when page loads
  useEffect(() => {
    fetchUsers();
  }, []);

  // Activate or deactivate user
  const handleUserStatus = async (user_id, currentStatus) => {
    const newStatus = !currentStatus;

    const confirmAction = window.confirm(
      `Are you sure you want to ${
        newStatus ? "activate" : "deactivate"
      } this user?`,
    );

    if (!confirmAction) {
      return;
    }

    setActionLoading(user_id);
    setError("");
    setMessage("");

    try {
      const response = await api.patch(
        `/admin/users/${user_id}/status`,
        null,
        {
          params: {
            is_active: newStatus,
          },
        },
      );

      console.log(response.data);

      // Update user status in frontend
      setUsers((previousUsers) => {
        return previousUsers.map((user) => {
          if (user.user_id === user_id) {
            return {
              ...user,
              is_active: response.data.is_active,
            };
          }
          return user;
        });
      });

      setMessage(response.data.message);
    } catch (error) {
      console.log(error.response?.data);
      setError(error.response?.data?.detail || "Unable to update user status");
    } finally {
      setActionLoading(null);
    }
  };

  // Search and role filtering
  const filteredUsers = users.filter((user) => {
    const matchesSearch =
      user.name.toLowerCase().includes(search.toLowerCase()) ||
      user.email.toLowerCase().includes(search.toLowerCase());

    const matchesRole = selectedRole === "all" || user.role === selectedRole;

    return matchesSearch && matchesRole;
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-300 flex items-center justify-center px-4">
        <h2 className="text-lg font-medium animate-pulse">Loading users...</h2>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-slate-950 text-white py-10 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header & Summary */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-800 pb-6">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-white">
              Admin User Management
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Search accounts, filter by role, and manage active status.
            </p>
          </div>

          <div className="rounded-xl bg-slate-900 border border-slate-800 px-4 py-2.5 shrink-0">
            <span className="text-xs uppercase tracking-wider text-slate-400 block">
              Total Users
            </span>
            <span className="text-2xl font-bold text-indigo-400">
              {totalUsers}
            </span>
          </div>
        </div>

        {/* Search & Role Filter Controls */}
        <div className="rounded-xl bg-slate-900 border border-slate-800 p-4 flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            placeholder="Search by name or email"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="flex-1 rounded-lg bg-slate-800 border border-slate-700 px-4 py-2.5 text-sm text-white placeholder-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/30 transition"
          />

          <select
            value={selectedRole}
            onChange={(event) => setSelectedRole(event.target.value)}
            className="sm:w-48 rounded-lg bg-slate-800 border border-slate-700 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/30 transition cursor-pointer"
          >
            <option value="all">All Users</option>
            <option value="attendee">Attendees</option>
            <option value="organizer">Organizers</option>
            <option value="admin">Admins</option>
          </select>
        </div>

        {/* Messages */}
        {message && (
          <div className="rounded-lg bg-emerald-500/15 border border-emerald-500/40 px-4 py-3 text-sm text-emerald-300">
            {message}
          </div>
        )}

        {error && (
          <div className="rounded-lg bg-rose-500/15 border border-rose-500/40 px-4 py-3 text-sm text-rose-300">
            {error}
          </div>
        )}

        {/* Users List */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-white">Users List</h2>
            <span className="text-xs text-slate-400">
              Showing {filteredUsers.length} of {users.length}
            </span>
          </div>

          {filteredUsers.length === 0 ? (
            <div className="rounded-xl bg-slate-900 border border-slate-800 p-6 text-center text-sm text-slate-400">
              No users found.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredUsers.map((user) => (
                <div
                  key={user.user_id}
                  className="rounded-xl bg-slate-900 border border-slate-800 p-5 flex flex-col justify-between gap-4 hover:border-slate-700 transition-colors"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-lg font-semibold text-white">
                          {user.name}
                        </h3>
                        <p className="text-sm text-slate-400">{user.email}</p>
                      </div>

                      <span className="rounded-md bg-indigo-500/15 border border-indigo-500/30 px-2.5 py-0.5 text-xs font-medium text-indigo-300 capitalize">
                        {user.role}
                      </span>
                    </div>

                    <div className="pt-2 border-t border-slate-800 space-y-1 text-sm text-slate-300">
                      <p>
                        <span className="text-slate-400">User ID:</span>{" "}
                        {user.user_id}
                      </p>

                      {user.role === "organizer" && (
                        <p>
                          <span className="text-slate-400">
                            Organizer Status:
                          </span>{" "}
                          <span className="capitalize text-amber-300">
                            {user.organizer_status}
                          </span>
                        </p>
                      )}

                      {typeof user.is_active === "boolean" && (
                        <p className="flex items-center gap-2">
                          <span className="text-slate-400">
                            Account Status:
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              user.is_active
                                ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/40"
                                : "bg-rose-500/15 text-rose-300 border border-rose-500/40"
                            }`}
                          >
                            {user.is_active ? "Active" : "Inactive"}
                          </span>
                        </p>
                      )}
                    </div>
                  </div>

                  {typeof user.is_active === "boolean" && (
                    <div className="pt-2">
                      <button
                        type="button"
                        onClick={() =>
                          handleUserStatus(user.user_id, user.is_active)
                        }
                        disabled={actionLoading === user.user_id}
                        className={`w-full rounded-lg px-4 py-2 text-sm font-semibold text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer ${
                          user.is_active
                            ? "bg-rose-600 hover:bg-rose-500"
                            : "bg-emerald-600 hover:bg-emerald-500"
                        }`}
                      >
                        {actionLoading === user.user_id
                          ? "Updating..."
                          : user.is_active
                            ? "Deactivate User"
                            : "Activate User"}
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
};

export default AdminUsers;