import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Header from "../components/Header";
import Footer from "../components/Footer";
import "../components/css/Product.css";

const ProductPage = () => {
  const [properties, setProperties] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [selectedProperty, setSelectedProperty] = useState(null);
  const [viewingDate, setViewingDate] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [feedbackMessage, setFeedbackMessage] = useState("");
  const [feedbackRating, setFeedbackRating] = useState(5);
  const [viewingRequests, setViewingRequests] = useState([]);
  const [selectedViewingRequest, setSelectedViewingRequest] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchProperties = async () => {
      try {
        const res = await fetch("http://localhost:5050/api/properties");
        if (!res.ok) {
          throw new Error(`HTTP error! Status: ${res.status}`);
        }
        const data = await res.json();
        // Filter to show only admin-approved properties
        setProperties(data.filter(property => property.approvedByAdmin === true));
      } catch (error) {
        console.error("Error fetching properties:", error);
        alert("Failed to load properties. Please try again later.");
      }
    };

    const fetchViewingRequests = async () => {
      const userEmail = localStorage.getItem("userEmail");
      if (!userEmail) return;

      try {
        const res = await fetch(`http://localhost:5050/api/viewingRequests/user/${userEmail}`);
        if (!res.ok) {
          throw new Error(`HTTP error! Status: ${res.status}`);
        }
        const data = await res.json();
        setViewingRequests(data);
      } catch (error) {
        console.error("Error fetching viewing requests:", error);
      }
    };

    fetchProperties();
    fetchViewingRequests();
  }, []);

  const handleInquireClick = (property) => {
    const userEmail = localStorage.getItem("userEmail");
    if (!userEmail) {
      navigate("/login");
      return;
    }
    setSelectedProperty(property);
    setViewingDate("");
    setErrorMessage("");
    setShowModal(true);
  };

  const handleSubmitViewing = async () => {
    if (!viewingDate) {
      setErrorMessage("Please select a preferred viewing date.");
      return;
    }

    const selectedDate = new Date(viewingDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (selectedDate < today) {
      setErrorMessage("Viewing date cannot be in the past.");
      return;
    }

    const userEmail = localStorage.getItem("userEmail");
    if (!userEmail) {
      navigate("/login");
      setShowModal(false);
      return;
    }

    try {
      const res = await fetch("http://localhost:5050/api/viewingRequests", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userEmail,
          propertyId: selectedProperty._id,
          propertyTitle: selectedProperty.title,
          viewingDate,
          status: "pending",
        }),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || `HTTP error! Status: ${res.status}`);
      }

      const data = await res.json();
      alert("Viewing request submitted successfully! An admin will review it soon.");
      setViewingRequests([
        ...viewingRequests,
        {
          userEmail,
          propertyId: selectedProperty._id,
          propertyTitle: selectedProperty.title,
          viewingDate,
          status: "pending",
        },
      ]);
      setShowModal(false);
      setErrorMessage("");
    } catch (error) {
      console.error("Error submitting viewing request:", error);
      setErrorMessage(`Failed to submit viewing request: ${error.message}`);
    }
  };

  const handleFeedbackClick = (property) => {
    const userEmail = localStorage.getItem("userEmail");
    if (!userEmail) {
      navigate("/login");
      return;
    }

    // Find the approved viewing request for this property
    const approvedRequest = viewingRequests.find(
      request => 
        request.propertyId === property._id && 
        request.status === "approved" &&
        !request.feedbackUser // Only show feedback modal if feedback hasn't been given yet
    );

    if (approvedRequest) {
      setSelectedViewingRequest(approvedRequest);
      setSelectedProperty(property);
      setFeedbackMessage("");
      setFeedbackRating(5);
      setShowFeedbackModal(true);
    }
  };

  const handleSubmitFeedback = async () => {
    if (!feedbackMessage.trim()) {
      alert("Please provide feedback message.");
      return;
    }

    try {
      const res = await fetch(`http://localhost:5050/api/viewingRequests/${selectedViewingRequest._id}/feedback`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          feedbackUser: feedbackMessage,
          rating: feedbackRating,
        }),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || `HTTP error! Status: ${res.status}`);
      }

      const data = await res.json();
      alert("Thank you for your feedback!");
      
      // Update the viewing requests state
      setViewingRequests(prevRequests => 
        prevRequests.map(request => 
          request._id === selectedViewingRequest._id 
            ? { ...request, feedbackUser: feedbackMessage, rating: feedbackRating }
            : request
        )
      );
      
      setShowFeedbackModal(false);
      setSelectedViewingRequest(null);
    } catch (error) {
      console.error("Error submitting feedback:", error);
      alert(`Failed to submit feedback: ${error.message}`);
    }
  };

  const addToCart = (property) => {
    const userEmail = localStorage.getItem("userEmail");
    if (!userEmail) {
      navigate("/login");
      return;
    }

    const savedCart = localStorage.getItem("cartItems");
    const cartItems = savedCart ? JSON.parse(savedCart) : [];

    const existingItem = cartItems.find((item) => item._id === property._id);
    if (existingItem) {
      existingItem.quantity = (existingItem.quantity || 1) + 1;
    } else {
      cartItems.push({ ...property, quantity: 1 });
    }

    localStorage.setItem("cartItems", JSON.stringify(cartItems));
    alert(`${property.title} added to cart!`);
  };

  const isPendingRequest = (propertyId) => {
    return viewingRequests.some(
      (request) => request.propertyId === propertyId && request.status === "pending"
    );
  };

  const isApprovedRequest = (propertyId) => {
    const approvedRequest = viewingRequests.find(
      (request) => 
        request.propertyId === propertyId && 
        request.status === "approved" &&
        !request.feedbackUser // Only show feedback button if feedback hasn't been given
    );
    return approvedRequest;
  };

  const hasGivenFeedback = (propertyId) => {
    const request = viewingRequests.find(
      (request) => 
        request.propertyId === propertyId && 
        request.status === "approved" &&
        request.feedbackUser
    );
    return request;
  };

  const getAssignedAgent = (propertyId) => {
    const request = viewingRequests.find(
      (request) =>
        request.propertyId === propertyId &&
        request.status === "approved" &&
        request.assignedAgent
    );
    return request ? request.assignedAgent : null;
  };

  const defaultImage = `${process.env.PUBLIC_URL}/images/default-property.jpg`;

  const heroStyle = {
    backgroundImage: `url(${process.env.PUBLIC_URL}/images/building01.jpg)`,
  };

  return (
    <div className="product-page">
      <Header />

      
      <section className="hero-section" style={heroStyle}>
        <div className="hero-overlay">
          <h1 className="hero-title">Discover Your Dream Property</h1>
          <p className="hero-subtitle">
            Explore our exquisite collection of luxury homes tailored for you.
          </p>
        </div>
      </section>

      {/* Section Heading */}
      <section className="section-header text-center">
        <h1 className="product-heading">Our Exquisite Properties</h1>
        <p className="product-subheading">
          Handpicked homes designed to inspire and elevate your lifestyle.
        </p>
      </section>

      <br /><br /><br /><br /><br />
      <br /><br /><br /><br /><br /><br /><br /><br /><br /><br /><br /><br />

      {/* Property Grid */}
      <main className="container py-5">
        <div className="row g-4">
          {properties.length > 0 ? (
            properties.map((property) => (
              <div key={property._id} className="col-lg-4 col-md-6">
                <div className="property-card">
                  <div className="property-image">
                    <img
                      src={
                        property.images && property.images[0]
                          ? `${process.env.PUBLIC_URL}${property.images[0]}`
                          : defaultImage
                      }
                      alt={property.title}
                      className="property-img"
                      onError={(e) => {
                        e.target.src = defaultImage;
                      }}
                    />
                  </div>
                  <div className="property-body">
                    <h5 className="property-title">{property.title}</h5>
                    <p className="property-details">{property.description}</p>
                    <p className="property-desc">${property.price.toLocaleString()}</p>
                    {getAssignedAgent(property._id) && (
                      <p className="agent-assigned">
                        Agent Assigned: {getAssignedAgent(property._id)}
                      </p>
                    )}
                    <div className="property-buttons">
                      <button
                        className="inquire-btn"
                        onClick={() => addToCart(property)}
                      >
                        Add to Cart
                      </button>
                      &nbsp;&nbsp;
                      {hasGivenFeedback(property._id) ? (
                        <button className="inquire-btn feedback-given-btn" disabled>
                          Feedback Given
                        </button>
                      ) : isApprovedRequest(property._id) ? (
                        <button
                          className="inquire-btn feedback-btn"
                          onClick={() => handleFeedbackClick(property)}
                        >
                          Give Feedback
                        </button>
                      ) : getAssignedAgent(property._id) ? (
                        <button className="inquire-btn assigned-btn" disabled>
                          Agent Assigned
                        </button>
                      ) : (
                        <button
                          className={`inquire-btn ${isPendingRequest(property._id) ? "pending-btn" : ""}`}
                          onClick={() => handleInquireClick(property)}
                          disabled={isPendingRequest(property._id)}
                        >
                          {isPendingRequest(property._id) ? "Viewing Pending" : "Request a Viewing"}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <p className="text-center">Loading properties...</p>
          )}
        </div>
      </main>

      {/* Viewing Request Modal */}
      {showModal && (
        <div
          className="modal"
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(0, 0, 0, 0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000,
          }}
        >
          <div
            className="modal-content"
            style={{
              background: "white",
              padding: "20px",
              borderRadius: "5px",
              width: "400px",
              maxWidth: "90%",
            }}
          >
            <h2 style={{ color: "black" }}>Request Viewing for {selectedProperty?.title}</h2>
            {errorMessage && (
              <p style={{ color: "red", marginBottom: "10px" }}>{errorMessage}</p>
            )}
            <label htmlFor="viewingDate" style={{ color: "black" }}>
              Preferred Viewing Date:
            </label>
            <input
              type="date"
              id="viewingDate"
              value={viewingDate}
              onChange={(e) => setViewingDate(e.target.value)}
              min={new Date().toISOString().split("T")[0]}
              style={{ display: "block", margin: "10px 0", width: "100%" }}
            />
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <button
                onClick={handleSubmitViewing}
                style={{
                  padding: "10px",
                  background: "#007bff",
                  color: "white",
                  border: "none",
                  borderRadius: "5px",
                }}
              >
                Submit
              </button>
              <button
                onClick={() => {
                  setShowModal(false);
                  setErrorMessage("");
                }}
                style={{
                  padding: "10px",
                  background: "#6c757d",
                  color: "white",
                  border: "none",
                  borderRadius: "5px",
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Feedback Modal */}
      {showFeedbackModal && (
        <div
          className="modal"
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(0, 0, 0, 0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000,
          }}
        >
          <div
            className="modal-content"
            style={{
              background: "white",
              padding: "20px",
              borderRadius: "5px",
              width: "500px",
              maxWidth: "90%",
            }}
          >
            <h2 style={{ color: "black" }}>Provide Feedback for {selectedProperty?.title}</h2>
            <p style={{ color: "black", marginBottom: "15px" }}>
              Thank you for viewing this property! Please share your experience.
            </p>
            
            <div style={{ marginBottom: "15px" }}>
              <label htmlFor="feedbackRating" style={{ color: "black", display: "block", marginBottom: "5px" }}>
                Rating:
              </label>
              <select
                id="feedbackRating"
                value={feedbackRating}
                onChange={(e) => setFeedbackRating(parseInt(e.target.value))}
                style={{ display: "block", width: "100%", padding: "8px", borderRadius: "4px", border: "1px solid #ccc" }}
              >
                <option value={5}>5 Stars - Excellent</option>
                <option value={4}>4 Stars - Very Good</option>
                <option value={3}>3 Stars - Good</option>
                <option value={2}>2 Stars - Fair</option>
                <option value={1}>1 Star - Poor</option>
              </select>
            </div>

            <div style={{ marginBottom: "15px" }}>
              <label htmlFor="feedbackMessage" style={{ color: "black", display: "block", marginBottom: "5px" }}>
                Your Feedback:
              </label>
              <textarea
                id="feedbackMessage"
                value={feedbackMessage}
                onChange={(e) => setFeedbackMessage(e.target.value)}
                placeholder="Share your experience with the property viewing..."
                rows="4"
                style={{ 
                  display: "block", 
                  width: "100%", 
                  padding: "8px", 
                  borderRadius: "4px", 
                  border: "1px solid #ccc",
                  resize: "vertical"
                }}
              />
            </div>

            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <button
                onClick={handleSubmitFeedback}
                style={{
                  padding: "10px 20px",
                  background: "#28a745",
                  color: "white",
                  border: "none",
                  borderRadius: "5px",
                }}
              >
                Submit Feedback
              </button>
              <button
                onClick={() => {
                  setShowFeedbackModal(false);
                  setSelectedViewingRequest(null);
                }}
                style={{
                  padding: "10px 20px",
                  background: "#6c757d",
                  color: "white",
                  border: "none",
                  borderRadius: "5px",
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
      <br /><br /><br /><br /><br /><br /><br /><br /><br /><br /><br /><br />
      <br /><br /><br /><br /><br /><br /><br />

      <Footer />
    </div>
  );
};

export default ProductPage;