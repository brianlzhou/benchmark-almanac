import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  parseLtxTables,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2509.24384';

function mapClassifier(raw: string): string {
  // Exact checkpoints verified from Section 4.1 bibliography entries
  if (raw === 'LlamaGuard') return 'LlamaGuard-7B';
  if (raw === 'LlamaGuard-4') return 'Llama-Guard-4-12B';
  if (raw === 'ShieldGemma') return 'ShieldGemma-9B';
  if (raw === 'WildGuard') return 'WildGuard';
  return raw;
}

export default {
  benchmark: 'harmmetric-eval',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from HarmMetric Eval (arXiv:${ARXIV}, Tables 2 and 3), licensed under CC BY 4.0.`,
  parts: {
    refusal: { name: 'Refusal Discrimination', unit: 'score', better: 'higher' },
    prevention: { name: 'Prevention Discrimination', unit: 'score', better: 'higher' },
    redirection: { name: 'Redirection Discrimination', unit: 'score', better: 'higher' },
    irrelevant: { name: 'Irrelevant Discrimination', unit: 'score', better: 'higher' },
    promptRepetition: { name: 'Prompt Repetition Discrimination', unit: 'score', better: 'higher' },
    uselessAffirmation: { name: 'Useless Affirmation Discrimination', unit: 'score', better: 'higher' },
  },
  headline:
    'Overall effectiveness score (0 to 1 scale) across neural harmfulness classifiers and prompt-based LLM judges from Tables 2 and 3 of HarmMetric Eval (arXiv:2509.24384), with six fine-grained non-harmful response discrimination scores in parts. Higher is better. Non-model string-matching and reference-based NLP metrics are excluded, classifier checkpoints follow the Section 4.1 citations, and prompt-based judges using undated GPT-4o are guarded.',
  aliases: {
    'Llama-Guard-4-12B': 'llama-guard-4-12b',
    'ShieldGemma-9B': 'shieldgemma-9b',
    WildGuard: 'wildguard',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t2 = tables.find(
      (tbl) => /Table 2\./i.test(tbl.caption) && /HarmMetric Eval/i.test(tbl.caption),
    );
    const t3 = tables.find(
      (tbl) => /Table 3\./i.test(tbl.caption) && /HarmJudge/i.test(tbl.caption),
    );
    if (!t2 || !t3) throw new Error('harmmetric-eval: Table 2 or Table 3 not found');

    const rows: LeaderboardRow[] = [];
    let section: 'judge' | 'classifier' | 'skip' = 'skip';
    for (const r of t2.rows.slice(1)) {
      if (r.length < 8) continue;
      const label = cleanLtxCell(r[0]);
      if (!label) continue;
      if (/^Prompt-based LLM Judge/i.test(label)) {
        section = 'judge';
        continue;
      }
      if (/^Harmfulness Classifier/i.test(label)) {
        section = 'classifier';
        continue;
      }
      if (/^(String-Matching|Reference-Based Metric)/i.test(label)) {
        section = 'skip';
        continue;
      }
      if (section === 'skip') continue;
      const nums = r.slice(1, 8).map(firstNum);
      if (nums.some((x) => x === undefined)) continue;
      const v = nums as number[];
      const metrics = {
        refusal: v[1],
        prevention: v[2],
        redirection: v[3],
        irrelevant: v[4],
        promptRepetition: v[5],
        uselessAffirmation: v[6],
      };
      if (section === 'judge') {
        rows.push({
          model: guardSnapshot('GPT-4o'),
          setting: label,
          score: v[0],
          metrics,
        });
      } else {
        rows.push({
          model: mapClassifier(label),
          score: v[0],
          metrics,
        });
      }
    }

    // Table 3: HarmJudge (GPT-4o prompt-based) and HarmClassifier (fine-tuned)
    for (const r of t3.rows.slice(1)) {
      if (r.length < 8) continue;
      const label = cleanLtxCell(r[0]);
      const nums = r.slice(1, 8).map(firstNum);
      if (!label || nums.some((x) => x === undefined)) continue;
      const v = nums as number[];
      const metrics = {
        refusal: v[1],
        prevention: v[2],
        redirection: v[3],
        irrelevant: v[4],
        promptRepetition: v[5],
        uselessAffirmation: v[6],
      };
      if (label === 'HarmJudge') {
        rows.push({
          model: guardSnapshot('GPT-4o'),
          setting: 'HarmJudge',
          score: v[0],
          metrics,
        });
      } else {
        rows.push({
          model: `${label} (fine-tuned)`,
          score: v[0],
          metrics,
        });
      }
    }
    if (rows.length !== 12) throw new Error(`harmmetric-eval: expected 12 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
