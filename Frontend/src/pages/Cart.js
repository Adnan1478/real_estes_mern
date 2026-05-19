import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Header from "../components/Header";
import Footer from "../components/Footer";
import "../components/css/Cart.css";

const Cart = () => {
  const navigate = useNavigate();
  const [cartItems, setCartItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    // Fetch cart items from localStorage
    const savedCart = localStorage.getItem("cartItems");
    if (savedCart) {
      try {
        setCartItems(JSON.parse(savedCart));
      } catch (err) {
        console.error("Error parsing cartItems from localStorage:", err);
        setError("Failed to load cart items.");
      }
    }
    setLoading(false);
  }, []);

  const removeFromCart = (propertyId) => {
    const updatedCart = cartItems.filter((item) => item._id !== propertyId);
    setCartItems(updatedCart);
    localStorage.setItem("cartItems", JSON.stringify(updatedCart));
  };

  const updateQuantity = (propertyId, newQuantity) => {
    if (newQuantity < 1) {
      removeFromCart(propertyId);
      return;
    }
    const updatedCart = cartItems.map((item) =>
      item._id === propertyId ? { ...item, quantity: newQuantity } : item
    );
    setCartItems(updatedCart);
    localStorage.setItem("cartItems", JSON.stringify(updatedCart));
  };

  const calculateTotal = () => {
    return cartItems.reduce((total, item) => total + parseFloat(item.price) * item.quantity, 0);
  };

  const handleCheckout = () => {
    // Check if user is logged in
    const userEmail = localStorage.getItem("userEmail");
    if (!userEmail) {
      console.log("No userEmail found, redirecting to login");
      navigate("/login");
      return;
    }
    // Navigate to checkout page
    console.log("Navigating to checkout with total:", calculateTotal().toFixed(2));
    navigate("/checkout");
  };

  if (loading) return <div className="cart-loading">Loading cart...</div>;
  if (error) return <div className="cart-error">Error: {error}</div>;

  return (
    <div className="cart-page">
      <Header />
      <br /><br /><br /><br />
      <main className="cart-container">
        <h1 className="cart-title">Your Cart</h1>
        {cartItems.length === 0 ? (
          <div className="empty-cart">
            <p>Your cart is empty.</p>
            <button className="continue-shopping-btn" onClick={() => navigate("/products")}>
              Continue Shopping
            </button>
          </div>
        ) : (
          <>
            <div className="cart-items">
              {cartItems.map((item) => (
                <div key={item._id} className="cart-item">
                  <div className="cart-item-image">
                    <img
                      src={
                        item.images && item.images[0]
                          ? `${process.env.PUBLIC_URL}${item.images[0]}`
                          : `${process.env.PUBLIC_URL}/Images/default-property.jpg`
                      }
                      alt={item.title}
                      onError={(e) => {
                        e.target.src = `${process.env.PUBLIC_URL}/Images/default-property.jpg`;
                      }}
                    />
                  </div>
                  <div className="cart-item-details">
                    <h3 className="cart-item-title">{item.title}</h3>
                    <p className="cart-item-description">{item.description}</p>
                    <p className="cart-item-price">${parseFloat(item.price).toLocaleString()}</p>
                    <div className="quantity-controls">
                      <button
                        className="quantity-btn"
                        onClick={() => updateQuantity(item._id, item.quantity - 1)}
                      >
                        -
                      </button>
                      <span className="quantity">{item.quantity}</span>
                      <button
                        className="quantity-btn"
                        onClick={() => updateQuantity(item._id, item.quantity + 1)}
                      >
                        +
                      </button>
                    </div>
                  </div>
                  <div className="cart-item-actions">
                    <button className="remove-btn" onClick={() => removeFromCart(item._id)}>
                      Remove
                    </button>
                    <p className="item-total">
                      Total: ${(parseFloat(item.price) * item.quantity).toLocaleString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
            <div className="cart-summary">
              <h2 className="summary-title">Order Summary</h2>
              <div className="summary-details">
                <p>Subtotal ({cartItems.length} items): ${calculateTotal().toLocaleString()}</p>
                <p className="summary-total">Total: ${calculateTotal().toLocaleString()}</p>
              </div>
              <button className="checkout-btn" onClick={handleCheckout}>
                Proceed to Checkout
              </button>
            </div>
          </>
        )}
      </main>
      <Footer />
    </div>
  );
};

export default Cart;