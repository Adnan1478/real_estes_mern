// models/Record.js
import mongoose from "mongoose";

const recordSchema = new mongoose.Schema({
  title: { type: String, required: true },
  content: { type: String },
  createdAt: { type: Date, default: Date.now }
});

const Record = mongoose.model("Record", recordSchema);
export default Record;
