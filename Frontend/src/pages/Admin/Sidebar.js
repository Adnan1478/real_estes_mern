import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { FaHome, FaUserTie, FaUsers, FaDollarSign, FaCog, FaSignOutAlt, FaEye, FaComment, FaMoneyBill, FaCheck } from "react-icons/fa";

const Sidebar = () => {
  const navigate = useNavigate();

  // Validate session on mount
  useEffect(() => {
    const token = localStorage.getItem("token");
    const userRole = localStorage.getItem("userRole");
    const userEmail = localStorage.getItem("userEmail");
    const userName = localStorage.getItem("userName");

    console.log("Sidebar session check:", { token: !!token, userRole, userEmail, userName });

    if (
      !token ||
      userRole !== "admin" ||
      !userEmail ||
      !userName ||
      userName === "user" ||
      userName === "Guest"
    ) {
      console.error("Invalid session in Sidebar:", {
        token: !!token,
        userRole,
        userEmail,
        userName,
      });
      localStorage.clear();
      navigate("/login", { replace: true });
    }
  }, [navigate]);

  const handleLogout = () => {
    console.log("Sidebar: Logging out, clearing localStorage");
    localStorage.clear();
    navigate("/login", { replace: true }); // Use replace to prevent back navigation
  };

  const handleAdminPanelClick = () => {
    navigate("/admin");
  };

  // Get user name from localStorage (safe since validated in useEffect)
  const userName = localStorage.getItem("userName");

  return (
    <aside className="sidebar">
      <div className="sidebar-header" onClick={handleAdminPanelClick}>
        <h2 className="sidebar-title">Admin Panel</h2>
        <div className="user-info">
          <span className="user-name" style={{ color: "white", fontSize: "18px" }}>
            Welcome, {userName}
          </span>
        </div>
      </div>
      <nav className="sidebar-nav">
        <button className="nav-item" onClick={() => navigate("/Manage-products")}>
          <FaHome /> Manage Properties
        </button>
        <button className="nav-item" onClick={() => navigate("/approve-properties")}>
          <FaCheck /> Approve Properties
        </button>
        <button className="nav-item" onClick={() => navigate("/Manage-agents")}>
          <FaUserTie /> Manage Agents
        </button>
        <button className="nav-item" onClick={() => navigate("/Manage-users")}>
          <FaUsers /> Manage Users
        </button>
        <button className="nav-item" onClick={() => navigate("/Manage-finances")}>
          <FaDollarSign /> Financials
        </button>
        <button className="nav-item" onClick={() => navigate("/manage-payments")}>
          <FaMoneyBill /> Manage Payments
        </button>
        <button className="nav-item" onClick={() => navigate("/property-view")}>
          <FaEye /> Property View Request
        </button>
        <button className="nav-item" onClick={() => navigate("/feedback")}>
          <FaComment /> Feedback Page
        </button>
         <button className="nav-item" onClick={() => navigate("/Admin-profile")}>
          <FaCog /> Admin Profile
        </button> 
        <button className="nav-item logout-btn" onClick={handleLogout}>
          <FaSignOutAlt /> Logout
        </button>
      </nav>
    </aside>
  );
};

export default Sidebar;