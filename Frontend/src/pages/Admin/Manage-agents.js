import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "../../components/css/Admin/agent.css";
import Sidebar from "./Sidebar";

const ManageAgents = () => {
  const navigate = useNavigate();
  const [agents, setAgents] = useState([]);
  const [selectedAgent, setSelectedAgent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    image: "",
    blocked: 0,
  });
  const [imageFile, setImageFile] = useState(null);

  const userEmail = localStorage.getItem("userEmail");

  useEffect(() => {
    const fetchAgents = async () => {
      try {
        console.log("[Frontend] Fetching agents from /api/agents...");
        setLoading(true);
        setError(null);
        const response = await fetch("http://localhost:5050/api/agents", {
          headers: {
            useremail: userEmail ? userEmail.toLowerCase() : "",
          },
        });
        if (!response.ok) {
          const errorText = await response.text();
          console.error("[Frontend] Fetch failed with status:", response.status, errorText);
          throw new Error(`Failed to fetch agents: ${errorText || "Server error"}`);
        }
        const data = await response.json();
        console.log("[Frontend] Fetched agents:", data.length);
        setAgents(data);
      } catch (err) {
        console.error("[Frontend] Error fetching agents:", err.message, err.stack);
        setError(
          `Failed to load agents: ${err.message}. Check backend server and CORS configuration.`
        );
      } finally {
        setLoading(false);
        console.log("[Frontend] Fetch agents complete, loading:", false);
      }
    };
    fetchAgents();
  }, []);

  const handleEdit = (agent) => {
    console.log("[Frontend] Editing agent:", agent._id);
    setSelectedAgent(agent);
    setFormData({
      name: agent.name || "",
      email: agent.email || "",
      phone: agent.phone || "",
      image: agent.image && agent.image.startsWith("/agent-images/") ? agent.image : "",
      blocked: agent.blocked || 0,
    });
    setImageFile(null);
    console.log("[Frontend] Set form data:", { ...formData, image: agent.image });
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    console.log("[Frontend] Input changed:", name, value);
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      console.log("[Frontend] File selected:", file.name);
      setImageFile(file);
      setFormData((prev) => ({ ...prev, image: URL.createObjectURL(file) }));
    } else {
      console.log("[Frontend] No file selected");
    }
  };

  const handleBlockedChange = (e) => {
    const blocked = e.target.checked ? 1 : 0;
    console.log("[Frontend] Blocked status changed:", blocked);
    setFormData((prev) => ({ ...prev, blocked }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    console.log("[Frontend] Submitting form for:", selectedAgent ? "Update" : "Add", formData);
    if (!userEmail) {
      console.log("[Frontend] No user email, redirecting to login");
      alert("You must be logged in to add or update agents.");
      navigate("/login");
      return;
    }
    if (!selectedAgent && !imageFile) {
      console.log("[Frontend] Validation failed: No image for new agent");
      alert("Please upload a profile image for a new agent.");
      return;
    }

    try {
      const formDataToSend = new FormData();
      formDataToSend.append("name", formData.name);
      formDataToSend.append("email", formData.email);
      formDataToSend.append("phone", formData.phone);
      formDataToSend.append("blocked", formData.blocked);
      if (imageFile) {
        formDataToSend.append("image", imageFile);
        console.log("[Frontend] Appending image file to FormData:", imageFile.name);
      } else if (selectedAgent) {
        console.log("[Frontend] No new image, not appending image to FormData");
      } else {
        console.log("[Frontend] Validation failed: No image for new agent");
        throw new Error("No image provided for new agent");
      }

      const url = selectedAgent
        ? `http://localhost:5050/api/agents/${selectedAgent._id}`
        : "http://localhost:5050/api/agents";
      console.log("[Frontend] Sending request to:", url, selectedAgent ? "PUT" : "POST");
      const response = await fetch(url, {
        method: selectedAgent ? "PUT" : "POST",
        headers: {
          useremail: userEmail.toLowerCase(),
        },
        body: formDataToSend,
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error("[Frontend] Request failed with status:", response.status, errorText);
        throw new Error(
          `Failed to ${selectedAgent ? "update" : "add"} agent: ${errorText || "Server error"}`
        );
      }
      const updatedOrNewAgent = await response.json();
      console.log("[Frontend] Received response:", updatedOrNewAgent);

      if (selectedAgent) {
        setAgents((prev) =>
          prev.map((a) =>
            a._id === updatedOrNewAgent._id ? updatedOrNewAgent : a
          )
        );
        console.log("[Frontend] Updated agent in state:", updatedOrNewAgent._id);
      } else {
        setAgents((prev) => [...prev, updatedOrNewAgent]);
        console.log("[Frontend] Added new agent to state:", updatedOrNewAgent._id);
      }
      setSelectedAgent(null);
      setFormData({ name: "", email: "", phone: "", image: "", blocked: 0 });
      setImageFile(null);
      console.log("[Frontend] Form reset after successful submission");
      alert(`${selectedAgent ? "Agent updated" : "New agent added"} successfully`);
    } catch (err) {
      console.error("[Frontend] Error during submission:", err.message, err.stack);
      setError(
        `Failed to ${selectedAgent ? "update" : "add"} agent: ${err.message}. Check backend logs and CORS configuration.`
      );
    }
  };

  const handleBlockToggle = async (agent) => {
    console.log("[Frontend] Toggling block for agent:", agent._id);
    if (!userEmail) {
      console.log("[Frontend] No user email, redirecting to login");
      alert("You must be logged in to block/unblock agents.");
      navigate("/login");
      return;
    }
    const newBlocked = agent.blocked === 1 ? 0 : 1;
    try {
      const response = await fetch(
        `http://localhost:5050/api/agents/${agent._id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            useremail: userEmail.toLowerCase(),
          },
          body: JSON.stringify({ blocked: newBlocked }),
        }
      );
      if (!response.ok) {
        const errorText = await response.text();
        console.error("[Frontend] Block toggle failed with status:", response.status, errorText);
        throw new Error(`Failed to toggle block status: ${errorText || "Server error"}`);
      }
      const updatedAgent = await response.json();
      console.log("[Frontend] Block toggled for agent:", updatedAgent._id);
      setAgents((prev) =>
        prev.map((a) => (a._id === updatedAgent._id ? updatedAgent : a))
      );
      alert(`Agent ${newBlocked === 1 ? "blocked" : "unblocked"} successfully`);
    } catch (err) {
      console.error("[Frontend] Error toggling block:", err.message, err.stack);
      setError(
        `Failed to toggle block status: ${err.message}. Check backend logs and CORS configuration.`
      );
    }
  };

  const handleClearForm = () => {
    console.log("[Frontend] Clearing form");
    setSelectedAgent(null);
    setFormData({ name: "", email: "", phone: "", image: "", blocked: 0 });
    setImageFile(null);
  };

  const getImageSrc = (src) => {
    const resolvedSrc = src.startsWith("blob:") ? src : `${process.env.PUBLIC_URL}${src}`;
    console.log("[Frontend] Resolving image src:", src, "to", resolvedSrc);
    return resolvedSrc;
  };

  if (loading) return <div className="loading">Loading agents...</div>;

  return (
    <div className="admin-dashboard">
      <Sidebar />
      <main className="main-content manage-layout">
        <section className="left-section">
          <header className="dashboard-header">
            <h1 className="dashboard-title">Manage Agents</h1>
            <p className="subtitle">View, edit, and manage all real estate agents.</p>
          </header>
          {error && <div className="error">{error}</div>}
          <table className="products-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Name</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Blocked</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {agents.map((agent, index) => (
                <tr key={agent._id}>
                  <td>{index + 1}</td>
                  <td>{agent.name}</td>
                  <td>{agent.email}</td>
                  <td>{agent.phone}</td>
                  <td>{agent.blocked === 1 ? "Yes" : "No"}</td>
                  <td>
                    <button className="action-btn" onClick={() => handleEdit(agent)}>
                      Edit
                    </button>
                    &nbsp;&nbsp;
                    <button
                      className="action-btn delete-btn"
                      onClick={() => handleBlockToggle(agent)}
                    >
                      {agent.blocked === 1 ? "Unblock" : "Block"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <button className="add-btn" onClick={handleClearForm}>
            Add New Agent
          </button>
        </section>
        <section className="right-section">
          <h2 className="section-title">
            {selectedAgent ? `Edit Agent: ${selectedAgent.name}` : "Add New Agent"}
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
              <label htmlFor="phone">Phone</label>
              <input
                type="tel"
                id="phone"
                name="phone"
                value={formData.phone}
                onChange={handleInputChange}
                required
              />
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
              {formData.image && (
                <img
                  src={getImageSrc(formData.image)}
                  alt="Image Preview"
                  className="image-preview"
                  style={{ maxWidth: "100px", marginTop: "10px" }}
                />
              )}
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
                {selectedAgent ? "Update Agent" : "Add Agent"}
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

export default ManageAgents;