import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "../../components/css/Admin.css";
import { Pie } from "react-chartjs-2";
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from "chart.js";
import Sidebar from "./Sidebar";

const Admin = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    totalProperties: 0,
    activeAgents: 0,
    totalUsers: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Register ChartJS components for Pie chart
  ChartJS.register(ArcElement, Tooltip, Legend);

  // Fetch stats with retry mechanism
  useEffect(() => {
    const fetchStats = async (retries = 3, delay = 1000) => {
      try {
        setLoading(true);
        setError(null);

        const [propertiesRes, agentsRes, usersRes] = await Promise.all([
          fetch("http://localhost:5050/api/properties"),
          fetch("http://localhost:5050/api/agents"),
          fetch("http://localhost:5050/api/users"),
        ]);

        if (!propertiesRes.ok || !agentsRes.ok || !usersRes.ok) {
          throw new Error("Failed to fetch data from one or more endpoints");
        }

        const properties = await propertiesRes.json();
        const agents = await agentsRes.json();
        const users = await usersRes.json();

        setStats({
          totalProperties: properties.length,
          activeAgents: agents.length,
          totalUsers: users.length,
        });
      } catch (err) {
        console.error("Error fetching stats:", err);
        if (retries > 0) {
          console.log(`Retrying... (${retries} attempts left)`);
          setTimeout(() => fetchStats(retries - 1, delay * 2), delay);
        } else {
          setError("Failed to load dashboard data. Please try again later.");
        }
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  // Pie chart data configuration
  const chartData = {
    labels: ["Properties", "Agents", "Users"],
    datasets: [
      {
        label: "Dashboard Overview",
        data: [stats.totalProperties, stats.activeAgents, stats.totalUsers],
        backgroundColor: ["#007bff", "#28a745", "#ffc107"],
        borderColor: "#ffffff",
        borderWidth: 2,
      },
    ],
  };

  // Pie chart options
  const chartOptions = {
    responsive: true,
    maintainAspectRatio: true,
    aspectRatio: 1.5,
    plugins: {
      legend: {
        position: "bottom",
        labels: {
          color: "#333333",
          font: { size: 12, weight: "600" },
          padding: 15,
        },
      },
      title: {
        display: true,
        text: "Platform Overview Distribution",
        color: "#333333",
        font: { size: 16, weight: "700" },
        padding: 15,
      },
      tooltip: {
        backgroundColor: "rgba(255, 255, 255, 0.9)",
        titleColor: "#333333",
        bodyColor: "#666666",
        borderColor: "#007bff",
        borderWidth: 1,
        titleFont: { size: 12 },
        bodyFont: { size: 10 },
      },
    },
    animation: {
      animateScale: true,
      animateRotate: true,
    },
  };

  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="error">{error}</div>;

  return (
    <div className="admin-dashboard">
      <Sidebar />
      <main className="main-content">
        <header className="dashboard-header">
          <h1 className="dashboard-title">Admin Dashboard</h1>
          <p className="subtitle">Efficiently manage your real estate operations.</p>
        </header>
        <section className="stats-section">
          <div className="stats-layout">
            <div className="stats-overview" style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              <div className="stat-item" style={{ flex: "1 1 auto", backgroundColor: "#ffffff", padding: "1rem", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                <h3 className="stat-title">Total Properties</h3>
                <p className="stat-value">{stats.totalProperties}</p>
              </div>
              <div className="stat-item" style={{ flex: "1 1 auto", backgroundColor: "#ffffff", padding: "1rem", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                <h3 className="stat-title">Active Agents</h3>
                <p className="stat-value">{stats.activeAgents}</p>
              </div>
              <div className="stat-item" style={{ flex: "1 1 auto", backgroundColor: "#ffffff", padding: "1rem", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                <h3 className="stat-title">Total Users</h3>
                <p className="stat-value">{stats.totalUsers}</p>
              </div>
            </div>
            <div className="chart-container">
              <h3 className="chart-title">Platform Overview</h3>
              <Pie data={chartData} options={chartOptions} />
            </div>
          </div>
        </section>
        <section className="actions-section">
          <h2 className="section-title">Quick Actions</h2>
          <div className="action-buttons">
            <button className="action-button" onClick={() => navigate("/Manage-products")}>
              Add Property
            </button>
            <button className="action-button" onClick={() => navigate("/Manage-agents")}>
              Recruit Agent
            </button>
            <button className="action-button" onClick={() => navigate("/Manage-users")}>
              Manage Users
            </button>
          </div>
        </section>
      </main>
    </div>
  );
};

export default Admin;