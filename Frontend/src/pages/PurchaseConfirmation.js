import React from "react";
import { useLocation, useNavigate } from "react-router-dom"; // Corrected import
import Header from "../components/Header";
import Footer from "../components/Footer";
import "../components/css/PurchaseConfirmation.css";

const PurchaseConfirmation = () => {
  const navigate = useNavigate();
  const { state } = useLocation();
  const { orderData } = state || {};

  if (!orderData) {
    return (
      <div className="confirmation-error">
        No order data available. <button onClick={() => navigate("/products")}>Go to Products</button>
      </div>
    );
  }

  const { items, total, createdAt, status, source } = orderData;

  const isAccepted = status === "accepted";

  let congratsMessage = "";
  if (isAccepted) {
    if (source === "rent") {
      congratsMessage = "Fantastic choice! You've secured your new rental haven! 🏠🎉 Dive into comfortable living – reach out to support for your lease agreement!";
    } else {
      congratsMessage = "Congratulations! You've just become the proud owner of this magnificent property! 🏡✨ Your dream home awaits – contact support for your official deeds!";
    }
  }

  return (
    <div className={`confirmation-page ${isAccepted ? "accepted" : ""}`}>
      <Header />
      <br /><br /><br /><br />
      <main className="confirmation-container">
        <h1 className="confirmation-title">Purchase Confirmation</h1>
        <div className="confirmation-content">
          <p className="confirmation-date">Date: {new Date(createdAt).toLocaleString()}</p>
          <h2 className="confirmation-subtitle">Order Details</h2>
          <div className="documents">
            {items.map((item, index) => (
              <div key={item.propertyId} className={`document-card ${isAccepted ? "document-card-accepted" : ""}`}>
                <h3 className="document-title">Property Document #{index + 1}</h3>
                <p><strong>Title:</strong> {item.title}</p>
                <p><strong>Price:</strong> ${item.price.toLocaleString()}</p>
                <p><strong>Quantity:</strong> {item.quantity}</p>
                <p><strong>Subtotal:</strong> ${(item.price * item.quantity).toLocaleString()}</p>
                <p className={`document-note ${isAccepted ? "document-note-accepted" : ""}`}>
                  {isAccepted
                    ? congratsMessage
                    : "This is a temporary document. Please contact support for official paperwork."}
                </p>
              </div>
            ))}
          </div>
          <div className="confirmation-summary">
            <p><strong>Total Amount:</strong> ${total.toLocaleString()}</p>
            <button className="continue-btn" onClick={() => navigate("/products")}>
              Continue Shopping
            </button>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default PurchaseConfirmation;