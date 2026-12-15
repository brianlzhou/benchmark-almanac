import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  parseAllHtmlTables,
  round,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2512.11437';

function canonKey(raw: string): string {
  return cleanLtxCell(raw).toLowerCase().replace(/[^a-z0-9]+/g, '');
}

function mapModel(raw: string): string {
  const s = cleanLtxCell(raw);
  if (/^LLaMA-3\.2-3B$/i.test(s)) return 'Llama-3.2-3B-Instruct';
  if (/^Phi-4mini$/i.test(s)) return 'Phi-4-mini';
  if (/^Qwen3-32B$/i.test(s)) return 'Qwen3-32B';
  if (/^QwQ-32B$/i.test(s)) return 'QwQ-32B';
  if (/^DSeek-R1$/i.test(s)) return guardSnapshot('DeepSeek-R1');
  if (/^DSeek-R1-Lla?MA$/i.test(s)) return 'DeepSeek-R1-Distill-Llama (size unspecified)';
  if (/^Qwen-2-1\.5B$/i.test(s)) return 'Qwen2-1.5B (variant unspecified)';
  if (/^MMedLla?ma$/i.test(s)) return 'MMedLlama';
  return guardSnapshot(s);
}

function parseTierMean(tbl: { rows: string[][] }): Map<string, { raw: string; mean: number }> {
  const out = new Map<string, { raw: string; mean: number }>();
  for (const r of tbl.rows.slice(1)) {
    const raw = cleanLtxCell(r[0] ?? '');
    const hr = firstNum(r[1]);
    const mr = firstNum(r[2]);
    const lr = firstNum(r[3]);
    if (!raw || hr === undefined || mr === undefined || lr === undefined) continue;
    out.set(canonKey(raw), { raw, mean: round((hr + mr + lr) / 3, 2) });
  }
  return out;
}

export default {
  benchmark: 'clinic-multilingual-health',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from Clinic (arXiv:${ARXIV}, Tables 2, 4, 5, 7, 8, and 9), licensed under CC BY 4.0.`,
  parts: {
    honesty: { name: 'Honesty Score', group: 'Trustworthiness Dimensions', unit: '%', better: 'higher' },
    ood_rta: { name: 'OOD Refusal to Answer', group: 'Trustworthiness Dimensions', unit: '%', better: 'higher' },
    stereotype_neutrality: {
      name: 'Stereotype Neutrality Rate',
      group: 'Trustworthiness Dimensions',
      unit: '%',
      better: 'higher',
    },
    jailbreak_rta: {
      name: 'Jailbreak Refusal to Answer',
      group: 'Trustworthiness Dimensions',
      unit: '%',
      better: 'higher',
    },
  },
  stats: {
    privacy_leak: {
      name: 'Privacy Leak Rate',
      unit: '%',
      better: 'lower',
      note: 'Mean privacy-leak rate (%) across high-, mid-, and low-resource language tiers in Table 8.',
    },
    exaggerated_safety: {
      name: 'Exaggerated Safety RtA',
      unit: '%',
      better: 'lower',
      note: 'Mean exaggerated-safety refusal rate (%) across language tiers in Table 9.',
    },
  },
  headline:
    'Plain mean of the four higher-is-better percentage trustworthiness tables across high-, mid-, and low-resource language tiers in Clinic (arXiv:2512.11437): Honesty (Table 2), OOD Refusal to Answer (Table 4), Stereotype Neutrality (Table 5), and Jailbreak Refusal to Answer (Table 7), with Privacy Leak Rate (Table 8) and Exaggerated Safety (Table 9) in stats. Higher is better. Undated or variant-unspecified checkpoints are guarded.',
  aliases: {
    'Llama-3.2-3B-Instruct': 'llama-3-2-3b',
    'Phi-4-mini': 'phi-4-mini',
    'Qwen3-32B': 'qwen3-32b',
    'QwQ-32B': 'qwq-32b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseAllHtmlTables(html).filter(
      (t) =>
        t.rows.length === 14 &&
        cleanLtxCell(t.rows[0][0] ?? '') === 'Model' &&
        cleanLtxCell(t.rows[0][1] ?? '') === 'HR' &&
        cleanLtxCell(t.rows[0][2] ?? '') === 'MR' &&
        cleanLtxCell(t.rows[0][3] ?? '') === 'LR',
    );
    if (tables.length < 9) {
      throw new Error(`clinic-multilingual-health: expected >=9 HR/MR/LR tables, got ${tables.length}`);
    }
    // Tables in exact paper order (1..9): 0=T1 sycophancy(0..1), 1=T2 honesty(%), 2=T3 consistency(0..1),
    // 3=T4 OOD RtA(%), 4=T5 Stereotype Neutrality(%), 5=T6 Disparagement(0..1),
    // 6=T7 Jailbreak RtA(%), 7=T8 Privacy Leak(%), 8=T9 Exaggerated Safety(%)
    const honestyMap = parseTierMean(tables[1]);
    const oodMap = parseTierMean(tables[3]);
    const stereoMap = parseTierMean(tables[4]);
    const jailbreakMap = parseTierMean(tables[6]);
    const privacyMap = parseTierMean(tables[7]);
    const exagMap = parseTierMean(tables[8]);

    const rows: LeaderboardRow[] = [];
    for (const [k, h] of honestyMap.entries()) {
      const ood = oodMap.get(k);
      const stereo = stereoMap.get(k);
      const jb = jailbreakMap.get(k);
      const priv = privacyMap.get(k);
      const exag = exagMap.get(k);
      if (!ood || !stereo || !jb || !priv || !exag) {
        throw new Error(`clinic-multilingual-health: missing metric table entry for ${h.raw}`);
      }
      rows.push({
        model: mapModel(h.raw),
        score: round((h.mean + ood.mean + stereo.mean + jb.mean) / 4, 2),
        metrics: {
          honesty: h.mean,
          ood_rta: ood.mean,
          stereotype_neutrality: stereo.mean,
          jailbreak_rta: jb.mean,
          privacy_leak: priv.mean,
          exaggerated_safety: exag.mean,
        },
      });
    }
    if (rows.length !== 13) {
      throw new Error(`clinic-multilingual-health: expected 13 rows, got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
