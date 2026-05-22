import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  clients: defineTable({
    name: v.string(),
    cui: v.string(),
    registrationNumber: v.optional(v.string()), // J-number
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
  })
    .index("by_cui", ["cui"])
    .index("by_name", ["name"]),

  invoices: defineTable({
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
  })
    .index("by_client", ["clientId"])
    .index("by_client_type", ["clientId", "type"])
    .index("by_status", ["status"]),

  invoiceItems: defineTable({
    invoiceId: v.id("invoices"),
    description: v.string(),
    unit: v.string(),
    quantity: v.number(),
    unitPrice: v.number(),
    tvaRate: v.number(),
    totalWithoutTva: v.number(),
    tvaAmount: v.number(),
    total: v.number(),
  }).index("by_invoice", ["invoiceId"]),

  expenses: defineTable({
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
  })
    .index("by_client", ["clientId"])
    .index("by_client_date", ["clientId", "date"])
    .index("by_category", ["category"]),

  categories: defineTable({
    name: v.string(),
    type: v.union(v.literal("income"), v.literal("expense")),
    deductiblePercent: v.optional(v.number()),
  }).index("by_type", ["type"]),
});
