import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "../../components/css/Admin/AdminProfile.css";
import Sidebar from "./Sidebar";

const AdminProfile = () => {
  const navigate = useNavigate();
  const [profile, setProfile] = useState({
    name: localStorage.getItem("userName") || "",
    email: localStorage.getItem("userEmail") || "",
    role: localStorage.getItem("userRole") || "",
    phone: localStorage.getItem("phone") || "",
  });
  const [formData, setFormData] = useState(profile);
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem("token");
    const userRole = localStorage.getItem("userRole");
    const userEmail = localStorage.getItem("userEmail");
    const userName = localStorage.getItem("userName");

    console.log("Checking session:", { token: !!token, userRole, userEmail, userName });

    if (
      !token ||
      userRole !== "admin" ||
      !userEmail ||
      !userName ||
      userName === "user" ||
      userName === "Guest"
    ) {
      console.error("Invalid session:", { token: !!token, userRole, userEmail, userName });
      localStorage.clear();
      setError("Invalid session or insufficient permissions. Please log in as admin.");
      navigate("/login", { replace: true });
      return;
    }

    const fetchProfile = async () => {
      setLoading(true);
      try {
        console.log("Fetching profile with userEmail:", userEmail);
        const response = await fetch("http://localhost:5050/api/users/profile", {
          method: "GET",
          headers: {
            useremail: userEmail,
            "Content-Type": "application/json",
          },
        });
        if (!response.ok) {
          const errorData = await response.json();
          console.log("Profile fetch failed:", errorData.message);
          throw new Error(errorData.message || `HTTP error ${response.status}`);
        }
        const data = await response.json();
        if (data.user) {
          const updatedProfile = {
            name: data.user.name,
            email: data.user.email,
            role: data.user.role,
            phone: data.user.phone || "",
          };
          console.log("Fetched profile data:", updatedProfile);
          setProfile(updatedProfile);
          setFormData(updatedProfile);
          localStorage.setItem("userName", updatedProfile.name);
          localStorage.setItem("userEmail", updatedProfile.email);
          localStorage.setItem("phone", updatedProfile.phone);
          localStorage.setItem("userRole", updatedProfile.role);
        } else {
          throw new Error("No user data returned");
        }
      } catch (err) {
        console.error("Error fetching profile:", {
          message: err.message,
          name: err.name,
          stack: err.stack,
        });
        setError(`Failed to load profile: ${err.message}. Please try again or log in.`);
        localStorage.clear();
        navigate("/login", { replace: true });
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [navigate]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);

    // Validate inputs
    if (!formData.name || !formData.email || !formData.phone) {
      console.log("Validation failed: Missing required fields", formData);
      setError("All fields are required");
      setLoading(false);
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      console.log("Validation failed: Invalid email format", formData.email);
      setError("Please provide a valid email address");
      setLoading(false);
      return;
    }

    if (formData.phone.length > 14) {
      console.log("Validation failed: Phone number too long", formData.phone);
      setError("Phone number cannot exceed 14 characters");
      setLoading(false);
      return;
    }

    // Check if any fields have changed
    if (
      formData.name === profile.name &&
      formData.email === profile.email &&
      formData.phone === profile.phone
    ) {
      console.log("No changes detected in formData:", formData);
      setError("No changes made to profile");
      setLoading(false);
      return;
    }

    const token = localStorage.getItem("token");
    const userEmail = localStorage.getItem("userEmail");
    if (!token || !userEmail) {
      console.error("No token or userEmail found during submit:", { token, userEmail });
      setError("Invalid session. Please log in again.");
      setLoading(false);
      localStorage.clear();
      navigate("/login", { replace: true });
      return;
    }

    try {
      console.log("Updating profile with userEmail:", userEmail, formData);
      const response = await fetch("http://localhost:5050/api/users/profile", {
        method: "PUT",
        headers: {
          useremail: userEmail,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: formData.name,
          email: formData.email,
          phone: formData.phone,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        console.log("Profile update failed:", errorData.message);
        throw new Error(errorData.message || `HTTP error ${response.status}`);
      }

      const data = await response.json();
      const updatedProfile = {
        name: data.user.name,
        email: data.user.email,
        role: data.user.role,
        phone: data.user.phone || "",
      };
      console.log("Updated profile data:", updatedProfile);
      setProfile(updatedProfile);
      setFormData(updatedProfile);
      localStorage.setItem("userName", updatedProfile.name);
      localStorage.setItem("userEmail", updatedProfile.email);
      localStorage.setItem("phone", updatedProfile.phone);
      localStorage.setItem("userRole", updatedProfile.role);
      setEditing(false);
      setSuccess("Profile updated successfully!");
    } catch (err) {
      console.error("Error updating profile:", {
        message: err.message,
        name: err.name,
        stack: err.stack,
      });
      setError(`Failed to update profile: ${err.message}. Please try again.`);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="loading">Loading profile...</div>;

  return (
    <div className="admin-dashboard">
      <Sidebar />
      <main className="main-content">
        <header className="dashboard-header">
          <h1 className="dashboard-title">Admin Profile</h1>
          <p className="subtitle">Manage your personal details here.</p>
        </header>
        {/* {error && <div className="error">{error}</div>} */}
        {success && <div className="success">{success}</div>}
        <section className="profile-section">
          <div className="profile-card">
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label htmlFor="name">Full Name</label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  disabled={!editing}
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="email">Email Address</label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  disabled={!editing}
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="phone">Phone Number</label>
                <input
                  type="text"
                  id="phone"
                  name="phone"
                  value={formData.phone}
                  onChange={handleInputChange}
                  disabled={!editing}
                  maxLength="14"
                  title="Phone number cannot exceed 14 characters"
                />
              </div>
              <div className="form-group">
                <label htmlFor="role">Role</label>
                <input
                  type="text"
                  id="role"
                  name="role"
                  value={formData.role}
                  disabled
                />
              </div>
              <div className="form-actions">
                {editing ? (
                  <>
                    <button
                      type="submit"
                      className="save-btn"
                      disabled={loading}
                      style={{
                        padding: "6px 12px",
                        fontSize: "14px",
                        minWidth: "10px",
                      }}
                    >
                      {loading ? "Saving..." : "Save Changes"}
                    </button>
                    <button
                      type="button"
                      className="cancel-btn"
                      onClick={() => setEditing(false)}
                      style={{
                        padding: "6px 12px",
                        fontSize: "14px",
                        minWidth: "10px",
                        marginLeft: "10px",
                      }}
                    >
                      Cancel
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    className="edit-btn"
                    onClick={() => setEditing(true)}
                    style={{
                      padding: "6px 12px",
                      fontSize: "14px",
                      minWidth: "10px",
                    }}
                  >
                    Edit Profile
                  </button>
                )}
              </div>
            </form>
          </div>
        </section>
      </main>
    </div>
  );
};

export default AdminProfile;