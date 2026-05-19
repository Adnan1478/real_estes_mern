import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "../../components/css/Admin.css";
import Sidebar from "./Sidebar";

const ManageUsers = () => {
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    role: "",
    blocked: 0,
  });

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        setLoading(true);
        setError(null);
        const response = await fetch("http://localhost:5050/api/users");
        if (!response.ok) throw new Error("Failed to fetch users");
        const data = await response.json();
        const filteredUsers = data.filter((user) => user.role === "user");
        setUsers(filteredUsers);
      } catch (err) {
        console.error("Error fetching users:", err);
        setError("Failed to load users. Please try again.");
      } finally {
        setLoading(false);
      }
    };
    fetchUsers();
  }, []);

  const handleEdit = (user) => {
    setSelectedUser(user);
    setFormData({
      name: user.name || "",
      email: user.email || "",
      role: user.role || "",
      blocked: user.blocked || 0,
    });
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleBlockedChange = (e) => {
    setFormData((prev) => ({ ...prev, blocked: e.target.checked ? 1 : 0 }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedUser) {
      alert("Please select a user to update.");
      return;
    }

    try {
      const payload = {
        name: formData.name,
        email: formData.email,
        role: "user", // Ensure role remains "user"
        blocked: formData.blocked,
      };

      const response = await fetch(
        `http://localhost:5050/api/users/${selectedUser._id}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to update user: ${errorText || "Server error"}`);
      }
      const updatedUser = await response.json();

      setUsers((prev) =>
        prev.map((u) => (u._id === updatedUser._id ? { ...u, ...updatedUser } : u))
      );
      setSelectedUser(null);
      setFormData({ name: "", email: "", role: "", blocked: 0 });
      alert("User updated successfully");
    } catch (err) {
      console.error("Error updating user:", err);
      setError(err.message);
    }
  };

  const handleBlockToggle = async (user) => {
    const newBlocked = user.blocked === 1 ? 0 : 1;
    try {
      const response = await fetch(
        `http://localhost:5050/api/users/${user._id}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ blocked: newBlocked, role: "user" }),
        }
      );
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to toggle block status: ${errorText || "Server error"}`);
      }
      const updatedUser = await response.json();

      setUsers((prev) =>
        prev.map((u) => (u._id === updatedUser._id ? { ...u, blocked: newBlocked } : u))
      );
      alert(`User ${newBlocked === 1 ? "blocked" : "unblocked"} successfully`);
    } catch (err) {
      console.error("Error toggling block:", err);
      setError(err.message);
    }
  };

  const handleClearForm = () => {
    setSelectedUser(null);
    setFormData({ name: "", email: "", role: "", blocked: 0 });
  };

  const handleDelete = async (user) => {
    if (window.confirm(`Are you sure you want to delete ${user.name}?`)) {
      try {
        const response = await fetch(`http://localhost:5050/api/users/${user._id}`, {
          method: "DELETE",
        });
        if (!response.ok) {
          const errorText = await response.text();
          throw new Error(`Failed to delete user: ${errorText || "Server error"}`);
        }
        setUsers((prev) => prev.filter((u) => u._id !== user._id));
        alert("User deleted successfully");
      } catch (err) {
        console.error("Error deleting user:", err);
        setError(err.message);
      }
    }
  };

  if (loading) return <div className="loading">Loading users...</div>;

  return (
    <div className="admin-dashboard">
      <Sidebar />

      <main className="main-content manage-layout">
        <section className="left-section">
          <header className="dashboard-header">
            <h1 className="dashboard-title">Manage Users</h1>
            <p className="subtitle">View, edit, and manage all user accounts.</p>
          </header>
          {error && <div className="error">{error}</div>}
          <table className="products-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Blocked</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user, index) => (
                <tr key={user._id}>
                  <td>{index + 1}</td>
                  <td>{user.name}</td>
                  <td>{user.email}</td>
                  <td>{user.role}</td>
                  <td>{user.blocked === 1 ? "Yes" : "No"}</td>
                  <td>
                    <button className="action-btn" onClick={() => handleEdit(user)}>
                      Edit
                    </button>
                    <button
                      className="action-btn delete-btn"
                      onClick={() => handleBlockToggle(user)}
                    >
                      {user.blocked === 1 ? "Unblock" : "Block"}
                    </button>
                    <button
                      className="action-btn delete-btn"
                      onClick={() => handleDelete(user)}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <button className="add-btn" onClick={() => navigate("/add-user")}>
            Add New User
          </button>
        </section>

        <section className="right-section">
          <h2 className="section-title">
            {selectedUser ? `Edit User: ${selectedUser.name}` : "Edit User"}
          </h2>
          <form onSubmit={handleSubmit} className="edit-form">
            <div className="form-group">
              <label htmlFor="name">Name</label>
              <input
                type="text"
                id="name"
                name="name"
                value={formData.name}
                onChange={handleInputChange}
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="email">Email</label>
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="role">Role</label>
              <select
                id="role"
                name="role"
                value={formData.role}
                onChange={handleInputChange}
                disabled // Disabled to enforce role="user"
                required
              >
                <option value="user">User</option>
              </select>
            </div>
            <div className="form-group checkbox-group">
              <label htmlFor="blocked">Blocked</label>
              <input
                type="checkbox"
                id="blocked"
                name="blocked"
                checked={formData.blocked === 1}
                onChange={handleBlockedChange}
              />
            </div>
            <div className="form-actions">
              <button type="submit" className="action-btn">
                Update User
              </button>
              <button
                type="button"
                className="action-btn delete-btn"
                onClick={handleClearForm}
              >
                Clear
              </button>
            </div>
          </form>
        </section>
      </main>
    </div>
  );
};

export default ManageUsers;