import React, { useState, useEffect } from "react";
import "../../components/css/Agent/AgentRequests.css";

const AgentRequests = () => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [denyReason, setDenyReason] = useState("");
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [feedbackRequestId, setFeedbackRequestId] = useState(null);
  const [feedbackText, setFeedbackText] = useState("");

  const agentEmail = localStorage.getItem("userEmail"); // agent login email

  useEffect(() => {
    const fetchAgentRequests = async () => {
      try {
        setLoading(true);
        setError(null);

        const response = await fetch("http://localhost:5050/api/viewingRequests", {
          method: "GET",
          headers: { "Content-Type": "application/json" },
        });

        if (!response.ok) throw new Error("Failed to fetch requests");

        const data = await response.json();
        const myRequests = data.filter((req) => req.assignedAgent === agentEmail);
        setRequests(myRequests);
      } catch (err) {
        setError(`Failed to load requests: ${err.message}`);
      } finally {
        setLoading(false);
      }
    };

    fetchAgentRequests();
  }, [agentEmail]);

  const handleApprove = async (requestId) => {
    try {
      const response = await fetch(`http://localhost:5050/api/viewingRequests/${requestId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "approved", feedbackAgent: null }),
      });

      if (!response.ok) throw new Error("Failed to approve request");

      setRequests((prev) =>
        prev.map((r) => (r._id === requestId ? { ...r, status: "approved", feedbackAgent: null } : r))
      );
    } catch (err) {
      setError(`Failed to approve request: ${err.message}`);
    }
  };

  const handleDeny = async (requestId) => {
    if (!denyReason.trim()) {
      alert("Please provide a reason for denial.");
      return;
    }

    try {
      const response = await fetch(`http://localhost:5050/api/viewingRequests/${requestId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "denied", feedbackAgent: denyReason }),
      });

      if (!response.ok) throw new Error("Failed to deny request");

      setRequests((prev) =>
        prev.map((r) =>
          r._id === requestId ? { ...r, status: "denied", feedbackAgent: denyReason } : r
        )
      );
      setSelectedRequest(null);
      setDenyReason("");
    } catch (err) {
      setError(`Failed to deny request: ${err.message}`);
    }
  };

  const handleFeedbackSubmit = async () => {
    if (!feedbackText.trim()) {
      alert("Feedback cannot be empty.");
      return;
    }

    try {
      const response = await fetch(`http://localhost:5050/api/viewingRequests/${feedbackRequestId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ feedbackAgent: feedbackText }),
      });

      if (!response.ok) throw new Error("Failed to update feedback");

      setRequests((prev) =>
        prev.map((r) =>
          r._id === feedbackRequestId ? { ...r, feedbackAgent: feedbackText } : r
        )
      );
      setFeedbackRequestId(null);
      setFeedbackText("");
    } catch (err) {
      setError(`Failed to update feedback: ${err.message}`);
    }
  };

  return (
    <div className="agent-requests-page">
      <header className="page-header">
        <h1>My Viewing Requests</h1>
        <p>Approve or deny the requests assigned to you.</p>
      </header>

      {loading && <div className="info-box">Loading your requests...</div>}
      {error && <div className="error-box">{error}</div>}
      {!loading && requests.length === 0 && !error && (
        <div className="info-box">No requests assigned to you.</div>
      )}

      {requests.length > 0 && (
        <div className="table-container">
          <table className="styled-table">
            <thead>
              <tr>
                <th>#</th>
                <th>User Email</th>
                <th>Property</th>
                <th>Viewing Date</th>
                <th>Status</th>
                <th>Feedback</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((req, idx) => (
                <tr key={req._id}>
                  <td>{idx + 1}</td>
                  <td>{req.userEmail}</td>
                  <td>{req.propertyTitle}</td>
                  <td>{new Date(req.viewingDate).toLocaleDateString()}</td>
                  <td>
                    <span className={`status-badge ${req.status}`}>
                      {req.status}
                    </span>
                  </td>
                  <td>{req.feedbackAgent || "—"}</td>
                  <td>
                    <div className="actions">
                      {/* Pending: show both buttons */}
                      {req.status === "pending" || req.status === "assigned" && (
                        <>
                          <button
                            className="btn approve"
                            onClick={() => handleApprove(req._id)}
                          >
                            Approve
                          </button>
                          <button
                            className="btn deny"
                            onClick={() => setSelectedRequest(req._id)}
                          >
                            Deny
                          </button>
                        </>
                      )}

                      {/* Approved: show disabled Approve button and feedback option */}
                      {req.status === "approved" && (
                        <>
                          <button className="btn approve" disabled>
                            Approved
                          </button>
                          <button
                            className="btn feedback"
                            style={{ backgroundColor: "#4c7aafc7", color: "white" }}
                            onClick={() => {
                              setFeedbackRequestId(req._id);
                              setFeedbackText(req.feedbackAgent || "");
                            }}
                          >
                            {req.feedbackAgent ? "Edit Feedback" : "Add Feedback"}
                          </button>
                        </>
                      )}

                      {/* Denied: only show disabled Deny button */}
                      {req.status === "denied" && (
                        <button className="btn deny" disabled>
                          Denied
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selectedRequest && (
        <div className="modal-overlay">
          <div className="modal">
            <h3>Deny Request</h3>
            <textarea
              placeholder="Enter reason for denial..."
              value={denyReason}
              onChange={(e) => setDenyReason(e.target.value)}
            />
            <div className="modal-actions">
              <button
              
                className="btn deny"
                onClick={() => handleDeny(selectedRequest)}
              >
                Submit Denial
              </button>
              <button
                className="btn cancel"
                onClick={() => {
                  setSelectedRequest(null);
                  setDenyReason("");
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {feedbackRequestId && (
        <div className="modal-overlay">
          <div className="modal">
            <h3>{requests.find((r) => r._id === feedbackRequestId)?.feedbackAgent ? "Edit Feedback" : "Add Feedback"}</h3>
            <textarea
              placeholder="Enter feedback..."
              value={feedbackText}
              onChange={(e) => setFeedbackText(e.target.value)}
            />
            <div className="modal-actions">
              <button
                className="btn submit"
                style={{ backgroundColor: "#4c7aafc7", color: "white" }}
                onClick={handleFeedbackSubmit}
              >
                Submit
              </button>
              <button
                className="btn cancel"
                onClick={() => {
                  setFeedbackRequestId(null);
                  setFeedbackText("");
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AgentRequests;