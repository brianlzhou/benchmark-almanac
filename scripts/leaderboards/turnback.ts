import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  parseLtxTables,
  round,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2509.18173';

function mapModel(raw: string): string {
  const s = cleanLtxCell(raw);
  if (/^GPT-4o$/i.test(s)) return guardSnapshot('GPT-4o');
  if (/^GPT-o1$/i.test(s)) return 'o1';
  if (/^GPT-o3$/i.test(s)) return 'o3';
  if (/^Gemini1\.5-Pro$/i.test(s)) return guardSnapshot('Gemini 1.5 Pro');
  if (/^Gemini2\.5-Pro$/i.test(s)) return guardSnapshot('Gemini 2.5 Pro');
  if (/^Llama3\.3-70B$/i.test(s)) return 'Llama-3.3-70B-Instruct';
  if (/^Deepseek$/i.test(s)) return 'DeepSeek (model unspecified)';
  if (/^Deepseek R1$/i.test(s)) return guardSnapshot('DeepSeek-R1');
  if (/^Claude 3\.5$/i.test(s)) return 'Claude 3.5 (version unspecified)';
  if (/^Claude 3\.7$/i.test(s)) return 'Claude 3.7 Sonnet';
  if (/^Grok$/i.test(s)) return 'Grok (version unspecified)';
  return s;
}

export default {
  benchmark: 'turnback',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from TurnBack (arXiv:${ARXIV}, Table 2), licensed under CC BY 4.0.`,
  parts: {
    easy: { name: 'Easy Return Rate', group: 'Difficulty', unit: '%', better: 'higher' },
    medium: { name: 'Medium Return Rate', group: 'Difficulty', unit: '%', better: 'higher' },
    hard: { name: 'Hard Return Rate', group: 'Difficulty', unit: '%', better: 'higher' },
  },
  stats: {
    easySimilarity: { name: 'Easy similarity', unit: 'score', better: 'higher' },
    easyDeviationAngle: { name: 'Easy deviation angle (deg)', unit: 'score', better: 'lower' },
    easyHausdorff: { name: 'Easy Hausdorff distance (m)', unit: 'score', better: 'lower' },
    easyLengthRatio: { name: 'Easy length ratio', unit: 'score', note: 'A ratio of one indicates equal lengths.' },
    easyJaccard: { name: 'Easy Jaccard index', unit: 'score', better: 'higher' },
    mediumSimilarity: { name: 'Medium similarity', unit: 'score', better: 'higher' },
    mediumDeviationAngle: { name: 'Medium deviation angle (deg)', unit: 'score', better: 'lower' },
    mediumHausdorff: { name: 'Medium Hausdorff distance (m)', unit: 'score', better: 'lower' },
    mediumLengthRatio: { name: 'Medium length ratio', unit: 'score', note: 'A ratio of one indicates equal lengths.' },
    mediumJaccard: { name: 'Medium Jaccard index', unit: 'score', better: 'higher' },
    hardSimilarity: { name: 'Hard similarity', unit: 'score', better: 'higher' },
    hardDeviationAngle: { name: 'Hard deviation angle (deg)', unit: 'score', better: 'lower' },
    hardHausdorff: { name: 'Hard Hausdorff distance (m)', unit: 'score', better: 'lower' },
    hardLengthRatio: { name: 'Hard length ratio', unit: 'score', note: 'A ratio of one indicates equal lengths.' },
    hardJaccard: { name: 'Hard Jaccard index', unit: 'score', better: 'higher' },
    similarity: { name: 'Mean Route Similarity', unit: 'score', better: 'higher' },
    deviationAngle: { name: 'Mean Deviation Angle (deg)', unit: 'score', better: 'lower' },
    hausdorff: { name: 'Mean Hausdorff Distance (m)', unit: 'score', better: 'lower' },
    jaccard: { name: 'Mean Jaccard Index', unit: 'score', better: 'higher' },
  },
  headline:
    'Overall route reversal Return Rate (%) averaged across all three equal-size difficulty tiers (12,000 Easy, 12,000 Medium, and 12,000 Hard routes, 36,000 total) from Table 2 of TurnBack (arXiv:2509.18173), with per-difficulty Return Rates in parts and mean geometric path metrics in stats. Undated GPT-4o, Gemini 1.5/2.5 Pro, DeepSeek, DeepSeek R1, Claude 3.5, and Grok entries are guarded.',
  aliases: {
    'o1': 'o1',
    'o3': 'o3',
    'Llama-3.3-70B-Instruct': 'llama-3-3-70b-instruct',
    'Claude 3.7 Sonnet': 'claude-3-7-sonnet',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find(
      (tbl) => /Table 2\b/i.test(tbl.caption) && /route reversal/i.test(tbl.caption),
    );
    if (!t) throw new Error('turnback: Table 2 not found');

    const data = t.rows.slice(2).filter((r) => r.length >= 7 && firstNum(r[1]) !== undefined);
    if (data.length !== 33) throw new Error(`turnback: expected 33 tier rows, got ${data.length}`);

    const rows: LeaderboardRow[] = [];
    for (let i = 0; i < 11; i++) {
      const rE = data[i];
      const rM = data[i + 11];
      const rH = data[i + 22];
      const name = cleanLtxCell(rE[0]);
      if (cleanLtxCell(rM[0]) !== name || cleanLtxCell(rH[0]) !== name) {
        throw new Error(`turnback: mismatched model order at index ${i}: ${name}`);
      }
      const vals = [rE, rM, rH].map((r) => ({
        rr: firstNum(r[1])!,
        sim: firstNum(r[2])!,
        ang: firstNum(r[3])!,
        hau: firstNum(r[4])!,
        jac: firstNum(r[6])!,
      }));
      const tierMetrics: Record<string, number> = {};
      const properties = ['Similarity', 'DeviationAngle', 'Hausdorff', 'LengthRatio', 'Jaccard'];
      for (const [tier, cells] of [['easy', rE], ['medium', rM], ['hard', rH]] as const) {
        for (const [j, prop] of properties.entries()) {
          const pair = cells[j + 2].replace(/\s+/g, '').match(/^([\d.]+)\(([\d.]+(?:e-\d+)?)\)$/);
          if (!pair || !Number.isFinite(Number(pair[1])) || !Number.isFinite(Number(pair[2]))) {
            throw new Error('Invalid TurnBack measure ' + name + ' ' + tier + prop);
          }
          tierMetrics[tier + prop] = Number(pair[1]);
          tierMetrics[tier + prop + 'Se'] = Number(pair[2]);
        }
      }
      rows.push({
        model: mapModel(name),
        score: round((vals[0].rr + vals[1].rr + vals[2].rr) / 3, 2),
        metrics: {
          ...tierMetrics,
          easy: vals[0].rr,
          medium: vals[1].rr,
          hard: vals[2].rr,
          similarity: round((vals[0].sim + vals[1].sim + vals[2].sim) / 3, 2),
          deviationAngle: round((vals[0].ang + vals[1].ang + vals[2].ang) / 3, 2),
          hausdorff: round((vals[0].hau + vals[1].hau + vals[2].hau) / 3, 2),
          jaccard: round((vals[0].jac + vals[1].jac + vals[2].jac) / 3, 3),
        },
      });
    }
    if (rows.length !== 11) throw new Error(`turnback: expected 11 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
