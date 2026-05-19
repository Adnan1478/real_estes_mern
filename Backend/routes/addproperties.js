import express from "express";
import { MongoClient, ObjectId } from "mongodb";
import multer from "multer";
import path from "path";
import { v4 as uuidv4 } from "uuid";
import { fileURLToPath } from "url";

const router = express.Router();
const uri = "mongodb://localhost:27017";
let client, db, propertiesCollection, userCollection;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const initializeDB = async () => {
  try {
  
    client = new MongoClient(uri, {
      connectTimeoutMS: 10000,
      serverSelectionTimeoutMS: 10000,
    });
    await client.connect();
    db = client.db("myDatabase");
    propertiesCollection = db.collection("properties");
    userCollection = db.collection("user");
  } catch (err) {
    console.error("[Backend] Failed to initialize MongoDB for properties:", {
      message: err.message,
      stack: err.stack,
      timestamp: new Date().toISOString(),
    });
    throw err;
  }
};

// Initialize DB
initializeDB().catch((err) => {
  console.error("[Backend] Server startup failed due to DB error:", {
    message: err.message,
    stack: err.stack,
    timestamp: new Date().toISOString(),
  });
  process.exit(1);
});

// Multer configuration for image uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dest = path.join(__dirname, "../../frontend/public/images");
    cb(null, dest);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const filename = `${Date.now()}_${uuidv4()}${ext}`;
    cb(null, filename);
  },
});
const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    const filetypes = /jpeg|jpg|png/;
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = filetypes.test(file.mimetype);
    if (extname && mimetype) {
      cb(null, true);
    } else {
      const error = new Error("Images must be JPEG or PNG");
      console.error("[Backend] File filter error:", { file: file.originalname, error: error.message });
      cb(error);
    }
  },
  limits: { fileSize: 5 * 1024 * 1024 },
});

// Middleware to validate useremail
const validateUser = (req, res, next) => {
  const userEmail = req.headers["useremail"]?.toLowerCase();
  if (!userEmail) {
    const errorMsg = "Unauthorized: Missing useremail header";
    console.error("[Backend] Validation failed:", { error: errorMsg, headers: req.headers });
    return res.status(401).json({ message: errorMsg });
  }
  req.userEmail = userEmail;
  next();
};

// Test route
router.get("/test", (req, res) => {
  console.log("[Backend] Received GET /api/addproperties/test request from:", req.ip, "at", new Date().toISOString());
  res.json({ message: "Addproperties route is working", timestamp: new Date().toISOString() });
});

// Get all listings
router.get("/", async (req, res) => {
  try {
    const listings = await propertiesCollection.find({}).toArray();
    res.json(listings);
  } catch (err) {
    console.error("[Backend] Error fetching all listings:", {
      message: err.message,
      stack: err.stack,
      timestamp: new Date().toISOString(),
    });
    res.status(500).json({ message: err.message || "Server error" });
  }
});

// Get listings by listedBy
router.get("/listedBy/:listedBy", validateUser, async (req, res) => {
  try {
    const { listedBy } = req.params;

    // Security: Ensure the requesting user is the agent
    if (req.userEmail !== listedBy) {
      console.log("[Backend] Unauthorized: User", req.userEmail, "trying to access listings for", listedBy);
      return res.status(403).json({ message: "Unauthorized: You can only access your own listings" });
    }

    const user = await userCollection.findOne({ email: listedBy });
    let objectIdString = null;
    if (user) {
      objectIdString = user._id.toString();
      console.log("[Backend] Found user ID for email:", listedBy, "ID:", objectIdString);
    } else {
      console.log("[Backend] No user found for email:", listedBy, "- querying only with email");
    }

    const query = objectIdString 
      ? { listedBy: { $in: [listedBy, objectIdString] } }
      : { listedBy };

    const listings = await propertiesCollection.find(query).toArray();
    console.log("[Backend] Fetched listings for listedBy:", listedBy, { count: listings.length, sample: listings.slice(0, 2), timestamp: new Date().toISOString() });
    res.json(listings);
  } catch (err) {
    console.error("[Backend] Error fetching listings by listedBy:", {
      listedBy,
      message: err.message,
      stack: err.stack,
      timestamp: new Date().toISOString(),
    });
    res.status(500).json({ message: err.message || "Server error" });
  }
});

// Get listing by ID
router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    console.log("[Backend] Received GET /api/addproperties/", id, "from:", req.ip, "with headers:", req.headers, "at", new Date().toISOString());
    const listing = await propertiesCollection.findOne({ _id: new ObjectId(id) });
    if (!listing) {
      console.log("[Backend] Listing not found:", id, "at", new Date().toISOString());
      return res.status(404).json({ message: "Listing not found" });
    }
    console.log("[Backend] Fetched listing:", { _id: listing._id, title: listing.title || 'Untitled', timestamp: new Date().toISOString() });
    res.json(listing);
  } catch (err) {
    console.error("[Backend] Error fetching listing:", {
      id,
      message: err.message,
      stack: err.stack,
      timestamp: new Date().toISOString(),
    });
    res.status(500).json({ message: err.message || "Server error" });
  }
});

// POST new listing
router.post("/", validateUser, upload.array("images", 10), async (req, res) => {
  try {
    console.log("[Backend] Received POST /api/addproperties request from:", req.ip, "with headers:", req.headers, "at", new Date().toISOString());
    console.log("[Backend] Request body:", req.body, "Uploaded files:", req.files?.length || 0);
    const { title, description, type, price, location, features, status, approvedByAdmin = "true" } = req.body;
    if (!title || !description || !type || !price || !location || !features || !status) {
      console.log("[Backend] Validation failed: Missing required fields at", new Date().toISOString());
      return res.status(400).json({ message: "All fields are required" });
    }
    if (!req.files || req.files.length < 2) {
      console.log("[Backend] Validation failed: Insufficient images (", req.files?.length || 0, ") at", new Date().toISOString());
      return res.status(400).json({ message: "At least 2 images are required" });
    }

    const imagePaths = req.files.map((file) => `/images/${file.filename}`);
    console.log("[Backend] Generated image paths:", imagePaths);
    const parsedLocation = typeof location === "string" ? JSON.parse(location) : location;
    const parsedFeatures = typeof features === "string" ? JSON.parse(features) : features;

    const newListing = {
      title,
      description,
      type,
      price: parseFloat(price),
      location: parsedLocation,
      features: parsedFeatures,
      status,
      images: imagePaths,
      listedBy: req.userEmail,
      approvedByAdmin: approvedByAdmin === "true",
      createdAt: new Date(),
    };
    console.log("[Backend] Inserting new listing:", { title: newListing.title, listedBy: newListing.listedBy, timestamp: new Date().toISOString() });

    const result = await propertiesCollection.insertOne(newListing);
    const insertedListing = await propertiesCollection.findOne({ _id: result.insertedId });
    console.log("[Backend] Listing inserted successfully:", { _id: insertedListing._id, timestamp: new Date().toISOString() });
    res.status(201).json(insertedListing);
  } catch (err) {
    console.error("[Backend] Error adding listing:", {
      message: err.message,
      stack: err.stack,
      body: req.body,
      files: req.files,
      timestamp: new Date().toISOString(),
    });
    res.status(500).json({ message: err.message || "Server error" });
  }
});

// PUT update listing
router.put("/:id", validateUser, upload.array("images", 10), async (req, res) => {
  try {
    const { id } = req.params;
    console.log("[Backend] Received PUT /api/addproperties/", id, "from:", req.ip, "with headers:", req.headers, "at", new Date().toISOString());
    console.log("[Backend] Request body:", req.body, "Uploaded files:", req.files?.length || 0);
    const { title, description, type, price, location, features, status, images, approvedByAdmin } = req.body;
    if (!title || !description || !type || !price || !location || !features || !status) {
      console.log("[Backend] Validation failed: Missing required fields at", new Date().toISOString());
      return res.status(400).json({ message: "All fields are required" });
    }

    const user = await userCollection.findOne({ email: req.userEmail });
    let objectIdString = null;
    if (user) {
      objectIdString = user._id.toString();
      console.log("[Backend] Found user ID for email:", req.userEmail, "ID:", objectIdString);
    } else {
      console.log("[Backend] No user found for email:", req.userEmail, "- updating only with email");
    }

    const parsedLocation = typeof location === "string" ? JSON.parse(location) : location;
    const parsedFeatures = typeof features === "string" ? JSON.parse(features) : features;

    let imagePaths;
    if (req.files && req.files.length > 0) {
      if (req.files.length < 2) {
        console.log("[Backend] Validation failed: Insufficient images (", req.files.length, ") at", new Date().toISOString());
        return res.status(400).json({ message: "At least 2 images are required when updating images" });
      }
      imagePaths = req.files.map((file) => `/images/${file.filename}`);
      console.log("[Backend] Generated new image paths:", imagePaths);
    } else {
      const existingListing = await propertiesCollection.findOne({ _id: new ObjectId(id) });
      if (!existingListing) {
        console.log("[Backend] Listing not found for update:", id, "at", new Date().toISOString());
        return res.status(404).json({ message: "Listing not found" });
      }
      imagePaths = existingListing.images || [];
      if (images) {
        const parsedImages = typeof images === "string" ? JSON.parse(images) : images;
        if (Array.isArray(parsedImages) && parsedImages.every((img) => typeof img === "string" && img.startsWith("/images/"))) {
          imagePaths = parsedImages;
          console.log("[Backend] Using provided image paths:", imagePaths);
        } else {
          console.log("[Backend] Invalid image paths, retaining existing:", imagePaths);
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
      location: parsedLocation,
      features: parsedFeatures,
      status,
      images: imagePaths,
    };

    if (approvedByAdmin !== undefined) {
      updates.approvedByAdmin = approvedByAdmin === "true";
    }

    console.log("[Backend] Updating listing with:", { id, updates, timestamp: new Date().toISOString() });

    const query = objectIdString 
      ? { 
          _id: new ObjectId(id),
          listedBy: { $in: [req.userEmail, objectIdString] }
        }
      : { _id: new ObjectId(id), listedBy: req.userEmail };

    const result = await propertiesCollection.updateOne(query, { $set: updates });
    if (result.matchedCount === 0) {
      console.log("[Backend] Listing not found or not owned by user:", id, "user:", req.userEmail, "at", new Date().toISOString());
      return res.status(404).json({ message: "Listing not found or you don't have permission to update it" });
    }
    if (result.modifiedCount === 0 && (!req.files || req.files.length === 0)) {
      console.log("[Backend] No changes made to listing:", id, "at", new Date().toISOString());
      return res.status(400).json({ message: "No changes made to listing" });
    }
    const updatedListing = await propertiesCollection.findOne({ _id: new ObjectId(id) });
    console.log("[Backend] Listing updated successfully:", { _id: updatedListing._id, timestamp: new Date().toISOString() });
    res.json(updatedListing);
  } catch (err) {
    console.error("[Backend] Error updating listing:", {
      id,
      message: err.message,
      stack: err.stack,
      body: req.body,
      files: req.files,
      timestamp: new Date().toISOString(),
    });
    res.status(500).json({ message: err.message || "Server error" });
  }
});

// DELETE listing
router.delete("/:id", validateUser, async (req, res) => {
  try {
    const { id } = req.params;
    console.log("[Backend] Received DELETE /api/addproperties/", id, "from:", req.ip, "with headers:", req.headers, "at", new Date().toISOString());

    const user = await userCollection.findOne({ email: req.userEmail });
    let objectIdString = null;
    if (user) {
      objectIdString = user._id.toString();
      console.log("[Backend] Found user ID for email:", req.userEmail, "ID:", objectIdString);
    } else {
      console.log("[Backend] No user found for email:", req.userEmail, "- deleting only with email");
    }

    const query = objectIdString 
      ? { 
          _id: new ObjectId(id),
          listedBy: { $in: [req.userEmail, objectIdString] }
        }
      : { _id: new ObjectId(id), listedBy: req.userEmail };

    const result = await propertiesCollection.deleteOne(query);
    if (result.deletedCount === 0) {
      console.log("[Backend] Listing not found or not owned by user:", id, "user:", req.userEmail, "at", new Date().toISOString());
      return res.status(404).json({ message: "Listing not found or you don't have permission to delete it" });
    }
    console.log("[Backend] Listing deleted successfully:", { id, timestamp: new Date().toISOString() });
    res.json({ message: "Listing deleted successfully", timestamp: new Date().toISOString() });
  } catch (err) {
    console.error("[Backend] Error deleting listing:", {
      id,
      message: err.message,
      stack: err.stack,
      timestamp: new Date().toISOString(),
    });
    res.status(500).json({ message: err.message || "Server error" });
  }
});

// Graceful shutdown
process.on("SIGINT", async () => {
  if (client) {
    await client.close();
    console.log("[Backend] MongoDB connection closed at:", new Date().toISOString());
  }
  process.exit(0);
});

export default router;