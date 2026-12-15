import type { Leaderboard } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const feed = 'https://huggingface.co/spaces/mideind/icelandic-llm-leaderboard/raw/main/v1.json';
type Entry = { name: string; type: string; thinking?: string; params?: number; url: string;
  scores: Record<string, number | null>; average: number };
const parts = {
  winogrande_is: 'WinoGrande-IS (3-shot)', ged: 'GED', inflection: 'Inflection (1-shot)',
  belebele_is: 'Belebele (IS)', arc_challenge_is: 'ARC-Challenge-IS', wiki_qa_is: 'WikiQA-IS',
};
function check(test: unknown): asserts test {
  if (!test) throw Error('Miðeind archived edition or scores changed');
}
export default {
  benchmark: 'icelandic-llm-leaderboard-v1',
  url: 'https://mideind-icelandic-llm-leaderboard.static.hf.space/#v1',
  feed,
  terms: 'Miðeind publishes the archived leaderboard under CC BY 4.0.',
  headline: 'Miðeind reports a six-test average. Two models have missing test scores. Their rows retain the published averages and state the coverage.',
  parts,
  aliases: {
    'claude-3-5-sonnet-20241022': 'claude-3-5-sonnet-october-2024',
    'claude-3-5-sonnet-20240620': 'claude-3-5-sonnet',
    'meta-llama/Meta-Llama-3.1-70B-Instruct': 'llama-3-1-70b',
    'meta-llama/Meta-Llama-3-70B-Instruct': 'llama-3-70b',
    'meta-llama/Meta-Llama-3.1-8B-Instruct': 'llama-3-1-8b',
    'meta-llama/Llama-3.2-3B-Instruct': 'llama-3-2-3b',
    'meta-llama/Meta-Llama-3-8B-Instruct': 'llama-3-8b',
    'meta-llama/Llama-3.2-1B-Instruct': 'llama-3-2-1b',
    'mistral/mistral-medium-2508': 'mistral-medium-3-1',
    'mistral/ministral-3b-2410': 'ministral-3b',
    'mistralai/Mistral-Nemo-Instruct-2407': 'mistral-nemo',
  },
  async fetch() {
    const d = await fetchJson<{ frozen: string; benchmarks: string[][]; models: Entry[] }>(feed);
    const keys = Object.keys(parts);
    check(d.frozen === '2026-09-06' && d.models.length === 94 && new Set(d.models.map(m => m.name)).size === 94);
    check(d.benchmarks.length === 6 && keys.every(k => d.benchmarks.some(([id]) => id === k)));
    let missing = 0;
    const rows = d.models.map(m => {
      check(m.name && m.type && Object.keys(m.scores).length === 6 && Number.isFinite(m.average));
      const metrics: Record<string, number> = {};
      for (const k of keys) {
        const x = m.scores[k];
        if (x === null) continue;
        check(Number.isFinite(x) && x >= 0 && x <= 100);
        metrics[k] = x;
      }
      const settings = [m.type, m.thinking].filter(Boolean);
      // The catalog groups these two distinct board labels under one model ID.
      if (m.name === 'meta-llama/Meta-Llama-3.1-8B' || m.name === 'meta-llama/Meta-Llama-3.1-8B-Instruct') {
        settings.push(m.name.split('/')[1]);
      }
      const n = Object.keys(metrics).length;
      if (n < 6) {
        missing++;
        settings.push(n + '/6 tests reported');
      }
      // The publisher keeps six in the denominator for both incomplete rows.
      check(Math.abs(Object.values(metrics).reduce((a, b) => a + b, 0) / 6 - m.average) < 0.011);
      return { model: m.name, score: m.average, metrics, setting: settings.join(', '),
        params: m.params ?? undefined, link: m.url || undefined };
    });
    check(missing === 2);
    return rows;
  },
} satisfies Leaderboard;
