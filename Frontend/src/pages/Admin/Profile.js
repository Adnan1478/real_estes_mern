// src/pages/Agents/Profile.js
import React, { useState } from "react";
import { Home, PlusCircle, List, Mail, User, LogOut } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import "./Profile.css";

function Profile() {
  const location = useLocation(); // To check current active route

  const menu = [
    { name: "Dashboard", path: "/agent-dashboard", icon: <Home size={20} /> },
    { name: "Add Property", path: "/add-property", icon: <PlusCircle size={20} /> },
    { name: "My Listings", path: "/my-listings", icon: <List size={20} /> },
    { name: "Leads", path: "/leads", icon: <Mail size={20} /> },
    { name: "Profile", path: "/profile", icon: <User size={20} /> },
    { name: "Logout", path: "/logout", icon: <LogOut size={20} /> },
  ];

  const [profileData, setProfileData] = useState({
    name: "John Doe",
    email: "agent@example.com",
    phone: "123-456-7890",
    agency: "RealEstatePro",
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setProfileData({ ...profileData, [name]: value });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    console.log("Profile Updated:", profileData);
    alert("Profile Updated Successfully (Static)");
  };

  return (
    <div className="agent-page">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-header">Agent Panel</div>

        <nav className="sidebar-menu">
          {menu.map((item) => (
            <Link
              key={item.name}
              to={item.path || "#"}
              className={`menu-item ${location.pathname === item.path ? "active" : ""}`}
            >
              {item.icon}
              <span>{item.name}</span>
            </Link>
          ))}
        </nav>

        <div className="sidebar-footer">© 2025 RealEstatePro</div>
      </aside>

      {/* Main Content */}
      <main className="main-content">
        <h2 className="page-title">Profile</h2>

        <div className="profile-wrapper">
          <form className="profile-form" onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Name</label>
              <input
                type="text"
                name="name"
                value={profileData.name}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label>Email</label>
              <input
                type="email"
                name="email"
                value={profileData.email}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label>Phone</label>
              <input
                type="text"
                name="phone"
                value={profileData.phone}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label>Agency</label>
              <input
                type="text"
                name="agency"
                value={profileData.agency}
                onChange={handleChange}
              />
            </div>

            <button type="submit" className="submit-btn">
              Update Profile
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}

export default Profile;
