import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const listByClient = query({
  args: { clientId: v.id("clients") },
  returns: v.array(v.any()),
  handler: async (ctx, args) => {
    return await ctx.db
      .query("expenses")
      .withIndex("by_client", (q) => q.eq("clientId", args.clientId))
      .order("desc")
      .collect();
  },
});

export const create = mutation({
  args: {
    clientId: v.id("clients"),
    date: v.string(),
    category: v.string(),
    description: v.string(),
    supplier: v.optional(v.string()),
    documentRef: v.optional(v.string()),
    amount: v.number(),
    tvaAmount: v.number(),
    total: v.number(),
    tvaRate: v.number(),
    isDeductible: v.boolean(),
    deductiblePercent: v.optional(v.number()),
  },
  returns: v.id("expenses"),
  handler: async (ctx, args) => {
    return await ctx.db.insert("expenses", args);
  },
});

export const update = mutation({
  args: {
    id: v.id("expenses"),
    date: v.optional(v.string()),
    category: v.optional(v.string()),
    description: v.optional(v.string()),
    supplier: v.optional(v.string()),
    documentRef: v.optional(v.string()),
    amount: v.optional(v.number()),
    tvaAmount: v.optional(v.number()),
    total: v.optional(v.number()),
    tvaRate: v.optional(v.number()),
    isDeductible: v.optional(v.boolean()),
    deductiblePercent: v.optional(v.number()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const { id, ...fields } = args;
    const defined = Object.fromEntries(
      Object.entries(fields).filter(([, val]) => val !== undefined)
    );
    await ctx.db.patch(id, defined);
  },
});

export const remove = mutation({
  args: { id: v.id("expenses") },
  returns: v.null(),
  handler: async (ctx, args) => {
    await ctx.db.delete(args.id);
  },
});
