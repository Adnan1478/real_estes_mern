import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "../../components/css/Agent/Leads.css"; 

function Leads() {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [chatOpen, setChatOpen] = useState(false);
  const [chatLeadId, setChatLeadId] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [selectedLeadId, setSelectedLeadId] = useState(null);
  const [newStatus, setNewStatus] = useState("");

  const [expandedLeadId, setExpandedLeadId] = useState(null);

  const navigate = useNavigate();

  const agentEmail = localStorage.getItem("userEmail");
  const userRole = localStorage.getItem("userRole");

  useEffect(() => {
    console.log("Authentication check:", { agentEmail, userRole });
    if (!agentEmail || userRole !== "agent") {
      navigate("/login");
    }
  }, [agentEmail, userRole, navigate]);

  useEffect(() => {
    if (!agentEmail) {
      console.log("Agent email missing, setting error");
      setError("Agent email not found. Please log in again.");
      setLoading(false);
      return;
    }

    let isMounted = true;

    const fetchLeads = async () => {
      try {
        console.log("Fetching leads for agent:", agentEmail);
        const response = await fetch(
          `http://localhost:5050/api/connection-requests/agent/${encodeURIComponent(agentEmail)}`,
          {
            headers: { "Content-Type": "application/json" },
          }
        );

        if (!response.ok) {
          console.error("Fetch leads HTTP error:", response.status);
          throw new Error(`HTTP error! Status: ${response.status}`);
        }
        const data = await response.json();
        console.log("Fetched leads data:", data);
        if (isMounted) {
          setLeads(data);
          setLoading(false);
        }
      } catch (err) {
        console.error("Error fetching leads:", err);
        if (isMounted) {
          setError("Unable to load leads. Please try again later.");
          setLoading(false);
        }
      }
    };

    fetchLeads();

    return () => { isMounted = false; };
  }, [agentEmail]);

  const toggleExpand = (leadId) => {
    console.log("Toggling expand for lead ID:", leadId);
    setExpandedLeadId(expandedLeadId === leadId ? null : leadId);
  };

  const openChat = async (leadId) => {
    if (!agentEmail) {
      alert("Please log in to chat with leads.");
      return;
    }

    const lead = leads.find((l) => l._id === leadId);
    if (!lead) {
      console.error("Lead not found for ID:", leadId);
      return;
    }

    try {
      const chatRes = await fetch(`http://localhost:5050/api/connection-requests/chat/${leadId}`);
      if (!chatRes.ok) throw new Error(`HTTP error! Status: ${chatRes.status}`);
      const messages = await chatRes.json();

      console.log("Fetched messages for lead:", leadId, messages);

      setChatLeadId(leadId);
      setChatOpen(true);
      setChatMessages(messages);
      setNewMessage("");
    } catch (err) {
      console.error("Error fetching chats:", err);
      setChatLeadId(leadId);
      setChatOpen(true);
      setChatMessages([]);
      setNewMessage("");
    }
  };

  const closeChat = () => {
    setChatOpen(false);
    setChatLeadId(null);
    setChatMessages([]);
  };

  const sendChatMessage = async () => {
    if (!newMessage.trim() || !chatLeadId) return;

    const lead = leads.find((l) => l._id === chatLeadId);
    if (!lead) {
      console.error("Lead not found for chat ID:", chatLeadId);
      return;
    }

    try {
      const payload = {
        requestId: chatLeadId,
        sender: agentEmail,
        message: newMessage,
        isEncrypted: false,
      };

      const res = await fetch(
        "http://localhost:5050/api/connection-requests/chat",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to send message");

      const newMsg = data.chatMessage;
      setChatMessages((prev) => [...prev, newMsg]);
      setNewMessage("");
    } catch (err) {
      console.error("Error sending chat:", err);
    }
  };

  const openStatusModal = (leadId, currentStatus) => {
    console.log("Opening status modal for lead ID:", leadId, "current status:", currentStatus);
    setSelectedLeadId(leadId);
    setNewStatus(currentStatus);
    setModalOpen(true);
  };

  const closeModal = () => {
    console.log("Closing modal");
    setModalOpen(false);
    setSelectedLeadId(null);
    setNewStatus("");
  };

  const updateStatus = async () => {
    try {
      console.log("Updating status for lead ID:", selectedLeadId, "to:", newStatus);
      const response = await fetch(`http://localhost:5050/api/connection-requests/${selectedLeadId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!response.ok) throw new Error("Failed to update status");
      setLeads((prev) =>
        prev.map((lead) =>
          lead._id === selectedLeadId ? { ...lead, status: newStatus } : lead
        )
      );
      closeModal();
      alert("Status updated successfully!");
    } catch (err) {
      console.error("Error updating status:", err);
      alert(`Error updating status: ${err.message}`);
    }
  };

  const handleDelete = async (leadId) => {
    if (!window.confirm("Are you sure you want to delete this lead? This action cannot be undone.")) {
      return;
    }

    try {
      console.log("Deleting lead ID:", leadId);
      const response = await fetch(`http://localhost:5050/api/connection-requests/${leadId}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ agentEmail }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || "Failed to delete lead");
      }

      setLeads((prev) => prev.filter((lead) => lead._id !== leadId));
      alert("Lead deleted successfully!");
    } catch (err) {
      console.error("Error deleting lead:", err);
      alert(`Error deleting lead: ${err.message}`);
    }
  };

  return (
    <main className="main-content">
      <h2 className="page-title">My Leads</h2>
      {loading ? (
        <p className="loading-text">Loading leads...</p>
      ) : error ? (
        <p className="error-text">{error}</p>
      ) : leads.length === 0 ? (
        <p className="no-leads">No leads yet.</p>
      ) : (
        <div className="leads-grid">
          {leads.map((lead) => (
            <div
              className={`lead-card ${expandedLeadId === lead._id ? "expanded" : ""}`}
              key={lead._id}
              onClick={() => toggleExpand(lead._id)}
            >
              <div className="lead-header">
                <h3 className="lead-email">{lead.userEmail || "N/A"}</h3>
                <p className="lead-status">
                  Status: <span className={`status-badge status-${lead.status.toLowerCase()}`}>{lead.status}</span>
                </p>
                <span className="expand-icon">{expandedLeadId === lead._id ? "▲" : "▼"}</span>
              </div>
              {expandedLeadId === lead._id && (
                <div className="lead-details">
                  <p className="lead-date">
                    Created: {new Date(lead.createdAt).toLocaleString()}
                  </p>
                  <div className="lead-actions">
                    <button
                      className="action-btn status-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        openStatusModal(lead._id, lead.status);
                      }}
                    >
                      Change Status
                    </button>
                    <button
                      className="action-btn reply-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        openChat(lead._id);
                      }}
                    >
                      Reply
                    </button>
                    <button
                      className="action-btn delete-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDelete(lead._id);
                      }}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {chatOpen && (
        <div className="chat-panel">
          <div className="chat-panel-content">
            <div className="chat-header">
              <h3>
                Chat with{" "}
                {leads.find((l) => l._id === chatLeadId)?.userEmail || "Unknown"}
              </h3>
              <button className="close-btn" onClick={closeChat}>
                ✕
              </button>
            </div>
            <div className="chat-box">
              {chatMessages.map((msg, idx) => (
                <div
                  key={idx}
                  className={msg.sender === agentEmail ? "my-msg" : "their-msg"}
                >
                  <strong>
                    {msg.sender === agentEmail ? "You" : msg.sender.split("@")[0]}:
                  </strong>{" "}
                  {msg.message}
                </div>
              ))}
            </div>
            <div className="chat-input">
              <input
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="Type a message..."
              />
              <button onClick={sendChatMessage}>Send</button>
            </div>
          </div>
        </div>
      )}

      {modalOpen && (
        <div className="modal">
          <div className="modal-content">
            <h3>Update Lead Status</h3>
            <select
              className="status-select"
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value)}
            >
              <option value="pending">Pending</option>
              <option value="contacted">Contacted</option>
              <option value="closed">Closed</option>
            </select>
            <div className="form-buttons">
              <button className="submit-btn" onClick={updateStatus}>
                Submit
              </button>
              <button className="cancel-btn" onClick={closeModal}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

export default Leads;