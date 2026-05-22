import { v } from "convex/values";
import { query } from "./_generated/server";

export const stats = query({
  args: { clientId: v.optional(v.id("clients")) },
  returns: v.any(),
  handler: async (ctx, args) => {
    const clients = await ctx.db.query("clients").collect();
    const clientCount = clients.length;

    let invoices;
    let expenses;
    if (args.clientId) {
      invoices = await ctx.db
        .query("invoices")
        .withIndex("by_client", (q) => q.eq("clientId", args.clientId!))
        .collect();
      expenses = await ctx.db
        .query("expenses")
        .withIndex("by_client", (q) => q.eq("clientId", args.clientId!))
        .collect();
    } else {
      invoices = await ctx.db.query("invoices").collect();
      expenses = await ctx.db.query("expenses").collect();
    }

    const totalInvoiced = invoices
      .filter((inv) => inv.type === "emisa")
      .reduce((sum, inv) => sum + inv.total, 0);

    const totalReceived = invoices
      .filter((inv) => inv.type === "primita")
      .reduce((sum, inv) => sum + inv.total, 0);

    const totalExpenses = expenses.reduce((sum, exp) => sum + exp.total, 0);

    const unpaidInvoices = invoices.filter(
      (inv) => inv.type === "emisa" && inv.status !== "paid" && inv.status !== "cancelled"
    );

    const tvaDePlata = invoices
      .filter((inv) => inv.type === "emisa")
      .reduce((sum, inv) => sum + inv.tvaAmount, 0);

    const tvaDeRecuperat = invoices
      .filter((inv) => inv.type === "primita")
      .reduce((sum, inv) => sum + inv.tvaAmount, 0)
      + expenses.reduce((sum, exp) => sum + exp.tvaAmount, 0);

    return {
      clientCount,
      totalInvoiced,
      totalReceived,
      totalExpenses,
      unpaidCount: unpaidInvoices.length,
      unpaidTotal: unpaidInvoices.reduce((sum, inv) => sum + inv.total, 0),
      tvaDePlata,
      tvaDeRecuperat,
      tvaSold: tvaDePlata - tvaDeRecuperat,
      recentInvoices: invoices.slice(0, 5),
      recentExpenses: expenses.slice(0, 5),
    };
  },
});
