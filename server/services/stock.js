const mongoose = require("mongoose");
const StockMovement = require("../models/StockMovement");

// Signed quantity: IN adds, OUT subtracts, ADJUST uses its own sign
function signedQuantity(type, quantity) {
  if (type === "IN") return Math.abs(quantity);
  if (type === "OUT") return -Math.abs(quantity);
  return quantity;
}

// Current stock of one product
async function getCurrentStock(productId) {
  const result = await StockMovement.aggregate([
    { $match: { product: new mongoose.Types.ObjectId(productId) } },
    {
      $group: {
        _id: null,
        stock: {
          $sum: {
            $switch: {
              branches: [
                { case: { $eq: ["$type", "IN"] }, then: { $abs: "$quantity" } },
                { case: { $eq: ["$type", "OUT"] }, then: { $multiply: [{ $abs: "$quantity" }, -1] } },
              ],
              default: "$quantity",
            },
          },
        },
      },
    },
  ]);

  return result.length ? result[0].stock : 0;
}

module.exports = { signedQuantity, getCurrentStock };