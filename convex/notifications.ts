import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const listForClient = query({
  args: { clientId: v.optional(v.id("clients")) },
  returns: v.array(v.any()),
  handler: async (ctx, args) => {
    const all = await ctx.db.query("notifications").order("desc").take(50);
    if (!args.clientId) return all;
    return all.filter(
      (n) => !n.clientId || n.clientId === args.clientId
    );
  },
});

export const unreadCount = query({
  args: { clientId: v.optional(v.id("clients")) },
  returns: v.number(),
  handler: async (ctx, args) => {
    const rows = await ctx.db
      .query("notifications")
      .withIndex("by_client_read", (q) =>
        q.eq("clientId", args.clientId).eq("read", false)
      )
      .take(100);
    return rows.length;
  },
});

export const markRead = mutation({
  args: { id: v.id("notifications") },
  returns: v.null(),
  handler: async (ctx, args) => {
    await ctx.db.patch(args.id, { read: true });
  },
});

export const create = mutation({
  args: {
    clientId: v.optional(v.id("clients")),
    kind: v.union(
      v.literal("monthly_report"),
      v.literal("monthly_reminder"),
      v.literal("legal_update"),
      v.literal("ocr_review"),
      v.literal("system")
    ),
    title: v.string(),
    body: v.optional(v.string()),
    href: v.optional(v.string()),
  },
  returns: v.id("notifications"),
  handler: async (ctx, args) => {
    return await ctx.db.insert("notifications", { ...args, read: false });
  },
});
