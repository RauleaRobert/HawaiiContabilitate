import { v } from "convex/values";
import { internalAction, internalMutation, query } from "./_generated/server";
import { internal } from "./_generated/api";

export const list = query({
  args: { limit: v.optional(v.number()) },
  returns: v.array(v.any()),
  handler: async (ctx, args) => {
    return await ctx.db
      .query("legalUpdates")
      .withIndex("by_publishedAt")
      .order("desc")
      .take(args.limit ?? 50);
  },
});

export const _upsert = internalMutation({
  args: {
    source: v.string(),
    sourceId: v.string(),
    publishedAt: v.string(),
    url: v.string(),
    title: v.string(),
    rawContent: v.optional(v.string()),
    summary: v.optional(v.string()),
    actionItems: v.optional(v.array(v.string())),
    tags: v.array(v.string()),
    appliesToVatPayers: v.optional(v.boolean()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("legalUpdates")
      .withIndex("by_source_id", (q) =>
        q.eq("source", args.source).eq("sourceId", args.sourceId)
      )
      .unique();
    if (existing) {
      await ctx.db.patch(existing._id, args);
    } else {
      await ctx.db.insert("legalUpdates", args);
    }
  },
});

// Daily scrape — extracts items from ANAF news RSS / Monitorul Oficial RSS.
// LLM summarization is left as a TODO (requires OPENAI_API_KEY).
export const scrape = internalAction({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    const sources = [
      {
        name: "anaf",
        url: "https://static.anaf.ro/static/10/Anaf/AsistentaContribuabili_r/rss/rss.xml",
      },
      {
        name: "monitorul-oficial",
        url: "https://legislatie.just.ro/Public/RSS/MonitorulOficial",
      },
    ];

    for (const src of sources) {
      try {
        const res = await fetch(src.url);
        if (!res.ok) continue;
        const xml = await res.text();
        // Minimal RSS parser — enough to find <item> blocks
        const items = [...xml.matchAll(/<item[\s\S]*?<\/item>/g)].map((m) => m[0]);
        for (const item of items.slice(0, 25)) {
          const title = item.match(/<title>([\s\S]*?)<\/title>/)?.[1]?.trim();
          const link = item.match(/<link>([\s\S]*?)<\/link>/)?.[1]?.trim();
          const pubDate = item.match(/<pubDate>([\s\S]*?)<\/pubDate>/)?.[1]?.trim();
          const desc = item.match(/<description>([\s\S]*?)<\/description>/)?.[1];
          if (!title || !link) continue;
          const publishedAt = pubDate
            ? new Date(pubDate).toISOString().slice(0, 10)
            : new Date().toISOString().slice(0, 10);
          const tags: string[] = [];
          const lower = (title + " " + (desc ?? "")).toLowerCase();
          if (lower.includes("tva")) tags.push("TVA");
          if (lower.includes("microintreprinder") || lower.includes("microîntreprinder"))
            tags.push("microintreprindere");
          if (lower.includes("e-factura") || lower.includes("efactura"))
            tags.push("e-Factura");
          if (lower.includes("saf-t") || lower.includes("d406")) tags.push("SAF-T");
          if (lower.includes("salar")) tags.push("salarii");

          await ctx.runMutation(internal.legal._upsert, {
            source: src.name,
            sourceId: link,
            publishedAt,
            url: link,
            title: title
              .replace(/<!\[CDATA\[/g, "")
              .replace(/\]\]>/g, ""),
            rawContent: desc?.replace(/<!\[CDATA\[/g, "").replace(/\]\]>/g, ""),
            tags,
            appliesToVatPayers: tags.includes("TVA") ? true : undefined,
          });
        }
      } catch {
        // ignore per-source errors so other sources still run
      }
    }
    return null;
  },
});
