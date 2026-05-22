import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const listByClient = query({
  args: { clientId: v.id("clients") },
  returns: v.array(v.any()),
  handler: async (ctx, args) => {
    return await ctx.db
      .query("incomes")
      .withIndex("by_client", (q) => q.eq("clientId", args.clientId))
      .order("desc")
      .collect();
  },
});

// Returns incomes for a given client filtered to a YYYY-MM period.
export const listByClientAndMonth = query({
  args: { clientId: v.id("clients"), period: v.string() },
  returns: v.array(v.any()),
  handler: async (ctx, args) => {
    const start = `${args.period}-01`;
    // last day of month — string compare works on YYYY-MM-DD
    const [y, m] = args.period.split("-").map(Number);
    const next = new Date(Date.UTC(y, m, 1));
    const end = next.toISOString().slice(0, 10);
    return await ctx.db
      .query("incomes")
      .withIndex("by_client_date", (q) =>
        q.eq("clientId", args.clientId).gte("date", start).lt("date", end)
      )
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
    payer: v.optional(v.string()),
    documentRef: v.optional(v.string()),
    amount: v.number(),
    tvaAmount: v.number(),
    total: v.number(),
    tvaRate: v.number(),
    source: v.optional(
      v.union(
        v.literal("manual"),
        v.literal("ocr"),
        v.literal("email"),
        v.literal("invoice")
      )
    ),
    invoiceId: v.optional(v.id("invoices")),
  },
  returns: v.id("incomes"),
  handler: async (ctx, args) => {
    const { source, ...rest } = args;
    return await ctx.db.insert("incomes", {
      ...rest,
      source: source ?? "manual",
    });
  },
});

export const update = mutation({
  args: {
    id: v.id("incomes"),
    date: v.optional(v.string()),
    category: v.optional(v.string()),
    description: v.optional(v.string()),
    payer: v.optional(v.string()),
    documentRef: v.optional(v.string()),
    amount: v.optional(v.number()),
    tvaAmount: v.optional(v.number()),
    total: v.optional(v.number()),
    tvaRate: v.optional(v.number()),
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
  args: { id: v.id("incomes") },
  returns: v.null(),
  handler: async (ctx, args) => {
    await ctx.db.delete(args.id);
  },
});
