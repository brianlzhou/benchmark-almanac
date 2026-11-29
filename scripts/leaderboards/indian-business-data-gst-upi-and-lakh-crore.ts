import type { Leaderboard } from "./types.ts";
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from "./kaggle-game-arena.ts";

const OWNER = "ankith111111111";
const SLUG = "indian-business-data-gst-upi-and-lakh-crore";

const board: Leaderboard = {
  benchmark: "indian-business-data-gst-upi-and-lakh-crore",
  url: `https://www.kaggle.com/benchmarks/${OWNER}/${SLUG}`,
  feed: kaggleFeed(OWNER, SLUG),
  terms: KAGGLE_TERMS,
  parts: {
    "indiaGstinCheckDigit": "India gstin check digit",
    "indiaGstTaxSplit": "India gst tax split",
    "indiaInvoiceNumberRules": "India invoice number rules",
    "indiaGstinFromMemory": "India gstin from memory",
    "indiaLakhCroreFormats": "India lakh crore formats",
    "indiaUpiReconciliation": "India upi reconciliation",
  },
  fetch: () =>
    kaggleRows(OWNER, SLUG, "(Overall)", 100, {
      "indiaGstinCheckDigit": { task: "india_gstin_check_digit", scale: 100 },
      "indiaGstTaxSplit": { task: "india_gst_tax_split", scale: 100 },
      "indiaInvoiceNumberRules": { task: "india_invoice_number_rules", scale: 100 },
      "indiaGstinFromMemory": { task: "india_gstin_from_memory", scale: 100 },
      "indiaLakhCroreFormats": { task: "india_lakh_crore_formats", scale: 100 },
      "indiaUpiReconciliation": { task: "india_upi_reconciliation", scale: 100 },
    }),
};
export default board;
