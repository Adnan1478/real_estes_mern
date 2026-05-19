import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Header from "../components/Header";
import Footer from "../components/Footer";
import "../components/css/Purchased.css";

const Purchased = () => {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const userEmail = localStorage.getItem("userEmail");

  // Check if the user is authorized and fetch orders
  useEffect(() => {
  

    const fetchOrders = async () => {
      try {
        const response = await fetch(`http://localhost:5050/api/orders?userEmail=${encodeURIComponent(userEmail)}`, {
          method: "GET",
          headers: { "Content-Type": "application/json" },
        });

        if (!response.ok) {
          const errorText = await response.text();
          throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`);
        }

        const data = await response.json();
        if (!data || data.length === 0) {
          setOrders([]);
        } else {
          setOrders(data);
        }
      } catch (err) {
        setError(`Failed to load purchased items. Please try again. Details: ${err.message}`);
        console.error("Fetch error:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();
  }, [navigate, userEmail]);

  if (loading) return <div className="purchased-loading">Loading purchased items...</div>;
  if (error) return <div className="purchased-error">Error: {error}</div>;

  const handleViewDocument = (order) => {
    navigate("/purchase-confirmation", { state: { orderData: order } });
  };

  return (
    <div className="purchased-page">
      <Header />
      <br /><br /><br /><br />
      <main className="purchased-container">
        <h1 className="purchased-title">Purchased Properties</h1>
        <div className="purchased-content">
          <table className="purchased-table">
            <thead>
              <tr>
                <th>Property Title</th>
                <th>Price</th>
                <th>Quantity</th>
                <th>Total</th>
                <th>Status</th>
                <th>Date</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) =>
                order.items.map((item, index) => (
                  <tr key={`${order._id}-${item.propertyId}-${index}`}>
                    <td>{item.title}</td>
                    <td>${item.price.toLocaleString()}</td>
                    <td>{item.quantity}</td>
                    <td>${(item.price * item.quantity).toLocaleString()}</td>
                    <td>{order.status}</td>
                    <td>{new Date(order.createdAt).toLocaleDateString()}</td>
                    <td>
                      <button
                        className="view-document-btn"
                        onClick={() => handleViewDocument(order)}
                      >
                        View Document
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          {orders.length === 0 && <p className="no-purchases">No properties purchased or rented yet.</p>}
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Purchased;