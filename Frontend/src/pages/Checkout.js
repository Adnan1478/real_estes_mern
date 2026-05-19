import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Header from "../components/Header";
import Footer from "../components/Footer";
import "../components/css/Checkout.css";

const Checkout = () => {
  const navigate = useNavigate();
  const [cartItems, setCartItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [formData, setFormData] = useState({
    fullName: "",
    address: "",
    city: "",
    postalCode: "",
    country: "",
  });
  const [formErrors, setFormErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const userEmail = localStorage.getItem("userEmail");

  useEffect(() => {
    if (!userEmail) {
      console.log("No userEmail found in localStorage, redirecting to login");
      navigate("/login");
      return;
    }

    const savedCart = localStorage.getItem("cartItems");
    if (savedCart) {
      try {
        setCartItems(JSON.parse(savedCart));
      } catch (err) {
        console.error("Error parsing cartItems from localStorage:", err);
        setError("Failed to load cart items.");
      }
    } else {
      setError("No items in cart.");
    }
    setLoading(false);
  }, [navigate, userEmail]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    validateField(name, value);
  };

  const validateField = (name, value) => {
    const errors = { ...formErrors };
    switch (name) {
      case "fullName":
        errors.fullName = !value ? "Full Name is required." : "";
        break;
      case "address":
        errors.address = !value ? "Address is required." : "";
        break;
      case "city":
        errors.city = !value ? "City is required." : "";
        break;
      case "postalCode":
        errors.postalCode = !value ? "Postal Code is required." : "";
        break;
      case "country":
        errors.country = !value ? "Country is required." : "";
        break;
      default:
        break;
    }
    setFormErrors(errors);
  };

  const calculateTotal = () => {
    return cartItems.reduce((total, item) => total + parseFloat(item.price) * item.quantity, 0);
  };

  const loadRazorpay = () => {
    return new Promise((resolve) => {
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => {
        resolve(true);
      };
      script.onerror = () => {
        resolve(false);
      };
      document.body.appendChild(script);
    });
  };

  const handleCheckoutSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    const allErrors = {};
    Object.keys(formData).forEach((key) => validateField(key, formData[key]));
    if (Object.values(formErrors).some((error) => error)) {
      setIsSubmitting(false);
      return;
    }

    const res = await loadRazorpay();

    if (!res) {
      setError("Razorpay SDK failed to load. Are you online?");
      setIsSubmitting(false);
      return;
    }

    try {
      const totalAmount = calculateTotal();
      
      // Fetch Razorpay Key
      const keyRes = await fetch("http://localhost:5050/api/razorpay/key");
      const { key } = await keyRes.json();

      // Create Razorpay Order
      const result = await fetch("http://localhost:5050/api/razorpay/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: totalAmount }),
      });

      if (!result.ok) throw new Error("Failed to create Razorpay order");
      const orderData = await result.json();

      const options = {
        key: key, // Use key fetched from backend
        amount: orderData.amount,
        currency: orderData.currency,
        name: "Real Estate Inc.",
        description: "Property Purchase/Lease Transaction",
        order_id: orderData.id,
        handler: async function (response) {
          // On successful payment
          try {
            const verifyRes = await fetch("http://localhost:5050/api/razorpay/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              }),
            });
            
            const verifyData = await verifyRes.json();
            if (verifyRes.ok) {
              // Complete order on backend
              const finalOrderData = {
                userEmail,
                items: cartItems.map((item) => ({
                  propertyId: item._id,
                  title: item.title,
                  price: parseFloat(item.price),
                  quantity: item.quantity,
                })),
                shipping: {
                  fullName: formData.fullName,
                  address: formData.address,
                  city: formData.city,
                  postalCode: formData.postalCode,
                  country: formData.country,
                },
                payment: {
                  cardNumber: "Razorpay", // Mocked to satisfy backend constraints if they exist
                  expiryDate: "12/99",
                  razorpayPaymentId: response.razorpay_payment_id
                },
                total: totalAmount,
                status: "paid",
                createdAt: new Date(),
              };

              const createOrderRes = await fetch("http://localhost:5050/api/orders", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(finalOrderData),
              });
              
              if (!createOrderRes.ok) throw new Error("Failed to save order");

              setCartItems([]);
              localStorage.removeItem("cartItems");
              navigate("/purchase-confirmation", { state: { orderData: finalOrderData } });
            } else {
              setError("Payment verification failed");
            }
          } catch (err) {
            console.error(err);
            setError("Error processing order after payment.");
          }
        },
        prefill: {
          name: formData.fullName,
          email: userEmail,
        },
        theme: {
          color: "#000",
        },
      };

      const paymentObject = new window.Razorpay(options);
      paymentObject.open();
    } catch (err) {
      console.error("Error initiating payment:", err);
      setError(err.message || "Failed to initiate payment. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) return <div className="checkout-loading">Loading checkout...</div>;
  if (error) return <div className="checkout-error">Error: {error}</div>;

  return (
    <div className="checkout-page">
      <Header />
      <br /><br /><br /><br />
      <main className="checkout-container">
        <h1 className="checkout-title">Secure Checkout</h1>
        {cartItems.length === 0 ? (
          <div className="empty-cart">
            <p>Your cart is empty. Start shopping now!</p>
            <button className="continue-shopping-btn" onClick={() => navigate("/products")}>
              Shop Now
            </button>
          </div>
        ) : (
          <>
            <div className="checkout-progress">
              <span>Cart</span> <span>&gt;</span> <span className="active">Checkout</span> <span>&gt;</span> <span>Confirmation</span>
            </div>
            <div className="checkout-content">
              <div className="order-details">
                <h2 className="section-title">Order Summary</h2>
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
                          loading="lazy"
                        />
                      </div>
                      <div className="cart-item-details">
                        <h3 className="cart-item-title">{item.title}</h3>
                        <p className="cart-item-price">${parseFloat(item.price).toLocaleString()}</p>
                        <p className="cart-item-quantity">Qty: {item.quantity}</p>
                        <p className="cart-item-total">Subtotal: ${(parseFloat(item.price) * item.quantity).toLocaleString()}</p>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="order-summary">
                  <p>Subtotal ({cartItems.length} item{cartItems.length > 1 ? "s" : ""}): ${calculateTotal().toLocaleString()}</p>
                  <p className="summary-total">Total: ${calculateTotal().toLocaleString()}</p>
                </div>
              </div>
              <div className="checkout-form">
                <h1 className="section-title">Shipping & Payment</h1>
                {Object.values(formErrors).some((error) => error) && (
                  <div className="text-danger">Please correct the errors below.</div>
                )}
                <form onSubmit={handleCheckoutSubmit}>
                  <div className="form-group">
                    <label htmlFor="fullName">Full Name *</label>
                    <input
                      type="text"
                      id="fullName"
                      name="fullName"
                      value={formData.fullName}
                      onChange={handleInputChange}
                      aria-invalid={!!formErrors.fullName}
                      aria-describedby="fullName-error"
                      required
                    />
                    {formErrors.fullName && <span id="fullName-error" className="error-message">{formErrors.fullName}</span>}
                  </div>
                  <div className="form-group">
                    <label htmlFor="address">Address *</label>
                    <input
                      type="text"
                      id="address"
                      name="address"
                      value={formData.address}
                      onChange={handleInputChange}
                      aria-invalid={!!formErrors.address}
                      aria-describedby="address-error"
                      required
                    />
                    {formErrors.address && <span id="address-error" className="error-message">{formErrors.address}</span>}
                  </div>
                  <div className="form-group">
                    <label htmlFor="city">City *</label>
                    <input
                      type="text"
                      id="city"
                      name="city"
                      value={formData.city}
                      onChange={handleInputChange}
                      aria-invalid={!!formErrors.city}
                      aria-describedby="city-error"
                      required
                    />
                    {formErrors.city && <span id="city-error" className="error-message">{formErrors.city}</span>}
                  </div>
                  <div className="form-group">
                    <label htmlFor="postalCode">Postal Code *</label>
                    <input
                      type="text"
                      id="postalCode"
                      name="postalCode"
                      value={formData.postalCode}
                      onChange={handleInputChange}
                      aria-invalid={!!formErrors.postalCode}
                      aria-describedby="postalCode-error"
                      required
                    />
                    {formErrors.postalCode && <span id="postalCode-error" className="error-message">{formErrors.postalCode}</span>}
                  </div>
                  <div className="form-group">
                    <label htmlFor="country">Country *</label>
                    <input
                      type="text"
                      id="country"
                      name="country"
                      value={formData.country}
                      onChange={handleInputChange}
                      aria-invalid={!!formErrors.country}
                      aria-describedby="country-error"
                      required
                    />
                    {formErrors.country && <span id="country-error" className="error-message">{formErrors.country}</span>}
                  </div>
                  <div className="form-buttons">
                    <button type="submit" className="submit-btn" disabled={isSubmitting}>
                      {isSubmitting ? "Processing..." : "Pay with Razorpay"}
                    </button>
                    <button
                      type="button"
                      className="cancel-btn"
                      onClick={() => navigate("/cart")}
                      disabled={isSubmitting}
                    >
                      Return to Cart
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </>
        )}
      </main>
      <Footer />
    </div>
  );
};

export default Checkout;