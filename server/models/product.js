const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
  {
    sku: { type: String, required: true, unique: true, uppercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    category: { type: String, default: "General", trim: true },
    color: { type: String, trim: true },
    size: { type: String, trim: true },
    cost: { type: Number, required: true, min: 0 },
    price: { type: Number, required: true, min: 0 },
    leadTimeDays: { type: Number, default: 7, min: 0 },
    minStock: { type: Number, default: 10, min: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Product", productSchema);