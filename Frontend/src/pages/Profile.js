import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Header from "../components/Header";
import Footer from "../components/Footer";
import "../components/css/Profile.css";

const Profile = () => {
  const navigate = useNavigate();
  const [profile, setProfile] = useState({
    name: localStorage.getItem("userName") || "",
    email: localStorage.getItem("userEmail") || "",
    role: localStorage.getItem("userRole") || "user",
    phone: localStorage.getItem("phone") || "",
  });
  const [formData, setFormData] = useState(profile);
  const [profileImage, setProfileImage] = useState(null);
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem("token");
    const userEmail = localStorage.getItem("userEmail");
    const userName = localStorage.getItem("userName");

    if (!token || !userEmail || !userName) {
      localStorage.clear();
      setError("Invalid session. Please log in again.");
      navigate("/login", { replace: true });
      return;
    }

    const fetchProfile = async () => {
      setLoading(true);
      try {
        const response = await fetch("http://localhost:5050/api/users/profile", {
          method: "GET",
          headers: { useremail: userEmail, "Content-Type": "application/json" },
        });
        if (!response.ok) {
          const errorData = await response.json();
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
          setProfile(updatedProfile);
          setFormData(updatedProfile);
          setProfileImage(data.user.image || `${process.env.PUBLIC_URL}/Images/default-profile.png`);
          localStorage.setItem("userName", updatedProfile.name);
          localStorage.setItem("userEmail", updatedProfile.email);
          localStorage.setItem("phone", updatedProfile.phone);
          localStorage.setItem("userRole", updatedProfile.role);
        } else {
          throw new Error("No user data returned");
        }
      } catch (err) {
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

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setProfileImage(reader.result);
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);

    if (!formData.name || !formData.email || !formData.phone) {
      setError("All fields are required");
      setLoading(false);
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      setError("Please provide a valid email address");
      setLoading(false);
      return;
    }

    if (formData.phone.length > 14) {
      setError("Phone number cannot exceed 14 characters");
      setLoading(false);
      return;
    }

    if (
      formData.name === profile.name &&
      formData.email === profile.email &&
      formData.phone === profile.phone &&
      !profileImage?.startsWith("data:image/")
    ) {
      setError("No changes made to profile");
      setLoading(false);
      return;
    }

    const token = localStorage.getItem("token");
    const userEmail = localStorage.getItem("userEmail");
    if (!token || !userEmail) {
      setError("Invalid session. Please log in again.");
      setLoading(false);
      localStorage.clear();
      navigate("/login", { replace: true });
      return;
    }

    try {
      const updateData = {
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
      };

      if (profileImage?.startsWith("data:image/")) {
        updateData.image = profileImage;
      }

      const response = await fetch("http://localhost:5050/api/users/profile", {
        method: "PUT",
        headers: { useremail: userEmail, "Content-Type": "application/json" },
        body: JSON.stringify(updateData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || `HTTP error ${response.status}`);
      }

      const data = await response.json();
      const updatedProfile = {
        name: data.user.name,
        email: data.user.email,
        role: data.user.role,
        phone: data.user.phone || "",
      };
      setProfile(updatedProfile);
      setFormData(updatedProfile);
      localStorage.setItem("userName", updatedProfile.name);
      localStorage.setItem("userEmail", updatedProfile.email);
      localStorage.setItem("phone", updatedProfile.phone);
      localStorage.setItem("userRole", updatedProfile.role);
      setEditing(false);
      setSuccess("Profile updated successfully!");
    } catch (err) {
      setError(`Failed to update profile: ${err.message}. Please try again.`);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.clear();
    navigate("/login", { replace: true });
  };

  if (loading) return <div className="loading">Loading profile...</div>;

  return (
    <div className="profile-page">
      <Header />
      <main className="profile-container">
        {error && <div className="error">{error}</div>}
        {success && <div className="success">{success}</div>}
        <section className="profile-header">
          <div className="profile-image">
            <img
              src={profileImage || `${process.env.PUBLIC_URL}/Images/default-profile.png`}
              alt={`${formData.name}'s Profile`}
              onError={(e) => { e.target.src = `${process.env.PUBLIC_URL}/Images/default-profile.png`; }}
            />
            {editing && <input type="file" accept="image/*" onChange={handleImageChange} />}
          </div>
          <div className="profile-info">
            <h1>{formData.name}</h1>
            <p>Email: {formData.email}</p>
            <p>Phone: {formData.phone}</p>
            <p>Role: {formData.role}</p>
          </div>
        </section>
        <section className="profile-content">
          <h2>Account Settings</h2>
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
              />
            </div>
            <div className="form-group">
              <label htmlFor="role">Role</label>
              <input type="text" id="role" name="role" value={formData.role} disabled />
            </div>
            <div className="form-actions">
              {editing ? (
                <>
                  <button type="submit" className="settings-btn" disabled={loading}>
                    {loading ? "Saving..." : "Save Changes"}
                  </button>
                  <button type="button" className="settings-btn" onClick={() => setEditing(false)}>
                    Cancel
                  </button>
                </>
              ) : (
                <button type="button" className="settings-btn" onClick={() => setEditing(true)}>
                  Edit Profile
                </button>
              )}
            </div>
          </form>
          <button className="logout-btn" onClick={handleLogout}>
            Logout
          </button>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default Profile;