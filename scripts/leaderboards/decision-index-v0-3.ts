// Decision Index v0.3 evaluates decision models across public tasks in knowledge, language, retrieval, tools, and arts.
// Reads scores.public_skill (matching v03.pub) from data/index.json on the makers' static Hugging Face Space,
// keeping the five public area skill scores in parts and technique rows attributed via harness as in decision-index.ts.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { decisionCheckpoint, type DecisionEntry } from '../lib/boards/jev-decision.ts';
import { fetchJson } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://huggingface.co/spaces/multimodalart/jev-decision-index/resolve/main/data/index.json';

interface Entry extends DecisionEntry {
  meta?: DecisionEntry['meta'] & { served_params?: number };
  scores?: { public_skill?: number };
  v03?: { pub?: number };
  categories?: { id: string; skill?: number }[];
  latency?: { median?: number | null };
  calibration?: { ece?: number | null } | null;
}

const AREAS = ['knowledge', 'language', 'retrieval', 'tools', 'arts'] as const;

const board: Leaderboard = {
  benchmark: 'decision-index-v0-3',
  url: 'https://multimodalart-jev-decision-index.static.hf.space/methodology.html#v03',
  feed: `${FEED} (scores.public_skill)`,
  terms: 'JSON in the makers static Hugging Face space. The dataset mirror multimodalart/decision-index-leaderboard is CC BY 4.0 and the evaluation kit is MIT.',
  parts: Object.fromEntries(
    AREAS.map((a) => [a, { name: a[0].toUpperCase() + a.slice(1), group: 'Area', unit: 'index' }]),
  ),
  stats: {
    latency: { name: 'Median latency', unit: 'seconds', better: 'lower' },
    ece: { name: 'Expected calibration error', unit: 'score', better: 'lower', note: 'Calibration error in percentage points.' },
  },
  async fetch() {
    const data = await fetchJson<{ models: Entry[] }>(FEED);
    if (!Array.isArray(data?.models)) throw new Error('Decision Index v0.3 models missing');
    const rows: LeaderboardRow[] = [];
    const precisions = new Set<string>();
    for (const m of data.models) {
      const score = m.scores?.public_skill ?? m.v03?.pub;
      if (!m.name || typeof score !== 'number' || !Number.isFinite(score)) continue;
      const checkpoint = decisionCheckpoint(m, precisions);
      const metrics: Record<string, number> = {};
      if (typeof m.latency?.median === 'number' && m.latency.median > 0) metrics.latency = m.latency.median / 1000;
      if (typeof m.calibration?.ece === 'number') metrics.ece = Number((m.calibration.ece * 100).toFixed(4));
      for (const c of m.categories ?? []) {
        if ((AREAS as readonly string[]).includes(c.id) && typeof c.skill === 'number') {
          metrics[c.id] = Number((c.skill * 100).toFixed(4));
        }
      }
      const params = typeof m.meta?.served_params === 'number' && m.meta.served_params > 0
        ? m.meta.served_params / 1e9
        : undefined;
      const split = m.meta?.kind === 'inference technique' ? m.name.split(' · ') : [];
      if (split.length === 2) {
        rows.push({
          model: split[1].replace(/\s*\([^)]*\)$/, '').trim(),
          harness: split[0].trim(),
          score,
          ...(params === undefined ? {} : { params }),
          metrics,
        });
      } else {
        rows.push({
          ...(checkpoint ?? { model: m.name.trim() }),
          score,
          ...(params === undefined ? {} : { params }),
          metrics,
        });
      }
    }
    return checked(rows, 200);
  },
};

export default board;
