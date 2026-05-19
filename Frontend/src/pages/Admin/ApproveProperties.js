import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "./Sidebar";
import "../../components/css/Admin/ApproveProperties.css";

const ApproveProperties = () => {
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchProperties = async () => {
      try {
        const res = await fetch("http://localhost:5050/api/properties");
        if (!res.ok) throw new Error("Failed to fetch properties");
        const data = await res.json();
        // Filter pending properties (approvedByAdmin === false)
        setProperties(data.filter((p) => !p.approvedByAdmin));
        setLoading(false);
      } catch (err) {
        setError(err.message);
        setLoading(false);
      }
    };
    fetchProperties();
  }, []);

  const handleApprove = async (id) => {
    try {
      const userEmail = localStorage.getItem("userEmail")?.toLowerCase();
      if (!userEmail) {
        throw new Error("User email not found. Please log in again.");
      }

      // Fetch the existing property details
      const resGet = await fetch(`http://localhost:5050/api/properties/${id}`);
      if (!resGet.ok) throw new Error("Failed to fetch property details");
      const property = await resGet.json();

      // Prepare the full body with existing data and updated approvedByAdmin
      const body = {
        title: property.title,
        description: property.description,
        type: property.type,
        price: property.price,
        location: JSON.stringify(property.location),
        features: JSON.stringify(property.features),
        status: property.status,
        approvedByAdmin: true,
      };

      const res = await fetch(`http://localhost:5050/api/properties/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          useremail: userEmail,
        },
        body: JSON.stringify(body),
      });

      if (!res.ok) throw new Error("Failed to approve property");

      // Remove from pending list
      setProperties(properties.filter((p) => p._id !== id));
      alert("Property approved successfully!");
    } catch (err) {
      alert(`Error approving property: ${err.message}`);
    }
  };

  const handleDecline = async (id) => {
    if (!window.confirm("Are you sure you want to decline and delete this property?")) return;

    try {
      const userEmail = localStorage.getItem("userEmail")?.toLowerCase();
      if (!userEmail) {
        throw new Error("User email not found. Please log in again.");
      }

      const res = await fetch(`http://localhost:5050/api/properties/${id}`, {
        method: "DELETE",
        headers: {
          useremail: userEmail,
        },
      });

      if (!res.ok) throw new Error("Failed to decline and delete property");

      // Remove from pending list
      setProperties(properties.filter((p) => p._id !== id));
      alert("Property declined and deleted successfully!");
    } catch (err) {
      alert(`Error declining property: ${err.message}`);
    }
  };

  if (loading) return <div className="loading">Loading pending properties...</div>;
  if (error) return <div className="error">Error: {error}</div>;

  return (
    <div className="approve-properties-container">
      <Sidebar />
      <div className="approve-properties-page">
        <h1>Approve Pending Properties</h1>
        {properties.length === 0 ? (
          <p>No pending properties for approval.</p>
        ) : (
          <table className="properties-table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Description</th>
                <th>Type</th>
                <th>Price</th>
                <th>Location</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {properties.map((property) => (
                <tr key={property._id}>
                  <td>{property.title}</td>
                  <td>{property.description}</td>
                  <td>{property.type}</td>
                  <td>${property.price.toLocaleString()}</td>
                  <td>{`${property.location.address}, ${property.location.city}, ${property.location.state} ${property.location.zip}`}</td>
                  <td>
                    <button className="approve-btn" onClick={() => handleApprove(property._id)}>
                      Approve
                    </button>
                    <button className="decline-btn" onClick={() => handleDecline(property._id)}>
                      Decline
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

export default ApproveProperties;