// routes/record.js
import express from "express";
import Record from "../models/Record.js";

const router = express.Router();

// GET /record  -> list all
router.get("/", async (req, res) => {
  try {
    const items = await Record.find().sort({ createdAt: -1 });
    res.json(items);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /record -> create
router.post("/", async (req, res) => {
  try {
    const record = new Record(req.body);
    const saved = await record.save();
    res.status(201).json(saved);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// GET /record/:id -> single
router.get("/:id", async (req, res) => {
  try {
    const rec = await Record.findById(req.params.id);
    if (!rec) return res.status(404).json({ message: "Not found" });
    res.json(rec);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /record/:id -> update
router.put("/:id", async (req, res) => {
  try {
    const updated = await Record.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!updated) return res.status(404).json({ message: "Not found" });
    res.json(updated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// DELETE /record/:id -> delete
router.delete("/:id", async (req, res) => {
  try {
    const deleted = await Record.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Not found" });
    res.json({ message: "Deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
