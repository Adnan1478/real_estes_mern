import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import connectDB from "./db.js";
import userRoutes from "./routes/user.js";
import propertyRoutes from "./routes/property.js";
import agentsRouter from "./routes/agents.js";
import connectionRequestsRouter from "./routes/connectionRequests.js";
import financesRouter from "./routes/finances.js";
import leadsRouter from "./routes/leads.js";
import addRouter from "./routes/addproperties.js";
import orderRouter from "./routes/orders.js";
import viewingRequestsRouter from "./routes/viewingRequests.js";
import contactsRouter from "./routes/contacts.js";
import razorpayRouter from "./routes/razorpay.js";

dotenv.config();

const PORT = process.env.PORT || 5050;
const app = express();

// Enable CORS for frontend
app.use(cors({
  origin: "http://localhost:3000", // Adjust if frontend runs on a different port
  methods: ["GET", "POST", "PUT", "DELETE"],
  allowedHeaders: ["Content-Type", "useremail"], // Ensure custom header is allowed
  credentials: true,
}));

// Parse JSON bodies
app.use(express.json());

// Mount routes
app.use("/api/users", userRoutes);
app.use("/api/properties", propertyRoutes);
app.use("/api/orders", orderRouter);
app.use("/api/agents", agentsRouter);
app.use("/api/connection-requests", connectionRequestsRouter);
app.use("/api/leads", leadsRouter);
app.use("/api/addproperties", addRouter);
app.use("/api/finances", financesRouter);
app.use("/api/viewingRequests", viewingRequestsRouter);
app.use("/api/contact", contactsRouter);
app.use("/api/razorpay", razorpayRouter);

// Test route to confirm server is running
app.get("/", (req, res) => {
  console.log("[Server] Handling GET / request at:", new Date().toISOString());
  res.json({ message: "Server is running", timestamp: new Date().toISOString() });
});

// Handle 404 errors
app.use((req, res) => {
  console.log("[Server] 404 - Route not found:", `${req.method} ${req.url} at ${new Date().toISOString()}`);
  res.status(404).json({ message: "Route not found", timestamp: new Date().toISOString() });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error("[Server] Error occurred:", {
    message: err.message,
    stack: err.stack,
    timestamp: new Date().toISOString(),
  });
  res.status(500).json({ message: "Internal server error", error: err.message, timestamp: new Date().toISOString() });
});

// Connect to DB and start server
connectDB()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`[Server] Server is running on http://localhost:${PORT} at ${new Date().toISOString()}`);
    });
  })
  .catch((err) => {
    console.error("[Server] Failed to start server:", {
      message: err.message,
      stack: err.stack,
      timestamp: new Date().toISOString(),
    });
    process.exit(1);
  });