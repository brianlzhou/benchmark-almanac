import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { readJson, dataPath } from './util.ts';
import { COLOR_MARKS, MONO_MARKS, ENTITY_MARKS, type EntityMarkSpec } from '../../src/lib/marks.ts';
import {
  buildEntityMarkContext,
  inferLabFromPrefix,
  isUndisclosedName,
  markKey,
  resolveEntityHref,
  resolveEntityMark,
  resolveEntryMarks,
} from '../../src/lib/entity-marks.ts';
import type { Harness, Lab, Product } from '../../src/lib/types.ts';

const ROOT = resolve(import.meta.dirname, '..', '..');
const LABS_DIR = join(ROOT, 'public', 'labs');
const MARKS_DIR = join(ROOT, 'public', 'marks');

const labs = readJson<Lab[]>(dataPath('labs.json'));
const products = readJson<Product[]>(dataPath('products.json'));
const harnesses = readJson<Harness[]>(dataPath('harnesses.json'));

const SAMPLE_ENTITY_MARKS: EntityMarkSpec[] = [
  { id: 'manus', name: 'Manus', kind: 'color', file: 'manus-color.svg', aliases: ['Manus', 'Manus AI', 'Manus Cue'] },
  { id: 'v0', name: 'v0', kind: 'mono', file: 'v0.svg', aliases: ['v0', 'v0.dev', 'Vercel v0'] },
  { id: 'openhands', name: 'OpenHands', kind: 'color', file: 'openhands-color.svg', aliases: ['OpenHands', 'OpenHands CLI'], rounded: true },
  { id: 'harvey', name: 'Harvey', kind: 'mono', file: 'harvey.svg', aliases: ['Harvey', 'Harvey AI'] },
  { id: 'instinct', name: 'Instinct', kind: 'color', file: 'instinct-color.svg', aliases: ['Instinct'] },
];

test('resolveEntityMark obeys priority: custom entity > maker lab > explicit lab > initial', () => {
  const ctx = buildEntityMarkContext({ products, harnesses, labs, entityMarks: SAMPLE_ENTITY_MARKS });

  // Tier 1: Direct custom entity mark (by product id, alias, harness id, or system)
  const manus = resolveEntityMark({ product: 'manus', name: 'Manus', lab: 'openai' }, ctx);
  assert.equal(manus.source, 'entity');
  assert.equal(manus.kind, 'color');
  assert.equal(manus.src, '/marks/manus-color.svg');

  // Alias from data/products.json ("Manus Agent (Quality Mode)") resolves to Manus entity mark via productOf()
  const manusLong = resolveEntityMark({ name: 'Manus Agent (Quality Mode)' }, ctx);
  assert.equal(manusLong.source, 'entity');
  assert.equal(manusLong.entityId, 'manus');

  // Rounded flag preserved for raster-embedded color icons
  const oh = resolveEntityMark({ system: 'OpenHands', harness: 'OpenHands' }, ctx);
  assert.equal(oh.source, 'entity');
  assert.equal(oh.entityId, 'openhands');
  assert.equal(oh.rounded, true);

  // Mono entity mark
  const v0 = resolveEntityMark({ name: 'v0' }, ctx);
  assert.equal(v0.source, 'entity');
  assert.equal(v0.kind, 'mono');
  assert.equal(v0.src, '/marks/v0.svg');
  assert.equal(v0.lab, undefined);

  // Tier 2: Maker lab mark via productOf() / harnessOf()
  const claudeDuet = resolveEntityMark({ name: 'Claude Duet' }, ctx);
  assert.equal(claudeDuet.source, 'lab');
  assert.equal(claudeDuet.lab, 'anthropic');
  assert.equal(claudeDuet.kind, 'mono');
  assert.equal(claudeDuet.src, '/labs/anthropic.svg');

  const openaiDots = resolveEntityMark({ name: 'OpenAI Dots' }, ctx);
  assert.equal(openaiDots.source, 'lab');
  assert.equal(openaiDots.lab, 'openai');

  const bareDots = resolveEntityMark({ name: 'Dots' }, ctx);
  assert.equal(bareDots.source, 'lab');
  assert.equal(bareDots.lab, 'openai');

  const smolagents = resolveEntityMark({ harness: 'smolagents', name: 'smolagents' }, ctx);
  assert.equal(smolagents.source, 'lab');
  assert.equal(smolagents.lab, 'hugging-face');

  const lmEval = resolveEntityMark({ harness: 'lm-evaluation-harness', name: 'lm-evaluation-harness' }, ctx);
  assert.equal(lmEval.source, 'lab');
  assert.equal(lmEval.lab, 'eleutherai');

  const helm = resolveEntityMark({ harness: 'helm', name: 'HELM' }, ctx);
  assert.equal(helm.source, 'lab');
  assert.equal(helm.lab, 'stanford');

  // Tier 3: Explicit lab prop when no product/harness/name matches
  const fallbackLab = resolveEntityMark({ name: 'Custom Model X', lab: 'mistral' }, ctx);
  assert.equal(fallbackLab.source, 'lab');
  assert.equal(fallbackLab.lab, 'mistral');
  assert.equal(fallbackLab.src, '/labs/mistral-color.svg');

  // Tier 4: Circular initial fallback
  const unknown = resolveEntityMark({ name: 'Unknown Mystery Agent' }, ctx);
  assert.equal(unknown.source, 'initial');
  assert.equal(unknown.kind, 'none');
  assert.equal(unknown.src, undefined);
  assert.equal(unknown.title, 'Unknown Mystery Agent');
});

test('inferLabFromPrefix resolves well-known lab products and rejects false positives', () => {
  const positives: [string, string][] = [
    ['Claude Duet', 'anthropic'],
    ['Claude Tag', 'anthropic'],
    ['Claude Research', 'anthropic'],
    ['Anthropic — Managed Agents beta', 'anthropic'],
    ['OpenAI Dots', 'openai'],
    ['ChatGPT desktop app', 'openai'],
    ['ChatGPT官网(O4-mini-high)', 'openai'],
    ['GPT-4o (snapshot unspecified)', 'openai'],
    ['Gemini Spark', 'google'],
    ['Gemini Deep Research', 'google'],
    ['Google AI Studio', 'google'],
    ['Grok Bot', 'xai'],
    ['Grok DeepSearch', 'xai'],
    ['Meta Muse', 'meta'],
    ['Meta AI application', 'meta'],
    ['Kimi AI Agent', 'moonshot'],
    ['Kimi Researcher(内测)', 'moonshot'],
    ['DeepSeek Harness', 'deepseek'],
    ['Qwen Go', 'qwen'],
    ['Qwen2.5-Instruct 72B', 'qwen'],
    ['MiniMax-Agent', 'minimax'],
    ['Doubao-Seed-Code', 'bytedance'],
    ['Perplexity Pro Search', 'perplexity'],
    ['Microsoft Copilot Web App', 'microsoft'],
    ['Amazon Q Developer Agent', 'amazon'],
    ['Devin', 'cognition'],
    ['Devin production (model unspecified)', 'cognition'],
    ['Cursor', 'cursor'],
    ['Cursor Composer 2.5', 'cursor'],
    ['GitHub Copilot', 'github'],
    ['GLM-5.1-AWQ', 'zai'],
    ['StepFun Research', 'stepfun'],
    ['dots3-note preview', 'rednote'],
  ];

  for (const [raw, expected] of positives) {
    assert.equal(inferLabFromPrefix(raw), expected, `expected "${raw}" -> ${expected}`);
  }

  // Must NEVER false-match people, competitor handles, unrelated words, or open-source clones
  const ctx = buildEntityMarkContext({ products, harnesses, labs, entityMarks: SAMPLE_ENTITY_MARKS });
  const negatives = [
    'Ryan Harvey',
    'OliHarvey',
    'WHharvey',
    'Harvey Specter',
    'CodaLab submission: harveyla',
    'Paul Devine',
    'Devin Taylor',
    'Devin & Douglas__Young',
    'devingulliver/llama-pile-350b',
    'yacine hakimi',
    'Kimi7812',
    'Moon Shark',
    'Egor Zharkov',
    'MetaBot',
    'mUSE',
    'marcuscedricridia cursor-o1-7b',
    'desmond https://github.com/inisis/chexpert',
    'Instinctus Bestialis',
    'Instinct (ZooWork, Qwen3.8-27B)',
    'OpenDuet',
    'Open Instinct',
    'OpenManus',
    'nanoMuse',
    'GLM',
  ];

  for (const raw of negatives) {
    const res = resolveEntityMark({ name: raw }, ctx);
    assert.equal(res.source, 'initial', `expected "${raw}" to fall back to initial, got ${res.source}:${res.entityId ?? res.lab}`);
  }

  // Kaggle competition guard blocks bare names like Devin or Harvey
  assert.equal(resolveEntityMark({ name: 'Devin', kaggleCompetition: true }, ctx).source, 'initial');
  assert.equal(resolveEntityMark({ name: 'Harvey', kaggleCompetition: true }, ctx).source, 'initial');
  assert.equal(resolveEntityMark({ name: 'Claude Duet', kaggleCompetition: true }, ctx).source, 'initial');
});

test('isUndisclosedName detects placeholder entries only', () => {
  assert.equal(isUndisclosedName('Undisclosed'), true);
  assert.equal(isUndisclosedName('  anonymous  '), true);
  assert.equal(isUndisclosedName('Unknown'), true);
  assert.equal(isUndisclosedName('MiniMax M4'), false);
  assert.equal(isUndisclosedName('Claude Duet'), false);
  assert.equal(isUndisclosedName(null), false);
});

test('all COLOR_MARKS and MONO_MARKS files exist in public/labs/', () => {
  for (const id of COLOR_MARKS) {
    assert.ok(existsSync(join(LABS_DIR, `${id}-color.svg`)), `missing public/labs/${id}-color.svg`);
  }
  for (const id of MONO_MARKS) {
    assert.ok(existsSync(join(LABS_DIR, `${id}.svg`)), `missing public/labs/${id}.svg`);
  }
});

test('all ENTITY_MARKS files exist on disk, are safe valid square SVGs, and are attributed in public/marks/LICENSE', () => {
  const seenIds = new Set<string>();
  const seenFiles = new Set<string>();
  const seenKeys = new Map<string, string>();

  for (const spec of ENTITY_MARKS) {
    assert.ok(/^[a-z0-9][a-z0-9-]*$/.test(spec.id), `bad entity mark id: ${spec.id}`);
    assert.ok(!seenIds.has(spec.id), `duplicate entity mark id: ${spec.id}`);
    seenIds.add(spec.id);

    const expectedFile = spec.kind === 'color' ? `${spec.id}-color.svg` : `${spec.id}.svg`;
    assert.equal(spec.file, expectedFile, `unexpected filename for ${spec.id}: ${spec.file}`);
    assert.ok(!seenFiles.has(spec.file), `duplicate entity mark file: ${spec.file}`);
    seenFiles.add(spec.file);

    for (const raw of [spec.id, spec.name, ...spec.aliases]) {
      const k = markKey(raw);
      if (!k) continue;
      if (seenKeys.has(k) && seenKeys.get(k) !== spec.id) {
        assert.fail(`alias collision on "${raw}" (${k}): ${seenKeys.get(k)} vs ${spec.id}`);
      }
      seenKeys.set(k, spec.id);
    }

    const fullPath = join(MARKS_DIR, spec.file);
    assert.ok(existsSync(fullPath), `missing public/marks/${spec.file}`);

    const size = statSync(fullPath).size;
    assert.ok(size > 50 && size < 100_000, `SVG ${spec.file} size out of bounds: ${size} bytes`);

    const svg = readFileSync(fullPath, 'utf8');
    assert.ok(/<svg\b/i.test(svg) && /<\/svg>\s*$/i.test(svg), `invalid SVG root in ${spec.file}`);
    assert.ok(!/<script\b/i.test(svg), `forbidden <script> tag in ${spec.file}`);
    assert.ok(!/\son[a-z]+\s*=/i.test(svg), `forbidden event handler in ${spec.file}`);
    assert.ok(!/<image\b[^>]*\b(?:href|xlink:href)\s*=\s*["']https?:\/\//i.test(svg), `external image href in ${spec.file}`);

    const vb = svg.match(/\bviewBox\s*=\s*["']([^"']+)["']/i);
    assert.ok(vb, `missing viewBox in ${spec.file}`);
    const parts = vb[1].trim().split(/[\s,]+/).map(Number);
    assert.equal(parts.length, 4, `malformed viewBox in ${spec.file}: ${vb[1]}`);
    const [, , w, h] = parts;
    assert.ok(w > 0 && h > 0 && Math.abs(w - h) / Math.max(w, h) <= 0.02, `non-square viewBox in ${spec.file}: ${vb[1]}`);

    // Mono marks must not contain a full-bleed opaque background <rect> that would render as a solid box under CSS mask
    if (spec.kind === 'mono') {
      const rects = [...svg.matchAll(/<rect\b([^>]*)\/?>/gi)];
      for (const m of rects) {
        const attrs = m[1];
        if (/\bfill\s*=\s*["']none["']/i.test(attrs) || /\bopacity\s*=\s*["']0["']/i.test(attrs)) continue;
        const rw = Number(attrs.match(/\bwidth\s*=\s*["']([0-9.]+)(%?)["']/i)?.[1] ?? '0');
        const rwPct = attrs.match(/\bwidth\s*=\s*["']100%["']/i);
        const rh = Number(attrs.match(/\bheight\s*=\s*["']([0-9.]+)(%?)["']/i)?.[1] ?? '0');
        const rhPct = attrs.match(/\bheight\s*=\s*["']100%["']/i);
        const fullBleed = (rwPct || rw >= w * 0.95) && (rhPct || rh >= h * 0.95);
        assert.ok(!fullBleed, `mono mark ${spec.file} appears to have a full-bleed background <rect>: ${m[0]}`);
      }
    }
  }

  if (ENTITY_MARKS.length > 0) {
    const licensePath = join(MARKS_DIR, 'LICENSE');
    assert.ok(existsSync(licensePath), 'missing public/marks/LICENSE');
    const licenseText = readFileSync(licensePath, 'utf8');
    for (const spec of ENTITY_MARKS) {
      assert.ok(licenseText.includes(spec.file), `public/marks/LICENSE missing attribution for ${spec.file}`);
    }

    // Ensure no orphan SVGs or temp staging folders exist in public/marks/
    assert.ok(!existsSync(join(MARKS_DIR, 'products')), 'temp staging dir public/marks/products/ should be deleted');
    assert.ok(!existsSync(join(MARKS_DIR, 'harnesses')), 'temp staging dir public/marks/harnesses/ should be deleted');
    assert.ok(!existsSync(join(MARKS_DIR, 'products-manifest.json')), 'temp products-manifest.json should be deleted');
    assert.ok(!existsSync(join(MARKS_DIR, 'harnesses-manifest.json')), 'temp harnesses-manifest.json should be deleted');
    const onDisk = readdirSync(MARKS_DIR).filter((f) => f.endsWith('.svg'));
    for (const f of onDisk) {
      assert.ok(seenFiles.has(f), `orphan SVG public/marks/${f} is not registered in ENTITY_MARKS`);
    }
  }
});

// Lemon Slice and Tavus restrict reuse of their logos. Keep their names and use the site's circular initials.
// https://lemonslice.com/terms §6.3 and https://www.tavus.io/website-terms-of-service §1.5
// The Proxy Lite project publishes its own mark. The WebGames paper tests the earlier Proxy service.
// Pulse restricts use of its logo (https://www.runpulse.com/terms-of-service).
// LandingAI publishes company icons. Use an initial for its specific Parse and Extract product.
// Lusor publishes a shared brand icon. Use an initial to distinguish Lusor Cloud from Lusor Local.
const initialProducts = ['convergence-proxy', 'landingai-ade', 'lemonslice', 'lusor-cloud', 'pulse-document-extraction', 'tavus-cvi'];

test('every product uses a brand mark or its reviewed initial', () => {
  const ctx = buildEntityMarkContext({ products, harnesses, labs });
  const labIdSet = new Set(labs.map((l) => l.id));

  // Require an exact match, including every reviewed initial.
  const missingProducts: string[] = [];
  for (const p of products) {
    const res = resolveEntityMark({ product: p.id, name: p.name, lab: labIdSet.has(p.maker) ? p.maker : undefined }, ctx);
    if (res.source === 'initial') missingProducts.push(p.id);
  }
  assert.deepEqual(missingProducts.sort(), initialProducts);
  for (const id of initialProducts) {
    const p = products.find(p => p.id === id)!;
    const resolved = resolveEntityMark({ product: id, name: p.name }, ctx);
    assert.equal(resolved.title, p.name);
    assert.equal(resolved.src, undefined);
    assert.ok(p.boardOnly);
  }

  // Branded harnesses coverage check
  let coveredHarnesses = 0;
  for (const h of harnesses) {
    const res = resolveEntityMark({ harness: h.id, name: h.name, lab: labIdSet.has(h.maker) ? h.maker : undefined }, ctx);
    if (res.source !== 'initial') coveredHarnesses++;
  }
  assert.ok(coveredHarnesses >= 120, `expected >= 120 covered harnesses, got ${coveredHarnesses}/${harnesses.length}`);

  // Cross-manifest merge: factory-droid & droid both resolve cleanly to droid.svg
  assert.equal(resolveEntityMark({ product: 'factory-droid' }, ctx).entityId, 'droid');
  assert.equal(resolveEntityMark({ harness: 'droid' }, ctx).entityId, 'droid');

  // Maker entity fallback: METR harnesses -> metr, LangChain harnesses -> langchain
  assert.equal(resolveEntityMark({ harness: 'metr-react', name: 'METR ReAct' }, ctx).entityId, 'metr');
  assert.equal(resolveEntityMark({ harness: 'deepagents', name: 'DeepAgents' }, ctx).entityId, 'langchain');

  // harnessOnly guard: Pi and Instinct never match bare unlisted model names (guards instinct-next-edit)
  assert.equal(resolveEntityMark({ harness: 'pi', name: 'Pi' }, ctx).entityId, 'pi');
  assert.equal(resolveEntityMark({ system: 'Pi' }, ctx).entityId, 'pi');
  assert.equal(resolveEntityMark({ name: 'Pi' }, ctx).source, 'initial');
  assert.equal(resolveEntityMark({ product: 'instinct', name: 'Instinct' }, ctx).entityId, 'instinct');
  assert.equal(resolveEntityMark({ name: 'Instinct' }, ctx).source, 'initial');

  // Bare "Muse" on non-personal-agent boards never false-matches Meta AI, while product="meta-muse" does
  assert.equal(resolveEntityMark({ name: 'mUSE' }, ctx).source, 'initial');
  assert.equal(resolveEntityMark({ product: 'meta-muse', name: 'Meta Muse' }, ctx).entityId, 'meta-ai');
});

test('resolveEntryMarks pairs harness + model marks cleanly and guards edge cases', () => {
  const ctx = buildEntityMarkContext({ products, harnesses, labs });

  // TB 4.0: Claude Code + Kimi K3.1 Pro -> [Claude Code color, Moonshot mono]
  const ccKimi = resolveEntryMarks(
    { system: 'Claude Code', harness: 'Claude Code', modelLab: 'moonshot', modelLabel: 'Kimi K3.1 Pro' },
    ctx,
  );
  assert.equal(ccKimi.length, 2);
  assert.equal(ccKimi[0].src, '/marks/claude-code-color.svg');
  assert.equal(ccKimi[1].src, '/labs/moonshot.svg');
  assert.equal(ccKimi[1].lab, 'moonshot');

  // Harness Bench: OpenClaw + GPT-5.6 Sol -> [OpenClaw color, OpenAI mono]
  const ocGpt = resolveEntryMarks(
    { system: 'OpenClaw', harness: 'OpenClaw', modelLab: 'openai', modelLabel: 'GPT-5.6 Sol' },
    ctx,
  );
  assert.equal(ocGpt.length, 2);
  assert.equal(ocGpt[0].src, '/marks/openclaw-color.svg');
  assert.equal(ocGpt[1].src, '/labs/openai.svg');

  // Harness Leaderboard: Kimi Code + DeepSeek V4.1 Flash -> [Kimi mono, DeepSeek color]
  const kimiDs = resolveEntryMarks(
    { system: 'Kimi Code', harness: 'Kimi Code', modelLab: 'deepseek', modelLabel: 'DeepSeek V4.1 Flash' },
    ctx,
  );
  assert.equal(kimiDs.length, 2);
  assert.equal(kimiDs[0].src, '/marks/kimi.svg');
  assert.equal(kimiDs[1].src, '/labs/deepseek-color.svg');

  // TB 2.0: Unbranded agent (initial) + tracked model lab -> [initial N, OpenAI mono]
  const nexauGpt = resolveEntryMarks(
    { system: 'NexAU-AHE', harness: 'NexAU-AHE', modelLab: 'openai', modelLabel: 'GPT-5.5' },
    ctx,
  );
  assert.equal(nexauGpt.length, 2);
  assert.equal(nexauGpt[0].kind, 'none');
  assert.equal(nexauGpt[0].title, 'NexAU-AHE');
  assert.equal(nexauGpt[1].src, '/labs/openai.svg');

  // Same-file deduplication: harness resolving to the exact same lab SVG as the model stays single
  const sameFile = resolveEntryMarks(
    { system: 'Grok Build', harness: 'Grok Build', modelLab: 'xai', modelLabel: 'Grok 4.7' },
    ctx,
  );
  assert.equal(sameFile.length, 1);
  assert.equal(sameFile[0].src, '/labs/xai.svg');

  // Both-initial deduplication: unknown harness + unknown lab stays single initial
  const bothInitials = resolveEntryMarks(
    { system: 'MysteryAgent', harness: 'MysteryAgent', modelLab: 'unlisted-lab-xyz', modelLabel: 'MysteryModel' },
    ctx,
  );
  assert.equal(bothInitials.length, 1);
  assert.equal(bothInitials[0].kind, 'none');

  // Pure two-lab blend without system -> [DeepSeek, Anthropic]
  const blend = resolveEntryMarks(
    {
      isBlend: true,
      blendLabs: [
        { lab: 'deepseek', label: 'DeepSeek-R1' },
        { lab: 'anthropic', label: 'Claude 3.5 Sonnet' },
      ],
      label: 'DeepSeek-R1 + Claude 3.5 Sonnet',
    },
    ctx,
  );
  assert.equal(blend.length, 2);
  assert.equal(blend[0].src, '/labs/deepseek-color.svg');
  assert.equal(blend[1].src, '/labs/anthropic.svg');

  // System + single-lab blend -> [Aider, OpenAI]
  const sysSingleBlend = resolveEntryMarks(
    {
      system: 'aider, architect edits',
      harness: 'aider, architect edits',
      isBlend: true,
      blendLabs: [{ lab: 'openai', label: 'o3' }],
    },
    ctx,
  );
  assert.equal(sysSingleBlend.length, 2);
  assert.equal(sysSingleBlend[0].src, '/marks/aider-color.svg');
  assert.equal(sysSingleBlend[1].src, '/labs/openai.svg');

  // Regular tracked model on uniform-harness board (CursorBench): cross-maker product never overrides model lab
  const cursorBenchClaude = resolveEntryMarks(
    { product: 'cursor', modelLab: 'anthropic', modelLabel: 'Claude Sonnet 5', productMatchesModelLab: false },
    ctx,
  );
  assert.equal(cursorBenchClaude.length, 1);
  assert.equal(cursorBenchClaude[0].src, '/labs/anthropic.svg');

  // Same-maker product on tracked model (GitHub Copilot on Copilot Fusion): keeps product mark
  const copilotFusion = resolveEntryMarks(
    { product: 'github-copilot', modelLab: 'github', modelLabel: 'Copilot Fusion', productMatchesModelLab: true },
    ctx,
  );
  assert.equal(copilotFusion.length, 1);
  assert.equal(copilotFusion[0].src, '/marks/github-copilot.svg');
});

test('a listed product run links to its product without redirecting ordinary model entries', () => {
  const ctx = buildEntityMarkContext({ products, harnesses, labs });
  for (const model of ['deep-research', 'o4-mini-deep-research']) {
    const row = { model, product: 'openai-deep-research', benchmark: 'snakebench' };
    assert.equal(resolveEntityHref(row, ctx), '/products/openai-deep-research/');
    assert.equal(resolveEntityHref({ ...row, kaggleCompetition: true }, ctx), undefined);
    assert.equal(resolveEntityHref({ ...row, product: 'chatgpt' }, ctx), undefined);
  }
  assert.equal(resolveEntityHref({ model: 'chatgpt-agent', product: 'chatgpt' }, ctx), '/products/chatgpt/');
  assert.equal(resolveEntityHref({ model: 'gpt-5', product: 'chatgpt' }, ctx), undefined);
  assert.equal(resolveEntityHref({ model: 'deep-research', name: 'OpenAI Deep Research' }, ctx), undefined);
  assert.equal(resolveEntityHref({ model: 'gpt-5', system: 'Claude Code' }, ctx), '/harnesses/claude-code/');
});

test('resolveEntityHref routes products, harnesses, systems and Setting harnesses accurately', () => {
  const ctx = buildEntityMarkContext({ products, harnesses, labs });

  // System harnesses -> /harnesses/<id>/
  assert.equal(resolveEntityHref({ system: 'Hermes Agent', harness: 'Hermes Agent' }, ctx), '/harnesses/hermes-agent/');
  assert.equal(resolveEntityHref({ system: 'Claude Code', harness: 'Claude Code' }, ctx), '/harnesses/claude-code/');
  assert.equal(resolveEntityHref({ system: 'OpenClaw', harness: 'OpenClaw' }, ctx), '/harnesses/openclaw/');
  assert.equal(resolveEntityHref({ system: 'OpenHands SDK', harness: 'OpenHands SDK' }, ctx), '/harnesses/openhands/');

  // Pure hosted products (no harnessId) on system rows -> /products/<id>/
  assert.equal(resolveEntityHref({ product: 'vertesia', system: 'Vertesia Agent System' }, ctx), '/products/vertesia/');
  assert.equal(resolveEntityHref({ product: 'claude-ai', system: 'Claude.ai' }, ctx), '/products/claude-ai/');

  // Unlisted product rows on product boards (PersonalAgentEval, etc.) -> /products/<id>/
  assert.equal(resolveEntityHref({ product: 'chatgpt-dots', name: 'ChatGPT Dots' }, ctx), '/products/chatgpt-dots/');
  assert.equal(resolveEntityHref({ name: 'Claude Duet' }, ctx), '/products/claude-duet/');
  assert.equal(resolveEntityHref({ product: 'instinct', name: 'Instinct' }, ctx), '/products/instinct/');
  // Bare "Instinct" without a resolved product id does not link (guards Continue.dev's next-edit model on instinct-next-edit)
  assert.equal(resolveEntityHref({ name: 'Instinct' }, ctx), undefined);

  // Undisclosed harness row -> /harnesses/<id>/
  assert.equal(resolveEntityHref({ name: 'Undisclosed', harness: 'OpenHands' }, ctx), '/harnesses/openhands/');

  // Setting-cell harness lookup -> /harnesses/<id>/
  assert.equal(resolveEntityHref({ harness: 'Codex' }, ctx), '/harnesses/codex/');
  assert.equal(resolveEntityHref({ harness: 'Antigravity CLI' }, ctx), '/harnesses/antigravity/');
  assert.equal(resolveEntityHref({ harness: 'Terminus 2' }, ctx), '/harnesses/terminus-2/');
  assert.equal(resolveEntityHref({ system: 'GenericAgent', harness: 'GenericAgent', benchmark: 'miniwob-plus-plus' }, ctx), '/harnesses/agentlab-genericagent/');
  assert.equal(resolveEntityHref({ harness: 'GenericAgent', benchmark: 'webarena-pro' }, ctx), '/harnesses/agentlab-genericagent/');
  assert.equal(resolveEntityHref({ system: 'GenericAgent', harness: 'GenericAgent', benchmark: 'claw-swe-bench' }, ctx), '/harnesses/genericagent/');

  // Unbranded scaffold and Kaggle competitor guard -> undefined
  assert.equal(resolveEntityHref({ system: 'NexAU-AHE', harness: 'NexAU-AHE' }, ctx), undefined);
  assert.equal(resolveEntityHref({ name: 'Devin', kaggleCompetition: true }, ctx), undefined);
});

test('a board-specific product mark needs a resolved product, even if its ID matches the entry', () => {
  const ctx = buildEntityMarkContext({ products, harnesses, labs });
  for (const p of products.filter(p => p.boardOnly)) {
    const resolved = resolveEntityMark({ product: p.id, name: p.name }, ctx);
    assert.equal(resolved.source === 'initial', initialProducts.includes(p.id), p.id);
    for (const raw of [p.name, p.id]) {
      for (const field of ['name', 'harness', 'system'] as const) {
        const query = { [field]: raw, benchmark: 'unrelated' };
        assert.notEqual(resolveEntityMark(query, ctx).entityId, p.id, p.id);
        assert.notEqual(resolveEntityHref(query, ctx), '/products/' + p.id + '/', p.id);
      }
    }
  }
  const name = 'AutoPresent';
  const other = { name, harness: name, benchmark: 'slidesgen-bench' };
  assert.notEqual(resolveEntityMark(other, ctx).entityId, 'autopresent-powerpoint');
  assert.notEqual(resolveEntityHref(other, ctx), '/products/autopresent-powerpoint/');
  const slide = { name, harness: name, benchmark: 'slidebench-org', product: 'autopresent-powerpoint' };
  assert.equal(resolveEntityMark(slide, ctx).entityId, slide.product);
  assert.equal(resolveEntityHref(slide, ctx), '/products/autopresent-powerpoint/');
});
