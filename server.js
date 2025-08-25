const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const { nanoid } = require("nanoid");
require("dotenv").config(); // ✅ load .env

const app = express();
app.use(express.json());
app.use(cors());

// ✅ MongoDB connection
(async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("✅ MongoDB connected");
  } catch (err) {
    console.error("❌ MongoDB connection error:", err);
    process.exit(1); // stop server if DB fails
  }
})();

// ✅ Schema
const urlSchema = new mongoose.Schema({
  longUrl: { type: String, required: true },
  shortCode: { type: String, required: true, unique: true, index: true },
  clicks: { type: Number, default: 0 },
});

const Url = mongoose.model("Url", urlSchema);

// ✅ POST /api/shorten - Create short URL
app.post("/api/shorten", async (req, res) => {
  try {
    const { longUrl } = req.body;

    if (!longUrl) {
      return res.status(400).json({ error: "longUrl is required" });
    }

    // Check if URL already exists
    let existing = await Url.findOne({ longUrl });
    if (existing) {
      return res.json({
        shortCode: existing.shortCode,
        shortUrl: `${process.env.BASE_URL}/${existing.shortCode}`, // ✅ FIXED
      });
    }

    const shortCode = nanoid(6);
    const newUrl = new Url({ longUrl, shortCode });
    await newUrl.save();

    res.json({
      shortCode,
      shortUrl: `${process.env.BASE_URL}/${shortCode}`, // ✅ FIXED
    });
  } catch (err) {
    console.error("❌ Error saving URL:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// ✅ GET /:shortCode - Redirect to original URL
app.get("/:shortCode", async (req, res) => {
  try {
    const { shortCode } = req.params;
    const url = await Url.findOne({ shortCode });

    if (!url) {
      return res.status(404).json({ error: "URL not found" });
    }

    url.clicks += 1;
    await url.save();

    return res.redirect(url.longUrl);
  } catch (err) {
    console.error("❌ Error finding URL:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// ✅ GET /api/all - Fetch all stored URLs
app.get("/api/all", async (req, res) => {
  try {
    const urls = await Url.find().sort({ _id: -1 });
    res.json(urls);
  } catch (err) {
    console.error("❌ Error fetching URLs:", err);
    res.status(500).json({ error: "Server error" });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`)); // ✅ FIXED
