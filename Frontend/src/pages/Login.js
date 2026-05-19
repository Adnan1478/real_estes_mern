import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Header from "../components/Header";
import Footer from "../components/Footer";
import "../components/css/Login.css";

const Login = () => {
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
      div.style.cssText = `background: ${theme.background}; width: 25px; height: 25px; border-radius: 50%; cursor: pointer;`;
      btnContainer.appendChild(div);
      div.addEventListener("click", () => setTheme(theme));
    });
  }, []);

  const [user, setUser] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { email, password } = user;
  const navigate = useNavigate();

  const handleChanges = (e) => {
    setUser({ ...user, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!email || !password) {
      setError("Please fill in all fields");
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setError("Please provide a valid email address");
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters long");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await fetch("http://localhost:5050/api/users/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Invalid email or password");
        return;
      }

      localStorage.setItem("token", data.token);
      localStorage.setItem("userName", data.user.name || "");
      localStorage.setItem("userEmail", data.user.email || "");
      localStorage.setItem("userRole", data.user.role || "");
      localStorage.setItem("phone", data.user.phone || "");

      console.log("Login successful:", {
        email: data.user.email,
        name: data.user.name,
        role: data.user.role,
        phone: data.user.phone,
        token: data.token,
      });

      if (data.user.role === "user") {
        navigate("/");
      } else if (data.user.role === "agent") {
        navigate("/agent/dashboard");
      } else if (data.user.role === "admin") {
        navigate("/admin");
      } else {
        setError("Unknown user role. Please contact support.");
      }
    } catch (err) {
      console.error("Login error details:", {
        message: err.message,
        name: err.name,
        stack: err.stack,
      });
      setError("Unable to connect to the server. Please check your network or server status and try again.");
    } finally {
      setLoading(false);
    }
  };

  const defaultImage = `${process.env.PUBLIC_URL}/Images/default-illustration.png`;

  return (
    <div>
      <Header />
      <br></br><br></br><br></br><br></br><br></br>
      <section className="container">
        <div className="login-container">
          <div className="circle circle-one"></div>
          <div className="form-container">
            <img
              src="https://raw.githubusercontent.com/hicodersofficial/glassmorphism-login-form/master/assets/illustration.png"
              alt="Login Illustration"
              className="illustration"
              onError={(e) => {
                e.target.src = defaultImage;
              }}
            />
            <h1 className="opacity">LOGIN</h1>
            {error && <h3 style={{ color: "red" }}>{error}</h3>}
            {loading && <h3 style={{ color: "blue" }}>Processing...</h3>}
            <form onSubmit={handleSubmit}>
              <input
                type="text"
                name="email"
                placeholder="Enter Email"
                value={email}
                onChange={handleChanges}
              />
              <input
                type="password"
                name="password"
                placeholder="Enter Password"
                value={password}
                onChange={handleChanges}
              />
              <button type="submit" className="opacity" disabled={loading}>
                {loading ? "Submitting..." : "SUBMIT"}
              </button>
            </form>
            <div className="register-forget opacity">
              <a href="/register">REGISTER</a>
              <a href="/forgot-password">FORGOT PASSWORD</a>
            </div>
          </div>
          <div className="circle circle-two"></div>
        </div>
        <div className="theme-btn-container"></div>
      </section>
      <Footer />
    </div>
  );
};

export default Login;