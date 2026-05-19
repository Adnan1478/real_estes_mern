import express from "express";
import { MongoClient, ObjectId } from "mongodb";

const router = express.Router();
const uri = "mongodb://localhost:27017";
let client, db, financesCollection;

const initializeDB = async () => {
  try {
    client = new MongoClient(uri, { useUnifiedTopology: true });
    await client.connect();
    db = client.db("myDatabase");
    financesCollection = db.collection("finances");
    console.log("Connected to MongoDB successfully");

    // Seed initial data (runs once on initialization)
    const existing = await financesCollection.find().limit(1).toArray();
    if (existing.length === 0) {
      const initialData = [
        {
          month: "September 2025",
          totalProfit: 1500000,
          properties: [
            { propertyId: "68abb1e7ab063ff7543a3fcf", title: "Elegant Downtown Residence", profit: 700000, type: "apartment", source: "sell" },
          ],
        },
      ];
      await financesCollection.insertMany(initialData);
      console.log("Finances collection seeded with initial data");
    }
  } catch (err) {
    console.error("Failed to initialize MongoDB:", err);
    throw err;
  }
};

// Initialize DB before using router
initializeDB().catch((err) => {
  console.error("Server startup failed due to DB error:", err);
  process.exit(1);
});

// GET all financial data
router.get("/", async (req, res) => {
  try {
    const finances = await financesCollection.find({}).toArray();
    if (!finances || finances.length === 0) {
      return res.status(404).json({ message: "No financial data available" });
    }
    res.json(finances);
  } catch (err) {
    console.error("Error fetching finances:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// POST new financial data (upsert by month)
router.post("/", async (req, res) => {
  try {
    const { month, profit, properties } = req.body;
    if (!month || typeof profit !== "number" || !Array.isArray(properties)) {
      return res.status(400).json({ message: "Invalid payload: month, profit (number), and properties (array) are required" });
    }

    const update = {
      $inc: { totalProfit: profit },
      $push: { properties: { $each: properties } },
    };

    const result = await financesCollection.findOneAndUpdate(
      { month },
      update,
      { upsert: true, returnDocument: "after" }
    );

    res.status(200).json(result.value);
  } catch (err) {
    console.error("Error adding/updating finances:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// Graceful shutdown
process.on("SIGINT", async () => {
  if (client) {
    await client.close();
    console.log("MongoDB connection closed");
  }
  process.exit(0);
});

export default router;