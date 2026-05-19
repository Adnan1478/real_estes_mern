import express from "express";
import { MongoClient, ObjectId } from "mongodb";
import bcrypt from "bcryptjs";
import nodemailer from "nodemailer";

const router = express.Router();

// Mongo connection
const uri = "mongodb://localhost:27017";
const client = new MongoClient(uri);
await client.connect();
const db = client.db("myDatabase");
const userCollection = db.collection("user");

// Helper function to sanitize user data (convert _id to string, remove sensitive fields)
const sanitizeUser = (user) => ({
  ...user,
  _id: user._id.toString(),
  passwordHash: undefined, // Remove password for security
});

// ---------------- REGISTER ROUTE ----------------
router.post("/register", async (req, res) => {
  try {
    const { username, email, password, contact, role } = req.body;

    console.log("Register request received:", { username, email, contact, role });

    if (!username || !email || !password || !contact) {
      return res.status(400).json({ message: "All fields are required" });
    }

    if (contact.length > 14) {
      return res.status(400).json({ message: "Phone number cannot exceed 14 characters" });
    }

    const existingUser = await userCollection.findOne({ email });
    if (existingUser) {
      console.log("Email already registered:", email);
      return res.status(400).json({ message: "Email already registered" });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const newUser = {
      name: username,
      email,
      passwordHash,
      role: role || "user",
      phone: contact,
      image: null,
      blocked: 0,
      createdAt: new Date(),
    };

    const result = await userCollection.insertOne(newUser);

    console.log("User registered successfully:", { userId: result.insertedId.toString(), email });

    res.status(201).json({
      message: "User registered successfully",
      userId: result.insertedId.toString(),
    });
  } catch (err) {
    console.error("Error registering user:", {
      message: err.message,
      name: err.name,
      stack: err.stack,
    });
    res.status(500).json({ message: "Server error" });
  }
});

// ---------------- GET all users ----------------
router.get("/", async (req, res) => {
  try {
    console.log("Fetching all users");
    const users = await userCollection.find({}).toArray();
    console.log(`Found ${users.length} users`);
    res.json(users.map(sanitizeUser));
  } catch (err) {
    console.error("Error fetching users:", {
      message: err.message,
      name: err.name,
      stack: err.stack,
    });
    res.status(500).json({ message: err.message || "Server error" });
  }
});

// ---------------- LOGIN ROUTE ----------------
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    console.log("Login request received:", { email });

    if (!email || !password) {
      console.log("Missing email or password");
      return res.status(400).json({ message: "Email and password are required" });
    }

    const user = await userCollection.findOne({ email });
    if (!user) {
      console.log("User not found for email:", email);
      return res.status(400).json({ message: "Invalid email or password" });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      console.log("Password mismatch for email:", email);
      return res.status(400).json({ message: "Invalid email or password" });
    }

    console.log("Login successful for email:", email);

    res.json({
      message: "Login successful",
      user: sanitizeUser(user),
    });
  } catch (err) {
    console.error("Error logging in:", {
      message: err.message,
      name: err.name,
      stack: err.stack,
    });
    res.status(500).json({ message: "Server error" });
  }
});

// ---------------- FORGOT PASSWORD ----------------
router.post("/forgot-password", async (req, res) => {
  try {
    const { email } = req.body;
    console.log("Forgot-password request received:", { email });

    if (!email) {
      console.log("Email not provided");
      return res.status(400).json({ message: "Email is required" });
    }

    const user = await userCollection.findOne({ email });
    if (!user) {
      console.log("No user found for email:", email);
      return res.status(404).json({ message: "No account found with this email" });
    }

    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: "temp10csaca0error302@gmail.com",
        pass: "acasa;mac",
      },
    });

    const mailOptions = {
      from: "MERN@gmail.com",
      to: email,
      subject: "Password Reset Request",
      text: `Hello ${user.name},\n\nClick the link below to reset your password:\n\nhttp://localhost:3000/reset-password\n\nIf you didn’t request this, ignore this email.`,
    };

    await transporter.sendMail(mailOptions);
    console.log("Password reset email sent to:", email);

    res.json({ message: "Password reset link has been sent to your email." });
  } catch (err) {
    console.error("Error in forgot-password:", {
      message: err.message,
      name: err.name,
      stack: err.stack,
    });
    res.status(500).json({ message: "Server error" });
  }
});

// ---------------- RESET PASSWORD ----------------
router.post("/reset-password", async (req, res) => {
  try {
    const { email, newPassword } = req.body;
    console.log("Reset-password request received:", { email });

    if (!email || !newPassword) {
      console.log("Missing email or new password");
      return res.status(400).json({ message: "Email and new password are required" });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(newPassword, salt);

    const result = await userCollection.updateOne(
      { email },
      { $set: { passwordHash } }
    );

    if (result.modifiedCount === 0) {
      console.log("Password reset failed, no user found or no changes made for email:", email);
      return res.status(400).json({ message: "Password reset failed" });
    }

    console.log("Password reset successful for email:", email);
    res.json({ message: "Password has been reset successfully" });
  } catch (err) {
    console.error("Error in reset-password:", {
      message: err.message,
      name: err.name,
      stack: err.stack,
    });
    res.status(500).json({ message: "Server error" });
  }
});

// ---------------- GET profile ----------------
router.get("/profile", async (req, res) => {
  try {
    console.log("GET /profile request received, headers:", req.headers);
    let userEmail = req.headers["useremail"] || req.headers["userEmail"] || req.headers["UserEmail"];
    console.log("Received userEmail in GET /profile:", userEmail);

    if (!userEmail) {
      console.log("User email not provided in headers");
      return res.status(400).json({ message: "User email is required" });
    }

    const user = await userCollection.findOne({ email: userEmail });
    if (!user) {
      console.log("User not found for email:", userEmail);
      return res.status(404).json({ message: "User not found" });
    }

    console.log("Profile fetched successfully for email:", userEmail);
    res.json({
      user: sanitizeUser(user),
    });
  } catch (err) {
    console.error("Error fetching profile:", {
      message: err.message,
      name: err.name,
      stack: err.stack,
    });
    res.status(500).json({ message: "Failed to fetch profile. Please try again." });
  }
});

// ---------------- PUT update profile ----------------
router.put("/profile", async (req, res) => {
  try {
    console.log("PUT /profile request received, headers:", req.headers);
    let userEmail = req.headers["useremail"] || req.headers["userEmail"] || req.headers["UserEmail"];
    let { name, email, phone } = req.body;
    console.log("Received userEmail in PUT /profile:", userEmail, "Body:", { name, email, phone });

    if (!userEmail || !name || !email || !phone) {
      console.log("Missing required fields", { userEmail, name, email, phone });
      return res.status(400).json({ message: "Missing required fields" });
    }

    if (phone.length > 14) {
      console.log("Phone number exceeds 14 characters:", phone);
      return res.status(400).json({ message: "Phone number cannot exceed 14 characters" });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      console.log("Invalid email format:", email);
      return res.status(400).json({ message: "Invalid email format" });
    }

    const user = await userCollection.findOne({ email: userEmail });
    if (!user) {
      console.log("User not found for email:", userEmail);
      return res.status(404).json({ message: "User not found" });
    }

    // Check if the new email is already in use by another user
    const existingUser = await userCollection.findOne({ email, _id: { $ne: user._id } });
    if (existingUser) {
      console.log("Email already in use:", email);
      return res.status(400).json({ message: "Email already in use" });
    }

    const result = await userCollection.updateOne(
      { email: userEmail },
      { $set: { name, email, phone } }
    );

    if (result.matchedCount === 0) {
      console.log("User not found during update:", userEmail);
      return res.status(404).json({ message: "User not found" });
    }

    if (result.modifiedCount === 0) {
      console.log("No changes made to profile:", userEmail);
      return res.status(400).json({ message: "No changes made to profile" });
    }

    const updatedUser = await userCollection.findOne({ email });
    console.log("Profile updated successfully:", { oldEmail: userEmail, newEmail: email });
    res.json({
      user: sanitizeUser(updatedUser),
    });
  } catch (err) {
    console.error("Update profile error:", {
      message: err.message,
      name: err.name,
      stack: err.stack,
    });
    res.status(500).json({ message: "Failed to update profile. Please try again." });
  }
});

// ---------------- PUT update user ----------------
router.put("/:id", async (req, res) => {
  try {
    let { id } = req.params;
    const updates = req.body;
    console.log("PUT /:id request received:", { id, updates });

    if (!updates || Object.keys(updates).length === 0) {
      console.log("No updates provided for ID:", id);
      return res.status(400).json({ message: "No updates provided" });
    }

    if (updates.phone && updates.phone.length > 14) {
      console.log("Phone number exceeds 14 characters for ID:", id);
      return res.status(400).json({ message: "Phone number cannot exceed 14 characters" });
    }

    let objectId;
    try {
      objectId = new ObjectId(id);
    } catch (err) {
      console.error("Invalid User ID format in update:", id);
      return res.status(400).json({ message: "Invalid User ID format" });
    }

    const result = await userCollection.updateOne(
      { _id: objectId },
      { $set: updates }
    );
    if (result.matchedCount === 0) {
      console.log("User not found for ID:", id);
      return res.status(404).json({ message: "User not found" });
    }
    if (result.modifiedCount === 0) {
      console.log("No changes made to user ID:", id);
      return res.status(400).json({ message: "No changes made to user" });
    }
    const updatedUser = await userCollection.findOne({ _id: objectId });
    console.log("User updated successfully:", { id, email: updatedUser.email });
    res.json(sanitizeUser(updatedUser));
  } catch (err) {
    console.error("Error updating user:", {
      message: err.message,
      name: err.name,
      stack: err.stack,
    });
    res.status(500).json({ message: err.message || "Server error" });
  }
});

// ---------------- DELETE user ----------------
router.delete("/:id", async (req, res) => {
  try {
    let { id } = req.params;
    console.log("DELETE /:id request received:", { id });

    let objectId;
    try {
      objectId = new ObjectId(id);
    } catch (err) {
      console.error("Invalid User ID format in delete:", id);
      return res.status(400).json({ message: "Invalid User ID format" });
    }

    const result = await userCollection.deleteOne({ _id: objectId });
    if (result.deletedCount === 0) {
      console.log("User not found for ID:", id);
      return res.status(404).json({ message: "User not found" });
    }
    console.log("User deleted successfully:", { id });
    res.json({ message: "User deleted successfully" });
  } catch (err) {
    console.error("Error deleting user:", {
      message: err.message,
      name: err.name,
      stack: err.stack,
    });
    res.status(500).json({ message: err.message || "Server error" });
  }
});

export default router;