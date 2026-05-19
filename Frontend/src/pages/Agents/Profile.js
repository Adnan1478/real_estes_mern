import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "../../components/css/Agent/Profile.css";

function Profile() {
  const navigate = useNavigate();
  const [profileData, setProfileData] = useState({
    name: "",
    email: "",
    phone: "",
    image: "",
  });
  const [imageFile, setImageFile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [formTouched, setFormTouched] = useState(false);

  const userEmail = localStorage.getItem("userEmail");

  useEffect(() => {
    const fetchProfile = async () => {
      if (!userEmail) {
        console.log("[Frontend] No user email, redirecting to login");
        alert("You must be logged in to view your profile.");
        navigate("/login");
        return;
      }

      try {
        console.log("[Frontend] Fetching profile for email:", userEmail);
        setLoading(true);
        setError(null);
        const response = await fetch(`http://localhost:5050/api/agents/email/${userEmail}`, {
          headers: {
            useremail: userEmail.toLowerCase(),
          },
        });
        if (!response.ok) {
          const errorText = await response.text();
          console.error("[Frontend] Fetch profile failed with status:", response.status, errorText);
          throw new Error(`Failed to fetch profile: ${errorText || "Server error"}`);
        }
        const data = await response.json();
        console.log("[Frontend] Fetched profile:", data._id);
        setProfileData({
          name: data.name || "",
          email: data.email || "",
          phone: data.phone || "",
          image: data.image && data.image.startsWith("/agent-images/") ? data.image : "",
        });
      } catch (err) {
        console.error("[Frontend] Error fetching profile:", err.message, err.stack);
        setError(
          `Failed to load profile: ${err.message}. Check backend server and CORS configuration.`
        );
      } finally {
        setLoading(false);
        console.log("[Frontend] Fetch profile complete, loading:", false);
      }
    };
    fetchProfile();
  }, [userEmail, navigate]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    console.log("[Frontend] Input changed:", name, value);
    setFormTouched(true);
    setProfileData((prev) => ({ ...prev, [name]: value }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      console.log("[Frontend] File selected:", file.name);
      setImageFile(file);
      setFormTouched(true);
      setProfileData((prev) => ({ ...prev, image: URL.createObjectURL(file) }));
    } else {
      console.log("[Frontend] No file selected");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    console.log("[Frontend] Submitting profile update:", profileData);
    if (!userEmail) {
      console.log("[Frontend] No user email, redirecting to login");
      alert("You must be logged in to update your profile.");
      navigate("/login");
      return;
    }

    try {
      const formDataToSend = new FormData();
      formDataToSend.append("name", profileData.name);
      formDataToSend.append("email", profileData.email);
      formDataToSend.append("phone", profileData.phone);
      if (imageFile) {
        formDataToSend.append("image", imageFile);
        console.log("[Frontend] Appending image file to FormData:", imageFile.name);
      } else {
        console.log("[Frontend] No new image, not appending image to FormData");
      }

      console.log("[Frontend] Sending PUT request to /api/agents/email/", profileData.email);
      const response = await fetch(`http://localhost:5050/api/agents/email/${userEmail}`, {
        method: "PUT",
        headers: {
          useremail: userEmail.toLowerCase(),
        },
        body: formDataToSend,
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error("[Frontend] Update failed with status:", response.status, errorText);
        throw new Error(`Failed to update profile: ${errorText || "Server error"}`);
      }
      const updatedProfile = await response.json();
      console.log("[Frontend] Received updated profile:", updatedProfile._id);
      setProfileData({
        name: updatedProfile.name || "",
        email: updatedProfile.email || "",
        phone: updatedProfile.phone || "",
        image: updatedProfile.image || "",
      });
      setImageFile(null);
      setFormTouched(false);
      console.log("[Frontend] Profile updated and form reset");
      alert("Profile updated successfully");
    } catch (err) {
      console.error("[Frontend] Error updating profile:", err.message, err.stack);
      setError(
        `Failed to update profile: ${err.message}. Check backend logs and CORS configuration.`
      );
    }
  };

  const handleReset = () => {
    console.log("[Frontend] Resetting form");
    setFormTouched(false);
    setImageFile(null);
    setLoading(true);
    setError(null);
    const fetchProfile = async () => {
      try {
        console.log("[Frontend] Re-fetching profile for email:", userEmail);
        const response = await fetch(`http://localhost:5050/api/agents/email/${userEmail}`, {
          headers: {
            useremail: userEmail.toLowerCase(),
          },
        });
        if (!response.ok) {
          const errorText = await response.text();
          console.error("[Frontend] Re-fetch profile failed with status:", response.status, errorText);
          throw new Error(`Failed to fetch profile: ${errorText || "Server error"}`);
        }
        const data = await response.json();
        console.log("[Frontend] Re-fetched profile:", data._id);
        setProfileData({
          name: data.name || "",
          email: data.email || "",
          phone: data.phone || "",
          image: data.image && data.image.startsWith("/agent-images/") ? data.image : "",
        });
      } catch (err) {
        console.error("[Frontend] Error re-fetching profile:", err.message, err.stack);
        setError(
          `Failed to reset profile: ${err.message}. Check backend server and CORS configuration.`
        );
      } finally {
        setLoading(false);
        console.log("[Frontend] Re-fetch profile complete, loading:", false);
      }
    };
    fetchProfile();
  };

  const getImageSrc = (src) => {
    const resolvedSrc = src.startsWith("blob:") ? src : `${process.env.PUBLIC_URL}${src}`;
    console.log("[Frontend] Resolving image src:", src, "to", resolvedSrc);
    return resolvedSrc;
  };

  if (loading) {
    return (
      <main className="main-content">
        <div className="loading-spinner">
          <div className="spinner"></div>
          <p>Loading profile...</p>
        </div>
      </main>
    );
  }

  return (
    <main className="">
      <h1 className="page-title">My Profile</h1>
      {error && (
        <div className="error-message">
          {error}
          <button className="error-close" onClick={() => setError(null)}>
            ×
          </button>
        </div>
      )}
      <div className="profile-wrapper">
        <form className="profile-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="name">Name *</label>
            <input
              type="text"
              id="name"
              name="name"
              value={profileData.name}
              onChange={handleChange}
              required
              className={formTouched && !profileData.name ? "input-error" : ""}
              placeholder="Enter your name"
            />
            {formTouched && !profileData.name && (
              <span className="error-text">Name is required</span>
            )}
          </div>
          <div className="form-group">
            <label htmlFor="email">Email *</label>
            <input
              type="email"
              id="email"
              name="email"
              value={profileData.email}
              onChange={handleChange}
              required
              className={formTouched && !profileData.email ? "input-error" : ""}
              placeholder="Enter your email"
            />
            {formTouched && !profileData.email && (
              <span className="error-text">Email is required</span>
            )}
          </div>
          <div className="form-group">
            <label htmlFor="phone">Phone *</label>
            <input
              type="text"
              id="phone"
              name="phone"
              value={profileData.phone}
              onChange={handleChange}
              required
              className={formTouched && !profileData.phone ? "input-error" : ""}
              placeholder="Enter your phone number"
            />
            {formTouched && !profileData.phone && (
              <span className="error-text">Phone is required</span>
            )}
          </div>
          <div className="form-group">
            <label htmlFor="image">Profile Image</label>
            <input
              type="file"
              id="image"
              name="image"
              accept="image/*"
              onChange={handleFileChange}
            />
            {profileData.image && (
              <div className="image-preview-container">
                <img
                  src={getImageSrc(profileData.image)}
                  alt="Profile Preview"
                  className="image-preview"
                />
              </div>
            )}
          </div>
          <div className="form-actions">
            <button type="submit" className="submit-btn" disabled={!formTouched}>
              Update 
            </button>
            <button
              type="button"
              className="cancel-btn"
              onClick={handleReset}
              disabled={!formTouched}
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}

export default Profile;