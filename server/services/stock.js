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
// Stock for all products at once, plus units sold in the last N days
async function getStockOverview(days = 30) {
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const rows = await StockMovement.aggregate([
    {
      $group: {
        _id: "$product",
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
        sold: {
          $sum: {
            $cond: [
              { $and: [{ $eq: ["$type", "OUT"] }, { $gte: ["$date", since] }] },
              { $abs: "$quantity" },
              0,
            ],
          },
        },
        lastSale: {
          $max: { $cond: [{ $eq: ["$type", "OUT"] }, "$date", null] },
        },
      },
    },
  ]);

  const map = new Map();
  rows.forEach((r) => map.set(String(r._id), r));
  return map;
}

// Decide the status of one product (pure function, easy to test)
function analyzeProduct(product, data, days = 30) {
  const stock = data ? data.stock : 0;
  const sold = data ? data.sold : 0;
  const lastSale = data ? data.lastSale : null;

  const avgDaily = sold / days;
  const daysLeft = avgDaily > 0 ? stock / avgDaily : null;
  const safetyDays = 3;
  const needDays = product.leadTimeDays + safetyDays;

  let status = "OK";
  let message = "Stock is healthy";
  let suggestedOrder = 0;

  const daysSinceSale = lastSale
    ? (Date.now() - new Date(lastSale).getTime()) / 86400000
    : null;

  if (stock <= 0) {
    status = "OUT_OF_STOCK";
    message = "Out of stock";
    suggestedOrder = Math.ceil(avgDaily * (needDays + 14)) || product.minStock;
  } else if ((daysLeft !== null && daysLeft < needDays) || stock < product.minStock) {
    status = "ORDER_NOW";
    message = daysLeft !== null
      ? `About ${Math.floor(daysLeft)} days left, supplier needs ${product.leadTimeDays}`
      : "Below minimum stock";
    suggestedOrder = Math.max(
      Math.ceil(avgDaily * (needDays + 14)) - stock,
      product.minStock - stock,
      1
    );
  } else if (
    stock > 0 &&
    ((daysLeft !== null && daysLeft > 90) || (daysSinceSale === null || daysSinceSale > 60))
  ) {
    status = "SLOW_MOVER";
    message = "Selling slowly: consider a promotion";
  }

  return {
    stock,
    soldLast30Days: sold,
    avgDailySales: Number(avgDaily.toFixed(2)),
    daysLeft: daysLeft === null ? null : Math.floor(daysLeft),
    status,
    message,
    suggestedOrder,
    stockValue: stock * product.cost,
  };
}
module.exports = { signedQuantity, getCurrentStock, getStockOverview, analyzeProduct };