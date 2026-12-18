// Pure unified brand-mark resolver for products, personal agents, harnesses, systems and labs.
// Imports zero JSON or Vite-only modules so plain Node tests (scripts/lib/marks.test.ts) can import it directly.
import { COLOR_MARKS, MONO_MARKS, ENTITY_MARKS, type EntityMarkSpec } from './marks.ts';
import { buildProductIndex, PRODUCT_MODEL_IDS, resolveProduct, type ProductIndex } from './product-analytics.ts';
import { buildHarnessIndex, resolveHarness } from './harness-analytics.ts';
import type { Harness, Lab, Product } from './types.ts';

export type MarkKind = 'color' | 'mono' | 'none';

export interface ResolvedMark {
  kind: MarkKind;
  /** Web URL path under public/: '/marks/<file>' or '/labs/<id>-color.svg' or '/labs/<id>.svg'. */
  src?: string;
  /** Tooltip / accessible title. */
  title: string;
  /** Lab id when resolved to a lab mark in public/labs/ (used for --lc hover tinting). */
  lab?: string;
  /** Entity mark id when resolved to a custom mark in public/marks/. */
  entityId?: string;
  /** True when the color mark wraps a raster square icon and benefits from subtle rounding. */
  rounded?: boolean;
  /** Which resolution tier matched. */
  source: 'entity' | 'lab' | 'initial';
}

export interface EntityMarkQuery {
  /** Canonical product id or product label (e.g. 'manus', 'claude-duet', 'chatgpt'). */
  product?: string | null;
  /** Canonical harness id or raw harness string (e.g. 'openhands', 'aider', 'TRAE'). */
  harness?: string | null;
  /** Agent/system label on a system score (e.g. 'OpenHands', 'ChatGPT desktop app'). */
  system?: string | null;
  /** Display name or unlisted board entry name (e.g. 'Instinct', 'Claude Duet', 'Lovable'). */
  name?: string | null;
  /** Explicit lab id fallback (e.g. model.lab, product.maker when makerIsLab). */
  lab?: string | null;
  /** Explicit label override for tooltip / circular initial fallback. */
  label?: string | null;
  /** True on Kaggle competition leaderboards whose unlisted rows are competitor user handles. */
  kaggleCompetition?: boolean;
  /** Optional benchmark id used to disambiguate homonymous harness names (e.g. GenericAgent). */
  benchmark?: string | null;
}

export interface EntityMarkContext {
  entityById: ReadonlyMap<string, EntityMarkSpec>;
  entityByKey: ReadonlyMap<string, EntityMarkSpec>;
  productIndex: ProductIndex;
  harnessIndex: ReadonlyMap<string, Harness>;
  labById: ReadonlyMap<string, Lab>;
  labByKey: ReadonlyMap<string, string>;
}

/** Normalized alphanumeric lookup key matching hkey() / productKey() / harnessKey(). */
export const markKey = (s: string): string => s.toLowerCase().replace(/[^a-z0-9]/g, '');

/** Placeholder entry names on boards like SWE-bench Verified where the harness identifies the submission. */
export const isUndisclosedName = (name: string | null | undefined): boolean =>
  !!name && /^(?:undisclosed|anonymous|unknown|unnamed)$/i.test(name.trim());

/** Build an indexed lookup context for fast mark resolution across Astro builds and Node unit tests. */
export function buildEntityMarkContext(input: {
  products?: readonly Product[];
  harnesses?: readonly Harness[];
  labs?: readonly Lab[];
  entityMarks?: readonly EntityMarkSpec[];
}): EntityMarkContext {
  const specs = input.entityMarks ?? ENTITY_MARKS;
  const entityById = new Map<string, EntityMarkSpec>();
  const entityByKey = new Map<string, EntityMarkSpec>();

  for (const spec of specs) {
    entityById.set(spec.id, spec);
    for (const raw of [spec.id, spec.name, ...spec.aliases]) {
      const k = markKey(raw);
      if (k && !entityByKey.has(k)) entityByKey.set(k, spec);
    }
  }

  const productIndex = buildProductIndex([...(input.products ?? [])]);
  const harnessIndex = buildHarnessIndex(input.harnesses ?? []);
  const labs = input.labs ?? [];
  const labById = new Map<string, Lab>(labs.map((l) => [l.id, l]));
  const labByKey = new Map<string, string>();
  // Register exact IDs first, then display names, then aliases so 'alibaba' never loses to 'qwen'
  for (const l of labs) {
    const k = markKey(l.id);
    if (k && !labByKey.has(k)) labByKey.set(k, l.id);
  }
  for (const l of labs) {
    const k = markKey(l.name);
    if (k && !labByKey.has(k)) labByKey.set(k, l.id);
  }
  for (const l of labs) {
    for (const a of l.aliases ?? []) {
      const k = markKey(a);
      if (k && !labByKey.has(k)) labByKey.set(k, l.id);
    }
  }

  return { entityById, entityByKey, productIndex, harnessIndex, labById, labByKey };
}

/** Whether a lab id has a verified SVG mark in public/labs/. */
export function labMarkKind(lab: string | null | undefined): MarkKind {
  if (!lab) return 'none';
  if (COLOR_MARKS.has(lab)) return 'color';
  if (MONO_MARKS.has(lab)) return 'mono';
  return 'none';
}

function makeLabResult(lab: string, title: string): ResolvedMark | undefined {
  const kind = labMarkKind(lab);
  if (kind === 'none') return undefined;
  return {
    kind,
    src: kind === 'color' ? `/labs/${lab}-color.svg` : `/labs/${lab}.svg`,
    title,
    lab,
    source: 'lab',
  };
}

function makeEntityResult(spec: EntityMarkSpec, title?: string): ResolvedMark {
  return {
    kind: spec.kind,
    src: `/marks/${spec.file}`,
    title: title || spec.name,
    entityId: spec.id,
    ...(spec.rounded ? { rounded: true } : {}),
    source: 'entity',
  };
}

// Clean anchored prefix rules for well-known lab products, harnesses and unlisted models.
// Every pattern is strictly anchored at the start (never substring!) so names like "Ryan Harvey",
// "Paul Devine", "Devin Taylor", "yacine hakimi", "Kimi7812", "Moon Shark", or "MetaBot" never false-match.
const LAB_PREFIX_RULES: readonly { re: RegExp; lab: string }[] = [
  { re: /^(?:claude|anthropic)(?:[\s._/-]|$)/i, lab: 'anthropic' },
  { re: /^(?:openai|chatgpt)(?:[\s._/-]|官网|$)/i, lab: 'openai' },
  { re: /^gpt-(?:3\.5|4|5|oss)(?:[\s._/-]|o\b|$)/i, lab: 'openai' },
  { re: /^(?:gemini|google)(?:[\s._/-]|$)/i, lab: 'google' },
  { re: /^(?:grok|supergrok|xai)(?:[\s._/-]|$)/i, lab: 'xai' },
  { re: /^meta(?:[\s._/-](?:ai|muse|llama|mms)\b|ai\b)/i, lab: 'meta' },
  { re: /^(?:kimi|moonshot)(?:[\s._/-]|$)/i, lab: 'moonshot' },
  { re: /^deepseek(?:[\s._/-]|$)/i, lab: 'deepseek' },
  { re: /^(?:qwen\d*|qwq)(?:[\s._/-]|$)/i, lab: 'qwen' },
  { re: /^minimax(?:ai)?(?:[\s._/-]|$)/i, lab: 'minimax' },
  { re: /^(?:doubao|bytedance)(?:[\s._/-]|$)/i, lab: 'bytedance' },
  { re: /^perplexity(?:[-_]?ai)?(?:[\s._/-]|$)/i, lab: 'perplexity' },
  { re: /^microsoft(?:[\s._/-]|$)/i, lab: 'microsoft' },
  { re: /^amazon(?:[\s._/-]|$)/i, lab: 'amazon' },
  { re: /^devin(?:\s+(?:ai|cli|base|production|\(product\b)|-base|$)/i, lab: 'cognition' },
  { re: /^cursor(?:\s+(?:ide|cli|agent|bugbot|composer|dictation|\()|[-_](?:cli|ide)|$)/i, lab: 'cursor' },
  { re: /^github\s+copilot(?:[\s._/-]|$)/i, lab: 'github' },
  { re: /^(?:glm[-\s]?\d|chatglm|zhipu|z\.ai)/i, lab: 'zai' },
  { re: /^stepfun(?:[\s._/-]|$)/i, lab: 'stepfun' },
  { re: /^(?:mistral|mixtral|devstral|codestral)(?:[\s._/-]|$)/i, lab: 'mistral' },
  { re: /^cohere(?:[\s._/-]|$)/i, lab: 'cohere' },
  { re: /^(?:nvidia|nemotron)(?:[\s._/-]|$)/i, lab: 'nvidia' },
  { re: /^(?:baidu|ernie)(?:[\s._/-]|$)/i, lab: 'baidu' },
  { re: /^(?:tencent|hunyuan)(?:[\s._/-]|$)/i, lab: 'tencent' },
  { re: /^(?:alibaba|tongyi)(?:[\s._/-]|$)/i, lab: 'alibaba' },
  { re: /^nous(?:\s+research|-research)(?:[\s._/-]|$)/i, lab: 'nous-research' },
  { re: /^(?:dots[.\d-]|rednote(?:-hilab)?(?:[\s._/-]|$))/i, lab: 'rednote' },
];

// Maker-field prefix rules (only applied to canonical Product.maker / Harness.maker strings).
const MAKER_LAB_RULES: readonly { re: RegExp; lab: string }[] = [
  { re: /^stanford\b/i, lab: 'stanford' },
  { re: /^princeton\b/i, lab: 'princeton' },
  { re: /^eleutherai\b/i, lab: 'eleutherai' },
  { re: /^hugging\s*face\b/i, lab: 'hugging-face' },
  { re: /^prime\s*intellect\b/i, lab: 'prime-intellect' },
  { re: /^shanghai\s+ai\s+lab\b/i, lab: 'shanghai-ai-lab' },
];

/** Match an unlisted product/harness/system string to a well-known lab id via strict anchored prefixes. */
export function inferLabFromPrefix(raw: string | null | undefined): string | undefined {
  const s = raw?.trim();
  if (!s) return undefined;
  for (const { re, lab } of LAB_PREFIX_RULES) {
    if (re.test(s)) return lab;
  }
  return undefined;
}

function resolveMakerLab(maker: string | null | undefined, ctx: EntityMarkContext): string | undefined {
  const trimmed = maker?.trim();
  if (!trimmed) return undefined;
  if (labMarkKind(trimmed) !== 'none') return trimmed;
  const byKey = ctx.labByKey.get(markKey(trimmed));
  if (byKey && labMarkKind(byKey) !== 'none') return byKey;
  for (const { re, lab } of MAKER_LAB_RULES) {
    if (re.test(trimmed) && labMarkKind(lab) !== 'none') return lab;
  }
  const byPrefix = inferLabFromPrefix(trimmed);
  if (byPrefix && labMarkKind(byPrefix) !== 'none') return byPrefix;
  return undefined;
}

function lookupProduct(cand: Candidate, ctx: EntityMarkContext): Product | undefined {
  const direct = ctx.productIndex.byId.get(cand.raw);
  if (direct && (cand.role === 'product' || !direct.boardOnly)) return direct;
  return resolveProduct(ctx.productIndex, cand.raw, { fromHarness: cand.role !== 'name' });
}

interface Candidate {
  raw: string;
  role: 'product' | 'harness' | 'system' | 'name';
}

function matchEntityMark(cand: Candidate, ctx: EntityMarkContext, benchmark?: string): EntityMarkSpec | undefined {
  const k = markKey(cand.raw);
  if (!k) return undefined;
  const allowSpec = (spec: EntityMarkSpec | undefined) => {
    if (!spec || (spec.harnessOnly && cand.role === 'name')) return undefined;
    // Only the score resolver can identify a product restricted to specific board entries.
    if (ctx.productIndex.byId.get(spec.id)?.boardOnly && cand.role !== 'product') return undefined;
    return spec;
  };

  // 1a. Exact entity id or normalized alias match
  const direct = allowSpec(ctx.entityById.get(cand.raw) ?? ctx.entityByKey.get(k));
  if (direct) return direct;

  // 1b. Canonical product lookup -> entity mark by product.id or product.harnessId
  const prod = lookupProduct(cand, ctx);
  if (prod) {
    const byProd = allowSpec(
      ctx.entityById.get(prod.id) ??
        ctx.entityByKey.get(markKey(prod.id)) ??
        ctx.entityByKey.get(markKey(prod.name)) ??
        (prod.harnessId ? (ctx.entityById.get(prod.harnessId) ?? ctx.entityByKey.get(markKey(prod.harnessId))) : undefined),
    );
    if (byProd) return byProd;
  }

  // 1c. Canonical harness lookup -> entity mark by harness.id
  const h = resolveHarness(cand.raw, ctx.harnessIndex, benchmark ? { benchmark } : undefined);
  if (h) {
    const byH = allowSpec(ctx.entityById.get(h.id) ?? ctx.entityByKey.get(markKey(h.id)) ?? ctx.entityByKey.get(markKey(h.name)));
    if (byH) return byH;
  }

  // 1d. Maker entity mark (e.g. LangChain for DeepAgents/LangMem, METR for METR ReAct/Triframe, OpenCompass for VLMEvalKit)
  if (prod?.maker) {
    const byProdMaker = allowSpec(ctx.entityByKey.get(markKey(prod.maker)));
    if (byProdMaker) return byProdMaker;
  }
  if (h?.maker) {
    const byHMaker = allowSpec(ctx.entityByKey.get(markKey(h.maker)));
    if (byHMaker) return byHMaker;
  }

  return undefined;
}

function matchMakerLab(cand: Candidate, ctx: EntityMarkContext, benchmark?: string): string | undefined {
  const prod = lookupProduct(cand, ctx);
  if (prod) {
    const lab = resolveMakerLab(prod.maker, ctx);
    if (lab) return lab;
  }

  const h = resolveHarness(cand.raw, ctx.harnessIndex, benchmark ? { benchmark } : undefined);
  if (h) {
    const lab = resolveMakerLab(h.maker, ctx);
    if (lab) return lab;
  }

  const byPrefix = inferLabFromPrefix(cand.raw);
  if (byPrefix && labMarkKind(byPrefix) !== 'none') return byPrefix;

  return undefined;
}

/**
 * Resolve any product, harness, agent system, unlisted board entry, or lab to its display mark.
 *
 * Priority order:
 * 1. Direct custom entity mark in `public/marks/` (product -> harness -> system -> name)
 * 2. Maker lab mark in `public/labs/` (via productOf -> maker, harnessOf -> maker, or clean anchored prefix lookup)
 * 3. Explicit `lab` prop in `public/labs/`
 * 4. Circular initial fallback
 */
export function resolveEntityMark(query: EntityMarkQuery, ctx: EntityMarkContext): ResolvedMark {
  const candidates: Candidate[] = [];
  if (query.product?.trim()) candidates.push({ raw: query.product.trim(), role: 'product' });
  if (query.harness?.trim()) candidates.push({ raw: query.harness.trim(), role: 'harness' });
  if (query.system?.trim()) candidates.push({ raw: query.system.trim(), role: 'system' });
  if (query.name?.trim() && !query.kaggleCompetition) {
    candidates.push({ raw: query.name.trim(), role: 'name' });
  }

  const labTitle = query.lab ? (ctx.labById.get(query.lab)?.name ?? query.lab) : '';
  const fallbackTitle =
    query.label?.trim() ||
    query.name?.trim() ||
    query.system?.trim() ||
    query.harness?.trim() ||
    query.product?.trim() ||
    labTitle ||
    '';

  const benchmark = query.benchmark?.trim() || undefined;
  // Tier 1: Direct custom entity mark in public/marks/
  for (const cand of candidates) {
    const spec = matchEntityMark(cand, ctx, benchmark);
    if (spec) return makeEntityResult(spec, query.label?.trim() || query.name?.trim() || spec.name);
  }

  // Tier 2: Maker lab mark in public/labs/
  for (const cand of candidates) {
    const lab = matchMakerLab(cand, ctx, benchmark);
    if (lab) {
      const title = query.label?.trim() || query.name?.trim() || ctx.labById.get(lab)?.name || lab;
      const res = makeLabResult(lab, title);
      if (res) return res;
    }
  }

  // Tier 3: Explicit lab prop
  if (query.lab?.trim()) {
    const labId = query.lab.trim();
    const res = makeLabResult(labId, query.label?.trim() || ctx.labById.get(labId)?.name || labId);
    if (res) return res;
  }

  // Tier 4: Circular initial fallback
  return {
    kind: 'none',
    title: fallbackTitle,
    source: 'initial',
  };
}

export interface EntryMarksQuery {
  /** Canonical product id when the entry evaluates a hosted product. */
  product?: string | null;
  /** Agent/harness system label (excluding the 'Several models' sentinel). */
  system?: string | null;
  /** Raw harness label from the leaderboard row. */
  harness?: string | null;
  /** Tracked model's lab id when the entry evaluates a single tracked model. */
  modelLab?: string | null;
  /** Tracked model's display name (for tooltip / circular initial fallback). */
  modelLabel?: string | null;
  /** True when the canonical product's maker matches modelLab (e.g. GitHub Copilot on Copilot Fusion). */
  productMatchesModelLab?: boolean;
  /** True when the entry blends multiple models (info.models.length > 1). */
  isBlend?: boolean;
  /** Distinct tracked model labs in a multi-model blend, in blend order. */
  blendLabs?: readonly { lab: string; label: string }[];
  /** Unlisted board entry name (when not in data/models.json). */
  name?: string | null;
  /** Explicit fallback label. */
  label?: string | null;
  /** True on Kaggle competition boards so competitor user handles never match brand marks. */
  kaggleCompetition?: boolean;
}

/**
 * Resolve one mark or a paired `[primary, secondary]` mark list for leaderboard entries.
 *
 * - Agent/harness systems built around a tracked model (e.g. `Claude Code + Kimi K3.1 Pro`) return
 *   `[harnessMark, modelLabMark]` unless both resolve to the exact same SVG or both fall back to initials.
 * - Multi-model blends without a named system return `[lab1Mark, lab2Mark]` when two distinct labs resolve.
 * - Regular tracked models resolve to their lab mark (or same-maker product mark) without being overridden
 *   by a cross-maker uniform harness product (such as Cursor on CursorBench).
 */
export function resolveEntryMarks(query: EntryMarksQuery, ctx: EntityMarkContext): ResolvedMark[] {
  const sys = query.system && query.system !== 'Several models' ? query.system.trim() : undefined;
  const blendLabs = query.blendLabs ?? [];
  const isBlend = Boolean(query.isBlend || blendLabs.length > 0);

  if (sys) {
    const primary = resolveEntityMark(
      { product: query.product, system: sys, harness: sys, label: sys },
      ctx,
    );
    let secondary: ResolvedMark | undefined;
    if (!isBlend && query.modelLab) {
      secondary = resolveEntityMark(
        { lab: query.modelLab, label: query.modelLabel ?? query.modelLab },
        ctx,
      );
    } else if (blendLabs.length === 1) {
      secondary = resolveEntityMark(
        { lab: blendLabs[0].lab, label: blendLabs[0].label },
        ctx,
      );
    }
    if (secondary) {
      const sameFile = Boolean(primary.src && secondary.src && primary.src === secondary.src);
      const bothInitials = primary.kind === 'none' && secondary.kind === 'none';
      if (!sameFile && !bothInitials) return [primary, secondary];
    }
    return [primary];
  }

  if (isBlend) {
    const resolved = blendLabs
      .slice(0, 2)
      .map((item) => resolveEntityMark({ lab: item.lab, label: item.label }, ctx))
      .filter((r) => r.kind !== 'none');
    if (resolved.length === 2 && resolved[0].src !== resolved[1].src) return resolved;
    if (resolved.length >= 1) return [resolved[0]];
    return [resolveEntityMark({ label: query.label ?? query.name }, ctx)];
  }

  if (query.modelLab) {
    return [
      resolveEntityMark(
        {
          product: query.productMatchesModelLab ? query.product : undefined,
          lab: query.modelLab,
          label: query.modelLabel ?? query.label,
        },
        ctx,
      ),
    ];
  }

  return [
    resolveEntityMark(
      {
        product: query.product,
        name: query.name,
        harness: isUndisclosedName(query.name) ? query.harness : undefined,
        label: query.name ?? query.label,
        kaggleCompetition: query.kaggleCompetition,
      },
      ctx,
    ),
  ];
}

export interface EntityLinkQuery {
  /** A tracked model can itself be a hosted product. Never infer that from its label. */
  model?: string;
  /** Canonical product id when the row evaluates a hosted product. */
  product?: string | null;
  /** Agent/harness system label (excluding the 'Several models' sentinel). */
  system?: string | null;
  /** Raw harness label from the leaderboard row. */
  harness?: string | null;
  /** Unlisted board entry name (when not in data/models.json). */
  name?: string | null;
  /** True on Kaggle competition boards so competitor handles never link to products/harnesses. */
  kaggleCompetition?: boolean;
  /** Optional benchmark id used to disambiguate homonymous harness names (e.g. GenericAgent). */
  benchmark?: string | null;
}

/**
 * Resolve the detail page URL (`/products/<id>/` or `/harnesses/<id>/`) for a product, agent harness,
 * or unlisted leaderboard entry.
 */
export function resolveEntityHref(query: EntityLinkQuery, ctx: EntityMarkContext): string | undefined {
  const sys = query.system && query.system !== 'Several models' ? query.system.trim() : undefined;
  const hOpts = query.benchmark?.trim() ? { benchmark: query.benchmark.trim() } : undefined;

  if (sys) {
    if (query.product?.trim()) {
      const prod = ctx.productIndex.byId.get(query.product.trim());
      if (prod && !prod.harnessId) return `/products/${prod.id}/`;
    }
    const h = resolveHarness(sys, ctx.harnessIndex, hOpts);
    if (h) return `/harnesses/${h.id}/`;
    if (query.product?.trim()) {
      const prod = ctx.productIndex.byId.get(query.product.trim());
      if (prod) return `/products/${prod.id}/`;
    }
    const prodBySys = resolveProduct(ctx.productIndex, sys, { fromHarness: true });
    if (prodBySys) return `/products/${prodBySys.id}/`;
    return undefined;
  }

  if (query.model && (query.kaggleCompetition || !query.product || PRODUCT_MODEL_IDS[query.model] !== query.product)) return undefined;
  if (query.product?.trim()) {
    const prod = ctx.productIndex.byId.get(query.product.trim());
    if (prod) return `/products/${prod.id}/`;
  }

  if (!query.kaggleCompetition && query.name?.trim()) {
    const raw = query.name.trim();
    const prod = resolveProduct(ctx.productIndex, raw, { fromHarness: false });
    if (prod) return `/products/${prod.id}/`;
    const h = resolveHarness(raw, ctx.harnessIndex, hOpts);
    if (h) return `/harnesses/${h.id}/`;
    if (isUndisclosedName(raw) && query.harness?.trim()) {
      const uh = resolveHarness(query.harness.trim(), ctx.harnessIndex, hOpts);
      if (uh) return `/harnesses/${uh.id}/`;
    }
    return undefined;
  }

  if (!query.name?.trim() && query.harness?.trim()) {
    const rawH = query.harness.trim();
    const h = resolveHarness(rawH, ctx.harnessIndex, hOpts);
    if (h) return `/harnesses/${h.id}/`;
    const prod = resolveProduct(ctx.productIndex, rawH, { fromHarness: true });
    if (prod) return `/products/${prod.id}/`;
  }

  return undefined;
}
