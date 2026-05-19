import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "../../components/css/Admin.css";
import Sidebar from "./Sidebar";

const ManagePayments = () => {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedDetails, setSelectedDetails] = useState(null);
  const [formData, setFormData] = useState({
    status: "",
    source: "",
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);

        // Fetch all orders
        console.log("Fetching orders from http://localhost:5050/api/orders");
        const ordersResponse = await fetch("http://localhost:5050/api/orders", {
          method: "GET",
          headers: { "Content-Type": "application/json" },
        });
        console.log("Orders response status:", ordersResponse.status);
        console.log("Orders response headers:", [...ordersResponse.headers]);

        if (!ordersResponse.ok) {
          const errorText = await ordersResponse.text();
          throw new Error(`HTTP error! status: ${ordersResponse.status}, message: ${errorText || "Unknown error"}`);
        }

        const ordersData = await ordersResponse.json();
        console.log("Orders data length:", ordersData.length);
        console.log("Orders data:", JSON.stringify(ordersData, null, 2));
        setOrders(ordersData);
      } catch (err) {
        console.error("Error fetching data:", err);
        setError(`Failed to load data: ${err.message}`);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleEdit = (order) => {
    console.log("Editing order:", JSON.stringify(order, null, 2));
    setSelectedOrder(order);
    setFormData({
      status: order.status || "processing",
      source: order.source || "",
    });
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedOrder) {
      alert("Please select an order to update.");
      return;
    }

    if (formData.status === "accepted" && !formData.source) {
      alert("Please select transaction type for accepted order.");
      return;
    }

    try {
      const payload = {
        status: formData.status,
        ...(formData.source && { source: formData.source }),
      };
      console.log("Submitting update for order ID:", selectedOrder._id, "Payload:", JSON.stringify(payload, null, 2));

      const response = await fetch(
        `http://localhost:5050/api/orders/${selectedOrder._id}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to update order: ${errorText || "Server error"}`);
      }

      const updatedOrder = await response.json();
      console.log("Update response:", JSON.stringify(updatedOrder, null, 2));

      setOrders((prev) =>
        prev.map((o) => (o._id.toString() === selectedOrder._id.toString() ? { ...o, ...payload } : o))
      );

      if (formData.status === "accepted") {
        // Add to finances
        const currentDate = new Date();
        const month = currentDate.toLocaleString('default', { month: 'long' });
        const year = currentDate.getFullYear();
        const currentMonth = `${month} ${year}`;

        const properties = selectedOrder.items.map((item) => ({
          propertyId: item.propertyId || "unknown",
          title: item.title,
          profit: item.price * item.quantity,
          type: item.type || "property",
          source: formData.source,
          userId: selectedOrder.userId || selectedOrder.userEmail,
        }));

        const profitToAdd = selectedOrder.total;

        const financePayload = {
          month: currentMonth,
          profit: profitToAdd,
          properties: properties,
        };

        console.log("Submitting finance data:", JSON.stringify(financePayload, null, 2));

        const financeResponse = await fetch("http://localhost:5050/api/finances", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(financePayload),
        });

        if (!financeResponse.ok) {
          const errorText = await financeResponse.text();
          throw new Error(`Failed to add to finances: ${errorText || "Server error"}`);
        }

        console.log("Finance update successful");
      }

      setSelectedOrder(null);
      setFormData({ status: "", source: "" });
      alert("Order updated successfully");
    } catch (err) {
      console.error("Error updating order:", err);
      setError(`Failed to update order: ${err.message}`);
    }
  };

  const handleClearForm = () => {
    console.log("Clearing form");
    setSelectedOrder(null);
    setFormData({ status: "", source: "" });
  };

  const handleDelete = async (order) => {
    if (window.confirm(`Are you sure you want to delete order for ${order.items[0]?.title || "Unknown Property"}?`)) {
      try {
        console.log("Deleting order ID:", order._id);
        const response = await fetch(`http://localhost:5050/api/orders/${order._id}`, {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
        });

        if (!response.ok) {
          const errorText = await response.text();
          throw new Error(`Failed to delete order: ${errorText || "Server error"}`);
        }

        console.log("Delete response:", response.status);
        setOrders((prev) => prev.filter((o) => o._id.toString() !== order._id.toString()));
        alert("Order deleted successfully");
      } catch (err) {
        console.error("Error deleting order:", err);
        setError(`Failed to delete order: ${err.message}`);
      }
    }
  };

  const handleViewDetails = (order) => {
    setSelectedDetails(order);
    setShowDetailsModal(true);
  };

  const handleCloseDetailsModal = () => {
    setShowDetailsModal(false);
    setSelectedDetails(null);
  };

  const pendingOrders = orders.filter(order => order.status !== "accepted");

  if (loading) return <div className="loading">Loading orders...</div>;

  return (
    <div className="admin-dashboard">
      <Sidebar />
      <main className="main-content manage-layout">
        <section className="left-section">
          <header className="dashboard-header">
            <h1 className="dashboard-title">Manage Payments</h1>
            <p className="subtitle">View, edit, and manage all payments and orders.</p>
          </header>
          {error && <div className="error">{error}</div>}
          {pendingOrders.length === 0 && !error && <div className="info">No orders found.</div>}
          <table className="products-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Property Title</th>
                <th>User Email</th>
                <th>Total</th>
                <th>Status</th>
                <th>Created At</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {pendingOrders.map((order, index) => (
                <tr key={order._id.toString()}>
                  <td className="table-cell">{index + 1}</td>
                  <td className="table-cell">{order.items[0]?.title || "Unknown Property"}</td>
                  <td className="table-cell">{order.userEmail}</td>
                  <td className="table-cell">${order.total}</td>
                  <td className="table-cell">{order.status}</td>
                  <td className="table-cell">{new Date(order.createdAt).toLocaleString()}</td>
                  <td className="table-cell actions-cell">
                    <div className="action-buttons">
                      <button className="action-btn" onClick={() => handleEdit(order)}>
                        Edit
                      </button>
                      <button
                        className="action-btn feedback-btn"
                        onClick={() => handleViewDetails(order)}
                      >
                        View 
                      </button>
                      <button
                        className="action-btn delete-btn"
                        onClick={() => handleDelete(order)}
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
            {selectedOrder ? `Edit Order: ${selectedOrder.items[0]?.title || "Unknown Property"}` : "Edit Order"}
          </h2>
          <form onSubmit={handleSubmit} className="edit-form">
            <div className="form-group">
              <label htmlFor="userEmail">User Email</label>
              <input
                type="email"
                id="userEmail"
                value={selectedOrder?.userEmail || ""}
                disabled
              />
            </div>
            <div className="form-group">
              <label htmlFor="total">Total</label>
              <input
                type="text"
                id="total"
                value={selectedOrder ? `$${selectedOrder.total}` : ""}
                disabled
              />
            </div>
            <div className="form-group">
              <label htmlFor="createdAt">Created At</label>
              <input
                type="text"
                id="createdAt"
                value={selectedOrder ? new Date(selectedOrder.createdAt).toLocaleString() : ""}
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
                <option value="processing">Processing</option>
                <option value="accepted">Accepted</option>
              </select>
            </div>
            {formData.status === "accepted" && (
              <div className="form-group">
                <label htmlFor="source">Transaction Type</label>
                <select
                  id="source"
                  name="source"
                  value={formData.source}
                  onChange={handleInputChange}
                  required
                >
                  <option value="">Select</option>
                  <option value="rent">Rent</option>
                  <option value="sold">Sold</option>
                </select>
              </div>
            )}
            <div className="form-actions">
              <button type="submit" className="action-btn">
                Update Order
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

      {/* Details Modal */}
      {showDetailsModal && selectedDetails && (
        <div className="modal-overlay" onClick={handleCloseDetailsModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Order Details</h2>
              <button className="close-btn" onClick={handleCloseDetailsModal}>
                ×
              </button>
            </div>
            <div className="modal-body">
              <div className="feedback-info">
                <div className="info-item">
                  <strong>Order ID:</strong> {selectedDetails._id}
                </div>
                <div className="info-item">
                  <strong>User Email:</strong> {selectedDetails.userEmail}
                </div>
                <div className="info-item">
                  <strong>Total:</strong> ${selectedDetails.total}
                </div>
                <div className="info-item">
                  <strong>Status:</strong> {selectedDetails.status}
                </div>
                <div className="info-item">
                  <strong>Source:</strong> {selectedDetails.source || "N/A"}
                </div>
                <div className="info-item">
                  <strong>Created At:</strong> {new Date(selectedDetails.createdAt).toLocaleString()}
                </div>
              </div>

              <div className="feedback-detail">
                <h3>Items</h3>
                <ul className="items-list">
                  {selectedDetails.items.map((item, idx) => (
                    <li key={idx}>
                      {item.title} - Quantity: {item.quantity} - Price: ${item.price}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="feedback-detail">
                <h3>Shipping</h3>
                <div className="feedback-content">
                  <p>Full Name: {selectedDetails.shipping.fullName}</p>
                  <p>Address: {selectedDetails.shipping.address}, {selectedDetails.shipping.city}, {selectedDetails.shipping.postalCode}, {selectedDetails.shipping.country}</p>
                </div>
              </div>

              <div className="feedback-detail">
                <h3>Payment</h3>
                <div className="feedback-content">
                  <p>Last Four Digits: {selectedDetails.payment.lastFour}</p>
                  <p>Expiry Date: {selectedDetails.payment.expiryDate}</p>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="close-modal-btn" onClick={handleCloseDetailsModal}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManagePayments;