import { v } from "convex/values";
import { query } from "./_generated/server";

type MonthRow = {
  period: string; // YYYY-MM
  income: number;
  expense: number;
  profit: number;
  tvaCollected: number;
  tvaDeductible: number;
};

function periodKey(d: string) {
  return d.slice(0, 7); // YYYY-MM
}

// Aggregates monthly income / expense / profit for a client and year.
// Income = issued invoices (emisa) + manual incomes.
// Expense = expenses + received invoices (primita).
// All amounts are NET (without TVA) for profit; TVA tracked separately.
export const yearly = query({
  args: { clientId: v.id("clients"), year: v.number() },
  returns: v.object({
    months: v.array(
      v.object({
        period: v.string(),
        income: v.number(),
        expense: v.number(),
        profit: v.number(),
        tvaCollected: v.number(),
        tvaDeductible: v.number(),
      })
    ),
    totals: v.object({
      income: v.number(),
      expense: v.number(),
      profit: v.number(),
      tvaCollected: v.number(),
      tvaDeductible: v.number(),
    }),
  }),
  handler: async (ctx, args) => {
    const start = `${args.year}-01-01`;
    const end = `${args.year + 1}-01-01`;

    const invoices = await ctx.db
      .query("invoices")
      .withIndex("by_client", (q) => q.eq("clientId", args.clientId))
      .collect();
    const expenses = await ctx.db
      .query("expenses")
      .withIndex("by_client_date", (q) =>
        q.eq("clientId", args.clientId).gte("date", start).lt("date", end)
      )
      .collect();
    const incomes = await ctx.db
      .query("incomes")
      .withIndex("by_client_date", (q) =>
        q.eq("clientId", args.clientId).gte("date", start).lt("date", end)
      )
      .collect();

    const map = new Map<string, MonthRow>();
    for (let m = 1; m <= 12; m++) {
      const period = `${args.year}-${String(m).padStart(2, "0")}`;
      map.set(period, {
        period,
        income: 0,
        expense: 0,
        profit: 0,
        tvaCollected: 0,
        tvaDeductible: 0,
      });
    }

    for (const inv of invoices) {
      if (inv.issueDate < start || inv.issueDate >= end) continue;
      const row = map.get(periodKey(inv.issueDate));
      if (!row) continue;
      const net = inv.total - inv.tvaAmount;
      if (inv.type === "emisa") {
        row.income += net;
        row.tvaCollected += inv.tvaAmount;
      } else {
        row.expense += net;
        row.tvaDeductible += inv.tvaAmount;
      }
    }
    for (const exp of expenses) {
      const row = map.get(periodKey(exp.date));
      if (!row) continue;
      row.expense += exp.amount;
      row.tvaDeductible += exp.tvaAmount;
    }
    for (const inc of incomes) {
      const row = map.get(periodKey(inc.date));
      if (!row) continue;
      row.income += inc.amount;
      row.tvaCollected += inc.tvaAmount;
    }

    const months = [...map.values()].map((r) => ({
      ...r,
      profit: r.income - r.expense,
    }));
    const totals = months.reduce(
      (acc, r) => ({
        income: acc.income + r.income,
        expense: acc.expense + r.expense,
        profit: acc.profit + r.profit,
        tvaCollected: acc.tvaCollected + r.tvaCollected,
        tvaDeductible: acc.tvaDeductible + r.tvaDeductible,
      }),
      { income: 0, expense: 0, profit: 0, tvaCollected: 0, tvaDeductible: 0 }
    );

    return { months, totals };
  },
});
