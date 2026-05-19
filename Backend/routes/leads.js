import express from "express";
import { MongoClient, ObjectId } from "mongodb";

const router = express.Router();
const uri = "mongodb://localhost:27017";
let client, db, leadsCollection, userCollection;

const initializeDB = async () => {
  try {
    client = new MongoClient(uri, { useUnifiedTopology: true });
    await client.connect();
    db = client.db("myDatabase");
    leadsCollection = db.collection("leads");
    userCollection = db.collection("user");
  } catch (err) {
    console.error("Failed to initialize MongoDB for leads:", err);
    throw err;
  }
};

initializeDB().catch((err) => {
  console.error("Server startup failed due to DB error:", err);
  process.exit(1);
});

// Create a lead
router.post("/", async (req, res) => {
  try {
    const { userEmail, agentEmail } = req.body;

    console.log("Received lead request:", { userEmail, agentEmail });

    if (!userEmail || !agentEmail) {
      return res.status(400).json({
        message: `Missing required fields: ${[
          !userEmail && "userEmail",
          !agentEmail && "agentEmail",
        ]
          .filter(Boolean)
          .join(", ")}`,
      });
    }

    const user = await userCollection.findOne({ email: userEmail });
    if (!user) {
      console.log("User not found for email:", userEmail);
      return res.status(404).json({ message: "User not found" });
    }

    const agent = await userCollection.findOne({ email: agentEmail, role: "agent" });
    if (!agent) {
      console.log("Agent not found for email:", agentEmail);
      return res.status(404).json({ message: "Agent not found or not an agent" });
    }

    // Check for duplicate lead
    const existingLead = await leadsCollection.findOne({ userEmail, agentEmail });
    if (existingLead) {
      console.log("Lead already exists:", { userEmail, agentEmail });
      return res.status(400).json({ message: "Lead already exists for this user and agent" });
    }

    const lead = {
      userEmail,
      agentEmail,
      status: "pending",
      createdAt: new Date(),
    };

    const result = await leadsCollection.insertOne(lead);
    res.status(201).json({ message: "Lead created successfully", leadId: result.insertedId });
  } catch (err) {
    console.error("Error creating lead:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// Get leads for an agent
router.get("/agent/:agentEmail", async (req, res) => {
  try {
    const { agentEmail } = req.params;
    console.log("Fetching leads for agentEmail:", agentEmail);
    const leads = await leadsCollection.find({ agentEmail }).toArray();
    console.log("Returning leads:", leads);
    res.json(leads);
  } catch (err) {
    console.error("Error fetching leads:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// Update lead status
router.put("/:leadId", async (req, res) => {
  try {
    const { leadId } = req.params;
    const { status } = req.body;

    console.log("Received update lead request:", { leadId, status });

    if (!status) {
      return res.status(400).json({ message: "Missing required field: status" });
    }

    if (!["pending", "contacted", "closed"].includes(status)) {
      return res.status(400).json({ message: "Invalid status. Must be 'pending', 'contacted', or 'closed'" });
    }

    const result = await leadsCollection.updateOne(
      { _id: new ObjectId(leadId) },
      { $set: { status, updatedAt: new Date() } }
    );

    if (result.matchedCount === 0) {
      console.log("Lead not found:", leadId);
      return res.status(404).json({ message: "Lead not found" });
    }

    res.json({ message: "Lead status updated successfully" });
  } catch (err) {
    console.error("Error updating lead:", err);
    res.status(500).json({ message: "Server error" });
  }
});

process.on("SIGINT", async () => {
  if (client) {
    await client.close();
    console.log("MongoDB connection for leads closed");
  }
  process.exit(0);
});

export default router;