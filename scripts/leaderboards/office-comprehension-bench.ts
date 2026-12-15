import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, round, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-emnlp.2308.pdf';

function mapModel(raw: string): { model: string; setting?: string } {
  const s = cleanCell(raw).replace(/^(?:OpenAI|Anthropic|Google)\s+/i, '');
  if (/^GPT-5\.5 Thinking$/i.test(s)) return { model: 'GPT-5.5', setting: 'Thinking' };
  return { model: guardSnapshot(s) };
}

const board: Leaderboard = {
  benchmark: 'office-comprehension-bench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.2308/',
  feed: FEED,
  terms: 'Tables 3 and 10 from the Office Comprehension Bench Findings of EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Unweighted assertion-level accuracy (%) on Office Comprehension Bench Domain Q&A across 3 scrapes and 3 judge evaluations (9 runs per model, Table 3), with importance-weighted accuracy from Table 10 in stats.',
  stats: {
    weightedAcc: { name: 'Importance-Weighted Accuracy', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);

    // Table 10: importance-weighted assertion accuracy
    const sec10 = sliceBetween(text, /Table 10:\s*Weighted vs\.\s*unweighted assertion accuracy/, /Figure 14:/, 2500);
    const weightedMap = new Map<string, number>();
    for (const rawLine of sec10.split(/\r?\n/)) {
      const left = rawLine.slice(0, 62);
      const m = left.match(/^\s*([A-Za-z][A-Za-z0-9.\-\s]+?)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/);
      if (!m) continue;
      const { model, setting } = mapModel(m[1]);
      weightedMap.set(`${model}\t${setting ?? ''}`, Number(m[3]));
    }

    // Table 3: headline assertion-level accuracy and 95% CI
    const sec3 = sliceBetween(text, /Table 3:\s*Assertion-level accuracy and variance/, /from the web interface/, 2500);
    const rows: LeaderboardRow[] = [];
    for (const line of sec3.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z][A-Za-z0-9.\-\s]+?)\s+(\d+\.\d+)%\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+±(\d+\.\d+)\s*$/);
      if (!m) continue;
      const raw = cleanCell(m[1]);
      if (!raw || isRefRow(raw)) continue;
      const { model, setting } = mapModel(raw);
      const acc = Number(m[2]);
      const ci = Number(m[6]);
      const weighted = weightedMap.get(`${model}\t${setting ?? ''}`);
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: acc,
        trials: 9,
        low: round(acc - ci, 2),
        high: round(acc + ci, 2),
        ...(weighted !== undefined ? { metrics: { weightedAcc: weighted } } : {}),
      });
    }
    if (rows.length < 3) throw new Error(`Office Comprehension Bench Table 3 parse incomplete: ${rows.length}`);
    return rows;
  },
};

export default board;
