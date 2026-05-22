import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const list = query({
  args: {},
  returns: v.array(v.any()),
  handler: async (ctx) => {
    return await ctx.db.query("categories").collect();
  },
});

export const listByType = query({
  args: { type: v.union(v.literal("income"), v.literal("expense")) },
  returns: v.array(v.any()),
  handler: async (ctx, args) => {
    return await ctx.db
      .query("categories")
      .withIndex("by_type", (q) => q.eq("type", args.type))
      .collect();
  },
});

export const create = mutation({
  args: {
    name: v.string(),
    type: v.union(v.literal("income"), v.literal("expense")),
    deductiblePercent: v.optional(v.number()),
  },
  returns: v.id("categories"),
  handler: async (ctx, args) => {
    return await ctx.db.insert("categories", args);
  },
});

export const seed = mutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    const existing = await ctx.db.query("categories").first();
    if (existing) return null;

    const defaults = [
      { name: "Servicii", type: "income" as const },
      { name: "Vanzari marfuri", type: "income" as const },
      { name: "Chirii", type: "expense" as const, deductiblePercent: 100 },
      { name: "Utilitati", type: "expense" as const, deductiblePercent: 100 },
      { name: "Salarii", type: "expense" as const, deductiblePercent: 100 },
      { name: "Materiale", type: "expense" as const, deductiblePercent: 100 },
      { name: "Transport", type: "expense" as const, deductiblePercent: 50 },
      { name: "Protocol", type: "expense" as const, deductiblePercent: 50 },
      { name: "Telefonie", type: "expense" as const, deductiblePercent: 50 },
      { name: "Asigurari", type: "expense" as const, deductiblePercent: 100 },
      { name: "Servicii externe", type: "expense" as const, deductiblePercent: 100 },
      { name: "Amortizare", type: "expense" as const, deductiblePercent: 100 },
    ];

    for (const cat of defaults) {
      await ctx.db.insert("categories", cat);
    }
    return null;
  },
});
