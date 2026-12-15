import type { Leaderboard, LeaderboardRow } from '../../leaderboards/types.ts';
import { tables, text } from '../html.ts';
import { notModel } from '../not-models.ts';
import { fetchText } from '../util.ts';

const challenges = {
  nlp: { name: 'General NLP', minimum: 19, parts: { stem: 'STEM', social: 'Social Sciences', humanities: 'Humanities' } },
  finance: { name: 'Finance', minimum: 14, parts: { fpb: 'FPB', fiqa: 'FIQA', tfns: 'TFNS' } },
  medical: { name: 'Medical', minimum: 23, parts: { pubmedqa: 'PubMedQA', medmcqa: 'MedMCQA', medqa: 'MedQA', careqa: 'CareQA' } },
  code: { name: 'Code', minimum: 20, parts: { mbpp: 'MBPP', humanEval: 'HumanEval', javascript: 'MultiPL-E (JS)', cpp: 'MultiPL-E (C++)' } },
} as const;
type Challenge = keyof typeof challenges;

function dateOf(value: string) {
  const match = /^(\d{2})\.(\d{2})\.(\d{2})$/.exec(value);
  if (!match) throw new Error('Missing FlowerTune date');
  const day = '20' + match[3] + '-' + match[2] + '-' + match[1];
  if (new Date(day).toISOString().slice(0, 10) !== day) throw new Error('Invalid FlowerTune date');
  return day;
}

function rate(s: string) {
  if (!/^\d{1,3}\.\d{2}$/.test(s) || Number(s) > 100) throw new Error('Unexpected FlowerTune percentage');
  return Number(s);
}

export function readFlowerTune(id: Challenge, html: string): LeaderboardRow[] {
  const { name, parts, minimum } = challenges[id];
  const title = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)];
  const grids = tables(html);
  const columns = ['Rank', 'Team', 'Code', 'Base Model', 'Comm. Costs', 'Average (↑)', ...Object.values(parts), 'Date'];
  if (title.length !== 1 || text(title[0][1]) !== name + ' LLM Leaderboard' ||
      grids.length !== 1 || grids[0].length < minimum + 1 ||
      JSON.stringify(grids[0][0].map(c => c.text)) !== JSON.stringify(columns)) {
    throw new Error('Check FlowerTune ' + name + ' title, rows or columns');
  }
  const seen = new Set<string>();
  const counts = new Map<string, number>();
  let previous = 100;
  const results = grids[0].slice(1).map((cells, index) => {
    const values = cells.map(c => c.text);
    const [rank, team, , base, volume, average] = values;
    const links = [...(cells[2]?.html ?? '').matchAll(/\bhref="([^"]+)"/g)];
    const link = links[0]?.[1];
    if (values.length !== columns.length || rank !== String(index + 1) ||
        !team || !base || team === '-' || base === '-' || notModel(base) ||
        links.length !== 1 || !/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+(?:\/[\w./-]*)?$/.test(link) ||
        !/^\d+(?:\.\d+)? GB$/.test(volume)) {
      throw new Error('Check FlowerTune entry ' + rank);
    }
    const communicationGB = Number(volume.slice(0, -3));
    const date = dateOf(values.at(-1)!);
    const score = rate(average);
    const rates = values.slice(6, -1).map(rate);
    const mean = rates.reduce((sum, x) => sum + x, 0) / rates.length;
    // This one printed average differs by 0.0175 points. Keep the publisher's
    // ranking and all four component values. Any new discrepancy needs review.
    const publishedException = id === 'code' && team === 'CAR@AIML' && base === 'CodeLlama-7b-hf' &&
      date === '2025-04-25' && score === 33.78 && rates.join(',') === '38.26,31.71,33.54,31.68';
    const identity = JSON.stringify(values.slice(1).concat(link));
    if (!Number.isFinite(communicationGB) || communicationGB <= 0 || score > previous || seen.has(identity) ||
        (Math.abs(score - mean) > 0.010001 && !publishedException)) {
      throw new Error('Check FlowerTune volume, duplicate or published average at rank ' + rank);
    }
    seen.add(identity);
    previous = score;
    const metrics = Object.fromEntries(Object.keys(parts).map((key, i) => [key, rates[i]]));
    const model = team + ' · ' + base;
    counts.set(model, (counts.get(model) ?? 0) + 1);
    return { model, submitter: team, date, link, score, metrics: { ...metrics, communicationGB, publishedRank: Number(rank) } };
  });
  // Entries are independently tuned submissions. Even the same team, model,
  // date and repository can denote two different runs. Preserve both.
  return results.map(r => counts.get(r.model) === 1 ? r : { ...r, model: r.model + ' (rank ' + r.metrics.publishedRank + ')' });
}

export function flowerTune(id: Challenge): Leaderboard {
  const { name, parts } = challenges[id];
  const feed = 'https://flower.ai/benchmarks/llm-leaderboard/' + id;
  return {
    benchmark: 'flowertune-' + id, url: feed, feed,
    terms: 'Flower publishes the public ' + name + ' challenge results. This reader only reads the aggregate HTML table.',
    headline: 'Published average ' + (id === 'code' ? 'pass@1' : 'accuracy') + ' for the ' + name +
      ' challenge after federated fine-tuning. Each entry names the team and base model.' +
      (id === 'code' ? ' On December 13, 2026, Flower listed 33.78% for CAR@AIML on CodeLlama-7b-hf. Its four displayed scores averaged 33.7975%.' : ''),
    parts,
    stats: {
      publishedRank: { name: 'Published rank', unit: 'count', better: 'lower' },
      communicationGB: { name: 'Communication cost', unit: 'gb', better: 'lower',
        note: 'Total data transferred between the server and clients in both directions during fine-tuning.' },
    },
    async fetch() { return readFlowerTune(id, await fetchText(feed)); },
  };
}
