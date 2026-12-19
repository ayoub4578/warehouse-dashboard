const express = require("express");
const Product = require("../models/Product");
const { auth, requireAdmin } = require("../middleware/auth");

const router = express.Router();

// List products (any logged-in user), with optional search
router.get("/", auth, async (req, res) => {
  const { search } = req.query;
  const filter = search
    ? {
        $or: [
          { name: { $regex: search, $options: "i" } },
          { sku: { $regex: search, $options: "i" } },
        ],
      }
    : {};

  const products = await Product.find(filter).sort({ name: 1 });
  res.json(products);
});

// Create (admin only)
router.post("/", auth, requireAdmin, async (req, res) => {
  try {
    const product = await Product.create(req.body);
    res.status(201).json(product);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ error: "SKU already exists" });
    }
    res.status(400).json({ error: err.message });
  }
});

// Update (admin only)
router.put("/:id", auth, requireAdmin, async (req, res) => {
  try {
    const product = await Product.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!product) return res.status(404).json({ error: "Product not found" });
    res.json(product);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Delete (admin only)
router.delete("/:id", auth, requireAdmin, async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) return res.status(404).json({ error: "Product not found" });
    res.status(204).end();
  } catch (err) {
    res.status(400).json({ error: "Invalid id" });
  }
});

module.exports = router;