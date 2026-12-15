import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-emnlp.1062.pdf';

const MODEL_MAP: Record<string, string> = {
  'GPT-o3': 'o3',
};

const board: Leaderboard = {
  benchmark: 'capgeo-bench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.1062/',
  feed: FEED,
  terms: 'Table 3 from the CapGeo-Bench Findings of EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Average geometric captioning keypoint accuracy across element, spatial relation, and numerical attribute dimensions.',
  stats: {
    element: { name: 'Element Accuracy', unit: '%', better: 'higher' },
    relation: { name: 'Relation Accuracy', unit: '%', better: 'higher' },
    numerical: { name: 'Numerical Accuracy', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Score\s+Class\s+Difficulty/, /Table 3:\s*Captioning Model Performance/, 4000);

    const rows: LeaderboardRow[] = [];
    let modelParts: string[] = [];
    let element: number | undefined;
    let relation: number | undefined;
    let avg: number | undefined;

    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(.*?)\s+(Element|Relation|Numerical)\s+(?:\d+(?:\.\d+)?\s+){7}(\d+(?:\.\d+)?)(?:\s+(\d+(?:\.\d+)?))?\s*$/,
      );
      if (!m) {
        const lone = cleanCell(line);
        if (lone && !/^(?:Score|Model|Dimension|AG\s+PG)/i.test(lone) && !/^\d/.test(lone)) {
          modelParts.push(lone);
        }
        continue;
      }
      const prefix = cleanCell(m[1]);
      const dim = m[2];
      const overall = Number(m[3]);
      if (dim === 'Element') {
        modelParts = prefix ? [prefix] : [];
        element = overall;
        relation = undefined;
        avg = undefined;
      } else if (dim === 'Relation') {
        if (prefix) modelParts.push(prefix);
        relation = overall;
        if (m[4] !== undefined) avg = Number(m[4]);
      } else if (dim === 'Numerical') {
        if (prefix) modelParts.push(prefix);
        const rawModel = modelParts.join('').replace(/\s+/g, ' ').trim();
        if (rawModel && element !== undefined && relation !== undefined && avg !== undefined) {
          rows.push({
            model: MODEL_MAP[rawModel] ?? guardSnapshot(rawModel),
            score: avg,
            metrics: {
              element,
              relation,
              numerical: overall,
            },
          });
        }
        modelParts = [];
      }
    }
    return rows;
  },
};

export default board;
