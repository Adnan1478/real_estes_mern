import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "./AddProperty.css"; 

const AddProperty = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    type: "",
    price: 0,
    location: { address: "", city: "", state: "", zip: "", lat: 0, lng: 0 },
    features: { bedrooms: 0, bathrooms: 0, areaSqFt: 0, parking: false, furnished: false },
    status: "available",
    approvedByAdmin: false, 
  });
  const [imageFiles, setImageFiles] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [properties, setProperties] = useState([]);
  const [propertiesLoading, setPropertiesLoading] = useState(true);

  const userEmail = localStorage.getItem("userEmail") || "asma@gmail.com";

  // Fetch user's properties using the same logic as dashboard (fetch all, filter for user)
  const fetchProperties = async () => {
    try {
      setPropertiesLoading(true);
      setError(null);
      const response = await fetch("http://localhost:5050/api/addproperties", {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          "useremail": userEmail.toLowerCase(),
        },
      });
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`HTTP ${response.status}: ${errorText || "Properties not found"}`);
      }
      const allListingsData = await response.json();

      // Fetch user ID to handle filtering by ObjectId
      const userResponse = await fetch(`http://localhost:5050/api/users/email/${encodeURIComponent(userEmail)}`, {
        headers: {
          "Content-Type": "application/json",
          "useremail": userEmail.toLowerCase(),
        },
      });
      const userData = await userResponse.json();
      const userId = userData._id;

      // Filter for current user's properties
      const userListings = allListingsData.filter(
        (listing) => listing.listedBy === userEmail || (userId && listing.listedBy === userId)
      );

      setProperties(userListings);
      console.log("[AddProperty] Successfully fetched user's properties:", "Count:", userListings.length);
    } catch (err) {
      console.error("[AddProperty] Error fetching properties:", err);
      setError("Failed to load properties. Please try again.");
    } finally {
      setPropertiesLoading(false);
    }
  };

  useEffect(() => {
    if (!userEmail) {
      navigate("/login");
      return;
    }
    fetchProperties();
  }, [userEmail, navigate]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleNestedChange = (e, nestedKey) => {
    const { name, value, type, checked } = e.target;
    const val = type === "checkbox" ? checked : value;
    setFormData((prev) => ({
      ...prev,
      [nestedKey]: { ...prev[nestedKey], [name]: val },
    }));
  };

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files);
    if (files.length < 2) {
      setError("Please upload at least 2 images.");
      return;
    }
    setImageFiles(files);
    const previews = files.map((file) => URL.createObjectURL(file));
    setImagePreviews(previews);
    setError(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!userEmail) {
      setError("You must be logged in to add properties.");
      navigate("/login");
      return;
    }
    if (imageFiles.length < 2) {
      setError("Please upload at least 2 images.");
      return;
    }

    setLoading(true);
    const formDataToSend = new FormData();
    formDataToSend.append("title", formData.title);
    formDataToSend.append("description", formData.description);
    formDataToSend.append("type", formData.type);
    formDataToSend.append("price", formData.price);
    formDataToSend.append("location", JSON.stringify(formData.location));
    formDataToSend.append("features", JSON.stringify(formData.features));
    formDataToSend.append("status", formData.status);
    formDataToSend.append("approvedByAdmin", formData.approvedByAdmin);
    imageFiles.forEach((file) => formDataToSend.append("images", file));

    try {
      const response = await fetch("http://localhost:5050/api/properties", {
        method: "POST",
        body: formDataToSend,
        headers: { useremail: userEmail.toLowerCase() },
      });

      if (!response.ok) throw new Error("Failed to add property");
      alert("Property submitted for admin approval!");
      
      // Reset form
      setFormData({
        title: "",
        description: "",
        type: "",
        price: 0,
        location: { address: "", city: "", state: "", zip: "", lat: 0, lng: 0 },
        features: { bedrooms: 0, bathrooms: 0, areaSqFt: 0, parking: false, furnished: false },
        status: "available",
        approvedByAdmin: false,
      });
      setImageFiles([]);
      setImagePreviews([]);
      
      // Refetch properties to update list
      await fetchProperties();
      
      navigate("/agent/dashboard");
    } catch (err) {
      setError(`Failed to submit property: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  if (propertiesLoading) {
    return <div className="loading">Loading properties...</div>;
  }

  return (
    <div className="add-property-content">
      <header className="dashboard-header">
        <h1 className="page-title">My References</h1>
        <p className="subtitle">View properties you've submitted for approval.</p>
      </header>
      {error && (
        <div className="error">
          {error}
          <button className="retry-btn" onClick={fetchProperties}>
            Retry
          </button>
        </div>
      )}
      <div className="manage-layout">
        <section className="left-section">
          <div className="properties-table-container">
            {properties.length === 0 ? (
              <p className="no-data">No properties submitted yet.</p>
            ) : (
              <table className="properties-table">
                <thead>
                  <tr>
                    <th>Title</th>
                    <th>Type</th>
                    <th>Price</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {properties.map((property) => (
                    <tr key={property._id}>
                      <td className="table-cell">{property.title}</td>
                      <td>{property.type}</td>
                      <td>${property.price?.toLocaleString() || "N/A"}</td>
                      <td>
                        <span className={`status-badge ${property.status}`}>
                          {property.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>

        <section className="right-section">
          <h2 className="section-title">Add New Property</h2>
          <form onSubmit={handleSubmit} className="add-property-form">
            <div className="form-section">
              <h3>Basic Information</h3>
              <div className="form-group">
                <label htmlFor="title">Title <span className="required">*</span></label>
                <input
                  type="text"
                  id="title"
                  name="title"
                  value={formData.title}
                  onChange={handleInputChange}
                  placeholder="e.g., Modern 3-Bedroom Villa"
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="description">Description <span className="required">*</span></label>
                <textarea
                  id="description"
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  placeholder="Describe the property..."
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="type">Property Type <span className="required">*</span></label>
                <select
                  id="type"
                  name="type"
                  value={formData.type}
                  onChange={handleInputChange}
                  required
                >
                  <option value="">Select Type</option>
                  <option value="Apartment">Apartment</option>
                  <option value="House">House</option>
                  <option value="Condo">Condo</option>
                  <option value="Townhouse">Townhouse</option>
                  <option value="Villa">Villa</option>
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="price">Price ($) <span className="required">*</span></label>
                <input
                  type="number"
                  id="price"
                  name="price"
                  value={formData.price}
                  onChange={handleInputChange}
                  min="0"
                  placeholder="e.g., 250000"
                  required
                />
              </div>
            </div>

            <div className="form-section">
              <h3>Location</h3>
              <div className="form-group">
                <label htmlFor="address">Address <span className="required">*</span></label>
                <input
                  type="text"
                  id="address"
                  name="address"
                  value={formData.location.address}
                  onChange={(e) => handleNestedChange(e, "location")}
                  placeholder="e.g., 101 King St, Chicago, IL"
                  required
                />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="city">City <span className="required">*</span></label>
                  <input
                    type="text"
                    id="city"
                    name="city"
                    value={formData.location.city}
                    onChange={(e) => handleNestedChange(e, "location")}
                    placeholder="e.g., Chicago"
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="state">State <span className="required">*</span></label>
                  <input
                    type="text"
                    id="state"
                    name="state"
                    value={formData.location.state}
                    onChange={(e) => handleNestedChange(e, "location")}
                    placeholder="e.g., IL"
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="zip">Zip Code <span className="required">*</span></label>
                  <input
                    type="text"
                    id="zip"
                    name="zip"
                    value={formData.location.zip}
                    onChange={(e) => handleNestedChange(e, "location")}
                    placeholder="e.g., 60601"
                    required
                  />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="lat">Latitude</label>
                  <input
                    type="number"
                    id="lat"
                    name="lat"
                    step="any"
                    value={formData.location.lat}
                    onChange={(e) => handleNestedChange(e, "location")}
                    placeholder="e.g., 41.8781"
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="lng">Longitude</label>
                  <input
                    type="number"
                    id="lng"
                    name="lng"
                    step="any"
                    value={formData.location.lng}
                    onChange={(e) => handleNestedChange(e, "location")}
                    placeholder="e.g., -87.6298"
                  />
                </div>
              </div>
            </div>

            <div className="form-section">
              <h3>Features</h3>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="bedrooms">Bedrooms <span className="required">*</span></label>
                  <input
                    type="number"
                    id="bedrooms"
                    name="bedrooms"
                    value={formData.features.bedrooms}
                    onChange={(e) => handleNestedChange(e, "features")}
                    min="0"
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="bathrooms">Bathrooms <span className="required">*</span></label>
                  <input
                    type="number"
                    id="bathrooms"
                    name="bathrooms"
                    value={formData.features.bathrooms}
                    onChange={(e) => handleNestedChange(e, "features")}
                    min="0"
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="areaSqFt">Area (Sq Ft) <span className="required">*</span></label>
                  <input
                    type="number"
                    id="areaSqFt"
                    name="areaSqFt"
                    value={formData.features.areaSqFt}
                    onChange={(e) => handleNestedChange(e, "features")}
                    min="0"
                    placeholder="e.g., 1500"
                    required
                  />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group checkbox-group">
                  <label htmlFor="parking">Parking Available</label>
                  <input
                    type="checkbox"
                    id="parking"
                    name="parking"
                    checked={formData.features.parking}
                    onChange={(e) => handleNestedChange(e, "features")}
                  />
                </div>
                <div className="form-group checkbox-group">
                  <label htmlFor="furnished">Furnished</label>
                  <input
                    type="checkbox"
                    id="furnished"
                    name="furnished"
                    checked={formData.features.furnished}
                    onChange={(e) => handleNestedChange(e, "features")}
                  />
                </div>
              </div>
            </div>

            <div className="form-section">
              <h3>Images</h3>
              <div className="form-group">
                <label htmlFor="images">Upload Images (At least 2)</label>
                <input
                  type="file"
                  id="images"
                  name="images"
                  multiple
                  accept="image/*"
                  onChange={handleFileChange}
                />
                {imagePreviews.length > 0 && (
                  <div className="image-preview-grid">
                    {imagePreviews.map((src, index) => (
                      <img
                        key={index}
                        src={src}
                        alt={`Preview ${index + 1}`}
                        className="image-preview"
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="form-section">
              <h3>Status</h3>
              <div className="form-group">
                <label htmlFor="status">Status <span className="required">*</span></label>
                <select
                  id="status"
                  name="status"
                  value={formData.status}
                  onChange={handleInputChange}
                  required
                >
                  <option value="available">Available</option>
                  <option value="sold">Sold</option>
                  <option value="rented">Rented</option>
                </select>
              </div>
            </div>

            <div className="form-actions">
              <button type="submit" className="submit-btn" disabled={loading}>
                {loading ? "Submitting..." : "Submit "}
              </button>
              <button
                type="button"
                className="cancel-btn"
                onClick={() => navigate("/agent/dashboard")}
              >
                Cancel
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
};

export default AddProperty;