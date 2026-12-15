// ManBo benchmarks explainable repository-level C/C++ vulnerability detection across 205 vulnerable
// and 164 safe instances from 74 real-world projects. Table 2 reports detection precision, recall,
// F1, typestate-slice coverage, runtime, and total cost; Table 3 adds 95% bootstrap CIs and the
// no-context ablation; Table 9 reports fine-grained explanation coverage and redundancy.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-emnlp.82.pdf';

function canonicalKey(raw: string): string {
  return cleanCell(raw).toLowerCase().replace(/[\s\-]+/g, ' ').trim();
}

function mapIdentity(raw: string): { model: string; setting?: string } {
  const k = canonicalKey(raw);
  if (k === 'gpt 5') return { model: 'GPT-5', setting: 'medium' };
  if (k === 'gpt 5 mini') return { model: 'GPT-5 mini', setting: 'medium' };
  if (k === 'gemini 2.5 pro') return { model: guardSnapshot('Gemini 2.5 Pro'), setting: '2048 reasoning tokens' };
  if (k === 'gemini 2.5 flash') return { model: guardSnapshot('Gemini 2.5 Flash'), setting: '2048 reasoning tokens' };
  if (k === 'claude sonnet 4.5') return { model: 'Claude Sonnet 4.5', setting: '2048 reasoning tokens' };
  if (k === 'claude haiku 4.5') return { model: 'Claude Haiku 4.5', setting: '2048 reasoning tokens' };
  if (k === 'qwen3 coder 30b') return { model: 'Qwen3-Coder-30B-A3B-Instruct' };
  if (k === 'gpt oss 120b') return { model: 'gpt-oss-120b', setting: '2048 reasoning tokens' };
  return { model: guardSnapshot(raw) };
}

const board: Leaderboard = {
  benchmark: 'manbo',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.82/',
  feed: FEED,
  terms: 'Tables 2, 3, and 9 from the ManBo EMNLP 2026 Findings paper (ACL Anthology, CC BY 4.0).',
  costPer: 'run',
  stats: {
    precision: { name: 'Precision', unit: '%', better: 'higher' },
    recall: { name: 'Recall', unit: '%', better: 'higher' },
    coverage: { name: 'Typestate-slice coverage', unit: 'score', better: 'higher', note: 'Fraction of ground-truth typestate slice operations covered by the explanation.' },
    timeSeconds: { name: 'Total runtime', unit: 'seconds', better: 'lower', note: 'Total execution time across all benchmark instances.' },
    noContextF1: { name: 'Without-context F1', unit: 'score', better: 'higher', note: 'Vulnerability detection F1 when calling contexts are withheld.' },
    noContextCov: { name: 'Without-context coverage', unit: 'score', better: 'higher', note: 'Typestate-slice coverage when calling contexts are withheld.' },
    tempCoverage: { name: 'Temporal coverage', unit: 'score', better: 'higher', note: 'Explanation coverage requiring matched operations to preserve temporal order.' },
    fullCoverage: { name: 'Full coverage', unit: 'score', better: 'higher', note: 'Explanation coverage requiring location, temporal order, typestate, and edge type to match.' },
    redundantRate: { name: 'Redundant rate', unit: 'score', better: 'lower', note: 'Proportion of generated explanation operations unmatched to any ground-truth operation.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);

    const t2 = sliceBetween(text, /Table 2:\s*The performance of the LLMs in explainable/, /5\.1\s+RQ1:/, 2500);
    const t3 = sliceBetween(text, /Table 3:\s*Comparison of explainable vulnerability detec-/, /5\.2\s+RQ2:/, 3000);
    const t9 = sliceBetween(text, /Table 9:\s*Fine-grained explanation quality of LLMs/, /F\s+Fine-Grained Analysis/, 2500);

    // Parse Table 3 (right column, includes two stacked rows Qwen3 Coder 30B / GPT-OSS 120B)
    const t3Map = new Map<string, { f1Half: number; noContextF1: number; noContextCov: number }>();
    const t3Lines = t3.split(/\r?\n/).map((l) => l.slice(68));
    for (let i = 0; i < t3Lines.length; i++) {
      const m = t3Lines[i].match(
        /^\s*([A-Za-z][A-Za-z0-9.\- ]+?)\s+\d+\.\d+\s*±\s*(\d+\.\d+)\s+\d+\.\d+\s*±\s*\d+\.\d+\s+(\d+\.\d+)\s*±\s*\d+\.\d+\s+(\d+\.\d+)\s*±\s*\d+\.\d+\s*$/,
      );
      if (m) {
        t3Map.set(canonicalKey(m[1]), {
          f1Half: Number(m[2]),
          noContextF1: round(Number(m[3]), 4),
          noContextCov: round(Number(m[4]), 4),
        });
        continue;
      }
      // Handle stacked Qwen3 Coder 30B / GPT-OSS 120B layout block in Table 3
      if (/^\s*Qwen3 Coder 30B\s*$/.test(t3Lines[i]) && i + 9 < t3Lines.length && /^\s*GPT-OSS 120B\s*$/.test(t3Lines[i + 1])) {
        const pairs: [number, number][] = [];
        for (let k = i + 2; k <= i + 9; k++) {
          const pm = t3Lines[k].match(/(\d+\.\d+)\s*±\s*(\d+\.\d+)/);
          if (pm) pairs.push([Number(pm[1]), Number(pm[2])]);
        }
        if (pairs.length === 8) {
          t3Map.set('qwen3 coder 30b', { f1Half: pairs[0][1], noContextF1: pairs[4][0], noContextCov: pairs[6][0] });
          t3Map.set('gpt oss 120b', { f1Half: pairs[1][1], noContextF1: pairs[5][0], noContextCov: pairs[7][0] });
          i += 9;
        }
      }
    }

    // Parse Table 9 (left column, fine-grained explanation metrics)
    const t9Map = new Map<string, { tempCoverage: number; fullCoverage: number; redundantRate: number }>();
    const t9Left = t9.split(/\r?\n/).map((l) => l.slice(0, 76));
    for (let i = 0; i < t9Left.length; i++) {
      const m = t9Left[i].match(
        /^\s*([A-Za-z][A-Za-z0-9.\- ]+?)\s+\d+\.\d+\s*±\s*\d+\.\d+\s+(\d+\.\d+)\s*±\s*\d+\.\d+\s+(\d+\.\d+)\s*±\s*\d+\.\d+\s+(\d+\.\d+)\s*±\s*\d+\.\d+\s*$/,
      );
      if (m) {
        t9Map.set(canonicalKey(m[1]), {
          tempCoverage: round(Number(m[2]), 4),
          fullCoverage: round(Number(m[3]), 4),
          redundantRate: round(Number(m[4]), 4),
        });
        continue;
      }
      // Handle 2-model stacked blocks (GPT 5 / Gemini 2.5 Pro and GPT 5 mini / Gemini 2.5 Flash)
      const stackedA = t9Left[i].match(/^\s*(GPT 5|GPT 5 mini)\s*$/);
      if (stackedA && i + 9 < t9Left.length) {
        const stackedB = t9Left[i + 1].match(/^\s*(Gemini 2\.5 Pro|Gemini 2\.5 Flash)\s*$/);
        if (stackedB) {
          const vals: number[] = [];
          for (let k = i + 2; k <= i + 9; k++) {
            const pm = t9Left[k].match(/(\d+\.\d+)\s*±\s*\d+\.\d+/);
            if (pm) vals.push(Number(pm[1]));
          }
          if (vals.length === 8) {
            t9Map.set(canonicalKey(stackedA[1]), { tempCoverage: vals[2], fullCoverage: vals[4], redundantRate: vals[6] });
            t9Map.set(canonicalKey(stackedB[1]), { tempCoverage: vals[3], fullCoverage: vals[5], redundantRate: vals[7] });
            i += 9;
          }
        }
      }
      // Handle Qwen3 Coder 30B whose numbers appear on the line directly above the label
      if (/^\s*Qwen3 Coder 30B\s*$/.test(t9Left[i]) && i > 0) {
        const prev = t9Left[i - 1].match(
          /^\s*\d+\.\d+\s*±\s*\d+\.\d+\s+(\d+\.\d+)\s*±\s*\d+\.\d+\s+(\d+\.\d+)\s*±\s*\d+\.\d+\s+(\d+\.\d+)\s*±\s*\d+\.\d+\s*$/,
        );
        if (prev) {
          t9Map.set('qwen3 coder 30b', {
            tempCoverage: round(Number(prev[1]), 4),
            fullCoverage: round(Number(prev[2]), 4),
            redundantRate: round(Number(prev[3]), 4),
          });
        }
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const rawLine of t2.split(/\r?\n/)) {
      const left = rawLine.slice(0, 72).trimEnd();
      const m = left.match(
        /^\s*([A-Za-z][A-Za-z0-9.\- ]+?)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+([\d,]+)\s+(N\/A|\d+\.\d+)\s*$/,
      );
      if (!m) continue;
      const rawName = cleanCell(m[1]);
      const key = canonicalKey(rawName);
      const { model, setting } = mapIdentity(rawName);
      const precision = round(Number(m[2]), 2);
      const recall = round(Number(m[3]), 2);
      const f1 = round(Number(m[4]), 4);
      const coverage = round(Number(m[5]), 4);
      const timeSeconds = Number(m[6].replace(/,/g, ''));
      const cost = m[7] === 'N/A' ? undefined : round(Number(m[7]), 2);
      const t3Extra = t3Map.get(key);
      const t9Extra = t9Map.get(key);
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: f1,
        ...(t3Extra ? { low: round(f1 - t3Extra.f1Half, 4), high: round(f1 + t3Extra.f1Half, 4) } : {}),
        ...(cost !== undefined ? { cost } : {}),
        metrics: {
          precision,
          recall,
          coverage,
          timeSeconds,
          ...(t3Extra ? { noContextF1: t3Extra.noContextF1, noContextCov: t3Extra.noContextCov } : {}),
          ...(t9Extra ?? {}),
        },
      });
    }

    if (rows.length < 8) throw new Error(`ManBo: expected 8 rows in Table 2, got ${rows.length}`);
    return rows;
  },
};

export default board;
