"use node";

// ANAF e-Factura (SPV) sync. Pulls invoices from ANAF for a given client CUI
// and inserts them via the internal `invoices.upsertFromSpv` mutation.
//
// AUTHENTICATION (real flow, not yet wired):
//   ANAF requires OAuth2 with a qualified digital certificate (eID).
//   You register an app at https://logincert.anaf.ro and obtain client_id /
//   client_secret. The user grants access via a redirect that requires
//   selecting a smart-card cert; you exchange the code for an access_token
//   (1h) + refresh_token (~90d).
//
// FOR NOW, this action accepts an `accessToken` argument (or reads
// `ANAF_SPV_ACCESS_TOKEN` from env). When you wire OAuth, replace those with
// per-client tokens stored in a `spvAccounts` table and a token-refresh
// helper.
//
// API REFERENCE:
//   List:     GET https://api.anaf.ro/prod/FCTEL/rest/listaMesajeFactura
//             ?cif={CUI}&zile={1-60}&filtru=P|T|R|M
//   Download: GET https://api.anaf.ro/prod/FCTEL/rest/descarcare?id={id}
//             returns a ZIP containing the UBL XML.

import { v } from "convex/values";
import { unzipSync, strFromU8 } from "fflate";
import { action } from "./_generated/server";
import { internal } from "./_generated/api";
import { Id } from "./_generated/dataModel";

const SPV_BASE = "https://api.anaf.ro/prod/FCTEL/rest";

interface SpvMessage {
  data_creare: string;
  cif: string;
  id_solicitare: string;
  detalii: string;
  tip: string;
  id: string;
}

interface ParsedInvoice {
  series: string;
  number: string;
  issueDate: string;
  dueDate?: string;
  counterpartyName: string;
  counterpartyCui?: string;
  subtotal: number;
  tvaAmount: number;
  total: number;
  items: Array<{
    description: string;
    unit: string;
    quantity: number;
    unitPrice: number;
    tvaRate: number;
    totalWithoutTva: number;
    tvaAmount: number;
    total: number;
  }>;
}

// ---- helpers ----------------------------------------------------------------

function authHeaders(token: string): HeadersInit {
  return {
    Authorization: `Bearer ${token}`,
    Accept: "application/json,application/xml,application/zip",
  };
}

// Lightweight UBL Invoice extractor. Uses regex to avoid pulling in a full
// XML parser. UBL fields are stable enough for the headline numbers we need.
function extractTag(xml: string, tag: string): string | undefined {
  const re = new RegExp(`<(?:[a-zA-Z0-9]+:)?${tag}[^>]*>([\\s\\S]*?)<\\/(?:[a-zA-Z0-9]+:)?${tag}>`, "i");
  const m = xml.match(re);
  return m ? m[1].trim() : undefined;
}

function extractAllBlocks(xml: string, tag: string): string[] {
  const re = new RegExp(`<(?:[a-zA-Z0-9]+:)?${tag}[^>]*>[\\s\\S]*?<\\/(?:[a-zA-Z0-9]+:)?${tag}>`, "gi");
  return xml.match(re) ?? [];
}

function parseNumber(s: string | undefined): number {
  if (!s) return 0;
  const n = parseFloat(s.replace(",", "."));
  return Number.isFinite(n) ? n : 0;
}

function parseUblInvoice(xml: string): ParsedInvoice {
  const id = extractTag(xml, "ID") ?? "";
  // UBL Invoice/ID is usually "SERIES NUMBER" or "SERIESNUMBER"
  const idMatch = id.match(/^([A-Za-z]+)[\s-]?(\d+)$/);
  const series = idMatch ? idMatch[1] : id;
  const number = idMatch ? idMatch[2] : "";

  const issueDate = extractTag(xml, "IssueDate") ?? new Date().toISOString().slice(0, 10);
  const dueDate = extractTag(xml, "DueDate");

  // Supplier party (header)
  const supplierBlock = extractTag(xml, "AccountingSupplierParty") ?? "";
  const counterpartyName =
    extractTag(supplierBlock, "RegistrationName") ??
    extractTag(supplierBlock, "Name") ??
    "Furnizor necunoscut";
  const counterpartyCui =
    extractTag(supplierBlock, "CompanyID") ?? extractTag(supplierBlock, "ID");

  // Totals (LegalMonetaryTotal)
  const totalsBlock = extractTag(xml, "LegalMonetaryTotal") ?? "";
  const subtotal = parseNumber(extractTag(totalsBlock, "TaxExclusiveAmount"));
  const total = parseNumber(extractTag(totalsBlock, "PayableAmount"));
  const taxBlock = extractTag(xml, "TaxTotal") ?? "";
  const tvaAmount = parseNumber(extractTag(taxBlock, "TaxAmount"));

  // Line items
  const itemBlocks = extractAllBlocks(xml, "InvoiceLine");
  const items = itemBlocks.map((block) => {
    const description =
      extractTag(extractTag(block, "Item") ?? "", "Name") ??
      extractTag(block, "Note") ??
      "Articol";
    const quantityStr = extractTag(block, "InvoicedQuantity") ?? "1";
    const quantity = parseNumber(quantityStr);
    const unitMatch = block.match(/InvoicedQuantity[^>]*unitCode="([^"]+)"/i);
    const unit = unitMatch ? unitMatch[1] : "buc";
    const lineExtension = parseNumber(extractTag(block, "LineExtensionAmount"));
    const priceAmount = parseNumber(
      extractTag(extractTag(block, "Price") ?? "", "PriceAmount")
    );
    const unitPrice = priceAmount || (quantity ? lineExtension / quantity : 0);
    const tvaRate = parseNumber(
      extractTag(extractTag(block, "ClassifiedTaxCategory") ?? "", "Percent")
    );
    const totalWithoutTva = lineExtension;
    const lineTva = totalWithoutTva * (tvaRate / 100);
    return {
      description,
      unit,
      quantity,
      unitPrice,
      tvaRate,
      totalWithoutTva,
      tvaAmount: lineTva,
      total: totalWithoutTva + lineTva,
    };
  });

  return {
    series,
    number,
    issueDate,
    dueDate,
    counterpartyName,
    counterpartyCui,
    subtotal,
    tvaAmount,
    total,
    items: items.length
      ? items
      : [
          {
            description: "Factura SPV (detaliile lipsesc)",
            unit: "buc",
            quantity: 1,
            unitPrice: total,
            tvaRate: 0,
            totalWithoutTva: subtotal,
            tvaAmount,
            total,
          },
        ],
  };
}

// ---- action -----------------------------------------------------------------

export const sync = action({
  args: {
    clientId: v.id("clients"),
    cui: v.string(),
    days: v.optional(v.number()), // default 30; ANAF accepts 1..60
    direction: v.optional(
      v.union(v.literal("primite"), v.literal("trimise"))
    ),
    accessToken: v.optional(v.string()),
  },
  returns: v.object({
    fetched: v.number(),
    inserted: v.number(),
    skipped: v.number(),
    errors: v.array(v.string()),
  }),
  handler: async (ctx, args) => {
    const token = args.accessToken ?? process.env.ANAF_SPV_ACCESS_TOKEN;
    if (!token) {
      throw new Error(
        "Lipseste token-ul ANAF SPV. Seteaza ANAF_SPV_ACCESS_TOKEN sau transmite accessToken."
      );
    }

    const cuiDigits = args.cui.replace(/\D/g, "");
    const days = Math.min(Math.max(args.days ?? 30, 1), 60);
    const filtru = (args.direction ?? "primite") === "trimise" ? "T" : "P";
    const type = filtru === "T" ? "emisa" : "primita";

    const errors: string[] = [];
    let inserted = 0;
    let skipped = 0;

    // 1) List messages
    const listUrl = `${SPV_BASE}/listaMesajeFactura?cif=${cuiDigits}&zile=${days}&filtru=${filtru}`;
    const listRes = await fetch(listUrl, { headers: authHeaders(token) });
    if (!listRes.ok) {
      throw new Error(`ANAF listaMesajeFactura ${listRes.status}: ${await listRes.text()}`);
    }
    const listJson = (await listRes.json()) as { mesaje?: SpvMessage[]; eroare?: string };
    if (listJson.eroare) {
      throw new Error(`ANAF: ${listJson.eroare}`);
    }
    const messages = listJson.mesaje ?? [];

    // 2) For each message, download ZIP -> unzip -> parse UBL -> insert
    for (const msg of messages) {
      try {
        const dlRes = await fetch(`${SPV_BASE}/descarcare?id=${msg.id}`, {
          headers: authHeaders(token),
        });
        if (!dlRes.ok) {
          errors.push(`Mesaj ${msg.id}: descarcare ${dlRes.status}`);
          continue;
        }
        const buf = new Uint8Array(await dlRes.arrayBuffer());
        const files = unzipSync(buf);
        const xmlEntry = Object.entries(files).find(([name]) =>
          name.toLowerCase().endsWith(".xml")
        );
        if (!xmlEntry) {
          errors.push(`Mesaj ${msg.id}: ZIP fara XML`);
          continue;
        }
        const xml = strFromU8(xmlEntry[1]);
        const parsed = parseUblInvoice(xml);

        const result: Id<"invoices"> | null = await ctx.runMutation(
          internal.invoices.upsertFromSpv,
          {
            clientId: args.clientId,
            spvMessageId: msg.id,
            spvDownloadId: msg.id_solicitare,
            type,
            series: parsed.series,
            number: parsed.number,
            issueDate: parsed.issueDate,
            dueDate: parsed.dueDate,
            counterpartyName: parsed.counterpartyName,
            counterpartyCui: parsed.counterpartyCui,
            subtotal: parsed.subtotal,
            tvaAmount: parsed.tvaAmount,
            total: parsed.total,
            notes: msg.detalii,
            items: parsed.items,
          }
        );
        if (result === null) {
          skipped += 1;
        } else {
          inserted += 1;
        }
      } catch (err) {
        const m = err instanceof Error ? err.message : String(err);
        errors.push(`Mesaj ${msg.id}: ${m}`);
      }
    }

    return {
      fetched: messages.length,
      inserted,
      skipped,
      errors,
    };
  },
});

