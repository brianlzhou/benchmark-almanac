import { createHash } from 'node:crypto';
import type { BoardPart, BoardStat, Leaderboard, LeaderboardRow } from '../../leaderboards/types.ts';
import { indexAsset, largeWithPendingFrontier } from '../../leaderboards/new-measure-open-weight-index-2026-12-16.ts';
import { text } from '../html.ts';
import { fetchText } from '../util.ts';

const url = 'https://newmeasure.ai/index/open-weight';
const editions = {
  large: {
    run: 'large-20261217', generated: '2026-12-18T03:20:07Z',
    digest: '2f34c977fb6167af821cd406750d45cf8127a2b5c593fc1859c238d02433fd8b',
    keys: ['deepswe', 'alignment', 'jobbench', 'tau2', 'cybergym'],
    aliases: {
      'Mistral 5 Nano (95B-A7B Preview)': 'mistral-5-nano',
      'NVIDIA Nemotron 3.5 Super VL 120B-A12B': 'nemotron-3-5-super-vl',
      'Qwen3.5-122B-A10B': 'qwen3-5-122b-a10b',
      'Sarvam-105B (1711)': 'sarvam-105b-1711',
      'Mistral Small 4 (119B-2603)': 'mistral-small-4',
      'InclusionAI Ling-3.2-Air': 'ling-3-2-air',
    },
  },
  frontier: {
    run: 'frontier-20261221', generated: '2026-12-23T13:48:11Z',
    digest: 'a3119999549b7b7dc4d9acaba1817f65eb677f9f5ea2d52c32420ee8908c0282',
    keys: ['terminalBench', 'terminalBenchScience', 'jobbench', 'cybergym', 'alignment'],
    aliases: {
      'Kimi K3.1 Pro 2.8T-A104B': 'kimi-k3-1-pro',
      'Mistral 5 Flash (422B-A24B Preview)': 'mistral-5-flash',
      'DeepSeek V4.1 Flash 1214 763B': 'deepseek-v4-1-flash-1214',
      'Amazon Ergo 1.1T-A55B': 'amazon-ergo',
      'GLM-5.3-Flash 320B-A18B': 'glm-5-3-flash',
      'Tencent Hy4 770B-A49B': 'tencent-hy4',
      'Inkling 2 Small 594B-A17B': 'inkling-2-small',
      'Reflection Beam 1.0 501B-A23B': 'beam-1-0',
    },
  },
};
type Tier = keyof typeof editions;

function check(ok: unknown, detail: string): asserts ok {
  if (!ok) throw Error('New Measure: review ' + detail);
}
function points(n: number) {
  check(Number.isFinite(n) && n >= 0 && n <= 100, 'score');
  return n;
}
function count(n: number) {
  check(Number.isSafeInteger(n) && n >= 0, 'count');
  return n;
}

// Read the public data literal as text. Large contains an escaped apostrophe.
// Bind the review to this tier alone so a change in another tab cannot replace its rows.
export function tierLiteral(asset: string, tier: Tier) {
  const prefix = '"slug":"open-weight-' + tier + '"';
  const literals = [...asset.matchAll(/JSON\.parse\('(\{"slug":"open-weight-(?:large|frontier)",(?:[^'\\]|\\')*\})'\)/g)]
    .map(m => m[1]).filter(s => s.startsWith('{' + prefix + ','));
  check(literals.length === 1 && asset.split(prefix).length === 2, tier + ' data');
  const raw = literals[0];
  check(createHash('sha256').update(raw).digest('hex') === editions[tier].digest, tier + ' release');
  return raw.replaceAll("\\'", "'");
}

export function tierRows(tier: Tier, json: string): LeaderboardRow[] {
  const data = JSON.parse(json);
  const { keys, run, generated, aliases } = editions[tier];
  const large = tier === 'large';
  check(data.slug === 'open-weight-' + tier && data.tier === tier && data.version === 'v1' &&
    data.runId === run && data.generatedAt === generated &&
    data.overallFormula === keys.map(k => '0.20 * ' + k).join(' + '), tier + ' formula or run');
  const names = new Set(Object.keys(aliases));
  check(Array.isArray(data.entries) && data.entries.length === names.size, 'coverage');
  const rows: LeaderboardRow[] = [];
  for (const e of data.entries) {
    const s = e.scores;
    check(names.delete(e.name) && /^https:\/\/huggingface\.co\/[\w-]+\/[\w.-]+$/.test(e.hfUrl) &&
      e.reasoningPolicy === (large ? 'high' : 'max') && Number.isFinite(e.paramsTotalB) &&
      (large ? e.paramsTotalB > 50 && e.paramsTotalB <= 150 : e.paramsTotalB > 150), 'checkpoint');
    const metrics: Record<string, number> = Object.fromEntries(keys.map(k => [k, points(s[k])]));
    // The index uses rounded component scores. Store the authors' published overall.
    check(Math.abs(keys.reduce((n, k) => n + metrics[k], 0) / 5 - points(e.overall)) <= 0.00501, 'overall');
    metrics.jobbenchGraded = count(s.jobbenchGraded);
    check(s.jobbenchGraded > 0 && s.jobbenchGraded <= 65, 'JobBench coverage');
    // The standard parameter field rounds to four significant digits. Preserve the printed value too.
    metrics.total = e.paramsTotalB;
    metrics.contextLength = count(e.contextLength);
    if (e.paramsActiveB !== null) {
      check(Number.isFinite(e.paramsActiveB) && e.paramsActiveB > 0 && e.paramsActiveB <= e.paramsTotalB, 'active parameters');
      metrics.active = e.paramsActiveB;
    }
    if (large) {
      check(s.deepsweGraded === 113 && count(s.deepsweInWindowCount) + count(s.deepsweContextOverflowCount) === 113 &&
        count(s.deepswePassed) <= 113 && Math.abs(points(s.deepswePassAt1) - s.deepswePassed * 100 / 113) <= 0.00501, 'DeepSWE counts');
      metrics.passAt1 = s.deepswePassAt1;
      metrics.passed = s.deepswePassed;
      metrics.overflow = s.deepsweContextOverflowCount;
      for (const key of ['airline', 'retail', 'telecom']) metrics[key] = points(s.tau2Domains[key]);
    } else {
      const bands = ['under50', 'from50to79', 'from80to99', 'full'];
      for (const key of bands) metrics[key] = count(s.jobbenchBands[key]);
      check(s.jobbenchGraded === 65 && bands.reduce((sum, k) => sum + metrics[k], 0) === 65, 'JobBench bands');
      check([e.listPriceInPerM, e.listPriceOutPerM].every(n => Number.isFinite(n) && n >= 0), 'list prices');
      metrics.inputPrice = e.listPriceInPerM;
      metrics.outputPrice = e.listPriceOutPerM;
    }
    rows.push({ model: e.name, link: e.hfUrl, score: e.overall, setting: e.reasoningPolicy, open: true,
      license: e.license, params: e.paramsTotalB, reportedRelease: e.releaseDate, preserveSourceNumbers: true, metrics });
  }
  return rows;
}

const commonStats: Record<string, BoardStat> = {
  total: { name: 'Total parameters', unit: 'billions' },
  active: { name: 'Active parameters', unit: 'billions' },
  contextLength: { name: 'Context length', unit: 'tokens' },
  jobbenchGraded: { name: 'JobBench deliverables graded', unit: 'count' },
};
const largeStats: Record<string, BoardStat> = {
  passAt1: { name: 'DeepSWE pass@1', unit: '%', better: 'higher' },
  passed: { name: 'DeepSWE tasks passed out of 113', unit: 'count', better: 'higher' },
  overflow: { name: 'DeepSWE tasks exceeding context', unit: 'count', better: 'lower' },
};
const frontierStats: Record<string, BoardStat> = {
  under50: { name: 'JobBench below 50%', unit: 'count' },
  from50to79: { name: 'JobBench from 50% to under 80%', unit: 'count' },
  from80to99: { name: 'JobBench from 80% to under 100%', unit: 'count' },
  full: { name: 'JobBench full credit out of 65', unit: 'count', better: 'higher' },
  inputPrice: { name: 'Listed input price', unit: 'usd-per-mtok', better: 'lower' },
  outputPrice: { name: 'Listed output price', unit: 'usd-per-mtok', better: 'lower' },
};

export function newMeasureTier(tier: Tier): Leaderboard {
  const large = tier === 'large';
  const components: Record<string, string> = {
    jobbench: 'JobBench', cybergym: 'CyberGym-E2E', alignment: 'Trace alignment',
    ...(large ? { deepswe: 'DeepSWE v1.1', tau2: 'τ²-bench v2' }
      : { terminalBench: 'Terminal-Bench 4.1', terminalBenchScience: 'Terminal-Bench-Science 0.1' }),
  };
  const parts: Record<string, BoardPart> = Object.fromEntries(Object.entries(components).map(([k, name]) => [k, { name, group: 'Index components' }]));
  if (large) for (const name of ['Airline', 'Retail', 'Telecom']) {
    parts[name.toLowerCase()] = { name, group: 'τ²-bench domains', unit: '%' };
  }
  const stats = { ...commonStats, ...(large ? largeStats : frontierStats) };
  return {
    benchmark: 'new-measure-open-weight-index-' + tier, url, feed: url + ' (public data, ' + editions[tier].run + ')',
    terms: 'New Measure publishes aggregate scores in the public index page script. Its robots file allows both paths.',
    headline: 'New Measure gives each of five components 20%. Compare models within this size group only.',
    retainParticipants: true,
    aliases: editions[tier].aliases, aliasesOnly: true, parts, stats,
    exactMetrics: [...Object.keys(parts), ...Object.keys(stats)],
    async fetch() {
      const page = await fetchText(url, { redirect: 'error' });
      const plain = text(page);
      const pending = plain.includes('Coming soon Frontier');
      check(plain.includes('Open-weight model index') && plain.includes('50–150B Large') &&
        (pending ? large && largeWithPendingFrontier(plain) : plain.includes('Over 150B Frontier')), 'tier labels');
      const asset = await fetchText(indexAsset(page), { redirect: 'error' });
      if (pending) check(!asset.includes('"slug":"open-weight-frontier"'), 'unexpected Frontier data');
      const json = tierLiteral(asset, tier);
      const rows = tierRows(tier, json);
      if (plain.includes(large ? 'Large models · 50–150B Overall score' : 'Frontier models · Over 150B Overall score')) {
        // When a logo is missing, the page can print the lab initials between rank and model.
        const entries = JSON.parse(json).entries;
        for (const [i, row] of rows.entries()) {
          const label = row.model + ' ↗ (opens the model page) ' + entries[i].lab + ' ' + row.score.toFixed(1) + ' ';
          const prefix = ' ' + (i + 1) + ' ';
          check(plain.includes(prefix + label) || (entries[i].id === 'inkling-2-small' && plain.includes(prefix + 'TM ' + label)),
            'visible rank or score for ' + row.model);
        }
      }
      return rows;
    },
  };
}
