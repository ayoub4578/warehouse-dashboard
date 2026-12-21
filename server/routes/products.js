const express = require("express");
const Product = require("../models/Product");
const { auth, requireAdmin } = require("../middleware/auth");
const { getStockOverview, analyzeProduct } = require("../services/stock");

const router = express.Router();

// Products with stock analysis (must stay above the "/:id" routes)
router.get("/overview", auth, async (req, res) => {
  const [products, overview] = await Promise.all([
    Product.find().sort({ name: 1 }),
    getStockOverview(30),
  ]);

  const items = products.map((p) => ({
    ...p.toObject(),
    ...analyzeProduct(p, overview.get(String(p._id))),
  }));

  const summary = {
    totalProducts: items.length,
    totalUnits: items.reduce((s, i) => s + i.stock, 0),
    totalValue: items.reduce((s, i) => s + i.stockValue, 0),
    toReorder: items.filter((i) => i.status === "ORDER_NOW" || i.status === "OUT_OF_STOCK").length,
    slowMovers: items.filter((i) => i.status === "SLOW_MOVER").length,
  };

  res.json({ summary, items });
});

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