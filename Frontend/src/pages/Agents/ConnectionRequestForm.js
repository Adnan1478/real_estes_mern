// src/components/ConnectionRequestForm.js
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./ConnectionRequestForm.css";

function ConnectionRequestForm() {
  const [userEmail, setUserEmail] = useState("");
  const [agentEmail, setAgentEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!userEmail || !agentEmail) {
      console.log("Missing fields in form:", { userEmail, agentEmail, message });
      setError("Please fill in user email and agent email");
      return;
    }

    const payload = { userEmail, agentEmail, message: message?.trim() || "" };
    console.log("Sending connection request payload:", payload);

    try {
      const response = await fetch("http://localhost:5050/api/connection-requests/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      console.log("Connection request response:", data);
      if (!response.ok) {
        throw new Error(data.message || "Failed to create connection request");
      }

      alert("Connection request sent successfully!");
      setUserEmail("");
      setAgentEmail("");
      setMessage("");
      setError(null);
      navigate("/my-listings");
    } catch (err) {
      console.error("Error creating connection request:", err);
      setError(err.message || "Failed to create connection request");
    }
  };

  return (
    <main className="main-content">
      <h2 className="page-title">Create Connection Request</h2>
      {error && <p className="text-danger">{error}</p>}
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="userEmail">Your Email</label>
          <input
            type="email"
            id="userEmail"
            value={userEmail}
            onChange={(e) => setUserEmail(e.target.value)}
            placeholder="Enter your email"
            required
          />
        </div>
        <div className="form-group">
          <label htmlFor="agentEmail">Agent Email</label>
          <input
            type="email"
            id="agentEmail"
            value={agentEmail}
            onChange={(e) => setAgentEmail(e.target.value)}
            placeholder="Enter agent email"
            required
          />
        </div>
        <div className="form-group">
          <label htmlFor="message">Message (Optional)</label>
          <textarea
            id="message"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Enter your message (optional)"
          />
        </div>
        <button type="submit" className="submit-btn">
          Send Request
        </button>
      </form>
    </main>
  );
}

export default ConnectionRequestForm;