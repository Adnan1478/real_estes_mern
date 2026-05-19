// pages/Admin/Feedback.js
import React, { useState, useEffect } from "react";
import "../../components/css/Admin/viewFeedback.css";
import Sidebar from "./Sidebar"; // Import the Sidebar component

const FeedbackPage = () => {
  const [feedbacks, setFeedbacks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Fetch feedback data from the backend
  useEffect(() => {
    const fetchFeedbacks = async () => {
      try {
        const response = await fetch("http://localhost:5050/api/contact", {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
          },
        });

        if (!response.ok) {
          throw new Error("Failed to fetch feedbacks");
        }

        const data = await response.json();
        setFeedbacks(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchFeedbacks();
  }, []);

  // Handle delete feedback
  const handleDelete = async (id) => {
    if (window.confirm("Are you sure you want to delete this feedback?")) {
      try {
        const response = await fetch(`http://localhost:5050/api/contact/${id}`, {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
          },
        });

        if (!response.ok) {
          throw new Error("Failed to delete feedback");
        }

        setFeedbacks(feedbacks.filter((feedback) => feedback._id !== id));
        alert("Feedback deleted successfully!");
      } catch (err) {
        setError(err.message);
      }
    }
  };

  if (loading) return <div className="loading">Loading feedbacks...</div>;
  if (error) return <div className="error">Error: {error}</div>;

  return (
    <div className="feedback-container">
      <Sidebar /> {/* Add Sidebar here */}
      <div className="feedback-page">
        <h1 className="dashboard-title">Feedback Management</h1> {/* Updated to use dashboard-title */}
        {feedbacks.length === 0 ? (
          <p>No feedback available.</p>
        ) : (
          <table className="products-table"> {/* Updated to use products-table */}
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Message</th>
                <th>Submitted At</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {feedbacks.map((feedback) => (
                <tr key={feedback._id || feedback.created_at}>
                  <td>{feedback.name}</td>
                  <td>{feedback.email}</td>
                  <td>{feedback.message}</td>
                  <td>{new Date(feedback.created_at).toLocaleString()}</td>
                  <td>
                    <button
                      className="delete-btn"
                      onClick={() => handleDelete(feedback._id)}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default FeedbackPage;