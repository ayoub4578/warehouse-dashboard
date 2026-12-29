const { signedQuantity, analyzeProduct } = require("../services/stock");

const hat = { leadTimeDays: 10, minStock: 20, cost: 6 };
const daysAgo = (n) => new Date(Date.now() - n * 86400000);

describe("signedQuantity", () => {
  test("IN adds", () => {
    expect(signedQuantity("IN", 5)).toBe(5);
  });

  test("OUT subtracts", () => {
    expect(signedQuantity("OUT", 5)).toBe(-5);
  });

  test("ADJUST keeps its own sign", () => {
    expect(signedQuantity("ADJUST", -3)).toBe(-3);
    expect(signedQuantity("ADJUST", 4)).toBe(4);
  });
});

describe("analyzeProduct", () => {
  test("no movements means out of stock, order the minimum", () => {
    const r = analyzeProduct(hat, undefined);
    expect(r.status).toBe("OUT_OF_STOCK");
    expect(r.suggestedOrder).toBe(20);
  });

  test("healthy stock is OK", () => {
    const r = analyzeProduct(hat, { stock: 60, sold: 30, lastSale: daysAgo(1) });
    expect(r.status).toBe("OK");
    expect(r.daysLeft).toBe(60);
    expect(r.suggestedOrder).toBe(0);
  });

  test("stock below minimum means order now", () => {
    const r = analyzeProduct(hat, { stock: 12, sold: 8, lastSale: daysAgo(1) });
    expect(r.status).toBe("ORDER_NOW");
    expect(r.suggestedOrder).toBe(8);
  });

  test("days left shorter than lead time plus safety means order now", () => {
    const r = analyzeProduct(hat, { stock: 25, sold: 60, lastSale: daysAgo(1) });
    expect(r.avgDailySales).toBe(2);
    expect(r.daysLeft).toBe(12);
    expect(r.status).toBe("ORDER_NOW");
    expect(r.suggestedOrder).toBe(29);
  });

  test("stock that would last over 90 days is a slow mover", () => {
    const r = analyzeProduct(hat, { stock: 42, sold: 8, lastSale: daysAgo(1) });
    expect(r.status).toBe("SLOW_MOVER");
    expect(r.stockValue).toBe(252);
  });

  test("stock with no sales at all is a slow mover", () => {
    const r = analyzeProduct(hat, { stock: 30, sold: 0, lastSale: null });
    expect(r.status).toBe("SLOW_MOVER");
    expect(r.daysLeft).toBeNull();
  });
});