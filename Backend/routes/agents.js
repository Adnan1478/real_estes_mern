import express from "express";
import { MongoClient, ObjectId } from "mongodb";
import multer from "multer";
import path from "path";
import { v4 as uuidv4 } from "uuid";
import { fileURLToPath } from "url";

const router = express.Router();
const uri = "mongodb://localhost:27017";
let client, db, usersCollection;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const initializeDB = async () => {
  try {
    console.log("[Backend] Initializing MongoDB connection for agents...");
    client = new MongoClient(uri, {
      connectTimeoutMS: 10000,
      serverSelectionTimeoutMS: 10000,
    });
    await client.connect();
    db = client.db("myDatabase");
    usersCollection = db.collection("user");
    console.log("[Backend] Connected to MongoDB for agents");
  } catch (err) {
    console.error("[Backend] Failed to initialize MongoDB for agents:", err.message, err.stack);
    throw err;
  }
};

// Initialize DB
initializeDB().catch((err) => {
  console.error("[Backend] Server startup failed due to DB error:", err.message, err.stack);
  process.exit(1);
});

// Multer configuration for image uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dest = path.join(__dirname, "../../frontend/public/agent-images");
    console.log("[Backend] Multer destination:", dest);
    cb(null, dest);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const filename = `${Date.now()}_${uuidv4()}${ext}`;
    console.log("[Backend] Multer generated filename:", filename);
    cb(null, filename);
  },
});
const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    console.log("[Backend] Filtering file:", file.originalname, file.mimetype);
    const filetypes = /jpeg|jpg|png/;
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = filetypes.test(file.mimetype);
    if (extname && mimetype) {
      cb(null, true);
    } else {
      cb(new Error("Image must be JPEG or PNG"));
    }
  },
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
});

// Middleware to validate useremail
const validateUser = (req, res, next) => {
  const userEmail = req.headers["useremail"]?.toLowerCase();
  console.log("[Backend] Validating user email:", userEmail);
  if (!userEmail) {
    return res.status(401).json({ message: "Unauthorized: Missing useremail header" });
  }
  next();
};

// Test route
router.get("/test", (req, res) => {
  console.log("[Backend] Received GET /api/agents/test request");
  res.json({ message: "Agents route is working" });
});

// Get all agents
router.get("/", async (req, res) => {
  try {
    console.log("[Backend] Received GET /api/agents request");
    const agents = await usersCollection.find({ role: "agent" }).toArray();
    console.log("[Backend] Fetched agents:", agents.length);
    res.json(agents);
  } catch (err) {
    console.error("[Backend] Error fetching agents:", err.message, err.stack);
    res.status(500).json({ message: err.message || "Server error" });
  }
});

// Get agent by ID
router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    console.log("[Backend] Received GET /api/agents/", id);
    const agent = await usersCollection.findOne({ _id: new ObjectId(id), role: "agent" });
    if (!agent) {
      console.log("[Backend] Agent not found:", id);
      return res.status(404).json({ message: "Agent not found" });
    }
    console.log("[Backend] Fetched agent:", agent._id);
    res.json(agent);
  } catch (err) {
    console.error("[Backend] Error fetching agent:", err.message, err.stack);
    res.status(500).json({ message: err.message || "Server error" });
  }
});

// Get agent by email
router.get("/email/:email", validateUser, async (req, res) => {
  try {
    const { email } = req.params;
    console.log("[Backend] Received GET /api/agents/email/", email);
    const agent = await usersCollection.findOne({ email: email.toLowerCase(), role: "agent" });
    if (!agent) {
      console.log("[Backend] Agent not found for email:", email);
      return res.status(404).json({ message: "Agent not found" });
    }
    console.log("[Backend] Fetched agent by email:", agent._id);
    res.json(agent);
  } catch (err) {
    console.error("[Backend] Error fetching agent by email:", err.message, err.stack);
    res.status(500).json({ message: err.message || "Server error" });
  }
});

// POST new agent
router.post("/", validateUser, upload.single("image"), async (req, res) => {
  try {
    console.log("[Backend] Received POST /api/agents request");
    console.log("[Backend] Request body:", req.body);
    console.log("[Backend] Uploaded file:", req.file);
    const { name, email, phone, agency, blocked } = req.body;
    if (!name || !email || !phone) {
      console.log("[Backend] Missing required fields");
      return res.status(400).json({ message: "Name, email, and phone are required" });
    }
    if (!req.file) {
      console.log("[Backend] No image uploaded");
      return res.status(400).json({ message: "Profile image is required" });
    }

    const existingUser = await usersCollection.findOne({ email });
    if (existingUser) {
      console.log("[Backend] Email already registered:", email);
      return res.status(400).json({ message: "Email already registered" });
    }

    const imagePath = `/agent-images/${req.file.filename}`;
    console.log("[Backend] Generated image path:", imagePath);
    const newAgent = {
      name,
      email,
      phone,
      agency: agency || "",
      image: imagePath,
      role: "agent",
      blocked: parseInt(blocked) || 0,
      createdAt: new Date(),
    };
    console.log("[Backend] Inserting new agent:", newAgent);

    const result = await usersCollection.insertOne(newAgent);
    const insertedAgent = await usersCollection.findOne({ _id: result.insertedId });
    console.log("[Backend] Inserted agent:", insertedAgent._id);
    res.status(201).json(insertedAgent);
  } catch (err) {
    console.error("[Backend] Error adding agent:", err.message, err.stack);
    res.status(500).json({ message: err.message || "Server error" });
  }
});

// PUT update agent by ID
router.put("/:id", validateUser, upload.single("image"), async (req, res) => {
  try {
    const { id } = req.params;
    console.log("[Backend] Received PUT /api/agents/", id);
    console.log("[Backend] Request body:", req.body);
    console.log("[Backend] Uploaded file:", req.file);
    const { name, email, phone, agency, blocked } = req.body;
    if (!name || !email || !phone) {
      console.log("[Backend] Missing required fields");
      return res.status(400).json({ message: "Name, email, and phone are required" });
    }

    let imagePath;
    if (req.file) {
      imagePath = `/agent-images/${req.file.filename}`;
      console.log("[Backend] Generated new image path:", imagePath);
    } else {
      const existingAgent = await usersCollection.findOne({ _id: new ObjectId(id), role: "agent" });
      if (!existingAgent) {
        console.log("[Backend] Agent not found:", id);
        return res.status(404).json({ message: "Agent not found" });
      }
      imagePath = existingAgent.image && existingAgent.image.startsWith("/agent-images/")
        ? existingAgent.image
        : null;
      console.log("[Backend] No new image, retaining existing:", imagePath);
    }

    const updates = {
      name,
      email,
      phone,
      agency: agency || "",
      image: imagePath,
      role: "agent",
      blocked: parseInt(blocked) || 0,
    };
    console.log("[Backend] Updating agent with:", updates);

    const result = await usersCollection.updateOne(
      { _id: new ObjectId(id), role: "agent" },
      { $set: updates }
    );
    if (result.matchedCount === 0) {
      console.log("[Backend] Agent not found for update:", id);
      return res.status(404).json({ message: "Agent not found" });
    }
    if (result.modifiedCount === 0 && !req.file) {
      console.log("[Backend] No changes made to agent:", id);
      return res.status(400).json({ message: "No changes made to agent" });
    }
    const updatedAgent = await usersCollection.findOne({ _id: new ObjectId(id) });
    console.log("[Backend] Updated agent:", updatedAgent._id);
    res.json(updatedAgent);
  } catch (err) {
    console.error("[Backend] Error updating agent:", err.message, err.stack);
    res.status(500).json({ message: err.message || "Server error" });
  }
});

// PUT update agent by email
router.put("/email/:email", validateUser, upload.single("image"), async (req, res) => {
  try {
    const { email } = req.params;
    console.log("[Backend] Received PUT /api/agents/email/", email);
    console.log("[Backend] Request body:", req.body);
    console.log("[Backend] Uploaded file:", req.file);
    const { name, email: newEmail, phone, agency, blocked } = req.body;
    if (!name || !newEmail || !phone) {
      console.log("[Backend] Missing required fields");
      return res.status(400).json({ message: "Name, email, and phone are required" });
    }

    let imagePath;
    if (req.file) {
      imagePath = `/agent-images/${req.file.filename}`;
      console.log("[Backend] Generated new image path:", imagePath);
    } else {
      const existingAgent = await usersCollection.findOne({
        email: email.toLowerCase(),
        role: "agent",
      });
      if (!existingAgent) {
        console.log("[Backend] Agent not found for email:", email);
        return res.status(404).json({ message: "Agent not found" });
      }
      imagePath = existingAgent.image && existingAgent.image.startsWith("/agent-images/")
        ? existingAgent.image
        : null;
      console.log("[Backend] No new image, retaining existing:", imagePath);
    }

    const updates = {
      name,
      email: newEmail,
      phone,
      agency: agency || "",
      image: imagePath,
      role: "agent",
      blocked: parseInt(blocked) || 0,
    };
    console.log("[Backend] Updating agent with:", updates);

    const result = await usersCollection.updateOne(
      { email: email.toLowerCase(), role: "agent" },
      { $set: updates }
    );
    if (result.matchedCount === 0) {
      console.log("[Backend] Agent not found for update:", email);
      return res.status(404).json({ message: "Agent not found" });
    }
    if (result.modifiedCount === 0 && !req.file) {
      console.log("[Backend] No changes made to agent:", email);
      return res.status(400).json({ message: "No changes made to agent" });
    }
    const updatedAgent = await usersCollection.findOne({
      email: newEmail.toLowerCase(),
      role: "agent",
    });
    console.log("[Backend] Updated agent:", updatedAgent._id);
    res.json(updatedAgent);
  } catch (err) {
    console.error("[Backend] Error updating agent by email:", err.message, err.stack);
    res.status(500).json({ message: err.message || "Server error" });
  }
});

// DELETE agent
router.delete("/:id", validateUser, async (req, res) => {
  try {
    const { id } = req.params;
    console.log("[Backend] Received DELETE /api/agents/", id);
    const result = await usersCollection.deleteOne({ _id: new ObjectId(id), role: "agent" });
    if (result.deletedCount === 0) {
      console.log("[Backend] Agent not found for deletion:", id);
      return res.status(404).json({ message: "Agent not found" });
    }
    console.log("[Backend] Agent deleted:", id);
    res.json({ message: "Agent deleted successfully" });
  } catch (err) {
    console.error("[Backend] Error deleting agent:", err.message, err.stack);
    res.status(500).json({ message: err.message || "Server error" });
  }
});

// Graceful shutdown
process.on("SIGINT", async () => {
  if (client) {
    await client.close();
    console.log("[Backend] MongoDB connection for agents closed");
  }
  process.exit(0);
});

export default router;