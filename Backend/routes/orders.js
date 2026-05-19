import express from "express";
import { MongoClient, ObjectId } from "mongodb";
import cors from "cors"; // Add CORS package

const router = express.Router();
const uri = "mongodb://localhost:27017";
let client, db, ordersCollection, userCollection, propertiesCollection;

const initializeDB = async () => {
  try {
    client = new MongoClient(uri);
    await client.connect();
    db = client.db("myDatabase");
    ordersCollection = db.collection("orders");
    userCollection = db.collection("user");
    propertiesCollection = db.collection("properties");

    // Create index on userEmail for faster lookups
    await ordersCollection.createIndex({ userEmail: 1 });
    console.log("Connected to MongoDB for orders and created index on userEmail");
  } catch (err) {
    console.error("Failed to initialize MongoDB for orders:", err.message, err.stack);
    throw err;
  }
};

initializeDB().catch((err) => {
  console.error("Server startup failed due to DB error:", err.message, err.stack);
  process.exit(1);
});

// Enable CORS for all routes
router.use(cors({
  origin: "http://localhost:3000", // Allow frontend origin
  methods: ["GET", "POST", "PUT", "DELETE"],
  credentials: true,
}));

// POST endpoint (existing)
router.post("/", async (req, res) => {
  try {
    const { userEmail, items, shipping, payment, total, status, createdAt } = req.body;

    // Validate required fields
    if (!userEmail || !items || !Array.isArray(items) || items.length === 0 || !shipping || !payment || !total || !status) {
      console.log("Missing fields in POST /api/orders:", { userEmail, items, shipping, payment, total, status });
      return res.status(400).json({
        message: `Missing required fields: ${[
          !userEmail && "userEmail",
          (!items || !Array.isArray(items) || items.length === 0) && "items",
          !shipping && "shipping",
          !payment && "payment",
          !total && "total",
          !status && "status",
        ]
          .filter(Boolean)
          .join(", ")}`,
      });
    }

    // Validate item fields
    for (const item of items) {
      if (!item.propertyId || !item.title || !item.price || !item.quantity) {
        console.log("Invalid item in order:", item);
        return res.status(400).json({
          message: `Invalid item: missing ${[
            !item.propertyId && "propertyId",
            !item.title && "title",
            !item.price && "price",
            !item.quantity && "quantity",
          ]
            .filter(Boolean)
            .join(", ")}`,
        });
      }
    }

    // Validate shipping fields
    if (!shipping.fullName || !shipping.address || !shipping.city || !shipping.postalCode || !shipping.country) {
      console.log("Invalid shipping details:", shipping);
      return res.status(400).json({
        message: `Missing shipping fields: ${[
          !shipping.fullName && "fullName",
          !shipping.address && "address",
          !shipping.city && "city",
          !shipping.postalCode && "postalCode",
          !shipping.country && "country",
        ]
          .filter(Boolean)
          .join(", ")}`,
      });
    }

    // Validate payment fields
    if (!payment.cardNumber || !payment.expiryDate) {
      console.log("Invalid payment details:", payment);
      return res.status(400).json({
        message: `Missing payment fields: ${[!payment.cardNumber && "cardNumber", !payment.expiryDate && "expiryDate"]
          .filter(Boolean)
          .join(", ")}`,
      });
    }

    // Validate user
    const user = await userCollection.findOne({ email: userEmail });
    if (!user) {
      console.log("User not found for email:", userEmail);
      return res.status(404).json({ message: "User not found" });
    }

    // Prepare order document
    const order = {
      userEmail,
      userId: user._id,
      items,
      shipping,
      payment: {
        lastFour: payment.cardNumber.slice(-4), // Store only last four digits for security
        expiryDate: payment.expiryDate,
      },
      total,
      status,
      createdAt: new Date(createdAt),
      updatedAt: new Date(),
    };

    // Insert order
    const result = await ordersCollection.insertOne(order);
    res.status(201).json({ message: "Order created successfully", orderId: result.insertedId });
  } catch (err) {
    console.error("Error creating order:", err.message, err.stack);
    res.status(500).json({ message: "Server error: " + err.message });
  }
});

// GET endpoint to fetch orders - support fetching all or by userEmail
router.get("/", async (req, res) => {
  try {
    const { userEmail } = req.query;

    let query = {};
    if (userEmail) {
      query.userEmail = userEmail;
    }

    // Fetch orders
    const orders = await ordersCollection.find(query).toArray();
    if (!orders || orders.length === 0) {
      return res.status(404).json({ message: userEmail ? "No orders found for this user" : "No orders found" });
    }

    console.log("Fetched orders:", orders.length, "for", userEmail || "all users");
    res.status(200).json(orders);
  } catch (err) {
    console.error("Error fetching orders:", err.message, err.stack);
    res.status(500).json({ message: "Server error: " + err.message });
  }
});

// PUT endpoint to update order status
router.put("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { status, source } = req.body;

    if (!status) {
      return res.status(400).json({ message: "Status is required" });
    }

    if (status === "accepted" && !source) {
      return res.status(400).json({ message: "Source is required for accepted status" });
    }

    const setFields = { status, updatedAt: new Date() };
    if (source) {
      setFields.source = source;
    }

    const objectId = new ObjectId(id);
    const updateResult = await ordersCollection.updateOne(
      { _id: objectId },
      { $set: setFields }
    );

    if (updateResult.matchedCount === 0) {
      return res.status(404).json({ message: "Order not found" });
    }

    if (status === "accepted") {
      const order = await ordersCollection.findOne({ _id: objectId });
      if (order && order.items) {
        for (const item of order.items) {
          if (item.propertyId) {
            const propId = new ObjectId(item.propertyId);
            const propertyStatus = source === "rent" ? "rented" : "sold";
            await propertiesCollection.updateOne(
              { _id: propId },
              { $set: { status: propertyStatus } }
            );
            console.log(`Updated property ID: ${item.propertyId} to status: ${propertyStatus}`);
          }
        }
      }
    }

    console.log("Updated order ID:", id, "new status:", status, source ? `source: ${source}` : "");
    res.status(200).json({ message: "Order updated successfully" });
  } catch (err) {
    console.error("Error updating order:", err.message, err.stack);
    res.status(500).json({ message: "Server error: " + err.message });
  }
});

// DELETE endpoint to delete an order
router.delete("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const objectId = new ObjectId(id);
    const deleteResult = await ordersCollection.deleteOne({ _id: objectId });

    if (deleteResult.deletedCount === 0) {
      return res.status(404).json({ message: "Order not found" });
    }

    console.log("Deleted order ID:", id);
    res.status(200).json({ message: "Order deleted successfully" });
  } catch (err) {
    console.error("Error deleting order:", err.message, err.stack);
    res.status(500).json({ message: "Server error: " + err.message });
  }
});

process.on("SIGINT", async () => {
  if (client) {
    await client.close();
    console.log("MongoDB connection for orders closed");
  }
  process.exit(0);
});

export default router;