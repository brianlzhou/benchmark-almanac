// These two EuroEval CSVs include the dataset version, failure count and both uncertainty widths.
// The Danish all-model file also includes encoders. The Dutch generative file carries simplification.
import type { Leaderboard, LeaderboardRow } from '../../leaderboards/types.ts';
import { EUROEVAL_TERMS, EUROEVAL_ALIASES } from './euroeval-dataset.ts';
import { text } from '../html.ts';
import { fetchText, parseCsv } from '../util.ts';

export function euroEvalTestRuns(config: {
  benchmark: string; language: string; variant: 'all_models' | 'generative';
  column: string; name: string; secondary: string; minimum: number;
}): Leaderboard {
  const { benchmark, language, variant, column, name, secondary, minimum } = config;
  const feed = 'https://euroeval.com/leaderboards-csv/' + language + '_' + variant + '.csv';
  const url = 'https://euroeval.com/leaderboards/' + language;
  return {
    benchmark, feed, url, host: 'EuroEval', terms: EUROEVAL_TERMS, aliases: EUROEVAL_ALIASES,
    headline: name + ' on the EuroEval test split, in percentage points.',
    stats: {
      other: { name: secondary, unit: '%', better: 'higher' },
      width: { name: secondary + ' interval half-width', unit: '%' },
      scored: { name: 'Scored items', unit: 'count' },
      failures: { name: 'Failed items', unit: 'count', better: 'lower' },
      vocabulary: { name: 'Vocabulary size', unit: 'count' },
      context: { name: 'Context length', unit: 'tokens' },
    },
    async fetch() {
      const csv = await fetchText(feed);
      const start = csv.indexOf('Rank,Model,');
      if (start < 0) throw new Error('Missing EuroEval CSV header');
      const records = parseCsv(csv.slice(start));
      const key = Object.keys(records[0] ?? {}).find(k => text(k) === column);
      if (!key) throw new Error('Missing EuroEval task ' + column);
      const rows: LeaderboardRow[] = [];
      const seen = new Set<string>();
      for (const r of records) {
        const entry = r[key]?.trim();
        const label = text(r.Model);
        if (entry === '-' || /\([^)]*\bval\)$/i.test(label)) continue;
        const m = label.match(/^([^#(]+?)(?:#([^ (]+))?(?: \(([^)]+)\))?$/);
        const scores = entry?.match(/^(-?\d+(?:\.\d+)?)\s*±\s*([\d.]+)\s*\/\s*(-?\d+(?:\.\d+)?)\s*±\s*([\d.]+)$/);
        const version = r[column + '_version'];
        const scored = r[column + '_scored'];
        const failures = r[column + '_failures'];
        if (!m || !scores || !/^[\d.]+$/.test(version) || !/^[1-9]\d*$/.test(scored) || !/^\d+$/.test(failures) ||
            seen.has(label) || scores.slice(1).some(s => !Number.isFinite(Number(s)))) {
          throw new Error('Unexpected ' + column + ' test result for ' + label);
        }
        seen.add(label);
        const [, score, margin, other, width] = scores.map(Number);
        const params = Number(r.Parameters);
        // Preserve the source checkpoint variant even where the model catalog groups the pair.
        const model = m[1].trim();
        const variant = /-Thinking(?:-|$)/i.test(model) ? 'thinking'
          : /-(?:Instruct|it)(?:-|$)/i.test(model) ? 'instruction-tuned'
          : /^(?:google\/gemma-|meta-llama\/Llama-3|swiss-ai\/Apertus-)/i.test(model) && r.Type === '🧠' ? 'base' : undefined;
        const runtime = model.startsWith('ollama_chat/') ? 'Ollama' : undefined;
        const precision = model.match(/-(FP8|BF16|NVFP4|FP16|Q4_K_M)$/i)?.[1];
        const metrics: Record<string, number> = { other, width, scored: Number(scored), failures: Number(failures) };
        for (const header of ['Vocabulary', 'Context']) {
          if (r[header] === '?') continue;
          const value = Number(r[header]);
          if (!Number.isSafeInteger(value) || value <= 0) throw new Error('Invalid EuroEval ' + header + ' for ' + model);
          metrics[header.toLowerCase()] = value;
        }
        rows.push({
          model, score, low: score - margin, high: score + margin,
          setting: [variant, runtime, precision, m[2], m[3], 'EuroEval ' + version].filter(Boolean).join(', '),
          open: r.Open === '✓' ? true : r.Open === '✗' ? false : undefined,
          params: Number.isFinite(params) && params > 0 ? params / 1e9 : undefined,
          link: r.Model.match(/href=['"](https?:\/\/[^'"]+)/)?.[1],
          metrics,
        });
      }
      if (rows.length < minimum) throw new Error('Incomplete ' + column + ' test results');
      return rows;
    },
  };
}
