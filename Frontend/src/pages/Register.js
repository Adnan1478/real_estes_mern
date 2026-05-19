import React, { useEffect, useState } from "react";
import Header from "../components/Header";
import Footer from "../components/Footer";
import "../components/css/Login.css";

const RegisterPage = () => {
  const themes = [
    { background: "#1A1A2E", color: "#FFFFFF", primaryColor: "#0F3460" },
    { background: "#461220", color: "#FFFFFF", primaryColor: "#E94560" },
    { background: "#192A51", color: "#FFFFFF", primaryColor: "#967AA1" },
    { background: "#F7B267", color: "#000000", primaryColor: "#F4845F" },
    { background: "#F25F5C", color: "#000000", primaryColor: "#642B36" },
    { background: "#231F20", color: "#FFF", primaryColor: "#BB4430" },
  ];

  const setTheme = (theme) => {
    const root = document.querySelector(":root");
    root.style.setProperty("--background", theme.background);
    root.style.setProperty("--color", theme.color);
    root.style.setProperty("--primary-color", theme.primaryColor);
    root.style.setProperty("--glass-color", theme.glassColor || "#ffffff20");
  };

  useEffect(() => {
    const btnContainer = document.querySelector(".theme-btn-container");
    if (!btnContainer) return;
    btnContainer.innerHTML = "";
    themes.forEach((theme) => {
      const div = document.createElement("div");
      div.className = "theme-btn";
      div.style.cssText =
        `background: ${theme.background}; width: 25px; height: 25px; border-radius: 50%; cursor: pointer;`;
      btnContainer.appendChild(div);
      div.addEventListener("click", () => setTheme(theme));
    });
  }, []);

  // ---------------- State ----------------
  const [user, setUser] = useState({
    username: "",
    email: "",
    password: "",
    contact: "",
  });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const { username, email, password, contact } = user;

  function handleChanges(e) {
    setUser({ ...user, [e.target.name]: e.target.value });
  }

  // ---------------- Submit Handler ----------------
  async function handleSubmit(e) {
    e.preventDefault();

    // frontend validation
    if (!username || !email || !password || !contact) {
      setError("Please enter all the fields");
      setSuccess("");
      return;
    } else if (!email.includes("@") || !email.includes(".")) {
      setError("Please provide a valid email address");
      setSuccess("");
      return;
    } else if (password.length < 6) {
      setError("Password must be at least 6 characters long");
      setSuccess("");
      return;
    } else if (contact.length !== 10 || isNaN(contact)) {
      setError("Contact number must be 10 digits");
      setSuccess("");
      return;
    }

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch("http://localhost:5050/api/users/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, email, password, contact }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Registration failed");
        setSuccess("");
      } else {
        setSuccess("Registration successful!");
        setError("");
        setUser({ username: "", email: "", password: "", contact: "" });
      }
    } catch (err) {
      setError("Server error. Please try again.");
      setSuccess("");
    } finally {
      setLoading(false);
    }
  }

  // ---------------- UI ----------------
  return (
    <div>
      <Header />
      <section className="container">
        <div className="login-container">
          <div className="circle circle-one"></div>
          <div className="form-container">
            <img
              src="https://raw.githubusercontent.com/hicodersofficial/glassmorphism-login-form/master/assets/illustration.png"
              alt="illustration"
              className="illustration"
            />
            <h1 className="opacity">REGISTER</h1>

            {/* Error / Success Messages */}
            {error && <h3 style={{ color: "red" }}>{error}</h3>}
            {success && <h3 style={{ color: "green" }}>{success}</h3>}
            {loading && <h3 style={{ color: "blue" }}>Processing...</h3>}

            <form onSubmit={handleSubmit}>
              <input
                type="text"
                name="username"
                placeholder="USERNAME"
                value={username}
                onChange={handleChanges}
              />
              <input
                type="email"
                name="email"
                placeholder="EMAIL"
                value={email}
                onChange={handleChanges}
              />
              <input
                type="password"
                name="password"
                placeholder="PASSWORD"
                value={password}
                onChange={handleChanges}
              />
              <input
                type="tel"
                name="contact"
                placeholder="CONTACT"
                maxLength={10}
                value={contact}
                onChange={handleChanges}
              />
              <button type="submit" className="opacity" disabled={loading}>
                {loading ? "Submitting..." : "SUBMIT"}
              </button>
            </form>

            <div className="register-forget opacity">
              <a href="login">LOGIN</a>
            </div>
          </div>
          <div className="circle circle-two"></div>
        </div>
        <div className="theme-btn-container"></div>
      </section>
      <br />
      <br />
      <Footer />
    </div>
  );
};

export default RegisterPage;
