import React, { useState } from "react";
import Header from "../components/Header";
import Footer from "../components/Footer";
import "../components/css/Login.css";

const ResetPasswordPage = () => {
  const [email, setEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();

    if (!email || !newPassword) {
      setError("All fields are required");
      return;
    }

    setLoading(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch("http://localhost:5050/api/users/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, newPassword }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Something went wrong");
      } else {
        setMessage("Password has been reset successfully. You can now login.");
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
            <h1 className="opacity">RESET PASSWORD</h1>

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
              <input
                type="password"
                placeholder="Enter new password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
              <button type="submit" className="opacity" disabled={loading}>
                {loading ? "Submitting..." : "RESET PASSWORD"}
              </button>
            </form>

            <div className="register-forget opacity">
              <a href="/login">Back to Login</a>
            </div>
          </div>
          <div className="circle circle-two"></div>
        </div>
      </section>
      <Footer />
    </div>
  );
};

export default ResetPasswordPage;
