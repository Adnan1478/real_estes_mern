import React from "react";
import './css/Footer.css';

const Footer = () => {
  return (
    <footer className="footer">
      <div className="footer-section">
        <h3 className="footer-title">About Elite Properties</h3>
        <a href="/about" className="footer-link">Our Story</a>
        <a href="/team" className="footer-link">Our Team</a>
        <a href="/testimonials" className="footer-link">Testimonials</a>
      </div>
      <div className="footer-section">
        <h3 className="footer-title">Resources</h3>
        <a href="/buying-guide" className="footer-link">Buying Guide</a>
        <a href="/selling-guide" className="footer-link">Selling Guide</a>
        <a href="/market-reports" className="footer-link">Market Reports</a>
      </div>
      <div className="footer-section">
        <h3 className="footer-title">Connect With Us</h3>
        <a href="https://facebook.com" target="_blank" rel="noopener noreferrer" className="footer-link">Facebook</a>
        <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" className="footer-link">Instagram</a>
        <a href="https://linkedin.com" target="_blank" rel="noopener noreferrer" className="footer-link">LinkedIn</a>
      </div>
      <div className="footer-bottom">
        © 2025 Elite Properties. All rights reserved.
      </div>
    </footer>
  );
};

export default Footer;