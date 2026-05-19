import React, { useEffect, useState } from "react";
import Header from "../components/Header";
import Footer from "../components/Footer";
import "../App.css";
import "../components/css/Agents.css";
import PropTypes from "prop-types";

// Get logged-in user email
const getCurrentUserEmail = () => {
  return localStorage.getItem("userEmail") || null;
};

// AgentCard Component
const AgentCard = ({ agent, onOpenChat }) => {
  const [showDetails, setShowDetails] = useState(false);

  const toggleDetails = () => setShowDetails((prev) => !prev);

  const defaultImage = `${process.env.PUBLIC_URL}/Images/default-agent.jpg`;

  return (
    <div className="agent-card">
      <div className="agent-image-container">
        <img
          src={
            agent.image
              ? `${process.env.PUBLIC_URL}${agent.image}`
              : defaultImage
          }
          alt={agent.name}
          className="agent-image"
          onError={(e) => {
            e.target.src = defaultImage;
          }}
        />
      </div>
      <div className="agent-info">
        <h2 className="agent-name">{agent.name}</h2>
        <p className="agent-role">{agent.role || "Agent"}</p>
        <div className="agent-buttons">
          <button className="view-details-btn" onClick={toggleDetails}>
            {showDetails ? "Hide Details" : "View More"}
          </button>
          <button
            className="connect-btn"
            onClick={() => onOpenChat(agent)}
          >
            Chat
          </button>
        </div>

        {showDetails && (
          <div className="agent-details">
            <p className="agent-description">
              {agent.description ||
                "Experienced real estate professional ready to assist you."}
            </p>
            <p className="agent-contact">
              Email: {agent.email || "Not available"}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

AgentCard.propTypes = {
  agent: PropTypes.shape({
    email: PropTypes.string.isRequired,
    name: PropTypes.string.isRequired,
    image: PropTypes.string,
    role: PropTypes.string,
    description: PropTypes.string,
  }).isRequired,
  onOpenChat: PropTypes.func.isRequired,
};

// Agents Component
const Agents = () => {
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeChat, setActiveChat] = useState(null);
  const [newMessage, setNewMessage] = useState("");

  const userEmail = getCurrentUserEmail();

  useEffect(() => {
    const fetchAgents = async () => {
      try {
        const res = await fetch("http://localhost:5050/api/agents");
        if (!res.ok) throw new Error(`HTTP error! Status: ${res.status}`);
        const data = await res.json();
        const validAgents = data.filter(
          (a) => a && a.email && a.name && a.role === "agent"
        );
        setAgents(validAgents);
        if (!validAgents.length) setError("No valid agents found.");
      } catch (err) {
        console.error(err);
        setError("Unable to load agents. Please try again later.");
      } finally {
        setLoading(false);
      }
    };
    fetchAgents();
  }, []);

  const openChat = async (agent) => {
    if (!userEmail) {
      alert("Please log in to chat with agents.");
      return;
    }

    try {
      const res = await fetch(
        `http://localhost:5050/api/connection-requests/agent/${encodeURIComponent(
          agent.email
        )}`,
        {
          headers: { "Content-Type": "application/json" },
        }
      );
      const requests = await res.json();
      const request = requests.find(
        (r) => r.userEmail === userEmail && r.agentEmail === agent.email
      );

      let messages = [];
      let requestId = null;

      if (request) {
        requestId = request._id;
        const chatRes = await fetch(
          `http://localhost:5050/api/connection-requests/chat/${requestId}`
        );
        messages = await chatRes.json();
      }

      setActiveChat({ agent, messages, requestId });
      setNewMessage("");
    } catch (err) {
      console.error("Error fetching chats:", err);
      setActiveChat({ agent, messages: [], requestId: null });
    }
  };

  const sendChatMessage = async () => {
    if (!newMessage.trim() || !activeChat) return;

    let requestId = activeChat.requestId;

    if (!requestId) {
      try {
        const createRes = await fetch("http://localhost:5050/api/connection-requests", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            userEmail,
            agentEmail: activeChat.agent.email,
            message: `User ${userEmail} initiated a chat conversation`,
          }),
        });
        const createData = await createRes.json();
        if (!createRes.ok) throw new Error(createData.message || "Failed to create connection request");

        requestId = createData.requestId;
        setActiveChat((prev) => ({ ...prev, requestId }));
      } catch (err) {
        console.error("Error creating connection request:", err);
        return;
      }
    }

    try {
      const payload = {
        requestId,
        sender: userEmail,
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
      setActiveChat((prev) => ({
        ...prev,
        messages: [...prev.messages, newMsg],
      }));
      setNewMessage("");
    } catch (err) {
      console.error("Error sending chat:", err);
    }
  };

  const closeChat = () => setActiveChat(null);

  return (
    <div className="app-container">
      <Header />
      <main className="">
        <section className="agents-container">
          <h1 className="agents-title">Meet Our Expert Agents</h1>
          <p className="agents-subtitle">
            Connect with our dedicated team of real estate professionals to guide
            you through your property journey.
          </p>
          {error && <p className="error-message">{error}</p>}
          <div className="agents-grid">
            {loading ? (
              <p className="loading-text">Loading agents...</p>
            ) : agents.length > 0 ? (
              agents.map((agent) => (
                <AgentCard
                  key={agent.email}
                  agent={agent}
                  onOpenChat={openChat}
                />
              ))
            ) : (
              <p className="no-agents">No agents available at the moment.</p>
            )}
          </div>
        </section>
      </main>

      {activeChat && (
        <div className="chat-panel">
          <div className="chat-panel-content">
            <div className="chat-header">
              <h3>Chat with {activeChat.agent.name}</h3>
              <button className="close-btn" onClick={closeChat}>
                ✕
              </button>
            </div>
            <div className="chat-box">
              {Array.isArray(activeChat.messages) &&
                activeChat.messages
                  .filter((msg) => msg && msg.sender)
                  .map((msg, idx) => (
                    <div
                      key={idx}
                      className={
                        msg.sender === userEmail ? "my-msg" : "their-msg"
                      }
                    >
                      <strong>
                        {msg.sender === userEmail
                          ? "You"
                          : activeChat.agent.name}
                        :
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
      <Footer />
    </div>
  );
};

export default Agents;