import { v } from "convex/values";
import { internalMutation, mutation, query } from "./_generated/server";

const sourceValidator = v.union(
  v.literal("spv"),
  v.literal("manual"),
  v.literal("created"),
  v.literal("ocr"),
  v.literal("email")
);

export const listByClient = query({
  args: {
    clientId: v.id("clients"),
    type: v.optional(v.union(v.literal("emisa"), v.literal("primita"))),
  },
  returns: v.array(v.any()),
  handler: async (ctx, args) => {
    if (args.type) {
      return await ctx.db
        .query("invoices")
        .withIndex("by_client_type", (q) =>
          q.eq("clientId", args.clientId).eq("type", args.type!)
        )
        .order("desc")
        .collect();
    }
    return await ctx.db
      .query("invoices")
      .withIndex("by_client", (q) => q.eq("clientId", args.clientId))
      .order("desc")
      .collect();
  },
});

export const getById = query({
  args: { id: v.id("invoices") },
  returns: v.any(),
  handler: async (ctx, args) => {
    return await ctx.db.get(args.id);
  },
});

export const getItems = query({
  args: { invoiceId: v.id("invoices") },
  returns: v.array(v.any()),
  handler: async (ctx, args) => {
    return await ctx.db
      .query("invoiceItems")
      .withIndex("by_invoice", (q) => q.eq("invoiceId", args.invoiceId))
      .collect();
  },
});

export const create = mutation({
  args: {
    clientId: v.id("clients"),
    type: v.union(v.literal("emisa"), v.literal("primita")),
    series: v.string(),
    number: v.string(),
    issueDate: v.string(),
    dueDate: v.optional(v.string()),
    counterpartyName: v.string(),
    counterpartyCui: v.optional(v.string()),
    subtotal: v.number(),
    tvaAmount: v.number(),
    total: v.number(),
    status: v.union(
      v.literal("draft"),
      v.literal("sent"),
      v.literal("paid"),
      v.literal("overdue"),
      v.literal("cancelled")
    ),
    notes: v.optional(v.string()),
    source: v.optional(sourceValidator),
    items: v.array(
      v.object({
        description: v.string(),
        unit: v.string(),
        quantity: v.number(),
        unitPrice: v.number(),
        tvaRate: v.number(),
        totalWithoutTva: v.number(),
        tvaAmount: v.number(),
        total: v.number(),
      })
    ),
  },
  returns: v.id("invoices"),
  handler: async (ctx, args) => {
    const { items, source, ...rest } = args;
    const invoiceId = await ctx.db.insert("invoices", {
      ...rest,
      source: source ?? "manual",
    });
    for (const item of items) {
      await ctx.db.insert("invoiceItems", { ...item, invoiceId });
    }
    return invoiceId;
  },
});

// Insert (or skip if already present) an invoice pulled from ANAF SPV.
// Dedup by (clientId, spvMessageId).
export const upsertFromSpv = internalMutation({
  args: {
    clientId: v.id("clients"),
    spvMessageId: v.string(),
    spvDownloadId: v.optional(v.string()),
    type: v.union(v.literal("emisa"), v.literal("primita")),
    series: v.string(),
    number: v.string(),
    issueDate: v.string(),
    dueDate: v.optional(v.string()),
    counterpartyName: v.string(),
    counterpartyCui: v.optional(v.string()),
    subtotal: v.number(),
    tvaAmount: v.number(),
    total: v.number(),
    notes: v.optional(v.string()),
    items: v.array(
      v.object({
        description: v.string(),
        unit: v.string(),
        quantity: v.number(),
        unitPrice: v.number(),
        tvaRate: v.number(),
        totalWithoutTva: v.number(),
        tvaAmount: v.number(),
        total: v.number(),
      })
    ),
  },
  returns: v.union(v.id("invoices"), v.null()),
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("invoices")
      .withIndex("by_client_spv_message", (q) =>
        q.eq("clientId", args.clientId).eq("spvMessageId", args.spvMessageId)
      )
      .unique();
    if (existing) {
      return null;
    }
    const { items, ...rest } = args;
    const invoiceId = await ctx.db.insert("invoices", {
      ...rest,
      status: "sent",
      source: "spv",
      spvSyncedAt: Date.now(),
    });
    for (const item of items) {
      await ctx.db.insert("invoiceItems", { ...item, invoiceId });
    }
    return invoiceId;
  },
});

export const updateStatus = mutation({
  args: {
    id: v.id("invoices"),
    status: v.union(
      v.literal("draft"),
      v.literal("sent"),
      v.literal("paid"),
      v.literal("overdue"),
      v.literal("cancelled")
    ),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    await ctx.db.patch(args.id, { status: args.status });
  },
});

export const remove = mutation({
  args: { id: v.id("invoices") },
  returns: v.null(),
  handler: async (ctx, args) => {
    const items = await ctx.db
      .query("invoiceItems")
      .withIndex("by_invoice", (q) => q.eq("invoiceId", args.id))
      .collect();
    for (const item of items) {
      await ctx.db.delete(item._id);
    }
    await ctx.db.delete(args.id);
  },
});
