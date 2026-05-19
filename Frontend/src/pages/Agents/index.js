import React, { useEffect, useState } from "react";
import { Link, useLocation, Routes, Route } from "react-router-dom";
import { Home, List, Mail, User, Eye, LogOut, Menu, X, Plus } from "lucide-react";
import "../../components/css/Agent/AgentPage.css";
import Leads from "./leads";
import MyListings from "./MyListings";
import Profile from "./Profile";
import AgentRequests from "./AgentRequests";
import AddProperty from "./AddProperty";


const AgentDashboard = () => {
  const location = useLocation();
  const [stats, setStats] = useState({ listings: 0, leads: 0, references: 0 });
  const [listingsData, setListingsData] = useState([]);
  const [leadsData, setLeadsData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const userEmail = localStorage.getItem("userEmail") || "asma@gmail.com";
  const userRole = localStorage.getItem("userRole") || "agent";

  const fetchListings = async () => {
    try {
      const response = await fetch(
        `http://localhost:5050/api/addproperties`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            "useremail": userEmail.toLowerCase(),
          },
        }
      );
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`HTTP ${response.status}: ${errorText || "Listings not found"}`);
      }
      const data = await response.json();
      console.log("[Frontend] Successfully fetched all listings:", "Count:", data.length, "at", new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }));
      return data;
    } catch (err) {
      console.error("[Frontend] Error fetching all listings:", "Error:", err.message, "at", new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }));
      throw err;
    }
  };

  const fetchLeads = async () => {
    try {
      const response = await fetch(
        `http://localhost:5050/api/leads/agent/${encodeURIComponent(userEmail)}`,
        {
          headers: {
            "Content-Type": "application/json",
            "useremail": userEmail.toLowerCase(),
          },
        }
      );
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`HTTP ${response.status}: ${errorText || "Leads not found"}`);
      }
      const data = await response.json();
      console.log("[Frontend] Successfully fetched leads for email:", userEmail, "Count:", data.length, "at", new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }));
      return data;
    } catch (err) {
      console.error("[Frontend] Error fetching leads for email:", userEmail, "Error:", err.message, "at", new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }));
      throw err;
    }
  };

  const fetchUserIdByEmail = async () => {
    try {
      const response = await fetch(
        `http://localhost:5050/api/users/email/${encodeURIComponent(userEmail)}`,
        {
          headers: {
            "Content-Type": "application/json",
            "useremail": userEmail.toLowerCase(),
          },
        }
      );
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`HTTP ${response.status}: ${errorText || "User not found"}`);
      }
      const data = await response.json();
      console.log("[Frontend] Successfully fetched user ID for email:", userEmail, "ID:", data._id, "at", new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }));
      return data._id;
    } catch (err) {
      console.error("[Frontend] Error fetching user ID for email:", userEmail, "Error:", err.message, "at", new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }));
      return null;
    }
  };

  const fetchStats = async (retries = 3, delay = 1000) => {
    if (!userEmail || userRole !== "agent") {
      window.location.href = "/login";
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const [allListingsData, leadsData, userId] = await Promise.all([
        fetchListings(),
        fetchLeads(),
        fetchUserIdByEmail(),
      ]);

      // Filter listings for the current user for the table (handle both email and ObjectId)
      const userListings = allListingsData.filter(
        (listing) => listing.listedBy === userEmail || (userId && listing.listedBy === userId)
      );

      const referencesCount = userListings.filter(
        (listing) => listing.status === "rented" || listing.status === "sold"
      ).length;

      setStats({
        listings: allListingsData.length, // Total count of all properties
        leads: leadsData.length,
        references: referencesCount,
      });
      setListingsData(userListings); // Only user's listings for the table
      setLeadsData(leadsData);
    } catch (err) {
      console.error("[Frontend] Stats fetch failed:", err, "at", new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }));
      if (retries > 0) {
        console.log(`Retrying fetchStats... (${retries} attempts left)`);
        setTimeout(() => fetchStats(retries - 1, delay * 2), delay);
      } else {
        setError(`Failed to load statistics after retries: ${err.message}. Check server connection or retry.`);
        setStats({
          listings: 0,
          leads: 0,
          references: 0,
        });
        setListingsData([]);
        setLeadsData([]);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, [userEmail, userRole]);

  const handleRetry = () => {
    fetchStats();
  };

  const menu = [
    { name: "Dashboard", path: "/agent/dashboard", icon: <Home size={20} /> },
    { name: "My Connection", path: "/agent/my-listings", icon: <List size={20} /> },
    { name: "Add Property", path: "/agent/add-property", icon: <Plus size={20} /> },
    { name: "Leads", path: "/agent/leads", icon: <Mail size={20} /> },
    { name: "Profile", path: "/agent/profile", icon: <User size={20} /> },
    { name: "View Requests", path: "/agent/requests", icon: <Eye size={20} /> },
    {
      name: "Logout",
      path: "/login",
      icon: <LogOut size={20} />,
      onClick: (e) => {
        e.preventDefault();
        localStorage.clear();
        window.location.href = "/login";
      },
    },
  ];

  const toggleSidebar = () => {
    setIsSidebarOpen(!isSidebarOpen);
  };

  return (
    <div className="agent-page">
      <button className="menu-toggle" onClick={toggleSidebar}>
        {isSidebarOpen ? <X size={24} /> : <Menu size={24} />}
      </button>

      <aside className={`sidebar ${isSidebarOpen ? "open" : ""}`}>
        <div className="sidebar-header">Agent Dashboard</div>
        <nav className="sidebar-menu">
          {menu.map((item) => (
            <Link
              to={item.path}
              key={item.name}
              onClick={(e) => {
                item.onClick && item.onClick(e);
                setIsSidebarOpen(false);
              }}
            >
              <div className={`menu-item ${location.pathname === item.path ? "active" : ""}`}>
                {item.icon}
                <span>{item.name}</span>
              </div>
            </Link>
          ))}
        </nav>
        <div className="sidebar-footer">© {new Date().getFullYear()} RealEstatePro</div>
      </aside>

      <main className="main-content">
        <Routes>  
          <Route
            path="dashboard"
            element={
              <>
                <header className="dashboard-header">
                  <h2 className="page-title">Dashboard Overview</h2>
                  <p className="subtitle">
                    Welcome back, {userEmail}! Last updated at{" "}
                    {new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}.
                  </p>
                </header>
                {loading && <div className="loading">Loading statistics...</div>}
                {error && (
                  <div className="error">
                    {error}
                    <button className="retry-btn" onClick={handleRetry}>
                      Retry
                    </button>
                  </div>
                )}
                {!loading && !error && (
                  <div className="dashboard-content">
                    <div className="cards">
                      <div className="card">
                        <h3>Total Listings</h3>
                        <p>{stats.listings}</p>
                      </div>
                      <div className="card">
                        <h3>Total Leads</h3>
                        <p>{stats.leads}</p>
                      </div>
                      <div className="card">
                        <h3>Your References</h3>
                        <p>{stats.references}</p>
                      </div>
                    </div>
                    <div className="leads-table">
                      <h3>My References</h3>
                      {listingsData.length === 0 ? (
                        <p>No listings found.</p>
                      ) : (
                        <table>
                          <thead>
                            <tr>
                              <th>Title</th>
                              <th>Type</th>
                              <th>Price</th>
                              <th>Status</th>
                            </tr>
                          </thead>
                          <tbody>
                            {listingsData.map((listing) => (
                              <tr key={listing._id.toString()}>
                                <td>{listing.title}</td>
                                <td>{listing.type}</td>
                                <td>${listing.price?.toLocaleString() || "N/A"}</td>
                                <td>{listing.status}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}
                    </div>
                    <div className="leads-table">
                      <h3>Recent Leads</h3>
                      {leadsData.length === 0 ? (
                        <p>No leads found.</p>
                      ) : (
                        <table>
                          <thead>
                            <tr>
                              <th>ID</th>
                              <th>User Email</th>
                              <th>Status</th>
                              <th>Created At</th>
                              <th>Updated At</th>
                            </tr>
                          </thead>
                          <tbody>
                            {leadsData.map((lead) => (
                              <tr key={lead._id.toString()}>
                                <td>{lead._id.toString().slice(-6)}</td>
                                <td>{lead.userEmail}</td>
                                <td>{lead.status}</td>
                                <td>{new Date(lead.createdAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}</td>
                                <td>{new Date(lead.updatedAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}
                    </div>
                  </div>
                )}
              </>
            }
          />
          <Route path="my-listings" element={<MyListings />} />
          <Route path="add-property" element={<AddProperty />} />
          <Route path="leads" element={<Leads />} />
          <Route path="profile" element={<Profile />} />
          <Route path="requests" element={<AgentRequests />} />
        </Routes>
      </main>
    </div>
  );
};

export default AgentDashboard;