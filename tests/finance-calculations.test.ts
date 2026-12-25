import { describe, expect, test } from "bun:test";
import { accountBalanceAt, deriveHoldings, holdingPL, portfolioValueAt, rateAtMonth, sharesAt, type Account, type Trade, type Transaction } from "../src/lib/finance/data";

const account: Account = { id: "cash", name: "Everyday", institution: "Example", type: "checking", balance: 1000, balanceDate: "2026-07-01", currency: "AUD" };
const buy: Trade = { id: "buy", date: "2026-01-01", symbol: "BHP.AX", side: "buy", shares: 10, price: 40, fees: 2, currency: "USD", accountId: account.id, fxRate: 1.5 };
const sell: Trade = { ...buy, id: "sell", date: "2026-06-01", side: "sell", shares: 2, price: 44, fxRate: 1.6 };

describe("Ledger calculation regressions", () => {
  test("backdated withdrawals infer an earlier balance without changing the anchor", () => {
    const withdrawal: Transaction = { id: "expense", date: "2026-06-01", accountId: account.id, amount: -100, kind: "expense", category: "Food", merchant: "Example" };
    expect(accountBalanceAt(account, [withdrawal], "2026-05-31")).toBe(1100);
    expect(accountBalanceAt(account, [withdrawal], "2026-07-01")).toBe(1000);
  });
  test("holdings begin on the purchase date and sales reduce the position on their date", () => {
    expect(sharesAt([sell, buy], "BHP.AX", "2025-12-31")).toBe(0);
    expect(sharesAt([sell, buy], "BHP.AX", "2026-01-01")).toBe(10);
    expect(sharesAt([sell, buy], "BHP.AX", "2026-06-01")).toBe(8);
  });
  test("historical FX takes priority over current FX", () => {
    expect(rateAtMonth("USD", "2026-01", { "USD:2026-01": 1.5 }, { USD: 1.6 }, "AUD")).toBe(1.5);
  });
  test("historical portfolio value uses the purchase date, historical price and FX", () => {
    const holdings = deriveHoldings([sell, buy]).map((h) => ({ ...h, history: [{ date: "2026-01-01", price: 40 }, { date: "2026-06-01", price: 44 }] }));
    expect(portfolioValueAt(holdings, [sell, buy], "2025-12-31", { USD: 1.6 }, "AUD", { "USD:2026-01": 1.5 })).toBe(0);
    expect(portfolioValueAt(holdings, [sell, buy], "2026-01-01", { USD: 1.6 }, "AUD", { "USD:2026-01": 1.5 })).toBe(600);
  });
  test("realised P/L includes fees and the FX rates of the buy and sale", () => {
    const holding = deriveHoldings([sell, buy])[0];
    expect(holding?.realizedBase).toBe(17);
    expect(holding?.shares).toBe(8);
  });
  test("fully sold assets retain realised P/L", () => {
    const holding = deriveHoldings([buy, { ...sell, shares: 10 }])[0];
    if (!holding) throw new Error("The closed position disappeared");
    expect(holding.shares).toBe(0);
    expect(holdingPL(holding, { USD: 1.6 }, "AUD").total).toBeCloseTo(97.8, 8);
    expect(holdingPL(holding, { USD: 1.6 }, "AUD").unrealised).toBe(0);
  });
});