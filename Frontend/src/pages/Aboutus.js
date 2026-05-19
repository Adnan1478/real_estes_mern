import React from "react";
import Header from "../components/Header";
import Footer from "../components/Footer";
import "../components/css/Aboutus.css";

const AboutUsPage = () => {
  return (
    <div className="app-container">
      <Header />

      {/* Hero Section */}
      <section className="hero">
        <h1>
          About <span>Us</span>
        </h1>
        <p>
          We are a passionate team committed to delivering innovative solutions
          and creating impactful digital experiences.
        </p>
      </section>

      {/* Mission & Vision */}
      <section className="cards">
        <div className="card">
          <h2>Our Mission</h2>
          <p>
            To empower businesses and individuals with cutting-edge technology,
            enabling them to thrive in a rapidly evolving digital landscape.
          </p>
        </div>
        <div className="card">
          <h2>Our Vision</h2>
          <p>
            To be recognized globally as a leader in innovation, delivering
            reliable, scalable, and user-friendly solutions for every industry.
          </p>
        </div>
      </section>

      {/* Team Section */}
      <section className="team">
        <h2>Meet Our Team</h2>
        <div className="team-grid">
          {["Alice", "Bob", "Charlie"].map((name, index) => (
            <div key={index} className="team-card">
              <div className="team-avatar">{name.charAt(0)}</div>
              <h3>{name}</h3>
              <p>Full Stack Developer</p>
            </div>
          ))}
        </div>
      </section>

      {/* Call to Action */}
      <section className="cta">
        <h2>Want to work with us?</h2>
        <p>
          Join our journey to build impactful solutions that transform
          businesses and create better digital experiences.
        </p>
        <button>Contact Us</button>
      </section>

      <Footer />
    </div>
  );
};

export default AboutUsPage;
