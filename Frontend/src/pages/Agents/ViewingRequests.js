import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "../../components/css/Agent/MyListings.css";

function MyListings() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [replyRequestId, setReplyRequestId] = useState(null);
  const [replyUserEmail, setReplyUserEmail] = useState(null);
  const [replyMessage, setReplyMessage] = useState("");
  const [replyError, setReplyError] = useState(null);

  const [chatOpen, setChatOpen] = useState(false);
  const [chatRequestId, setChatRequestId] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");

  const navigate = useNavigate();

  const agentEmail = localStorage.getItem("userEmail");
  const userRole = localStorage.getItem("userRole");

  useEffect(() => {
    if (!agentEmail || userRole !== "agent") {
      navigate("/login");
    }
  }, [agentEmail, userRole, navigate]);

  useEffect(() => {
    if (!agentEmail) {
      setError("Agent email not found. Please log in again.");
      setLoading(false);
      return;
    }

    let isMounted = true;

    const fetchRequests = async () => {
      try {
        const response = await fetch(
          `http://localhost:5050/api/connection-requests/agent/${encodeURIComponent(agentEmail)}`,
          {
            headers: { "Content-Type": "application/json" },
          }
        );

        if (!response.ok) throw new Error(`HTTP error! Status: ${response.status}`);
        const data = await response.json();
        if (isMounted) {
          setRequests(data);
          setLoading(false);
        }
      } catch (err) {
        if (isMounted) {
          setError("Unable to load connection requests. Please try again later.");
          setLoading(false);
        }
      }
    };

    fetchRequests();

    return () => { isMounted = false; };
  }, [agentEmail]);

  const openChat = async (requestId) => {
    setChatRequestId(requestId);
    setChatOpen(true);
    fetchChats(requestId);
  };

  const closeChat = () => {
    setChatOpen(false);
    setChatRequestId(null);
    setChatMessages([]);
  };

  const fetchChats = async (requestId) => {
    try {
      const res = await fetch(`http://localhost:5050/api/connection-requests/chat/${requestId}`);
      const data = await res.json();
      setChatMessages(data);
    } catch (err) {
      console.error("Error loading chats:", err);
    }
  };

  const sendChatMessage = async () => {
    if (!newMessage.trim()) return;
    try {
      const payload = { requestId: chatRequestId, sender: agentEmail, message: newMessage };
      const res = await fetch("http://localhost:5050/api/connection-requests/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      setChatMessages((prev) => [...prev, data.chatMessage]);
      setNewMessage("");
    } catch (err) {
      console.error("Error sending chat:", err);
    }
  };

  const openReplyModal = (requestId, userEmail) => {
    if (!requestId || !userEmail) {
      setReplyError("Invalid request data. Please try again.");
      return;
    }
    setReplyRequestId(requestId);
    setReplyUserEmail(userEmail);
    setReplyMessage("");
    setReplyError(null);
  };

  const closeReplyModal = () => {
    setReplyRequestId(null);
    setReplyUserEmail(null);
    setReplyMessage("");
    setReplyError(null);
  };

  const handleReplySubmit = async (e) => {
    e.preventDefault();
    if (!replyMessage.trim()) {
      setReplyError("Reply message cannot be empty");
      return;
    }
    if (!replyRequestId || !agentEmail || !replyUserEmail) {
      setReplyError("Missing required fields. Please try again.");
      return;
    }

    const payload = { requestId: replyRequestId, agentEmail, userEmail: replyUserEmail, replyMessage };
    try {
      const response = await fetch("http://localhost:5050/api/connection-requests/reply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Failed to send reply");

      setRequests((prev) =>
        prev.map((req) => (req._id === replyRequestId ? { ...req, status: "replied" } : req))
      );
      alert("Reply sent successfully!");
      closeReplyModal();
    } catch (err) {
      setReplyError(err.message || "Failed to send reply");
    }
  };

  const handleAddToLead = async (userEmail) => {
    if (!agentEmail) {
      alert("Agent email not found. Please log in again.");
      return;
    }

    try {
      const response = await fetch(`http://localhost:5050/api/leads/agent/${encodeURIComponent(agentEmail)}`, {
        headers: { "Content-Type": "application/json" },
      });
      const leads = await response.json();
      if (leads.find((lead) => lead.userEmail === userEmail && lead.agentEmail === agentEmail)) {
        alert("This user is already added as a lead.");
        navigate("/agent/leads");
        return;
      }
    } catch (err) {
      console.error("Error checking existing leads:", err);
    }

    const payload = { userEmail, agentEmail };
    try {
      const response = await fetch("http://localhost:5050/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Failed to add lead");
      alert(`Successfully added ${userEmail} to leads! Navigating to leads page...`);
      navigate("/agent/leads");
    } catch (err) {
      alert(`Error: ${err.message}`);
    }
  };

  const handleDelete = async (requestId) => {
    if (!window.confirm("Are you sure you want to delete this connection request? This action cannot be undone.")) {
      return;
    }

    try {
      const response = await fetch(`http://localhost:5050/api/connection-requests/${requestId}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ agentEmail }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || "Failed to delete request");
      }

      setRequests((prev) => prev.filter((req) => req._id !== requestId));
      alert("Connection request deleted successfully!");
    } catch (err) {
      alert(`Error deleting request: ${err.message}`);
    }
  };

  return (
    <main className="main-content">
      <h2 className="page-title">My Connection Requests</h2>
      {loading ? (
        <p className="loading-text">Loading requests...</p>
      ) : error ? (
        <p className="error-text">{error}</p>
      ) : requests.length === 0 ? (
        <p className="no-requests">No connection requests received yet.</p>
      ) : (
        <div className="requests-grid">
          {requests.map((request) => (
            <div className="request-card" key={request._id}>
              <h3 className="request-email">{request.userEmail || "N/A"}</h3>
              <p className="request-message">{request.message || "N/A"}</p>
              <p className="request-status">Status: {request.status}</p>
              <p className="request-date">
                Created: {new Date(request.createdAt).toLocaleString()}
              </p>
              <div className="request-actions">
                <button
                  className="action-btn reply-btn"
                  onClick={() => openReplyModal(request._id, request.userEmail)}
                  disabled={!request.userEmail || !request._id}
                >
                  Reply
                </button>
                <button
                  className="action-btn lead-btn"
                  onClick={() => handleAddToLead(request.userEmail)}
                  disabled={!request.userEmail}
                >
                  Add to Lead
                </button>
                <button
                  className="action-btn chat-btn"
                  onClick={() => openChat(request._id)}
                >
                  Chats
                </button>
                <button
                  className="action-btn delete-btn"
                  onClick={() => handleDelete(request._id)}
                >
                  Delete
                </button>
              </div>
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
                {requests.find((r) => r._id === chatRequestId)?.userEmail || "Unknown"}
              </h3>
              <button className="close-btn" onClick={closeChat}>
                ✕
              </button>
            </div>
            <div className="chat-box">
              {chatMessages.map((msg, idx) => (
                <p
                  key={idx}
                  className={msg.sender === agentEmail ? "my-msg" : "their-msg"}
                >
                  <strong>{msg.sender.split("@")[0]}:</strong> {msg.message}
                </p>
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

      {replyRequestId && (
        <div className="modal">
          <div className="modal-content">
            <h3>Reply to {replyUserEmail || "Unknown User"}</h3>
            {replyError && <p className="error-text">{replyError}</p>}
            <form onSubmit={handleReplySubmit}>
              <textarea
                value={replyMessage}
                onChange={(e) => setReplyMessage(e.target.value)}
                placeholder="Type your reply here..."
                required
              />
              <div className="form-buttons">
                <button type="submit" className="submit-btn">
                  Send Reply
                </button>
                <button type="button" className="cancel-btn" onClick={closeReplyModal}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}

export default MyListings;