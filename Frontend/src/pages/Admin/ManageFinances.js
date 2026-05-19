import React, { useState, useEffect } from "react";
import "../../components/css/Admin/ManageFinances.css";
import Sidebar from "./Sidebar";
import { Chart as ChartJS, BarElement, CategoryScale, LinearScale, Tooltip, Legend } from "chart.js";
import { Bar } from "react-chartjs-2";

ChartJS.register(BarElement, CategoryScale, LinearScale, Tooltip, Legend);

const ManageFinances = () => {
  const [finances, setFinances] = useState([]);
  const [propertiesData, setPropertiesData] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedSource, setSelectedSource] = useState("all"); // Filter state

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);

        // Fetch finances data
        const financesResponse = await fetch("http://localhost:5050/api/finances");
        if (!financesResponse.ok) throw new Error("Failed to fetch financial data");
        const financesData = await financesResponse.json();

        // Fetch properties data for each propertyId
        const propertiesPromises = financesData.flatMap((finance) =>
          finance.properties.map(async (prop) => {
            try {
              const propResponse = await fetch(`http://localhost:5050/api/properties/${prop.propertyId}`);
              if (!propResponse.ok) {
                console.warn(`Property ${prop.propertyId} not found, skipping`);
                return { [prop.propertyId]: {} };
              }
              return { [prop.propertyId]: await propResponse.json() };
            } catch (err) {
              console.error(`Error fetching property ${prop.propertyId}:`, err);
              return { [prop.propertyId]: {} };
            }
          })
        );
        const propertiesResults = await Promise.all(propertiesPromises);
        const propertiesMap = Object.assign({}, ...propertiesResults);
        setPropertiesData(propertiesMap);

        setFinances(financesData);
      } catch (err) {
        console.error("Error fetching data:", err);
        setError("Failed to load financial or property data. Please try again.");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) return <div className="loading">Loading financial data...</div>;

  // Filter properties based on selected source
  const filteredProperties = finances
    .flatMap((finance) => finance.properties)
    .filter((property) => selectedSource === "all" || property.source === selectedSource);

  // Aggregate profits by month and source
  const aggregateProfitsByMonth = () => {
    const profitsByMonth = finances.reduce((acc, finance) => {
      const month = finance.month;
      finance.properties.forEach((prop) => {
        if (!acc[month]) acc[month] = { rent: 0, sell: 0 };
        acc[month][prop.source] = (acc[month][prop.source] || 0) + prop.profit;
      });
      return acc;
    }, {});

    return profitsByMonth;
  };

  const profitsByMonth = aggregateProfitsByMonth();

  const sellChartData = {
    labels: Object.keys(profitsByMonth),
    datasets: [
      {
        label: "Sell Profit ($)",
        data: Object.values(profitsByMonth).map((monthData) => monthData.sold || 0),
        backgroundColor: "#000000",
        borderColor: "#000000",
        borderWidth: 1,
      },
    ],
  };

  const rentChartData = {
    labels: Object.keys(profitsByMonth),
    datasets: [
      {
        label: "Rent Profit ($)",
        data: Object.values(profitsByMonth).map((monthData) => monthData.rent || 0),
        backgroundColor: "#000000",
        borderColor: "#000000",
        borderWidth: 1,
      },
    ],
  };

  const chartOptions = {
    scales: {
      y: {
        beginAtZero: true,
        ticks: { color: "#000000" },
      },
      x: {
        ticks: { color: "#000000" },
      },
    },
    plugins: {
      legend: {
        labels: { color: "#000000" },
      },
    },
  };

  return (
    <div className="admin-dashboard">
      <Sidebar className="sidebar" />
      <main className="main-content">
        <header className="dashboard-header">
          <h1 className="dashboard-title">Manage Finances</h1>
          <p className="subtitle">View monthly profit reports and profitable properties.</p>
        </header>
        {error && <div className="error">{error}</div>}
        <section className="charts-section">
          <h2 className="section-title">Monthly Profit Reports</h2>
          <div className="chart-container">
            <div className="chart-box">
              <h3 style={{ fontWeight: "bold", color: "#000000" }}>Sell Profit by Month</h3>
              <Bar data={sellChartData} options={chartOptions} />
            </div>
            <div className="chart-box">
              <h3 style={{ fontWeight: "bold", color: "#000000" }}>Rent Profit by Month</h3>
              <Bar data={rentChartData} options={chartOptions} />
            </div>
          </div>
        </section>
        <section className="properties-section">
          <h2 className="section-title">Profitable Properties</h2>
          <div className="filter-container">
            <label htmlFor="sourceFilter">Filter by Source:</label>
            <select
              id="sourceFilter"
              value={selectedSource}
              onChange={(e) => setSelectedSource(e.target.value)}
              className="source-filter"
            >
              <option value="all">All</option>
              <option value="rent">Rent</option>
              <option value="sell">Sell</option>
            </select>
          </div>
          <table className="products-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Image</th>
                <th>Title</th>
                <th>Profit ($)</th>
                <th>Type</th>
                <th>Source</th>
              </tr>
            </thead>
            <tbody>
              {filteredProperties.map((property, index) => {
                const propData = propertiesData[property.propertyId] || {};
                const imageUrl = propData.images && propData.images.length > 0 ? propData.images[0] : "";
                if (imageUrl.startsWith("blob:")) {
                  console.warn("Blob URL detected, image will not display:", imageUrl);
                }
                return (
                  <tr key={property._id || index}>
                    <td>{index + 1}</td>
                    <td>
                      {imageUrl && !imageUrl.startsWith("blob:") ? (
                        <img src={imageUrl} alt={propData.title || "Property Image"} style={{ maxWidth: "100px", maxHeight: "100px" }} />
                      ) : (
                        "No Image"
                      )}
                    </td>
                    <td>{property.title}</td>
                    <td>{property.profit.toLocaleString()}</td>
                    <td>{property.type}</td>
                    <td>{property.source}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      </main>
    </div>
  );
};

export default ManageFinances;