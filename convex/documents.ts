import { v } from "convex/values";
import {
  internalAction,
  internalMutation,
  internalQuery,
  mutation,
  query,
} from "./_generated/server";
import { internal } from "./_generated/api";
import { Id } from "./_generated/dataModel";

// Step 1: client requests an upload URL.
export const generateUploadUrl = mutation({
  args: {},
  returns: v.string(),
  handler: async (ctx) => {
    return await ctx.storage.generateUploadUrl();
  },
});

// Step 2: client posts the file to the URL, then calls this mutation
// with the storageId returned from the upload.
export const register = mutation({
  args: {
    clientId: v.id("clients"),
    storageId: v.id("_storage"),
    kind: v.union(
      v.literal("receipt"),
      v.literal("invoice_in"),
      v.literal("invoice_out"),
      v.literal("other")
    ),
    source: v.union(
      v.literal("upload"),
      v.literal("camera"),
      v.literal("email"),
      v.literal("api")
    ),
    fileName: v.optional(v.string()),
    contentType: v.optional(v.string()),
  },
  returns: v.id("documents"),
  handler: async (ctx, args) => {
    const id = await ctx.db.insert("documents", {
      ...args,
      status: "pending",
    });
    // Kick off OCR asynchronously
    await ctx.scheduler.runAfter(0, internal.documents.runOcr, {
      documentId: id,
    });
    return id;
  },
});

export const listByClient = query({
  args: {
    clientId: v.id("clients"),
    status: v.optional(
      v.union(
        v.literal("pending"),
        v.literal("processing"),
        v.literal("review"),
        v.literal("posted"),
        v.literal("error")
      )
    ),
  },
  returns: v.array(v.any()),
  handler: async (ctx, args) => {
    if (args.status) {
      return await ctx.db
        .query("documents")
        .withIndex("by_client_status", (q) =>
          q.eq("clientId", args.clientId).eq("status", args.status!)
        )
        .order("desc")
        .collect();
    }
    return await ctx.db
      .query("documents")
      .withIndex("by_client", (q) => q.eq("clientId", args.clientId))
      .order("desc")
      .collect();
  },
});

export const getById = query({
  args: { id: v.id("documents") },
  returns: v.any(),
  handler: async (ctx, args) => {
    const doc = await ctx.db.get(args.id);
    if (!doc) return null;
    const url = await ctx.storage.getUrl(doc.storageId);
    return { ...doc, url };
  },
});

// Internal: read a document for the OCR action.
export const _get = internalQuery({
  args: { id: v.id("documents") },
  returns: v.any(),
  handler: async (ctx, args) => ctx.db.get(args.id),
});

export const _setProcessing = internalMutation({
  args: { id: v.id("documents") },
  returns: v.null(),
  handler: async (ctx, args) => {
    await ctx.db.patch(args.id, { status: "processing" });
  },
});

export const _setExtracted = internalMutation({
  args: {
    id: v.id("documents"),
    extracted: v.any(),
    ocrProvider: v.string(),
    ocrRaw: v.optional(v.any()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    await ctx.db.patch(args.id, {
      status: "review",
      ocrProvider: args.ocrProvider,
      ocrRaw: args.ocrRaw,
      extracted: args.extracted,
    });
  },
});

export const _setError = internalMutation({
  args: { id: v.id("documents"), errorMessage: v.string() },
  returns: v.null(),
  handler: async (ctx, args) => {
    await ctx.db.patch(args.id, {
      status: "error",
      errorMessage: args.errorMessage,
    });
  },
});

// OCR pipeline — Mindee (with graceful fallback if no key configured).
export const runOcr = internalAction({
  args: { documentId: v.id("documents") },
  returns: v.null(),
  handler: async (ctx, args) => {
    const doc: any = await ctx.runQuery(internal.documents._get, {
      id: args.documentId,
    });
    if (!doc) return null;
    await ctx.runMutation(internal.documents._setProcessing, {
      id: args.documentId,
    });

    const apiKey = process.env.MINDEE_API_KEY;
    const url = await ctx.storage.getUrl(doc.storageId as Id<"_storage">);
    if (!apiKey || !url) {
      await ctx.runMutation(internal.documents._setError, {
        id: args.documentId,
        errorMessage: !apiKey
          ? "MINDEE_API_KEY not configured"
          : "Storage URL unavailable",
      });
      return null;
    }

    try {
      // Use Mindee receipts predict v5 with document URL
      const endpoint =
        "https://api.mindee.net/v1/products/mindee/expense_receipts/v5/predict";
      const form = new FormData();
      form.append("document", url);
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { Authorization: `Token ${apiKey}` },
        body: form,
      });
      if (!res.ok) {
        const txt = await res.text();
        throw new Error(`Mindee ${res.status}: ${txt.slice(0, 200)}`);
      }
      const json: any = await res.json();
      const pred = json?.document?.inference?.prediction ?? {};
      const taxes: Array<any> = pred.taxes ?? [];
      const tva = taxes[0] ?? {};
      const extracted = {
        vendor: pred.supplier_name?.value,
        vendorCui: undefined,
        date: pred.date?.value,
        documentRef: pred.receipt_number?.value,
        subtotal:
          typeof pred.total_net?.value === "number"
            ? pred.total_net.value
            : undefined,
        tvaAmount: typeof tva.value === "number" ? tva.value : undefined,
        total:
          typeof pred.total_amount?.value === "number"
            ? pred.total_amount.value
            : undefined,
        tvaRate: typeof tva.rate === "number" ? tva.rate : undefined,
        currency: pred.locale?.currency,
        category: pred.category?.value,
        confidence: pred.total_amount?.confidence,
      };
      await ctx.runMutation(internal.documents._setExtracted, {
        id: args.documentId,
        extracted,
        ocrProvider: "mindee",
        ocrRaw: json,
      });
    } catch (err: any) {
      await ctx.runMutation(internal.documents._setError, {
        id: args.documentId,
        errorMessage: String(err?.message ?? err),
      });
    }
    return null;
  },
});

// Convert a reviewed document into an expense (or income) record.
export const postAsExpense = mutation({
  args: {
    documentId: v.id("documents"),
    overrides: v.optional(
      v.object({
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
      })
    ),
  },
  returns: v.id("expenses"),
  handler: async (ctx, args) => {
    const doc = await ctx.db.get(args.documentId);
    if (!doc) throw new Error("Document not found");
    const e = doc.extracted ?? {};
    const o = args.overrides ?? {};
    const total = o.total ?? e.total ?? 0;
    const tvaAmount = o.tvaAmount ?? e.tvaAmount ?? 0;
    const amount = o.amount ?? (total - tvaAmount);
    const expenseId = await ctx.db.insert("expenses", {
      clientId: doc.clientId,
      date: o.date ?? e.date ?? new Date().toISOString().slice(0, 10),
      category: o.category ?? e.category ?? "Altele",
      description: o.description ?? e.vendor ?? "Cheltuiala din document",
      supplier: o.supplier ?? e.vendor,
      documentRef: o.documentRef ?? e.documentRef,
      amount,
      tvaAmount,
      total,
      tvaRate: o.tvaRate ?? e.tvaRate ?? 19,
      isDeductible: o.isDeductible ?? true,
      deductiblePercent: 100,
    });
    await ctx.db.patch(args.documentId, {
      status: "posted",
      linkedExpenseId: expenseId,
    });
    return expenseId;
  },
});
