import express from "express";
import { MongoClient, ObjectId } from "mongodb";
import multer from "multer";
import path from "path";
import { v4 as uuidv4 } from "uuid";
import { fileURLToPath } from "url";

const router = express.Router();
const uri = "mongodb://localhost:27017";
let client, db, propertiesCollection;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const initializeDB = async () => {
  try {
    console.log("[Backend] Initializing MongoDB connection...");
    client = new MongoClient(uri, {
      connectTimeoutMS: 10000,
      serverSelectionTimeoutMS: 10000,
    });
    await client.connect();
    db = client.db("myDatabase");
    propertiesCollection = db.collection("properties");
    console.log("[Backend] Connected to MongoDB for properties collection");
  } catch (err) {
    console.error("[Backend] Failed to initialize MongoDB:", err.message, err.stack);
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
    const dest = path.join(__dirname, "../../frontend/public/images");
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
      cb(new Error("Images must be JPEG or PNG"));
    }
  },
  limits: { fileSize: 5 * 1024 * 1024 },
});

// Middleware to validate useremail
const validateUser = (req, res, next) => {
  const userEmail = req.headers["useremail"]?.toLowerCase();
  console.log("[Backend] Validating user email:", userEmail);
  if (!userEmail) {
    return res.status(401).json({ message: "Unauthorized: Missing useremail header" });
  }
  req.userEmail = userEmail;
  next();
};

// Test route
router.get("/test", (req, res) => {
  console.log("[Backend] Received GET /api/properties/test request");
  res.json({ message: "Properties route is working" });
});

// Get all properties
router.get("/", async (req, res) => {
  try {
    console.log("[Backend] Received GET /api/properties request");
    const properties = await propertiesCollection.find({}).toArray();
    console.log("[Backend] Fetched properties:", properties.length, "records");
    res.json(properties);
  } catch (err) {
    console.error("[Backend] Error fetching properties:", err.message, err.stack);
    res.status(500).json({ message: err.message || "Server error" });
  }
});

// Get properties for a specific agent
router.get("/agent/:agentEmail", validateUser, async (req, res) => {
  try {
    const { agentEmail } = req.params;
    console.log("[Backend] Received GET /api/properties/agent/", agentEmail);

    // Security: Ensure the requesting user is the agent
    if (req.userEmail !== agentEmail) {
      console.log("[Backend] Unauthorized: User", req.userEmail, "trying to access agent", agentEmail);
      return res.status(403).json({ message: "Unauthorized: You can only access your own properties" });
    }

    // Query properties where listedBy matches the agent's email
    const properties = await propertiesCollection.find({ listedBy: agentEmail }).toArray();
    console.log("[Backend] Found", properties.length, "properties for agent:", agentEmail);
    res.json(properties);
  } catch (err) {
    console.error("[Backend] Error fetching agent properties:", err.message, err.stack);
    res.status(500).json({ message: err.message || "Server error" });
  }
});

// Get property by ID
router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    console.log("[Backend] Received GET /api/properties/", id);
    const property = await propertiesCollection.findOne({ _id: new ObjectId(id) });
    if (!property) {
      console.log("[Backend] Property not found:", id);
      return res.status(404).json({ message: "Property not found" });
    }
    console.log("[Backend] Fetched property:", property._id);
    res.json(property);
  } catch (err) {
    console.error("[Backend] Error fetching property:", err.message, err.stack);
    res.status(500).json({ message: err.message || "Server error" });
  }
});

// POST new property
router.post("/", validateUser, upload.array("images", 10), async (req, res) => {
  try {
    console.log("[Backend] Received POST /api/properties request");
    console.log("[Backend] Request body:", req.body);
    console.log("[Backend] Uploaded files:", req.files);
    const { title, description, type, price, location, features, status, approvedByAdmin, quantity } = req.body;
    if (!title || !description || !type || !price || !location || !features || !status) {
      console.log("[Backend] Missing required fields");
      return res.status(400).json({ message: "All fields are required" });
    }
    if (!req.files || req.files.length < 2) {
      console.log("[Backend] Insufficient images:", req.files ? req.files.length : 0);
      return res.status(400).json({ message: "At least 2 images are required" });
    }

    const imagePaths = req.files.map((file) => `/images/${file.filename}`);
    console.log("[Backend] Generated image paths:", imagePaths);
    const parsedLocation = typeof location === "string" ? JSON.parse(location) : location;
    const parsedFeatures = typeof features === "string" ? JSON.parse(features) : features;

    const newProperty = {
      title,
      description,
      type,
      price: parseFloat(price),
      quantity: type === "Apartment" ? parseInt(quantity, 10) || 1 : undefined,
      location: parsedLocation,
      features: parsedFeatures,
      status,
      images: imagePaths,
      listedBy: req.userEmail, // Store email directly
      approvedByAdmin: approvedByAdmin === "true",
      createdAt: new Date(),
    };
    console.log("[Backend] Inserting new property:", newProperty);

    const result = await propertiesCollection.insertOne(newProperty);
    const insertedProperty = await propertiesCollection.findOne({ _id: result.insertedId });
    console.log("[Backend] Inserted property:", insertedProperty._id);
    res.status(201).json(insertedProperty);
  } catch (err) {
    console.error("[Backend] Error adding property:", err.message, err.stack);
    res.status(500).json({ message: err.message || "Server error" });
  }
});

// PUT update property
router.put("/:id", validateUser, upload.array("images", 10), async (req, res) => {
  try {
    const { id } = req.params;
    console.log("[Backend] Received PUT /api/properties/", id);
    console.log("[Backend] Request body:", req.body);
    console.log("[Backend] Uploaded files:", req.files);
    const { title, description, type, price, location, features, status, images, approvedByAdmin, quantity } = req.body;
    if (!title || !description || !type || !price || !location || !features || !status) {
      console.log("[Backend] Missing required fields");
      return res.status(400).json({ message: "All fields are required" });
    }

    const parsedLocation = typeof location === "string" ? JSON.parse(location) : location;
    const parsedFeatures = typeof features === "string" ? JSON.parse(features) : features;

    let imagePaths;
    if (req.files && req.files.length > 0) {
      if (req.files.length < 2) {
        console.log("[Backend] Insufficient images:", req.files.length);
        return res.status(400).json({ message: "At least 2 images are required when updating images" });
      }
      imagePaths = req.files.map((file) => `/images/${file.filename}`);
      console.log("[Backend] Generated new image paths:", imagePaths);
    } else {
      const existingProperty = await propertiesCollection.findOne({ _id: new ObjectId(id) });
      if (!existingProperty) {
        console.log("[Backend] Property not found:", id);
        return res.status(404).json({ message: "Property not found" });
      }
      imagePaths = existingProperty.images || [];
      if (images) {
        const parsedImages = typeof images === "string" ? JSON.parse(images) : images;
        if (Array.isArray(parsedImages) && parsedImages.every((img) => typeof img === "string" && img.startsWith("/images/"))) {
          imagePaths = parsedImages;
          console.log("[Backend] Using provided valid image paths:", imagePaths);
        } else {
          console.log("[Backend] Invalid image paths provided, retaining existing:", imagePaths);
        }
      } else {
        console.log("[Backend] No new images, retaining existing:", imagePaths);
      }
    }

    const updates = {
      title,
      description,
      type,
      price: parseFloat(price),
      quantity: type === "Apartment" ? parseInt(quantity, 10) || 1 : undefined,
      location: parsedLocation,
      features: parsedFeatures,
      status,
      images: imagePaths,
    };

    if (approvedByAdmin !== undefined) {
      updates.approvedByAdmin = approvedByAdmin === "true";
    }

    console.log("[Backend] Updating property with:", updates);

    // ADMIN OVERRIDE: Check if user is admin
    const isAdmin = req.userEmail === "maheshmaheta700@gmail.com"; // Updated to your actual admin email

    const filter = isAdmin
      ? { _id: new ObjectId(id) } // Admin can update any
      : { _id: new ObjectId(id), listedBy: req.userEmail }; // Agent can only update own

    const result = await propertiesCollection.updateOne(
      filter,
      { $set: updates }
    );

    if (result.matchedCount === 0) {
      console.log("[Backend] Property not found or not authorized:", id, req.userEmail, "isAdmin:", isAdmin);
      return res.status(404).json({ message: "Property not found or you don't have permission to update it" });
    }

    const updatedProperty = await propertiesCollection.findOne({ _id: new ObjectId(id) });
    console.log("[Backend] Updated property:", updatedProperty._id);
    res.json(updatedProperty);
  } catch (err) {
    console.error("[Backend] Error updating property:", err.message, err.stack);
    res.status(500).json({ message: err.message || "Server error" });
  }
});

// DELETE property
router.delete("/:id", validateUser, async (req, res) => {
  try {
    const { id } = req.params;
    console.log("[Backend] Received DELETE /api/properties/", id);

    const isAdmin = req.userEmail === "maheshmaheta700@gmail.com"; // Updated to your actual admin email

    const filter = isAdmin
      ? { _id: new ObjectId(id) }
      : { _id: new ObjectId(id), listedBy: req.userEmail };

    const result = await propertiesCollection.deleteOne(filter);
    if (result.deletedCount === 0) {
      console.log("[Backend] Property not found or not authorized:", id, req.userEmail);
      return res.status(404).json({ message: "Property not found or you don't have permission to delete it" });
    }
    console.log("[Backend] Property deleted:", id);
    res.json({ message: "Property deleted successfully" });
  } catch (err) {
    console.error("[Backend] Error deleting property:", err.message, err.stack);
    res.status(500).json({ message: err.message || "Server error" });
  }
});

// Graceful shutdown
process.on("SIGINT", async () => {
  if (client) {
    await client.close();
    console.log("[Backend] MongoDB connection for properties closed");
  }
  process.exit(0);
});

export default router;