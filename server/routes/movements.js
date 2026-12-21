const express = require("express");
const Product = require("../models/Product");
const StockMovement = require("../models/StockMovement");
const { getCurrentStock } = require("../services/stock");
const { auth } = require("../middleware/auth");

const router = express.Router();

// Record a movement (any logged-in user)
router.post("/", auth, async (req, res) => {
  try {
    const { product, type, quantity, note, date } = req.body;

    if (!["IN", "OUT", "ADJUST"].includes(type)) {
      return res.status(400).json({ error: "type must be IN, OUT or ADJUST" });
    }
    if (typeof quantity !== "number" || quantity === 0) {
      return res.status(400).json({ error: "quantity must be a non-zero number" });
    }
    if (type !== "ADJUST" && quantity < 0) {
      return res.status(400).json({ error: "quantity must be positive for IN and OUT" });
    }

    const exists = await Product.findById(product);
    if (!exists) return res.status(404).json({ error: "Product not found" });

    // Never allow stock to go below zero
    if (type === "OUT" || (type === "ADJUST" && quantity < 0)) {
      const current = await getCurrentStock(product);
      if (current - Math.abs(quantity) < 0) {
        return res.status(400).json({ error: `Not enough stock (available: ${current})` });
      }
    }

    const movement = await StockMovement.create({
      product,
      type,
      quantity,
      note,
      date,
      createdBy: req.user.id,
    });

    res.status(201).json(movement);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// History (optionally for one product)
router.get("/", auth, async (req, res) => {
  const filter = req.query.product ? { product: req.query.product } : {};
  const movements = await StockMovement.find(filter)
    .populate("product", "sku name")
    .sort({ date: -1 })
    .limit(100);
  res.json(movements);
});

module.exports = router;