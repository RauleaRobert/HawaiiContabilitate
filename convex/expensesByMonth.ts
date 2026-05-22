import { v } from "convex/values";
import { query } from "./_generated/server";

// Returns expenses for a given client filtered to a YYYY-MM period.
export const list = query({
  args: { clientId: v.id("clients"), period: v.string() },
  returns: v.array(v.any()),
  handler: async (ctx, args) => {
    const start = `${args.period}-01`;
    const [y, m] = args.period.split("-").map(Number);
    const end = new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10);
    return await ctx.db
      .query("expenses")
      .withIndex("by_client_date", (q) =>
        q.eq("clientId", args.clientId).gte("date", start).lt("date", end)
      )
      .order("desc")
      .collect();
  },
});
