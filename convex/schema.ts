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
    // Provenance of the invoice record. Optional for back-compat with existing
    // rows; treat missing values as "manual" in the UI.
    //   spv     = pulled from ANAF e-Factura (SPV)
    //   manual  = added by hand from a paper/PDF receipt
    //   created = generated inside the app (issued to a customer)
    //   ocr     = extracted from a photo / scanned bill
    //   email   = ingested from a connected mailbox
    source: v.optional(
      v.union(
        v.literal("spv"),
        v.literal("manual"),
        v.literal("created"),
        v.literal("ocr"),
        v.literal("email")
      )
    ),
    // SPV (ANAF e-Factura) metadata, only set when source === "spv"
    spvMessageId: v.optional(v.string()),
    spvDownloadId: v.optional(v.string()),
    spvSyncedAt: v.optional(v.number()),
  })
    .index("by_client", ["clientId"])
    .index("by_client_type", ["clientId", "type"])
    .index("by_status", ["status"])
    .index("by_client_spv_message", ["clientId", "spvMessageId"]),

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

  // Incomes captured outside of issued invoices (cash, POS, transfers, etc.)
  incomes: defineTable({
    clientId: v.id("clients"),
    date: v.string(), // YYYY-MM-DD
    category: v.string(),
    description: v.string(),
    payer: v.optional(v.string()),
    documentRef: v.optional(v.string()),
    amount: v.number(), // net (without TVA)
    tvaAmount: v.number(),
    total: v.number(), // gross
    tvaRate: v.number(),
    source: v.union(
      v.literal("manual"),
      v.literal("ocr"),
      v.literal("email"),
      v.literal("invoice")
    ),
    invoiceId: v.optional(v.id("invoices")),
  })
    .index("by_client", ["clientId"])
    .index("by_client_date", ["clientId", "date"]),

  // Uploaded receipt/invoice files (iPhone photos, email attachments, etc.)
  documents: defineTable({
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
    status: v.union(
      v.literal("pending"),
      v.literal("processing"),
      v.literal("review"),
      v.literal("posted"),
      v.literal("error")
    ),
    fileName: v.optional(v.string()),
    contentType: v.optional(v.string()),
    ocrProvider: v.optional(v.string()), // "mindee", "openai", etc.
    ocrRaw: v.optional(v.any()),
    extracted: v.optional(
      v.object({
        vendor: v.optional(v.string()),
        vendorCui: v.optional(v.string()),
        date: v.optional(v.string()),
        documentRef: v.optional(v.string()),
        subtotal: v.optional(v.number()),
        tvaAmount: v.optional(v.number()),
        total: v.optional(v.number()),
        tvaRate: v.optional(v.number()),
        currency: v.optional(v.string()),
        category: v.optional(v.string()),
        confidence: v.optional(v.number()),
      })
    ),
    linkedExpenseId: v.optional(v.id("expenses")),
    linkedIncomeId: v.optional(v.id("incomes")),
    linkedInvoiceId: v.optional(v.id("invoices")),
    errorMessage: v.optional(v.string()),
  })
    .index("by_client", ["clientId"])
    .index("by_client_status", ["clientId", "status"]),

  // Monthly accountant report archive
  monthlyReports: defineTable({
    clientId: v.id("clients"),
    period: v.string(), // YYYY-MM
    generatedAt: v.number(),
    storageId: v.optional(v.id("_storage")), // PDF
    xlsxStorageId: v.optional(v.id("_storage")),
    totals: v.object({
      income: v.number(),
      expense: v.number(),
      profit: v.number(),
      tvaCollected: v.number(),
      tvaDeductible: v.number(),
    }),
    sentTo: v.optional(v.string()),
    sentAt: v.optional(v.number()),
    status: v.union(
      v.literal("draft"),
      v.literal("ready"),
      v.literal("sent"),
      v.literal("error")
    ),
  })
    .index("by_client", ["clientId"])
    .index("by_client_period", ["clientId", "period"]),

  // In-app notifications (monthly reminder, OCR review, legal updates, etc.)
  notifications: defineTable({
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
    read: v.boolean(),
  }).index("by_client_read", ["clientId", "read"]),

  // Connected business email accounts (Gmail OAuth)
  emailAccounts: defineTable({
    clientId: v.id("clients"),
    provider: v.literal("gmail"),
    email: v.string(),
    refreshToken: v.string(),
    accessToken: v.optional(v.string()),
    accessTokenExpiresAt: v.optional(v.number()),
    label: v.optional(v.string()), // Gmail label to scan
    lastSyncAt: v.optional(v.number()),
    lastHistoryId: v.optional(v.string()),
  }).index("by_client", ["clientId"]),

  // ANAF / Monitorul Oficial scraped items
  legalUpdates: defineTable({
    source: v.string(), // "anaf", "monitorul-oficial", etc.
    sourceId: v.string(), // dedupe key
    publishedAt: v.string(), // YYYY-MM-DD
    url: v.string(),
    title: v.string(),
    rawContent: v.optional(v.string()),
    summary: v.optional(v.string()),
    actionItems: v.optional(v.array(v.string())),
    tags: v.array(v.string()), // ["TVA", "microintreprindere", "e-Factura", ...]
    appliesToVatPayers: v.optional(v.boolean()),
  })
    .index("by_source_id", ["source", "sourceId"])
    .index("by_publishedAt", ["publishedAt"]),
});
