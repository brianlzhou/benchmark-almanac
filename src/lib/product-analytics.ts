// Pure analytics for hosted AI product evaluations, product scorecards and product-vs-raw-API lifts.
// Imports no JSON directly so plain Node unit tests and scripts can import and test every helper.
import { boardKindOf, type BoardKind, type BoardRead } from './board-updates.ts';
import type { Benchmark, Card, CardResult, Lab, Model, Product, ProductBacking, ProductKind, Score } from './types.ts';

export type BoardPolicy = BoardRead & {
  harnesses?: 'system';
  reference?: string[];
  host?: string;
};

export interface ProductEvalInput {
  benchmarks: Benchmark[];
  models: Model[];
  labs: Lab[];
  products: Product[];
  boards: Record<string, BoardPolicy>;
  rows: Score[];
  areaOf: (category?: string) => string;
  asOf?: string;
}

export type ProductEvalScope = 'product-only' | 'mixed';
export type ProductEvalScopeSource = 'explicit' | 'inferred';

export interface ProductEvalRecord {
  id: string;
  name: string;
  area: string;
  category: string;
  released: string;
  org: string;
  unit: string;
  better: 'higher' | 'lower';
  boardKind: BoardKind;
  scope: ProductEvalScope;
  /** 'explicit' when tagged via benchmark.productScope in data/benchmarks.json; 'inferred' when derived from observed rows. */
  scopeSource: ProductEvalScopeSource;
  distinctProducts: number;
  productIds: string[];
  productNames: string[];
  modelCount: number;
  productRowCount: number;
  totalRowCount: number;
  latestRunDate: string | null;
  latestRunDateApprox: boolean;
  maxApiLift: number | null;
  maxApiLiftUnit: string | null;
}

export interface ProductScorecardRow {
  id: string;
  name: string;
  maker: string;
  makerName: string;
  makerIsLab: boolean;
  kind: ProductKind;
  backing: ProductBacking;
  tools: string[];
  harnessId?: string;
  url: string;
  launched?: string;
  note?: string;
  benchmarksCovered: number;
  entryCount: number;
  multiProductBoards: number;
  wins: number;
  meanRank: number | null;
  avgApiLift: number | null;
  apiLiftCount: number;
  latestRunDate: string | null;
  latestRunDateApprox: boolean;
  sampleBenchmarks: { id: string; name: string }[];
}

export interface ProductVsApiLift {
  benchmark: string;
  benchmarkName: string;
  area: string;
  model: string;
  modelName: string;
  modelLab: string | null;
  productId: string;
  productName: string;
  productKind: ProductKind;
  unit: string;
  better: 'higher' | 'lower';
  rawScore: number;
  rawLabel: string;
  productScore: number;
  productSetting: string | null;
  /** Direction-adjusted lift: positive always means the hosted product beat the raw API / standalone model. */
  lift: number;
  runDate: string | null;
}

export interface ProductAnnualPoint {
  year: string;
  totalBenchmarks: number;
  productEvals: number;
  /** Total non-mixed (explicit product-only plus inferred all-product boards). */
  productOnly: number;
  /** Benchmarks explicitly tagged productScope: 'product-only' in the catalog. */
  explicitProductOnly: number;
  /** Untagged boards where every observed scored row mapped to a canonical product (including fixed hybrid scaffolds). */
  inferredProductOnly: number;
  mixed: number;
  sharePct: number;
}

export interface ProductTrend {
  annual: ProductAnnualPoint[];
}

/** Normalized alphanumeric lookup key matching src/lib/data.ts hkey(). */
export const productKey = (s: string): string => s.toLowerCase().replace(/[^a-z0-9]/g, '');

/** Bare single-word names that often referred to raw API models or unrelated tools: only match in harness column (or scoped boards). */
const HARNESS_ONLY_BARE_KEYS = new Set(['chatgpt', 'grok', 'claude', 'gemini', 'copilot', 'muse', 'instinct', 'doubao', 'elevenlabs', 'cursor']);

/** Boards whose unlisted entries are open-submission competitor/user bot handles, never hosted AI products. */
const USER_SUBMISSION_BOARDS = new Set(['gto-wizard-benchmark', 'glee', 'gaia']);

/** Dedicated personal-agent boards where bare "Muse" / "Instinct" unambiguously refer to the hosted personal agents. */
const PERSONAL_AGENT_BOARDS = new Set(['personalagenteval', 'personal-agent-bench-micro1', 'company-agent-bench']);

/** Boards where bare harness labels ("Claude", "Gemini", "Grok", "ChatGPT") denote consumer web apps rather than CLI coding agents. */
const CONSUMER_APP_HARNESS_BOARDS = new Set(['daloopa-financial-retrieval', 'dri-german-federal-election-chatbot-audit-2025']);

/** Tracked model IDs in data/models.json that actually represent hosted product runs. */
export const PRODUCT_MODEL_IDS: Readonly<Record<string, string>> = {
  'chatgpt-agent': 'chatgpt',
  'deep-research': 'openai-deep-research',
  'o4-mini-deep-research': 'openai-deep-research',
};

type ReportProduct = Pick<Product, 'id' | 'harnessId'>;

/** The same rule governs the product page and the link back from a benchmark citation. */
export function matchesProductReport(product: ReportProduct | undefined, model: string, result: CardResult) {
  return !!product && PRODUCT_MODEL_IDS[model] === product.id && Number.isFinite(result.score) &&
    !result.mixedHarnesses && (result.harnessId === undefined || result.harnessId === product.harnessId);
}

export function productReportsFor(product: ReportProduct, cards: readonly Card[]) {
  return cards
    .filter((card) => PRODUCT_MODEL_IDS[card.model] === product.id)
    .sort((a, b) => b.date.localeCompare(a.date))
    .flatMap((card) => card.results
      .filter((r) => matchesProductReport(product, card.model, r))
      .map((result) => ({ card, result })));
}

export interface ProductIndex {
  byId: Map<string, Product>;
  byNameKey: Map<string, Product>;
  byHarnessKey: Map<string, Product>;
  byBoardRow: Map<string, Product>;
}

/** Build normalized lookup maps for both unlisted entry names and harness column labels. */
export function buildProductIndex(products: Product[]): ProductIndex {
  const byId = new Map<string, Product>();
  const byNameKey = new Map<string, Product>();
  const byHarnessKey = new Map<string, Product>();
  const byBoardRow = new Map<string, Product>();
  for (const p of products) {
    byId.set(p.id, p);
    for (const alias of p.boardAliases ?? []) {
      const key = JSON.stringify([alias.benchmark, alias.name, alias.harness ?? null]);
      if (byBoardRow.has(key)) throw new Error('Duplicate board product alias ' + key);
      byBoardRow.set(key, p);
    }
    if (p.boardOnly) continue;
    for (const raw of [p.id, p.name, ...p.aliases]) {
      const k = productKey(raw);
      if (!k) continue;
      if (!byHarnessKey.has(k)) byHarnessKey.set(k, p);
      if (!HARNESS_ONLY_BARE_KEYS.has(k) && !byNameKey.has(k)) byNameKey.set(k, p);
    }
    for (const raw of p.harnessAliases ?? []) {
      const k = productKey(raw);
      if (k && !byHarnessKey.has(k)) byHarnessKey.set(k, p);
    }
  }
  return { byId, byNameKey, byHarnessKey, byBoardRow };
}

/** True when a board is a Kaggle competition leaderboard whose unlisted rows are competitor usernames. */
export function isKaggleCompetitionBoard(board?: BoardPolicy): boolean {
  const u = `${board?.url ?? ''} ${board?.feed ?? ''}`;
  return /kaggle\.com\/competitions\//i.test(u);
}

/** Strip common leaderboard parenthetical annotations describing an unnamed hosted product model. */
function stripProductSuffix(s: string): string {
  return s
    .replace(/\s*\((?:product;\s*model unspecified|code review system,\s*backbone unspecified|document parsing system)\)\s*$/i, '')
    .trim();
}

/** Resolve explicit CJK or compound hosted-product strings whose non-ASCII characters are stripped by productKey(). */
function resolveSpecialProduct(index: ProductIndex, trimmed: string): Product | undefined {
  if (/^chatgpt官网/i.test(trimmed)) return index.byId.get('chatgpt');
  if (/^秘塔AI搜索/i.test(trimmed)) return index.byId.get('metaso');
  if (/^豆包\s*marscode/i.test(trimmed)) return index.byId.get('marscode');
  if (/^(?:豆包\s*深入研究|doubao\s*\(deep\s*(?:search|research)\))/i.test(trimmed)) return index.byId.get('doubao-deep-research');
  if (/^(?:豆包AI搜索|豆包工作)/i.test(trimmed)) return index.byId.get('doubao');
  if (/^阶跃\s*深入研究/i.test(trimmed)) return index.byId.get('stepfun-research');
  if (/^扣子空间$/i.test(trimmed)) return index.byId.get('coze');
  if (/^元宝$/i.test(trimmed)) return index.byId.get('yuanbao');
  if (/^通义灵码$/i.test(trimmed)) return index.byId.get('tongyi-lingma');
  if (/^(?:天工\s*Agent|天工AI搜索)/i.test(trimmed)) return index.byId.get('skywork');
  if (/^(?:Qwen\s*深入研究|通义千问（深度搜索）)/i.test(trimmed)) return index.byId.get('qwen-deep-research');
  return undefined;
}

/** Resolve a single name or harness string to a canonical Product. */
export function resolveProduct(
  index: ProductIndex,
  raw: string | null | undefined,
  opts?: { fromHarness?: boolean; benchmark?: string },
): Product | undefined {
  const trimmed = raw?.trim();
  if (!trimmed) return undefined;

  const special = resolveSpecialProduct(index, trimmed);
  if (special) return special;

  const cleaned = stripProductSuffix(trimmed);
  const k = productKey(trimmed);
  const ck = cleaned !== trimmed ? productKey(cleaned) : k;
  if (!k && !ck) return undefined;

  if (opts?.fromHarness) {
    if (opts.benchmark && USER_SUBMISSION_BOARDS.has(opts.benchmark)) return undefined;
    // On pure STT/audio benchmarks (e.g. mu-bench Scribe-v2), bare "ElevenLabs" is the speech model provider, not ElevenLabs Agents
    if (k === 'elevenlabs' && opts.benchmark === 'mu-bench') return undefined;
    // Bare "Claude" / "Gemini" / "Grok" in harness column only mean consumer web apps on explicit consumer-app boards
    if (k === 'claude' || k === 'gemini' || k === 'grok') {
      if (opts.benchmark && CONSUMER_APP_HARNESS_BOARDS.has(opts.benchmark)) {
        return index.byId.get(k === 'claude' ? 'claude-ai' : k === 'gemini' ? 'gemini-app' : 'grok-app');
      }
      return undefined;
    }
    // On the DRI German election chatbot audit, bare "Copilot" is Microsoft Copilot (consumer chatbot)
    if (k === 'copilot' && opts.benchmark === 'dri-german-federal-election-chatbot-audit-2025') {
      return index.byId.get('microsoft-copilot');
    }
    const direct = index.byHarnessKey.get(k) ?? (ck ? index.byHarnessKey.get(ck) : undefined);
    if (direct) return direct;
    // Match compound product harness labels ("Claude.ai (SharePoint ...)", "Microsoft 365 Copilot ...", etc.)
    if (/^claude\.ai\b/i.test(trimmed)) return index.byId.get('claude-ai');
    if (/^chatgpt\b/i.test(trimmed) && !/codex|dots|deep\s*research/i.test(trimmed)) return index.byId.get('chatgpt');
    if (/^gemini\s+deep\s+research\b/i.test(trimmed)) return index.byId.get('gemini-deep-research');
    if (/^gemini\s+business\b/i.test(trimmed)) return index.byId.get('gemini-app');
    if (/^microsoft\s+365\s+copilot\b/i.test(trimmed)) return index.byId.get('microsoft-copilot');
    if (/^anthropic\s+[—-]\s*managed\s+agents\b/i.test(trimmed)) return index.byId.get('anthropic-managed-agents');
    if (/^perplexity\s+computer\b/i.test(trimmed)) return index.byId.get('perplexity-computer');
    if (/^perplexity\b/i.test(trimmed) && !/sonar|decider|computer/i.test(trimmed)) return index.byId.get('perplexity');
    if (/^parallel\b.*production\s+(?:api|harness)/i.test(trimmed)) return index.byId.get('parallel');
    if (/^exa\b.*production\s+api/i.test(trimmed)) return index.byId.get('exa');
    return undefined;
  }

  // Board-scoped bare "Muse" and "Instinct" on personal-agent benchmarks (never on image-gen or Continue.dev's Instinct next-edit model)
  if (opts?.benchmark && PERSONAL_AGENT_BOARDS.has(opts.benchmark)) {
    if (k === 'muse') return index.byId.get('meta-muse');
    if (k === 'instinct') return index.byId.get('instinct');
  }
  // Explicit bare "Cursor" is unambiguous on non-competition boards (swe-qa, swe-rebench, superclue-coder, sol-execbench, qodo-code-review-benchmark)
  if (k === 'cursor' || ck === 'cursor') return index.byId.get('cursor');

  return index.byNameKey.get(k) ?? (ck ? index.byNameKey.get(ck) : undefined);
}

/** Resolve a full Score row to its canonical Product, guarding against Kaggle and open user-bot username collisions. */
export function productForRow(
  index: ProductIndex,
  row: Pick<Score, 'benchmark' | 'model' | 'name' | 'harness' | 'product'>,
  board?: BoardPolicy,
): Product | undefined {
  if (row.product) {
    const direct = index.byId.get(row.product);
    if (direct) return direct;
  }
  // 1. Check harness column first (highest precision: explicitly names the product wrapper around a model)
  if (row.harness) {
    const byH = resolveProduct(index, row.harness, { fromHarness: true, benchmark: row.benchmark });
    if (byH) return byH;
  }
  // 2. Check hosted-product pseudo-models (chatgpt-agent, deep-research)
  if (row.model && PRODUCT_MODEL_IDS[row.model]) {
    const byModel = index.byId.get(PRODUCT_MODEL_IDS[row.model]);
    if (byModel) return byModel;
  }
  // 3. Check unlisted entry name, excluding Kaggle competition and open user-submission bot leaderboards
  if (!row.model && row.name && !isKaggleCompetitionBoard(board) && !USER_SUBMISSION_BOARDS.has(row.benchmark)) {
    // On FinSearchComp, "DouBao" / "DouBao-Thinking" with harness "Web-based products" is the hosted Doubao app (not API)
    if (row.harness && /^web[- ]based products$/i.test(row.harness.trim()) && /^doubao/i.test(row.name.trim())) {
      return index.byId.get('doubao');
    }
    // Names such as AutoPresent can refer to a hosted product on one board and a research project elsewhere.
    const exact = index.byBoardRow.get(JSON.stringify([row.benchmark, row.name, row.harness ?? null]));
    if (exact) return exact;
    const byN = resolveProduct(index, row.name, { fromHarness: false, benchmark: row.benchmark });
    if (byN) return byN;
  }
  return undefined;
}

/** Whether a Score row represents an observed hosted-product evaluation date (not a model release date). */
export function observedProductDate(
  row: Pick<Score, 'model' | 'date' | 'info' | 'productRunDate'>,
  board?: BoardPolicy,
): { date: string | null; approx: boolean } {
  if (row.productRunDate) return { date: row.productRunDate, approx: false };
  if (row.info?.run) return { date: row.info.run, approx: false };
  // A named entry can carry a release date even before its model joins the catalog.
  if (!row.model && row.date && !row.info?.reportedRelease) return { date: row.date, approx: false };
  if (board?.retrieved) return { date: board.retrieved, approx: true };
  return { date: null, approx: true };
}

function isBetter(a: number, b: number, better: 'higher' | 'lower'): boolean {
  return better === 'lower' ? a < b : a > b;
}

function directionLift(productScore: number, rawScore: number, better: 'higher' | 'lower'): number {
  return better === 'lower' ? rawScore - productScore : productScore - rawScore;
}

/** Identify whether a matched row on a mixed board is a standalone / raw-API / reference baseline for the model. */
function isRawModelBaseline(row: Score, board: BoardPolicy | undefined, index: ProductIndex): boolean {
  if (!row.model) return false;
  if (PRODUCT_MODEL_IDS[row.model]) return false;
  if (productForRow(index, row, board)) return false;
  const h = row.harness?.trim() ?? '';
  if (!h) return true;
  if (board?.reference?.some((r) => productKey(r) === productKey(h))) return true;
  if (/^(raw\s*api|api|in[- ]house\s+harness|direct|standalone|base|default|none|vanilla)$/i.test(h)) return true;
  if (/api\s+harness$/i.test(h)) return true;
  return false;
}

/** Compute paired same-model, same-benchmark lifts of hosted products against raw API / standalone runs. */
export function computeProductVsApiLifts(input: ProductEvalInput): ProductVsApiLift[] {
  const index = buildProductIndex(input.products);
  const benchById = new Map(input.benchmarks.map((b) => [b.id, b]));
  const modelById = new Map(input.models.map((m) => [m.id, m]));

  // Group matched rows by (benchmark, model)
  const rawBest = new Map<string, Score>();
  const prodBest = new Map<string, { score: Score; product: Product }>();

  for (const r of input.rows) {
    if (!r.model || !Number.isFinite(r.value)) continue;
    const b = benchById.get(r.benchmark);
    if (!b) continue;
    const unit = b.unit ?? '%';
    if (unit !== '%' && unit !== 'elo') continue;
    const better: 'higher' | 'lower' = b.better === 'lower' ? 'lower' : 'higher';
    const board = input.boards[r.benchmark];
    const prod = productForRow(index, r, board);

    if (prod) {
      if (PRODUCT_MODEL_IDS[r.model]) continue; // no separate raw model behind chatgpt-agent/deep-research
      const pk = `${r.benchmark}||${r.model}||${prod.id}`;
      const prev = prodBest.get(pk);
      if (!prev || isBetter(r.value, prev.score.value, better)) {
        prodBest.set(pk, { score: r, product: prod });
      }
    } else if (isRawModelBaseline(r, board, index)) {
      const rk = `${r.benchmark}||${r.model}`;
      const prev = rawBest.get(rk);
      if (!prev || isBetter(r.value, prev.value, better)) {
        rawBest.set(rk, r);
      }
    }
  }

  const lifts: ProductVsApiLift[] = [];
  for (const [, { score: ps, product }] of prodBest) {
    const raw = rawBest.get(`${ps.benchmark}||${ps.model}`);
    if (!raw) continue;
    // WebBench uses separate Autonomous and Copilot tasks. Human help changes the test.
    if (ps.benchmark === 'webbench-halluminate' && ps.setting !== raw.setting) continue;
    const b = benchById.get(ps.benchmark)!;
    const m = modelById.get(ps.model);
    const unit = b.unit ?? '%';
    const better: 'higher' | 'lower' = b.better === 'lower' ? 'lower' : 'higher';
    const lift = Math.round(directionLift(ps.value, raw.value, better) * 100) / 100;
    const obs = observedProductDate(ps, input.boards[ps.benchmark]);
    lifts.push({
      benchmark: b.id,
      benchmarkName: b.name,
      area: input.areaOf(b.category),
      model: ps.model,
      modelName: m?.name ?? ps.model,
      modelLab: m?.lab ?? null,
      productId: product.id,
      productName: product.name,
      productKind: product.kind,
      unit,
      better,
      rawScore: raw.value,
      rawLabel: raw.harness?.trim() || 'Standalone API',
      productScore: ps.value,
      productSetting: ps.setting ?? null,
      lift,
      runDate: obs.date,
    });
  }

  // Sort: percentage-point lifts first by absolute magnitude, then Elo lifts
  return lifts.sort(
    (a, b) =>
      (a.unit === '%' ? 0 : 1) - (b.unit === '%' ? 0 : 1) ||
      Math.abs(b.lift) - Math.abs(a.lift) ||
      a.benchmarkName.localeCompare(b.benchmarkName),
  );
}

/** Every benchmark that evaluates at least one canonical hosted product or carries benchmark.productScope. */
export function computeAllProductEvals(input: ProductEvalInput): ProductEvalRecord[] {
  const index = buildProductIndex(input.products);
  const benchById = new Map(input.benchmarks.map((b) => [b.id, b]));
  const lifts = computeProductVsApiLifts(input);

  const maxLiftByBench = new Map<string, { lift: number; unit: string }>();
  for (const l of lifts) {
    const prev = maxLiftByBench.get(l.benchmark);
    if (!prev || (prev.unit !== '%' && l.unit === '%') || (prev.unit === l.unit && Math.abs(l.lift) > Math.abs(prev.lift))) {
      maxLiftByBench.set(l.benchmark, { lift: l.lift, unit: l.unit });
    }
  }

  type Acc = {
    products: Map<string, string>;
    models: Set<string>;
    prodRows: number;
    totalRows: number;
    bestExplicitDate: string | null;
    bestApproxDate: string | null;
  };
  const byBench = new Map<string, Acc>();
  const ensure = (id: string) => {
    let a = byBench.get(id);
    if (!a) {
      a = { products: new Map(), models: new Set(), prodRows: 0, totalRows: 0, bestExplicitDate: null, bestApproxDate: null };
      byBench.set(id, a);
    }
    return a;
  };

  for (const r of input.rows) {
    if (!benchById.has(r.benchmark)) continue;
    const board = input.boards[r.benchmark];
    const prod = productForRow(index, r, board);
    const a = ensure(r.benchmark);
    a.totalRows++;
    if (prod) {
      a.prodRows++;
      a.products.set(prod.id, prod.name);
      const obs = observedProductDate(r, board);
      if (obs.date) {
        if (!obs.approx) {
          if (!a.bestExplicitDate || obs.date > a.bestExplicitDate) a.bestExplicitDate = obs.date;
        } else {
          if (!a.bestApproxDate || obs.date > a.bestApproxDate) a.bestApproxDate = obs.date;
        }
      }
    } else if (r.model && !PRODUCT_MODEL_IDS[r.model]) {
      a.models.add(r.model);
    }
  }

  const out: ProductEvalRecord[] = [];
  for (const b of input.benchmarks) {
    const a = byBench.get(b.id);
    const hasProducts = (a?.products.size ?? 0) > 0;
    if (!hasProducts && !b.productScope) continue;
    const board = input.boards[b.id];
    const boardKind = boardKindOf(board, input.asOf, b.id);
    const modelCount = a?.models.size ?? 0;
    const scope: ProductEvalScope = b.productScope ?? (modelCount === 0 ? 'product-only' : 'mixed');
    const scopeSource: ProductEvalScopeSource = b.productScope ? 'explicit' : 'inferred';
    const latestRunDate = a?.bestExplicitDate ?? a?.bestApproxDate ?? null;
    const latestRunDateApprox = !a?.bestExplicitDate && !!a?.bestApproxDate;
    const ml = maxLiftByBench.get(b.id);

    out.push({
      id: b.id,
      name: b.name,
      area: input.areaOf(b.category),
      category: b.category ?? 'other',
      released: b.released ?? '',
      org: b.org ?? '',
      unit: b.unit ?? '%',
      better: b.better === 'lower' ? 'lower' : 'higher',
      boardKind,
      scope,
      scopeSource,
      distinctProducts: a?.products.size ?? 0,
      productIds: [...(a?.products.keys() ?? [])].sort(),
      productNames: [...(a?.products.values() ?? [])].sort((x, y) => x.localeCompare(y)),
      modelCount,
      productRowCount: a?.prodRows ?? 0,
      totalRowCount: a?.totalRows ?? 0,
      latestRunDate,
      latestRunDateApprox,
      maxApiLift: ml ? ml.lift : null,
      maxApiLiftUnit: ml ? ml.unit : null,
    });
  }

  return out.sort(
    (a, b) =>
      b.distinctProducts - a.distinctProducts ||
      (b.scope === 'product-only' ? 1 : 0) - (a.scope === 'product-only' ? 1 : 0) ||
      b.productRowCount - a.productRowCount ||
      b.released.localeCompare(a.released) ||
      a.name.localeCompare(b.name),
  );
}

/** Cross-benchmark scorecard for every canonical hosted product in data/products.json. */
export function computeProductScorecard(input: ProductEvalInput): ProductScorecardRow[] {
  const index = buildProductIndex(input.products);
  const benchById = new Map(input.benchmarks.map((b) => [b.id, b]));
  const labById = new Map(input.labs.map((l) => [l.id, l]));
  const lifts = computeProductVsApiLifts(input);

  // Per-benchmark best score per canonical product
  const bestByBenchProd = new Map<string, Map<string, number>>();
  const entryCount = new Map<string, number>();
  const benchesByProd = new Map<string, Set<string>>();
  const explicitDateByProd = new Map<string, string>();
  const approxDateByProd = new Map<string, string>();

  for (const r of input.rows) {
    if (!Number.isFinite(r.value)) continue;
    const b = benchById.get(r.benchmark);
    if (!b) continue;
    const board = input.boards[r.benchmark];
    const prod = productForRow(index, r, board);
    if (!prod) continue;
    const better: 'higher' | 'lower' = b.better === 'lower' ? 'lower' : 'higher';

    entryCount.set(prod.id, (entryCount.get(prod.id) ?? 0) + 1);
    if (!benchesByProd.has(prod.id)) benchesByProd.set(prod.id, new Set());
    benchesByProd.get(prod.id)!.add(b.id);

    const obs = observedProductDate(r, board);
    if (obs.date) {
      const target = obs.approx ? approxDateByProd : explicitDateByProd;
      const cur = target.get(prod.id);
      if (!cur || obs.date > cur) target.set(prod.id, obs.date);
    }

    if (!bestByBenchProd.has(b.id)) bestByBenchProd.set(b.id, new Map());
    const m = bestByBenchProd.get(b.id)!;
    const prev = m.get(prod.id);
    if (prev === undefined || isBetter(r.value, prev, better)) m.set(prod.id, r.value);
  }

  // Compute ranks & #1 wins across multi-product boards (2+ canonical products)
  const ranksByProd = new Map<string, number[]>();
  const winsByProd = new Map<string, number>();
  for (const [bid, scoresMap] of bestByBenchProd) {
    if (scoresMap.size < 2) continue;
    const b = benchById.get(bid)!;
    const better: 'higher' | 'lower' = b.better === 'lower' ? 'lower' : 'higher';
    const sorted = [...scoresMap.entries()].sort((x, y) => (better === 'lower' ? x[1] - y[1] : y[1] - x[1]));
    let rank = 1;
    for (let i = 0; i < sorted.length; i++) {
      if (i > 0 && sorted[i][1] !== sorted[i - 1][1]) rank = i + 1;
      const [pid] = sorted[i];
      if (!ranksByProd.has(pid)) ranksByProd.set(pid, []);
      ranksByProd.get(pid)!.push(rank);
      if (rank === 1) winsByProd.set(pid, (winsByProd.get(pid) ?? 0) + 1);
    }
  }

  // Aggregate % lifts over raw API by product
  const liftsByProd = new Map<string, number[]>();
  for (const l of lifts) {
    if (l.unit !== '%') continue;
    if (!liftsByProd.has(l.productId)) liftsByProd.set(l.productId, []);
    liftsByProd.get(l.productId)!.push(l.lift);
  }

  const rows: ProductScorecardRow[] = input.products.map((p) => {
    const lab = labById.get(p.maker);
    const bIds = [...(benchesByProd.get(p.id) ?? [])];
    const ranks = ranksByProd.get(p.id) ?? [];
    const pLifts = liftsByProd.get(p.id) ?? [];
    const explicit = explicitDateByProd.get(p.id) ?? null;
    const approx = approxDateByProd.get(p.id) ?? null;

    const sampleBenchmarks = bIds
      .map((id) => ({ id, name: benchById.get(id)?.name ?? id, n: bestByBenchProd.get(id)?.size ?? 0 }))
      .sort((a, b) => b.n - a.n || a.name.localeCompare(b.name))
      .slice(0, 4)
      .map(({ id, name }) => ({ id, name }));

    return {
      id: p.id,
      name: p.name,
      maker: p.maker,
      makerName: lab?.name ?? p.maker,
      makerIsLab: !!lab,
      kind: p.kind,
      backing: p.backing,
      tools: p.tools ?? [],
      harnessId: p.harnessId,
      url: p.url,
      launched: p.launched,
      note: p.note,
      benchmarksCovered: bIds.length,
      entryCount: entryCount.get(p.id) ?? 0,
      multiProductBoards: ranks.length,
      wins: winsByProd.get(p.id) ?? 0,
      meanRank: ranks.length ? Math.round((ranks.reduce((s, x) => s + x, 0) / ranks.length) * 100) / 100 : null,
      avgApiLift: pLifts.length ? Math.round((pLifts.reduce((s, x) => s + x, 0) / pLifts.length) * 10) / 10 : null,
      apiLiftCount: pLifts.length,
      latestRunDate: explicit ?? approx,
      latestRunDateApprox: !explicit && !!approx,
      sampleBenchmarks,
    };
  });

  return rows.sort(
    (a, b) =>
      b.benchmarksCovered - a.benchmarksCovered ||
      b.wins - a.wins ||
      (a.meanRank ?? 999) - (b.meanRank ?? 999) ||
      a.name.localeCompare(b.name),
  );
}

/** Annual growth of benchmarks evaluating hosted AI products (2022–latest year in catalog). */
export function computeProductTrend(benchmarks: Benchmark[], evals: ProductEvalRecord[]): ProductTrend {
  const byId = new Map(evals.map((e) => [e.id, e]));
  const totalByYear = new Map<string, number>();
  const prodByYear = new Map<string, { all: number; explicitOnly: number; inferredOnly: number; mixed: number }>();

  for (const b of benchmarks) {
    const y = (b.released ?? '').slice(0, 4);
    if (!/^\d{4}$/.test(y) || Number(y) < 2022) continue;
    totalByYear.set(y, (totalByYear.get(y) ?? 0) + 1);
    const ev = byId.get(b.id);
    if (ev) {
      const cur = prodByYear.get(y) ?? { all: 0, explicitOnly: 0, inferredOnly: 0, mixed: 0 };
      cur.all++;
      if (ev.scope === 'product-only') {
        if (ev.scopeSource === 'explicit') cur.explicitOnly++;
        else cur.inferredOnly++;
      } else cur.mixed++;
      prodByYear.set(y, cur);
    }
  }

  const years = [...totalByYear.keys()].sort();
  return {
    annual: years.map((year) => {
      const total = totalByYear.get(year) ?? 0;
      const p = prodByYear.get(year) ?? { all: 0, explicitOnly: 0, inferredOnly: 0, mixed: 0 };
      return {
        year,
        totalBenchmarks: total,
        productEvals: p.all,
        productOnly: p.explicitOnly + p.inferredOnly,
        explicitProductOnly: p.explicitOnly,
        inferredProductOnly: p.inferredOnly,
        mixed: p.mixed,
        sharePct: total ? Math.round((p.all / total) * 10000) / 100 : 0,
      };
    }),
  };
}
