// routes/viewingRequests.js
import express from "express";
import { MongoClient, ObjectId } from "mongodb";

const router = express.Router();
const uri = "mongodb://127.0.0.1:27017";
let client, db, viewingRequestsCollection;

const initializeDB = async () => {
  try {
    client = new MongoClient(uri);
    await client.connect();
    db = client.db("myDatabase");
    viewingRequestsCollection = db.collection("viewingRequests");
    console.log("Connected to MongoDB: myDatabase.viewingRequests");
    const count = await viewingRequestsCollection.countDocuments();
    console.log(`Found ${count} documents in viewingRequests collection`);
  } catch (err) {
    console.error("Failed to initialize MongoDB for viewing requests:", err);
    throw err;
  }
};

// Initialize DB before using router
initializeDB().catch((err) => {
  console.error("Server startup failed due to DB error:", err);
  process.exit(1);
});

// GET all viewing requests (for admin use)
router.get("/", async (req, res) => {
  try {
    console.log("Handling GET /api/viewingRequests request");
    const requests = await viewingRequestsCollection.find({}).toArray();
    console.log("Fetched requests length:", requests.length);
    console.log("Fetched requests:", JSON.stringify(requests, null, 2));
    res.status(200).json(requests);
  } catch (err) {
    console.error("Error fetching viewing requests:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

// PUT update feedback for a viewing request
router.put("/:id/feedback", async (req, res) => {
  try {
    const { id } = req.params;
    const { feedbackUser, rating } = req.body;
    console.log(`Handling PUT /api/viewingRequests/${id}/feedback request`);

    const result = await viewingRequestsCollection.updateOne(
      { _id: new ObjectId(id) },
      { 
        $set: { 
          feedbackUser,
          rating,
          feedbackDate: new Date()
        } 
      }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({ message: "Viewing request not found" });
    }

    console.log(`Feedback updated for request ID: ${id}`);
    res.status(200).json({ message: "Feedback submitted successfully" });
  } catch (err) {
    console.error("Error updating feedback:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

// POST a new viewing request
router.post("/", async (req, res) => {
  try {
    console.log("Handling POST /api/viewingRequests request");
    const { userEmail, propertyId, propertyTitle, viewingDate, status } = req.body;
    if (!userEmail || !propertyId || !propertyTitle || !viewingDate) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    const selectedDate = new Date(viewingDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (selectedDate < today) {
      return res.status(400).json({ message: "Viewing date cannot be in the past" });
    }

    const existingRequest = await viewingRequestsCollection.findOne({
      userEmail,
      propertyId,
      status: "pending",
    });
    if (existingRequest) {
      return res.status(400).json({ message: "A pending viewing request already exists for this property" });
    }

    const newRequest = {
      userEmail,
      propertyId,
      propertyTitle,
      viewingDate,
      status: status || "pending",
      createdAt: new Date(),
      assignedAgent: null,
      feedbackUser: null,
      feedbackAgent: null,
    };

    const result = await viewingRequestsCollection.insertOne(newRequest);
    console.log("Inserted request ID:", result.insertedId);
    res.status(201).json({ message: "Viewing request created", id: result.insertedId });
  } catch (err) {
    console.error("Error creating viewing request:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

// GET viewing requests for a specific user
router.get("/user/:userEmail", async (req, res) => {
  try {
    const { userEmail } = req.params;
    console.log(`Handling GET /api/viewingRequests/user/${userEmail} request`);
    const requests = await viewingRequestsCollection.find({ userEmail }).toArray();
    console.log(`Fetched user requests length for ${userEmail}:`, requests.length);
    console.log(`Fetched ${requests.length} viewing requests`);
    res.status(200).json(requests);
  } catch (err) {
    console.error("Error fetching user viewing requests:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

// PUT update a viewing request
router.put("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;
    console.log(`Handling PUT /api/viewingRequests/${id} request`);

    const result = await viewingRequestsCollection.updateOne(
      { _id: new ObjectId(id) },
      { $set: updates }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({ message: "Viewing request not found" });
    }

    console.log(`Updated request ID: ${id}`);
    res.status(200).json({ message: "Viewing request updated" });
  } catch (err) {
    console.error("Error updating viewing request:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

// DELETE a viewing request
router.delete("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    console.log(`Handling DELETE /api/viewingRequests/${id} request`);

    const result = await viewingRequestsCollection.deleteOne({ _id: new ObjectId(id) });

    if (result.deletedCount === 0) {
      return res.status(404).json({ message: "Viewing request not found" });
    }

    console.log(`Deleted request ID: ${id}`);
    res.status(200).json({ message: "Viewing request deleted" });
  } catch (err) {
    console.error("Error deleting viewing request:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

// Graceful shutdown
process.on("SIGINT", async () => {
  if (client) {
    await client.close();
    console.log("MongoDB connection closed for viewing requests");
  }
  process.exit(0);
});

export default router;