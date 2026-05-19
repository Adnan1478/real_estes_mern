import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "../../components/css/Admin.css";
import Sidebar from "./Sidebar";

const ManageProperties = () => {
  const navigate = useNavigate();
  const [properties, setProperties] = useState([]);
  const [selectedProperty, setSelectedProperty] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    type: "",
    quantity: 1,
    price: 0,
    location: { address: "", city: "", state: "", zip: "", lat: 0, lng: 0 },
    features: { bedrooms: 0, bathrooms: 0, areaSqFt: 0, parking: false, furnished: false },
    status: "available",
    approvedByAdmin: true, // Default to true for admin-added properties
  });
  const [imageFiles, setImageFiles] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);

  const userEmail = localStorage.getItem("userEmail");

  useEffect(() => {
    const fetchProperties = async () => {
      try {
        console.log("[Frontend] Fetching properties from /api/properties...");
        setLoading(true);
        setError(null);
        const response = await fetch("http://localhost:5050/api/properties", {
          headers: {
            useremail: userEmail ? userEmail.toLowerCase() : "",
          },
        });
        if (!response.ok) {
          const errorText = await response.text();
          console.error("[Frontend] Fetch failed with status:", response.status, errorText);
          throw new Error(`Failed to fetch properties: ${errorText || "Server error"}`);
        }
        const data = await response.json();
        console.log("[Frontend] Fetched properties:", data.length);
        setProperties(data);
      } catch (err) {
        console.error("[Frontend] Error fetching properties:", err.message, err.stack);
        setError(
          `Failed to load properties: ${err.message}. Check if backend server is running and CORS is configured.`
        );
      } finally {
        setLoading(false);
        console.log("[Frontend] Fetch properties complete, loading:", false);
      }
    };
    fetchProperties();
  }, [userEmail]); // Added userEmail to dependency array

  const handleEdit = (property) => {
    console.log("[Frontend] Editing property:", property._id);
    setSelectedProperty(property);
    setFormData({
      title: property.title || "",
      description: property.description || "",
      type: property.type || "",
      quantity: property.type === "Apartment" ? (property.quantity || 1) : 1,
      price: property.price || 0,
      location: property.location || { address: "", city: "", state: "", zip: "", lat: 0, lng: 0 },
      features: property.features || { bedrooms: 0, bathrooms: 0, areaSqFt: 0, parking: false, furnished: false },
      status: property.status || "available",
      approvedByAdmin: property.approvedByAdmin || true, // Preserve existing approvedByAdmin or default to true
    });
    setImageFiles([]);
    const previews = property.images && property.images.every((img) => typeof img === "string")
      ? property.images
      : [];
    setImagePreviews(previews);
    console.log("[Frontend] Set image previews:", previews);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    let parsedValue = value;
    if (name === "price") {
      parsedValue = parseFloat(value) || 0;
    } else if (name === "quantity") {
      parsedValue = parseInt(value) || 1;
    }
    console.log("[Frontend] Input changed:", name, parsedValue);
    setFormData((prev) => ({ ...prev, [name]: parsedValue }));
  };

  const handleNestedChange = (e, nestedKey) => {
    const { name, value, type, checked } = e.target;
    let val = type === "checkbox" ? checked : value;
    if (type !== "checkbox") {
      if (name === "bedrooms" || name === "bathrooms") {
        val = parseInt(value) || 0;
      } else if (name === "areaSqFt") {
        val = parseInt(value) || 0;
      } else if (name === "lat" || name === "lng") {
        val = parseFloat(value) || 0;
      }
    }
    console.log("[Frontend] Nested input changed:", nestedKey, name, val);
    setFormData((prev) => ({
      ...prev,
      [nestedKey]: { ...prev[nestedKey], [name]: val },
    }));
  };

  // Handle type change to reset quantity for non-apartments
  const handleTypeChange = (e) => {
    const value = e.target.value;
    setFormData((prev) => ({
      ...prev,
      type: value,
      quantity: value === "Apartment" ? prev.quantity : 1, // Reset or keep for apartment
    }));
  };

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files);
    console.log("[Frontend] Files selected:", files.length, files.map(f => f.name));
    if (files.length < 2) {
      alert("Please upload at least 2 images.");
      console.log("[Frontend] File validation failed: Less than 2 images");
      return;
    }
    setImageFiles(files);
    const previews = files.map((file) => URL.createObjectURL(file));
    setImagePreviews(previews);
    console.log("[Frontend] Set image previews for new files:", previews);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    console.log("[Frontend] Submitting form for:", selectedProperty ? "Update" : "Add", formData);
    if (!userEmail) {
      console.log("[Frontend] No user email, redirecting to login");
      alert("You must be logged in to add or update properties.");
      navigate("/login");
      return;
    }
    if (!selectedProperty && imageFiles.length < 2) {
      console.log("[Frontend] Validation failed: No images for new property");
      alert("Please upload at least 2 images for a new property.");
      return;
    }
    if (selectedProperty && imageFiles.length > 0 && imageFiles.length < 2) {
      console.log("[Frontend] Validation failed: Less than 2 images for update");
      alert("Please upload at least 2 images when updating images.");
      return;
    }
    // Validate quantity if apartment
    if (formData.type === "Apartment" && (!formData.quantity || formData.quantity < 1)) {
      alert("Quantity must be at least 1 for apartments.");
      return;
    }

    try {
      const formDataToSend = new FormData();
      formDataToSend.append("title", formData.title);
      formDataToSend.append("description", formData.description);
      formDataToSend.append("type", formData.type);
      formDataToSend.append("quantity", formData.quantity.toString());
      formDataToSend.append("price", formData.price.toString());
      formDataToSend.append("location", JSON.stringify(formData.location));
      formDataToSend.append("features", JSON.stringify(formData.features));
      formDataToSend.append("status", formData.status);
      formDataToSend.append("approvedByAdmin", formData.approvedByAdmin.toString()); // Include approvedByAdmin

      if (imageFiles.length > 0) {
        imageFiles.forEach((file, index) => {
          formDataToSend.append("images", file);
          console.log("[Frontend] Appending file to FormData:", file.name);
        });
      } else if (selectedProperty) {
        console.log("[Frontend] No new images, not appending images to FormData");
      } else {
        console.log("[Frontend] Validation failed: No images for new property");
        throw new Error("No images provided for new property");
      }

      const url = selectedProperty
        ? `http://localhost:5050/api/properties/${selectedProperty._id}`
        : "http://localhost:5050/api/properties";
      console.log("[Frontend] Sending request to:", url, selectedProperty ? "PUT" : "POST");
      const response = await fetch(url, {
        method: selectedProperty ? "PUT" : "POST",
        body: formDataToSend,
        headers: {
          useremail: userEmail.toLowerCase(),
        },
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error("[Frontend] Request failed with status:", response.status, errorText);
        throw new Error(
          `Failed to ${selectedProperty ? "update" : "add"} property: ${errorText || "Server error"}`
        );
      }
      const updatedOrNewProperty = await response.json();
      console.log("[Frontend] Received response:", updatedOrNewProperty);

      if (selectedProperty) {
        setProperties((prev) =>
          prev.map((p) =>
            p._id === updatedOrNewProperty._id ? updatedOrNewProperty : p
          )
        );
        console.log("[Frontend] Updated property in state:", updatedOrNewProperty._id);
      } else {
        setProperties((prev) => [...prev, updatedOrNewProperty]);
        console.log("[Frontend] Added new property to state:", updatedOrNewProperty._id);
      }
      setSelectedProperty(null);
      setFormData({
        title: "",
        description: "",
        type: "",
        quantity: 1,
        price: 0,
        location: { address: "", city: "", state: "", zip: "", lat: 0, lng: 0 },
        features: { bedrooms: 0, bathrooms: 0, areaSqFt: 0, parking: false, furnished: false },
        status: "available",
        approvedByAdmin: true, // Reset to true for next addition
      });
      setImageFiles([]);
      setImagePreviews([]);
      console.log("[Frontend] Form reset after successful submission");
      alert(`${selectedProperty ? "Property updated" : "New property added"} successfully`);
    } catch (err) {
      console.error("[Frontend] Error during submission:", err.message, err.stack);
      setError(
        `Failed to ${selectedProperty ? "update" : "add"} property: ${err.message}. Check backend logs and CORS configuration.`
      );
    }
  };

  const handleDelete = async (property) => {
    console.log("[Frontend] Deleting property:", property._id);
    if (!userEmail) {
      console.log("[Frontend] No user email, redirecting to login");
      alert("You must be logged in to delete properties.");
      navigate("/login");
      return;
    }
    if (window.confirm(`Are you sure you want to delete ${property.title}?`)) {
      try {
        const response = await fetch(
          `http://localhost:5050/api/properties/${property._id}`,
          {
            method: "DELETE",
            headers: {
              useremail: userEmail.toLowerCase(),
            },
          }
        );
        if (!response.ok) {
          const errorText = await response.text();
          console.error("[Frontend] Delete failed with status:", response.status, errorText);
          throw new Error(
            `Failed to delete property: ${errorText || "Server error"}`
          );
        }
        setProperties((prev) => prev.filter((p) => p._id !== property._id));
        console.log("[Frontend] Property deleted from state:", property._id);
        alert("Property deleted successfully");
      } catch (err) {
        console.error("[Frontend] Error deleting property:", err.message, err.stack);
        setError(
          `Failed to delete property: ${err.message}. Check backend logs and CORS configuration.`
        );
      }
    }
  };

  const handleClearForm = () => {
    console.log("[Frontend] Clearing form");
    setSelectedProperty(null);
    setFormData({
      title: "",
      description: "",
      type: "",
      quantity: 1,
      price: 0,
      location: { address: "", city: "", state: "", zip: "", lat: 0, lng: 0 },
      features: { bedrooms: 0, bathrooms: 0, areaSqFt: 0, parking: false, furnished: false },
      status: "available",
      approvedByAdmin: true, // Reset to true for admin
    });
    setImageFiles([]);
    setImagePreviews([]);
  };

  const getImageSrc = (src) => {
    // Since addproperties.js uses GridFS, images are stored as IDs, not paths.
    // For preview, we'll rely on blob URLs for new uploads or existing previews
    const resolvedSrc = src.startsWith("blob:") ? src : src;
    console.log("[Frontend] Resolving image src:", src, "to", resolvedSrc);
    return resolvedSrc;
  };

  if (loading) return <div className="loading">Loading properties...</div>;

  return (
    <div className="admin-dashboard">
      <Sidebar />
      <main className="main-content manage-layout">
        <section className="left-section">
          <header className="dashboard-header">
            <h1 className="dashboard-title">Manage Properties</h1>
            <p className="subtitle">View and manage all property listings.</p>
          </header>
          {error && <div className="error">{error}</div>}
          <table className="products-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Title</th>
                <th>Type</th>
                <th>Quantity</th>
                <th>Price</th>
                <th>City</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {properties.map((property, index) => (
                <tr key={property._id}>
                  <td>{index + 1}</td>
                  <td>{property.title}</td>
                  <td>{property.type}</td>
                  <td>{property.type === "Apartment" ? property.quantity || 1 : "-"}</td>
                  <td>{property.price.toLocaleString()}</td>
                  <td>{property.location.city}</td>
                  <td>{property.status}</td>
                  <td>
                    <button className="action-btn" onClick={() => handleEdit(property)}>
                      Edit
                    </button>
                    <button
                      className="action-btn delete-btn"
                      onClick={() => handleDelete(property)}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <button className="add-btn" onClick={handleClearForm}>
            Add New Property
          </button>
        </section>
        <section className="right-section">
          <h2 className="section-title">
            {selectedProperty ? `Edit Property: ${selectedProperty.title}` : "Add New Property"}
          </h2>
          <form onSubmit={handleSubmit} className="edit-form">
            <div className="form-group">
              <label htmlFor="title">Title</label>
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
              <label htmlFor="description">Description</label>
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
              <label htmlFor="type">Property Type</label>
              <select
                id="type"
                name="type"
                value={formData.type}
                onChange={handleTypeChange}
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
            {formData.type === "Apartment" && (
              <div className="form-group">
                <label htmlFor="quantity">Quantity (Units)</label>
                <input
                  type="number"
                  id="quantity"
                  name="quantity"
                  value={formData.quantity}
                  onChange={handleInputChange}
                  min="1"
                  placeholder="e.g., 5"
                  required
                />
              </div>
            )}
            <div className="form-group">
              <label htmlFor="price">Price ($)</label>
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
            <div className="form-group">
              <h3>Location</h3>
              <div className="form-group">
                <label htmlFor="address">Address</label>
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
                  <label htmlFor="city">City</label>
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
                  <label htmlFor="state">State</label>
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
                  <label htmlFor="zip">Zip Code</label>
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
            <div className="form-group">
              <h3>Features</h3>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="bedrooms">Bedrooms</label>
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
                  <label htmlFor="bathrooms">Bathrooms</label>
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
                  <label htmlFor="areaSqFt">Area (Sq Ft)</label>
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
            <div className="form-group">
              <label htmlFor="images">Images (Upload at least 2)</label>
              <input
                type="file"
                id="images"
                name="images"
                multiple
                accept="image/*"
                onChange={handleFileChange}
              />
              {imagePreviews.length > 0 && (
                <div className="image-preview-container">
                  {imagePreviews.map((src, index) => (
                    <img
                      key={index}
                      src={getImageSrc(src)}
                      alt={`Preview ${index + 1}`}
                      className="image-preview"
                      style={{ maxWidth: "100px", margin: "5px" }}
                    />
                  ))}
                </div>
              )}
            </div>
            <div className="form-group">
              <label htmlFor="status">Status</label>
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
            <div className="form-actions">
              <button type="submit" className="action-btn">
                {selectedProperty ? "Update Property" : "Add Property"}
              </button>
              <button
                type="button"
                className="action-btn delete-btn"
                onClick={handleClearForm}
              >
                Clear
              </button>
            </div>
          </form>
        </section>
      </main>
    </div>
  );
};

export default ManageProperties;