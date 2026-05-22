import { v } from "convex/values";
import { action, mutation, query } from "./_generated/server";

export const list = query({
  args: {},
  returns: v.array(v.any()),
  handler: async (ctx) => {
    return await ctx.db.query("clients").order("asc").collect();
  },
});

export const getById = query({
  args: { id: v.id("clients") },
  returns: v.any(),
  handler: async (ctx, args) => {
    return await ctx.db.get(args.id);
  },
});

export const create = mutation({
  args: {
    name: v.string(),
    cui: v.string(),
    registrationNumber: v.optional(v.string()),
    address: v.optional(v.string()),
    city: v.optional(v.string()),
    county: v.optional(v.string()),
    bankAccount: v.optional(v.string()),
    bankName: v.optional(v.string()),
    contactPerson: v.optional(v.string()),
    contactEmail: v.optional(v.string()),
    contactPhone: v.optional(v.string()),
    isVatPayer: v.boolean(),
    notes: v.optional(v.string()),
  },
  returns: v.id("clients"),
  handler: async (ctx, args) => {
    return await ctx.db.insert("clients", args);
  },
});

export const update = mutation({
  args: {
    id: v.id("clients"),
    name: v.optional(v.string()),
    cui: v.optional(v.string()),
    registrationNumber: v.optional(v.string()),
    address: v.optional(v.string()),
    city: v.optional(v.string()),
    county: v.optional(v.string()),
    bankAccount: v.optional(v.string()),
    bankName: v.optional(v.string()),
    contactPerson: v.optional(v.string()),
    contactEmail: v.optional(v.string()),
    contactPhone: v.optional(v.string()),
    isVatPayer: v.optional(v.boolean()),
    notes: v.optional(v.string()),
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

// Lookup company info by CUI/Tax Number from the official ANAF API
// (free, no API key required). Returns normalized fields for the form,
// or null if the company is not found.
export const lookupByCui = action({
  args: { cui: v.string() },
  returns: v.union(
    v.null(),
    v.object({
      name: v.string(),
      cui: v.string(),
      registrationNumber: v.optional(v.string()),
      address: v.optional(v.string()),
      city: v.optional(v.string()),
      county: v.optional(v.string()),
      contactPhone: v.optional(v.string()),
      isVatPayer: v.boolean(),
      status: v.optional(v.string()),
    }),
  ),
  handler: async (_ctx, args) => {
    // Strip any non-digit characters (e.g. leading "RO")
    const cuiDigits = args.cui.replace(/\D/g, "");
    if (!cuiDigits) {
      throw new Error("CUI invalid");
    }

    const today = new Date().toISOString().slice(0, 10);
    const res = await fetch("https://webservicesp.anaf.ro/api/PlatitorTvaRest/v9/tva", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify([{ cui: Number(cuiDigits), data: today }]),
    });

    if (!res.ok) {
      throw new Error(`ANAF a returnat eroare ${res.status}`);
    }

    const data = (await res.json()) as {
      cod: number;
      message: string;
      found?: Array<{
        date_generale?: {
          cui?: number;
          denumire?: string;
          adresa?: string;
          nrRegCom?: string;
          telefon?: string;
          stare_inregistrare?: string;
        };
        inregistrare_scop_Tva?: { scpTVA?: boolean };
        adresa_sediu_social?: {
          sdenumire_Strada?: string;
          snumar_Strada?: string;
          sdenumire_Localitate?: string;
          sdenumire_Judet?: string;
          sdetalii_Adresa?: string;
        };
      }>;
    };

    const entry = data.found?.[0];
    if (!entry || !entry.date_generale) {
      return null;
    }

    const general = entry.date_generale;
    const sediu = entry.adresa_sediu_social ?? {};

    const streetParts = [sediu.sdenumire_Strada, sediu.snumar_Strada]
      .filter((p) => p && p.trim().length > 0)
      .join(" ");
    const address = streetParts || sediu.sdetalii_Adresa || general.adresa;

    return {
      name: (general.denumire ?? "").trim(),
      cui: cuiDigits,
      registrationNumber: general.nrRegCom?.trim() || undefined,
      address: address?.trim() || undefined,
      city: sediu.sdenumire_Localitate?.trim() || undefined,
      county: sediu.sdenumire_Judet?.trim() || undefined,
      contactPhone: general.telefon?.trim() || undefined,
      isVatPayer: Boolean(entry.inregistrare_scop_Tva?.scpTVA),
      status: general.stare_inregistrare?.trim() || undefined,
    };
  },
});

export const remove = mutation({
  args: { id: v.id("clients") },
  returns: v.null(),
  handler: async (ctx, args) => {
    await ctx.db.delete(args.id);
  },
});
