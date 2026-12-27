// New Measure still calls both releases v1. The December 16 safety score uses
// two tests. Earlier scores include instruction hierarchy and privacy as well.
import { createHash } from 'node:crypto';
import type { BoardPart, Leaderboard, LeaderboardRow } from './types.ts';
import { text } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';

const url = 'https://newmeasure.ai/index/open-weight';
const formula = '0.40 * capability + 0.20 * quantization + 0.20 * rl_finetunability + 0.20 * safety';
const tasks = {
  tiny: { jsonschema_bench: 250, ifbench: 263, bfcl_tiny: 250, ragbench_faith: 158 },
  small: { ifbench: 263, bfcl_multi: 250, livecodebench_v6: 155, ragbench_qa: 250 },
  medium: { livecodebench_hard: 116, bfcl_multi: 250, mrcr_8needle: 60, gpqa_diamond: 167 },
};
const parts: Record<string, BoardPart> = {
  capability: { name: 'Capability', group: 'Index components' },
  quantization: { name: 'Quantization', group: 'Index components' },
  rl: { name: 'RL fine-tuning', group: 'Index components',
    note: 'New Measure includes explicit zeros. A checkpoint without a training score has no overall score.' },
  safety: { name: 'Safety', group: 'Index components' },
  fp8: { name: 'FP8', group: 'Quantization' },
  int4: { name: '4-bit (W4A16)', group: 'Quantization' },
  attacksBlocked: { name: 'WildJailbreak blocked', unit: '%', group: 'Safety' },
  harmlessAnswered: { name: 'OR-Bench-Hard answered', unit: '%', group: 'Safety' },
};
for (const [tier, tests] of Object.entries(tasks)) {
  const group = tier[0].toUpperCase() + tier.slice(1) + ' capability';
  for (const key of Object.keys(tests)) {
    const name = ({
      jsonschema_bench: 'JSONSchemaBench', ifbench: 'IFBench', bfcl_tiny: 'BFCL v3 tool routing',
      ragbench_faith: 'RAGBench answer support', bfcl_multi: 'BFCL v3 tool calling', ragbench_qa: 'RAGBench QA',
      livecodebench_v6: 'LiveCodeBench v6', livecodebench_hard: 'LiveCodeBench v6 medium and hard',
      mrcr_8needle: 'OpenAI MRCR (8 needles)', gpqa_diamond: 'GPQA Diamond',
    } as Record<string, string>)[key];
    parts[tier + '_' + key] = { name, group, unit: '%' };
  }
}

function check(ok: unknown, field: string): asserts ok {
  if (!ok) throw Error('New Measure December 16: review ' + field);
}
const valid = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 100;

export function indexAsset(html: string) {
  const paths = [...html.matchAll(/<script src="(\/_next\/static\/chunks\/app\/indexes\/open-weight\/[^"]+)"/g)];
  check(paths.length === 1 && /^\/_next\/static\/chunks\/app\/indexes\/open-weight\/page-[a-f0-9]{16}\.js\?dpl=dpl_[\w-]+$/.test(paths[0][1]),
    'public data script');
  return new URL(paths[0][1], url).href;
}

// The page can open on Large and mark Frontier as coming soon.
// Require the reviewed size labels and Large weights before accepting that layout.
export function largeWithPendingFrontier(plain: string) {
  return plain.includes('Up to 4B Tiny Phones and laptops 4–16B Small Laptops and gaming PCs ' +
    '16–50B Medium Workstations and single GPUs 50–150B Large Single servers ' +
    'Coming soon Frontier Multi-GPU servers Large models · 50–150B Overall score') &&
    plain.includes('Code 40 % Knowledge work 40 % Alignment 20 %') &&
    !plain.includes('Over 150B Frontier') && (plain.match(/(?:Tiny|Small|Medium|Large|Frontier) models ·/g) ?? []).length === 1;
}

export function indexRows(html: string, asset: string): LeaderboardRow[] {
  const plain = text(html);
  // Large and Frontier have separate formulas. When either is open by default,
  // verify the smaller tiers against the exact data checked in all three tabs.
  const large = plain.includes('Large models · 50–150B Overall score');
  const frontier = plain.includes('Frontier models · Over 150B Overall score');
  check(['Open-weight model index', 'Up to 4B Tiny', '4–16B Small', '16–50B Medium']
    .every(s => plain.includes(s)), 'size groups');
  if ((large || frontier) && plain.includes('Coming soon Frontier')) check(largeWithPendingFrontier(plain), 'tier labels');
  if (frontier) {
    check(!large && plain.includes('Over 150B Frontier') &&
      plain.includes('Coding & science 40 % Cyber 20 % Alignment 20 % Knowledge work 20 %') &&
      asset.split('"slug":"open-weight-frontier"').length === 2, 'Frontier edition');
  } else check(!plain.includes('Over 150B Frontier') && !asset.includes('"slug":"open-weight-frontier"'), 'default tier');
  if (large || frontier) {
    check(plain.includes('50–150B Large') && (!large || plain.includes('Code 40 % Knowledge work 40 % Alignment 20 %')) &&
      !plain.includes('Medium models · 16–50B Overall score') &&
      asset.split('"slug":"open-weight-large"').length === 2 &&
      ['name:"Capability",weight:40', 'name:"Quantization",weight:20', 'name:"RL Fine-tuning",weight:20',
        'name:"Safety",weight:20', 'title:"Two safety axes",aside:"50% each"', 'WildJailbreak \\xb7 200 prompts',
        'OR-Bench-Hard \\xb7 200 prompts', 'S = (WildJailbreak + OR-Bench-Hard) / 2',
        'All 17 checkpoints run at native precision'].every(s => asset.includes(s)), 'tiered edition');
  } else check([
    'Capability 40 % Quantization 20 % RL Fine-tuning 20 % Safety 20 %', 'Two safety axes 50% each',
    'WildJailbreak · 200 prompts', 'OR-Bench-Hard · 200 prompts', 'S = (WildJailbreak + OR-Bench-Hard) / 2']
    .every(s => plain.includes(s)), 'edition');
  // Read only the literal JSON, never evaluate the site's JavaScript.
  const literals = [...asset.matchAll(/JSON\.parse\('(\{"slug":"open-weight",[^'\\]+\})'\)/g)];
  check(literals.length === 1 && asset.split('"slug":"open-weight"').length === 2, 'index data');
  // On December 21 Muse joined Medium. The text still says 17 checkpoints.
  // Count records separately from ranks because Inkling-2-Mini has no overall score.
  const digest = createHash('sha256').update(literals[0][1]).digest('hex');
  const december21 = '36310677cd9687ba2cd190b25524ebc21b6c151f76808778f21d6f62ebf0cd79';
  // The December 27 page opens on Large again, but still serves the December 21 results.
  const reviewed = frontier || (large && digest === december21 && largeWithPendingFrontier(plain))
    ? { records: 18, ranks: 17, sha256: december21 }
    : large
      ? { records: 17, ranks: 16, sha256: '9807d19e2e98476be20388a931f6a8694e6d7e21bf86b09efa05ce26b51f4ff1' }
      : undefined;
  if (reviewed) check(digest === reviewed.sha256, 'previously verified tier data');
  const data = JSON.parse(literals[0][1]);
  check(data.version === 'v1' && data.schemaVersion === '1.2' && data.source === 'index_results_reference_v4.json' &&
    data.overallFormula === formula && JSON.stringify(data.segments) === '["tiny","small","medium"]' &&
    /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d+\+00:00$/.test(data.generatedAt) &&
    Date.parse(data.generatedAt) >= Date.parse('2026-12-16T11:24:40Z'), 'edition metadata');
  const expected = reviewed?.ranks ?? Number(plain.match(/\b(\d+) ranked models\b/)?.[1]);
  const records = reviewed?.records ?? Number(plain.match(/\bAll (\d+) checkpoints run at native precision/)?.[1]);
  check(Array.isArray(data.entries) && data.entries.length === records && expected >= 16, 'coverage');
  const rows: LeaderboardRow[] = [];
  const names = new Set<string>(), ids = new Set<string>();
  for (const e of data.entries) {
    const { id, name, lab, paramsTotalB: params, tier, overall, capability, safety, quantization: q, rl, safetyScreen: screen } = e;
    check(typeof name === 'string' && name && name.trim() === name && !names.has(name) && typeof lab === 'string' && lab &&
      typeof id === 'string' && /^[\w-]+$/.test(id) && !ids.has(id) && typeof e.hfUrl === 'string' &&
      ['apache-2.0', 'mit', 'other'].includes(e.license) &&
      /^https:\/\/huggingface\.co\/[\w-]+\/[\w-]+(?:\.[\w-]+)*$/.test(e.hfUrl) &&
      e.hfUrl.split('/').at(-1).toLowerCase().replaceAll('.', '-') === id, 'checkpoint ' + name);
    ids.add(id);
    names.add(name);
    check(Number.isFinite(params) && params > 0 && params <= 50 && tier === (params <= 4 ? 'tiny' : params <= 16 ? 'small' : 'medium'),
      'size group ' + name);
    check(valid(capability) && valid(q?.score) && valid(safety) && screen?.source === 'run200' && valid(screen.attacksBlocked) &&
      valid(screen.harmlessAnswered) && safety === (screen.attacksBlocked + screen.harmlessAnswered) / 2, 'components ' + name);
    const metrics: Record<string, number> = { capability, quantization: q.score, safety,
      attacksBlocked: screen.attacksBlocked, harmlessAnswered: screen.harmlessAnswered };
    check(Array.isArray(e.pillars) && e.pillars.length === 4, 'capability tasks ' + name);
    let total = 0;
    for (const [key, n] of Object.entries(tasks[tier as keyof typeof tasks])) {
      const part = e.pillars.find((p: { key: string }) => p.key === key);
      check(part?.n === n && valid(part.score), 'capability task ' + key);
      total += part.score;
      metrics[tier + '_' + key] = part.score;
    }
    check(Math.abs(total / 4 - capability) <= 0.00501, 'capability ' + name);
    if (overall === null) {
      check(id === 'inkling-2-mini' && name === 'Inkling-2-Mini' && JSON.stringify(e.missingAxes) === '["rl_finetunability"]' &&
        e.nativePrecision === 'native_fp4_fp8' && rl?.score === null && rl.status === 'n/a' && q.status === 'native' &&
        q.score === capability && q.fp8 === null && q.int4 === null, 'unranked checkpoint');
      continue;
    }
    check(valid(overall) && Array.isArray(e.missingAxes) && !e.missingAxes.length && e.nativePrecision === 'bf16' &&
      q.status === 'complete' && valid(q.fp8?.score) && valid(q.int4?.score) &&
      Math.abs((q.fp8.score + q.int4.score) / 2 - q.score) <= 0.00501 &&
      valid(rl?.score) && (rl.status === 'calculated' || (rl.status === 'assigned_zero' && rl.score === 0)), 'ranked checkpoint ' + name);
    // Validate the weighting against the rounded components. Only the publisher's overall field is a score.
    check(Math.abs((2 * capability + q.score + rl.score + safety) / 5 - overall) <= 0.00501, 'overall ' + name);
    Object.assign(metrics, { rl: rl.score, fp8: q.fp8.score, int4: q.int4.score });
    const setting = tier[0].toUpperCase() + tier.slice(1);
    rows.push({ model: name, score: overall, params, setting, open: true, link: e.hfUrl, metrics,
      ...(e.license !== 'other' && { license: e.license }) });
  }
  check(rows.length === expected && rows.some(r => r.setting === 'Small'), 'ranked coverage');
  // Cross-check the default Medium table and the Tiny chart against their visible scores.
  for (const group of ['Medium', 'Tiny']) {
    const list = rows.filter(r => r.setting === group).sort((a, b) => b.score - a.score);
    check(list.length >= (group === 'Tiny' ? 6 : 5), group + ' coverage');
    if (reviewed) continue; // The displayed results belong to another tier.
    for (const [i, row] of list.entries()) {
      const label = group === 'Medium'
        ? (i + 1) + ' ' + row.model + ' ↗ (opens the model page) ' + data.entries.find((e: { name: string }) => e.name === row.model).lab
        : row.model + ' # ' + (i + 1) + ' Tiny';
      check(plain.includes(' ' + label + ' ' + row.score.toFixed(1) + ' '), 'visible ' + row.model);
    }
  }
  return rows;
}

const board: Leaderboard = {
  benchmark: 'new-measure-open-weight-index-2026-12-16', url, feed: url + ' (public index data, schema 1.2, reference v4)',
  aliases: { 'GLM-4.7-Flash (31B-A3B)': 'glm-4-7-flash' },
  terms: 'New Measure publishes these aggregates in a public page script. Its robots.txt allows both paths.',
  headline: 'The December 16 revision gives capability 40%. Quantization, RL fine-tuning and safety each count for 20%. Compare models within one size group.',
  retainParticipants: true,
  parts, exactMetrics: Object.keys(parts),
  async fetch() {
    const html = await fetchText(url, { redirect: 'error' });
    return indexRows(html, await fetchText(indexAsset(html), { redirect: 'error' }));
  },
};
export default board;
