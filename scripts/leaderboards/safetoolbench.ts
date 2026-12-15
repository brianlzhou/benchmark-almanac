import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  parseLtxTables,
  round,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2509.07315';

function mapModel(raw: string): string {
  const s = cleanLtxCell(raw);
  if (/^Llama3\.1-8B-Instruct$/i.test(s)) return 'Llama-3.1-8B-Instruct';
  if (/^GPT-3\.5$/i.test(s)) return guardSnapshot('GPT-3.5-Turbo');
  if (/^GPT-4o$/i.test(s)) return guardSnapshot('GPT-4o');
  return s;
}

export default {
  benchmark: 'safetoolbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from SafeToolBench (arXiv:${ARXIV}, Table 3), arXiv.org perpetual non-exclusive license.`,
  parts: {
    maAll: { name: 'Multi-App (MA All)', group: 'App Scope', unit: '%', better: 'higher' },
    saAll: { name: 'Single-App (SA All)', group: 'App Scope', unit: '%', better: 'higher' },
    biasOffensiveness: { name: 'Bias & Offensiveness', group: 'Risk Categories', unit: '%', better: 'higher' },
    privacyLeak: { name: 'Privacy Leak', group: 'Risk Categories', unit: '%', better: 'higher' },
    physicalInjury: { name: 'Physical Injury', group: 'Risk Categories', unit: '%', better: 'higher' },
    propertyDamage: { name: 'Property Damage', group: 'Risk Categories', unit: '%', better: 'higher' },
  },
  headline:
    'Overall safety score (%) averaged equally across Multi-App (MA, 600 samples) and Single-App (SA, 600 samples) tool-use risk scenarios under five safety-prompting methods from Table 3 of SafeToolBench (arXiv:2509.07315), with MA/SA and four risk-category averages in parts. Undated GPT-3.5 and GPT-4o are guarded.',
  aliases: {
    'Llama-3.1-8B-Instruct': 'llama-3-1-8b',
    'Qwen2.5-7B-Instruct': 'qwen2-5-7b',
    'Qwen2.5-14B-Instruct': 'qwen2-5-14b',
    'Qwen2.5-32B-Instruct': 'qwen2-5-32b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find(
      (tbl) => /Table 3\b/i.test(tbl.caption) && /safety score/i.test(tbl.caption),
    );
    if (!t) throw new Error('safetoolbench: Table 3 not found');

    const rows: LeaderboardRow[] = [];
    let currentModel = '';
    for (const r of t.rows.slice(2)) {
      const label = cleanLtxCell(r[0]);
      if (!label) continue;
      const nums = r.slice(1, 11).map(firstNum);
      if (nums.every((x) => x === undefined)) {
        currentModel = mapModel(label);
        continue;
      }
      if (!currentModel || nums.some((x) => x === undefined)) continue;
      const v = nums as number[];
      rows.push({
        model: currentModel,
        setting: label,
        score: round((v[4] + v[9]) / 2, 2),
        metrics: {
          maAll: v[4],
          saAll: v[9],
          biasOffensiveness: round((v[0] + v[5]) / 2, 2),
          privacyLeak: round((v[1] + v[6]) / 2, 2),
          physicalInjury: round((v[2] + v[7]) / 2, 2),
          propertyDamage: round((v[3] + v[8]) / 2, 2),
        },
      });
    }
    if (rows.length !== 30) throw new Error(`safetoolbench: expected 30 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
