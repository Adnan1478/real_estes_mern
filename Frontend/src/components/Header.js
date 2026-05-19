import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FaShoppingCart, FaUser, FaSignOutAlt, FaBars, FaTimes } from "react-icons/fa";
import './css/Header.css';

const Header = () => {
  const navigate = useNavigate();
  const [isLoggedIn, setIsLoggedIn] = useState(!!localStorage.getItem("userEmail"));
  const userRole = localStorage.getItem("userRole");
  const userEmail = localStorage.getItem("userEmail");
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  // Determine home route based on user role
  const getHomeRoute = () => {
    if (userRole === "agent") return "/agent/dashboard";
    if (userRole === "admin") return "/admin";
    return "/"; // Default for user role or no role
  };

  // Handle automatic redirect based on user role
  useEffect(() => {
    if (isLoggedIn) {
      const currentPath = window.location.pathname;
      if (userRole === "agent" && currentPath !== "/agent/dashboard") {
        navigate("/agent/dashboard");
      } else if (userRole === "admin" && currentPath !== "/admin") {
        navigate("/admin");
      }
    }
  }, [isLoggedIn, userRole, navigate]);

  // Handle logout
  const handleLogout = () => {
    localStorage.clear();
    setIsLoggedIn(false);
    navigate("/login");
  };

  // Toggle mobile menu
  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen);
  };

  // Dynamic cart count
  const cartItems = JSON.parse(localStorage.getItem("cartItems")) || [];
  const cartCount = cartItems.reduce((total, item) => total + (item.quantity || 1), 0);

  // Effect to monitor localStorage changes
  useEffect(() => {
    const handleStorageChange = () => {
      const loggedIn = !!localStorage.getItem("userEmail");
      if (loggedIn !== isLoggedIn) {
        setIsLoggedIn(loggedIn);
      }
    };

    window.addEventListener("storage", handleStorageChange);
    const interval = setInterval(handleStorageChange, 1000);

    return () => {
      window.removeEventListener("storage", handleStorageChange);
      clearInterval(interval);
    };
  }, [isLoggedIn]);

  // Default logo image
  const defaultLogo = `${process.env.PUBLIC_URL}/Images/default-logo.png`;

  // Check if user matches the specific criteria
  const isAuthorizedUser = isLoggedIn && userEmail === "a@g.c";

  return (
    <header className="header">
      {/* Logo Section */}
      <div className="logoArea">
        <img
          src={`${process.env.PUBLIC_URL}/favicon.png`}
          alt="Elite Properties Logo"
          className="logo"
          onError={(e) => { e.target.src = defaultLogo; }}
          aria-label="Elite Properties Logo"
        />
        <h1 className="title">Elite Properties</h1>
      </div>

      {/* Hamburger Menu Toggle */}
      <button
        className="hamburger"
        onClick={toggleMenu}
        aria-label={isMenuOpen ? "Close Menu" : "Open Menu"}
        aria-expanded={isMenuOpen}
      >
        {isMenuOpen ? <FaTimes size={24} /> : <FaBars size={24} />}
      </button>

      {/* Navigation Links */}
      <nav className={`nav ${isMenuOpen ? "open" : ""}`}>
        <Link className="nav-link" to={getHomeRoute()} onClick={toggleMenu}>Home</Link>
        {userRole !== "admin" && (
          <>
            <Link className="nav-link" to="/products" onClick={toggleMenu}>Properties</Link>
            <Link className="nav-link" to="/agents" onClick={toggleMenu}>Our Agents</Link>
          </>
        )}
        <Link className="nav-link" to="/aboutus" onClick={toggleMenu}>About Us</Link>
        <Link className="nav-link" to="/contact" onClick={toggleMenu}>Contact</Link>
        {isLoggedIn && (
          <>
            <Link className="nav-link" to="/profile" onClick={toggleMenu}>Profile</Link>
            {isAuthorizedUser && (
              <Link className="nav-link" to="/purchased" onClick={toggleMenu}>Purchased</Link>
            )}
            {userRole === "admin" && (
              <Link className="nav-link" to="/admin" onClick={toggleMenu}>Admin Dashboard</Link>
            )}
            {userRole === "agent" && (
              <Link className="nav-link" to="/agent/dashboard" onClick={toggleMenu}>Agent Dashboard</Link>
            )}
          </>
        )}
        {!isLoggedIn && (
          <Link className="nav-link" to="/login" onClick={toggleMenu}>Login</Link>
        )}
      </nav>

      {/* Actions (Cart + Logout/Login) */}
      <div className="actions">
        {isLoggedIn && userRole !== "admin" && (
          <div className="cart-wrapper">
            <Link className="iconBtn" to="/cart" title="Cart">
              <FaShoppingCart size={22} />
            </Link>
            {cartCount > 0 && <span className="badge">{cartCount}</span>}
          </div>
        )}
        {isLoggedIn ? (
          <button
            className="icon-btn logout"
            onClick={handleLogout}
            title="Logout"
            aria-label="Logout"
          >
            <FaSignOutAlt size={22} />
          </button>
        ) : (
          <Link className="icon-btn" to="/login" title="Login" aria-label="Login">
            <FaUser size={22} />
          </Link>
        )}
      </div>
    </header>
  );
};

export default Header;