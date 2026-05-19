import React, { useEffect, useState } from "react";
import Header from "../components/Header";
import Footer from "../components/Footer";
import "../App.css";
import "../components/css/Agents.css";

const AgentCard = ({ agent }) => {
  const [showDetails, setShowDetails] = useState(false);

  const toggleDetails = () => {
    setShowDetails((prev) => !prev);
  };

  const handleConnect = () => {
    window.location.href = `mailto:${agent.email}?subject=Inquiry about Real Estate Services&body=Hello ${agent.name}, I would like to connect regarding...`;
  };

  return (
    <div className="agent-card">
      <div className="agent-image-container">
        <img
          src={`${process.env.PUBLIC_URL}${agent.image}`}
          alt={agent.name}
          className="agent-image"
          onError={(e) => {
            e.target.src = `${process.env.PUBLIC_URL}/Images/default-agent.jpg`;
          }}
        />
      </div>
      <div className="agent-info">
        <h2 className="agent-name">{agent.name}</h2>
        <div className="agent-buttons">
          <button className="connect-btn" onClick={handleConnect}>
            Connect
          </button>
          <button className="view-details-btn" onClick={toggleDetails}>
            {showDetails ? "Hide Details" : "View More Details"}
          </button>
        </div>
        {showDetails && (
          <div className="agent-details">
            <p className="agent-role">{agent.role}</p>
            <p className="agent-contact">
              <strong>Email:</strong> {agent.email}
            </p>
            <p className="agent-contact">
              <strong>Phone:</strong> {agent.phone}
            </p>
            <p className="agent-description">
              {agent.description || "Experienced real estate professional ready to assist you."}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

const Agents = () => {
  const [agents, setAgents] = useState([]);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAgents = async () => {
      try {
        const res = await fetch("http://localhost:5050/api/agents");
        if (!res.ok) {
          throw new Error(`HTTP error! Status: ${res.status}`);
        }
        const data = await res.json();
        console.log("Fetched agents:", data); // Debug log
        setAgents(data);
        if (data.length === 0) {
          setError("No agents found.");
        }
      } catch (error) {
        console.error("Error fetching agents:", error);
        setError("Unable to load agents. Please try again later.");
      } finally {
        setLoading(false);
      }
    };

    fetchAgents();
  }, []);

  return (
    <div className="app-container">
      <Header />
      <main className="main-content">
        <section className="agents-container">
          <h1 className="agents-title">Meet Our Expert Agents</h1>
          <p className="agents-subtitle">
            Our team of experienced professionals is here to guide you through every step of your real estate journey.
          </p>
          {error && <p className="text-center text-danger">{error}</p>}
          <div className="agents-grid">
            {loading ? (
              <p className="text-center">Loading agents...</p>
            ) : agents.length > 0 ? (
              agents.map((agent) => (
                <AgentCard key={agent._id} agent={agent} />
              ))
            ) : (
              <p className="text-center">No agents available at the moment.</p>
            )}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default Agents;