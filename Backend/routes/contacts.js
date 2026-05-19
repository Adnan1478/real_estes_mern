import express from "express";
import { MongoClient, ObjectId } from "mongodb"; // Import ObjectId for _id handling

const router = express.Router();
const uri = "mongodb://localhost:27017";
let client, db, contactsCollection;

const initializeDB = async () => {
  try {
    client = new MongoClient(uri, { useUnifiedTopology: true });
    await client.connect();
    db = client.db("myDatabase");
    contactsCollection = db.collection("contacts");
    console.log("Connected to MongoDB successfully");

    // Seed initial data (runs once on initialization)
    const existing = await contactsCollection.find().limit(1).toArray();
    if (existing.length === 0) {
      const initialData = [
        {
          name: "Sample Name",
          email: "sample@example.com",
          message: "This is a sample message.",
          created_at: new Date()
        },
      ];
      
      await contactsCollection.insertMany(initialData);
      console.log("Contacts collection seeded with initial data");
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

// GET all contact data
router.get("/", async (req, res) => {
  try {
    const contacts = await contactsCollection.find({}).toArray();
    if (!contacts || contacts.length === 0) {
      return res.status(404).json({ message: "No contact data available" });
    }
    res.json(contacts);
  } catch (err) {
    console.error("Error fetching contacts:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// POST endpoint to handle contact form submissions
router.post("/", async (req, res) => {
  const { name, email, message } = req.body;
  
  if (!name || !email || !message) {
    return res.status(400).json({ error: 'All fields are required.' });
  }

  try {
    const result = await contactsCollection.insertOne({
      name,
      email,
      message,
      created_at: new Date()
    });
    res.status(200).json({ message: 'Message saved successfully.', id: result.insertedId });
  } catch (err) {
    console.error("Error inserting contact:", err);
    res.status(500).json({ error: 'Failed to save message.' });
  }
});

// DELETE endpoint to remove a specific feedback
router.delete("/:id", async (req, res) => {
  const { id } = req.params;
  
  try {
    const result = await contactsCollection.deleteOne({ _id: new ObjectId(id) });
    if (result.deletedCount === 0) {
      return res.status(404).json({ error: 'Feedback not found.' });
    }
    res.status(200).json({ message: 'Feedback deleted successfully.' });
  } catch (err) {
    console.error("Error deleting contact:", err);
    res.status(500).json({ error: 'Failed to delete feedback.' });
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