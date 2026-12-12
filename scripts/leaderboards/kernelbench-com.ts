// KernelBench.com tests agent-written GPU kernels. Its active suites are Mega and CUDA. The Hard suite was retired
// on 2026-11-23 and is no longer run for new models, so this importer leaves it out (issue #267, from the maintainer).
// The headline is the site's normalized score, the number beside each model in its ranked list at /models: the
// mean of the Mega and CUDA performance, each from 0 to 1 as a share of the best entry, with a failed problem at 0.
// The site sorts that list by suites fully passed first, then by this score. A pass rate can't be the headline,
// because the two suites hold 4 problems and most current models pass all 4.
// One row per model, and only when it ran both suites in one setup on the RTX PRO 6000 board, the board the site
// ranks on. Performance is a share of the best entry on the same board, so H100 PCIe results do not compare with
// these and are left out. The site hid its B200 board on 2026-11-23 (SITE_HIDDEN_GPUS in its app/_lib/models.ts).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { fetchJson } from '../lib/util.ts';

const feed = 'https://kernelbench.com/data/models.json';
const parts = { mega: 'KernelBench Mega', cuda: 'KernelBench CUDA' };
const SUITES = Object.keys(parts) as (keyof typeof parts)[];
/** Suites the feed may hold. Hard is the retired archive. Any other key is a new suite that needs a person. */
const KNOWN = new Set(['hard', ...SUITES]);
/** The canonical board is the bench block itself. The other boards sit under its `gpus` and are not read. */
const CANONICAL = 'rtxpro6000';
/** Per-problem numbers the homepage prints: metric key, suite, problem id, and how to read the cell. */
const PROBLEMS: { key: string; suite: keyof typeof parts; id: string; read: (c: Cell) => number | undefined }[] = [
  { key: 'megaSpeedup', suite: 'mega', id: '02_kimi_linear_decode', read: (c) => c.score ?? undefined },
  { key: 'moeRoofline', suite: 'cuda', id: '01_glm52_fused_moe', read: (c) => (c.score == null ? undefined : c.score * 100) },
  { key: 'nsaLatency', suite: 'cuda', id: '02_deepseek_nsa', read: (c) => c.latency_ms ?? undefined },
  { key: 'megaqwenRoofline', suite: 'cuda', id: '03_megaqwen_decode', read: (c) => (c.score == null ? undefined : c.score * 100) },
];

interface Cell { run_id?: string | null; score?: number | null; latency_ms?: number | null; valid?: boolean }
interface Run { harness: string | null; effort: string | null; passed: number; total_problems: number; perf: number | null; cells?: Record<string, Cell> }
interface Entry { slug: string; name: string; benches: Record<string, Run> }
interface Feed { models: Entry[]; methodology: string; benches: Record<string, { problems: string[]; gpu_labels: Record<string, string> }> }

const round = (n: number, places: number) => Math.round(n * 10 ** places) / 10 ** places;
/** The site's own test for "this model ran the suite on this board" (rowsForBench in its app/_lib/models.ts). */
const ran = (r: Run | undefined): r is Run => !!r && (r.passed > 0 || Object.keys(r.cells ?? {}).length > 0);

const board: Leaderboard = {
  benchmark: 'kernelbench-com',
  url: 'https://kernelbench.com/models',
  feed,
  parts,
  terms: 'The maintainer allows automated reading of https://kernelbench.com/data/models.json and https://kernelbench.com/llms.txt (benchmark-almanac issue 267).',
  headline: 'The site’s normalized score: the mean of the Mega and CUDA performance, each as a share of the best entry on the RTX PRO 6000 board. The site sorts its own list by suites fully passed first, then by this score.',
  // The site names Google's Gemini 4 models by their last word alone.
  aliases: { Argon: 'gemini-4-argon', Carbon: 'gemini-4-carbon', Neon: 'gemini-4-neon' },
  stats: {
    megaPassed: { name: 'Mega problems passed', unit: 'count', better: 'higher' },
    megaSpeedup: { name: 'Kimi-Linear Decode speedup', unit: 'speedup', better: 'higher', note: 'Geometric mean decode speedup over an optimized PyTorch baseline.' },
    cudaPassed: { name: 'CUDA problems passed', unit: 'count', better: 'higher' },
    moeRoofline: { name: 'GLM-5.3 Fused MoE, share of roofline', unit: '%', better: 'higher' },
    nsaLatency: { name: 'DeepSeek NSA latency', unit: 'ms', better: 'lower', note: 'Geometric mean latency over six shapes.' },
    megaqwenRoofline: { name: 'MegaQwen Decode, share of roofline', unit: '%', better: 'higher' },
  },
  async fetch() {
    const data = await fetchJson<Feed>(feed);
    if (!data.methodology.includes('valid passes') || !data.methodology.includes('problems')) throw new Error('Ranking definition changed');
    for (const suite of SUITES) if (!data.benches[suite]?.problems?.length) throw new Error(`Suite ${suite} is missing from the feed`);
    const rows: LeaderboardRow[] = [];
    for (const entry of data.models) {
      for (const suite of Object.keys(entry.benches)) if (!KNOWN.has(suite)) throw new Error('Unexpected suite ' + suite);
      const runs = SUITES.map((suite) => entry.benches[suite]);
      if (!runs.every(ran)) continue;
      if (!runs.every((r) => typeof r.perf === 'number' && r.perf >= 0 && r.perf <= 1)) continue;
      const hardware = data.benches[SUITES[0]].gpu_labels[CANONICAL];
      if (!hardware) throw new Error('Unknown GPU');
      // One setup for both suites. A suite with no passing cell may carry no harness or effort of its own.
      const harnesses = [...new Set(runs.map((r) => r.harness).filter(Boolean))];
      const efforts = [...new Set(runs.map((r) => r.effort).filter(Boolean))];
      if (harnesses.length !== 1 || efforts.length > 1) continue;
      const context = entry.name.match(/^Kimi K3 \((256k|1M)\)$/)?.[1];
      const metrics: Record<string, number> = {};
      const days: string[] = [];
      runs.forEach((r, i) => {
        const suite = SUITES[i];
        if (!Number.isInteger(r.passed) || !Number.isInteger(r.total_problems) || r.total_problems <= 0 || r.passed > r.total_problems) throw new Error('Invalid pass count');
        metrics[suite] = r.perf!;
        metrics[suite + 'Passed'] = r.passed;
        for (const p of PROBLEMS) {
          const cell = p.suite === suite ? r.cells?.[p.id] : undefined;
          const value = cell?.valid ? p.read(cell) : undefined;
          if (typeof value === 'number' && Number.isFinite(value)) metrics[p.key] = round(value, 4);
        }
        for (const cell of Object.values(r.cells ?? {})) {
          const day = cell.valid ? cell.run_id?.match(/^(\d{4})(\d\d)(\d\d)_/) : null;
          if (day) days.push(`${day[1]}-${day[2]}-${day[3]}`);
        }
      });
      rows.push({
        model: context ? 'Kimi K3' : entry.name,
        harness: harnesses[0]!,
        setting: [hardware, context, efforts[0]].filter(Boolean).join(', '),
        score: round(runs.reduce((sum, r) => sum + r.perf!, 0) / runs.length, 4),
        ...(days.length ? { date: days.sort().at(-1) } : {}),
        link: `https://kernelbench.com/models/${entry.slug}`,
        metrics,
      });
    }
    return checked(rows, 20);
  },
};
export default board;
