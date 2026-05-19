import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "../../components/css/Admin.css";
import Sidebar from "./Sidebar";

const PropertyView = () => {
  const navigate = useNavigate();
  const [requests, setRequests] = useState([]);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [selectedFeedback, setSelectedFeedback] = useState(null);
  const [formData, setFormData] = useState({
    status: "",
    assignedAgent: "",
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);

        // Fetch viewing requests
        console.log("Fetching viewing requests from http://localhost:5050/api/viewingRequests");
        const requestsResponse = await fetch("http://localhost:5050/api/viewingRequests", {
          method: "GET",
          headers: { "Content-Type": "application/json" },
        });
        console.log("Requests response status:", requestsResponse.status);
        console.log("Requests response headers:", [...requestsResponse.headers]);

        if (!requestsResponse.ok) {
          const errorText = await requestsResponse.text();
          throw new Error(`HTTP error! status: ${requestsResponse.status}, message: ${errorText || "Unknown error"}`);
        }

        const requestsData = await requestsResponse.json();
        console.log("Requests data length:", requestsData.length);
        console.log("Requests data:", JSON.stringify(requestsData, null, 2));
        setRequests(requestsData);

        // Fetch agents
        console.log("Fetching users from http://localhost:5050/api/users");
        const usersResponse = await fetch("http://localhost:5050/api/users", {
          method: "GET",
          headers: { "Content-Type": "application/json" },
        });
        console.log("Users response status:", usersResponse.status);
        console.log("Users response headers:", [...usersResponse.headers]);

        if (!usersResponse.ok) {
          const errorText = await usersResponse.text();
          throw new Error(`HTTP error! status: ${usersResponse.status}, message: ${errorText || "Unknown error"}`);
        }

        const usersData = await usersResponse.json();
        console.log("Users data:", JSON.stringify(usersData, null, 2));
        const filteredAgents = usersData.filter((user) => user.role === "agent");
        console.log("Filtered agents:", JSON.stringify(filteredAgents, null, 2));
        setAgents(filteredAgents);
      } catch (err) {
        console.error("Error fetching data:", err);
        setError(`Failed to load data: ${err.message}`);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleEdit = (request) => {
    console.log("Editing request:", JSON.stringify(request, null, 2));
    setSelectedRequest(request);
    setFormData({
      status: request.status || "pending",
      assignedAgent: request.assignedAgent || "",
    });
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedRequest) {
      alert("Please select a request to update.");
      return;
    }

    try {
      const payload = {
        status: formData.status,
        assignedAgent: formData.assignedAgent || null,
      };
      console.log("Submitting update for request ID:", selectedRequest._id, "Payload:", JSON.stringify(payload, null, 2));

      const response = await fetch(
        `http://localhost:5050/api/viewingRequests/${selectedRequest._id}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to update request: ${errorText || "Server error"}`);
      }

      const updatedRequest = await response.json();
      console.log("Update response:", JSON.stringify(updatedRequest, null, 2));

      setRequests((prev) =>
        prev.map((r) => (r._id.toString() === selectedRequest._id.toString() ? { ...r, ...payload } : r))
      );
      setSelectedRequest(null);
      setFormData({ status: "", assignedAgent: "" });
      alert("Viewing request updated successfully");
    } catch (err) {
      console.error("Error updating request:", err);
      setError(`Failed to update request: ${err.message}`);
    }
  };

  const handleClearForm = () => {
    console.log("Clearing form");
    setSelectedRequest(null);
    setFormData({ status: "", assignedAgent: "" });
  };

  const handleDelete = async (request) => {
    if (window.confirm(`Are you sure you want to delete the request for ${request.propertyTitle}?`)) {
      try {
        console.log("Deleting request ID:", request._id);
        const response = await fetch(`http://localhost:5050/api/viewingRequests/${request._id}`, {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
        });

        if (!response.ok) {
          const errorText = await response.text();
          throw new Error(`Failed to delete request: ${errorText || "Server error"}`);
        }

        console.log("Delete response:", response.status);
        setRequests((prev) => prev.filter((r) => r._id.toString() !== request._id.toString()));
        alert("Viewing request deleted successfully");
      } catch (err) {
        console.error("Error deleting request:", err);
        setError(`Failed to delete request: ${err.message}`);
      }
    }
  };

  const handleViewFeedback = (request) => {
    setSelectedFeedback(request);
    setShowFeedbackModal(true);
  };

  const handleCloseFeedbackModal = () => {
    setShowFeedbackModal(false);
    setSelectedFeedback(null);
  };

  const hasFeedback = (request) => {
    return request.feedbackUser || request.feedbackAgent;
  };

  if (loading) return <div className="loading">Loading viewing requests...</div>;

  return (
    <div className="admin-dashboard">
      <Sidebar />
      <main className="main-content manage-layout">
        <section className="left-section">
          <header className="dashboard-header">
            <h1 className="dashboard-title">Manage Property Viewings</h1>
            <p className="subtitle">View, edit, and manage all property viewing requests.</p>
          </header>
          {error && <div className="error">{error}</div>}
          {requests.length === 0 && !error && <div className="info">No viewing requests found.</div>}
          <table className="products-table">
            <thead>
              <tr>
                <th>#</th>
                <th>User Email</th>
                <th>Property Title</th>
                <th>Viewing Date</th>
                <th>Status</th>
                <th>Assigned Agent</th>
                <th>Feedback</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((request, index) => (
                <tr key={request._id.toString()}>
                  <td className="table-cell">{index + 1}</td>
                  <td className="table-cell">{request.userEmail}</td>
                  <td className="table-cell">{request.propertyTitle}</td>
                  <td className="table-cell">{request.viewingDate}</td>
                  <td className="table-cell">{request.status}</td>
                  <td className="table-cell">{request.assignedAgent || "None"}</td>
                  <td className="table-cell">
                    {hasFeedback(request) ? (
                      <span className="feedback-badge has-feedback">Available</span>
                    ) : (
                      <span className="feedback-badge no-feedback">No Feedback</span>
                    )}
                  </td>
                  <td className="table-cell actions-cell">
                    <div className="action-buttons">
                      <button className="action-btn" onClick={() => handleEdit(request)}>
                        Edit
                      </button>
                      {hasFeedback(request) && (
                        <button
                          className="action-btn feedback-btn"
                          onClick={() => handleViewFeedback(request)}
                        >
                          View Feedback
                        </button>
                      )}
                      <button
                        className="action-btn delete-btn"
                        onClick={() => handleDelete(request)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="right-section">
          <h2 className="section-title">
            {selectedRequest ? `Edit Request: ${selectedRequest.propertyTitle}` : "Edit Viewing Request"}
          </h2>
          <form onSubmit={handleSubmit} className="edit-form">
            <div className="form-group">
              <label htmlFor="userEmail">User Email</label>
              <input
                type="email"
                id="userEmail"
                value={selectedRequest?.userEmail || ""}
                disabled
              />
            </div>
            <div className="form-group">
              <label htmlFor="propertyTitle">Property Title</label>
              <input
                type="text"
                id="propertyTitle"
                value={selectedRequest?.propertyTitle || ""}
                disabled
              />
            </div>
            <div className="form-group">
              <label htmlFor="viewingDate">Viewing Date</label>
              <input
                type="text"
                id="viewingDate"
                value={selectedRequest?.viewingDate || ""}
                disabled
              />
            </div>
            <div className="form-group">
              <label htmlFor="status">Status</label>
              <select
                id="status"
                name="status"
                value={formData.status}
                onChange={handleInputChange}
                required
              >
                <option value="pending">Pending</option>
                <option value="assigned">Assigned</option>
                <option value="approved">Approved</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="assignedAgent">Assigned Agent</label>
              <select
                id="assignedAgent"
                name="assignedAgent"
                value={formData.assignedAgent}
                onChange={handleInputChange}
              >
                <option value="">None</option>
                {agents.map((agent) => (
                  <option key={agent._id.toString()} value={agent.email}>
                    {agent.name} ({agent.email})
                  </option>
                ))}
              </select>
            </div>

            {/* Feedback Section in Edit Form */}
            {selectedRequest && hasFeedback(selectedRequest) && (
              <div className="feedback-section">
                <h3 className="feedback-title">Feedback</h3>
                {selectedRequest.feedbackUser && (
                  <div className="feedback-item">
                    <strong>User Feedback:</strong>
                    <p>{selectedRequest.feedbackUser}</p>
                    {selectedRequest.rating && (
                      <div className="rating">
                        <strong>Rating:</strong> {selectedRequest.rating}/5
                      </div>
                    )}
                  </div>
                )}
                {selectedRequest.feedbackAgent && (
                  <div className="feedback-item">
                    <strong>Agent Feedback:</strong>
                    <p>{selectedRequest.feedbackAgent}</p>
                  </div>
                )}
              </div>
            )}

            <div className="form-actions">
              <button type="submit" className="action-btn">
                Update Request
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

      {/* Feedback Modal */}
      {showFeedbackModal && selectedFeedback && (
        <div className="modal-overlay" onClick={handleCloseFeedbackModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Feedback Details</h2>
              <button className="close-btn" onClick={handleCloseFeedbackModal}>
                ×
              </button>
            </div>
            <div className="modal-body">
              <div className="feedback-info">
                <div className="info-item">
                  <strong>Property:</strong> {selectedFeedback.propertyTitle}
                </div>
                <div className="info-item">
                  <strong>User:</strong> {selectedFeedback.userEmail}
                </div>
                <div className="info-item">
                  <strong>Assigned Agent:</strong> {selectedFeedback.assignedAgent || "None"}
                </div>
                <div className="info-item">
                  <strong>Status:</strong> {selectedFeedback.status}
                </div>
                <div className="info-item">
                  <strong>Viewing Date:</strong> {selectedFeedback.viewingDate}
                </div>
              </div>

              {selectedFeedback.feedbackUser && (
                <div className="feedback-detail">
                  <h3>User Feedback</h3>
                  <div className="feedback-content">
                    <p>{selectedFeedback.feedbackUser}</p>
                    {selectedFeedback.rating && (
                      <div className="rating-display">
                        <strong>User Rating:</strong>
                        <div className="stars">
                          {[...Array(5)].map((_, i) => (
                            <span
                              key={i}
                              className={i < selectedFeedback.rating ? "star filled" : "star"}
                            >
                              ★
                            </span>
                          ))}
                        </div>
                        <span className="rating-text">({selectedFeedback.rating}/5)</span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {selectedFeedback.feedbackAgent && (
                <div className="feedback-detail">
                  <h3>Agent Feedback</h3>
                  <div className="feedback-content">
                    <p>{selectedFeedback.feedbackAgent}</p>
                  </div>
                </div>
              )}

              {!selectedFeedback.feedbackUser && !selectedFeedback.feedbackAgent && (
                <div className="no-feedback-message">
                  No feedback available for this viewing request.
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="close-modal-btn" onClick={handleCloseFeedbackModal}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PropertyView;