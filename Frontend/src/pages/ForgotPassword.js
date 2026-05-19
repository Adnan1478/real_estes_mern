import React, { useState } from "react";
import Header from "../components/Header";
import Footer from "../components/Footer";
import "../components/css/Login.css";

const ForgotPassword = () => {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();

    if (!email) {
      setError("Email is required");
      return;
    }

    setLoading(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch("http://localhost:5050/api/users/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Something went wrong");
      } else {
        setMessage("Password reset request acknowledged. Proceed to reset.");
      }
    } catch (err) {
      setError("Server error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <Header />
      <section className="container">
        <div className="login-container">
          <div className="circle circle-one"></div>
          <div className="form-container">
            <h1 className="opacity">FORGOT PASSWORD</h1>

            {error && <h3 style={{ color: "red" }}>{error}</h3>}
            {message && <h3 style={{ color: "green" }}>{message}</h3>}
            {loading && <h3 style={{ color: "blue" }}>Processing...</h3>}

            <form onSubmit={handleSubmit}>
              <input
                type="email"
                placeholder="Enter your registered email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <button type="submit" className="opacity" disabled={loading}>
                {loading ? "Submitting..." : "SEND RESET REQUEST"}
              </button>
            </form>

            <div className="register-forget opacity">
              <a href="/login">Back to Login</a> | <a href="/reset-password">Go to Reset Password</a>
            </div>
          </div>
          <div className="circle circle-two"></div>
        </div>
      </section>
      <Footer />
    </div>
  );
};

export default ForgotPassword;
