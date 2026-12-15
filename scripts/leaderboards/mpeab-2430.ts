import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

function mapRow(rawLabel: string): { model: string; setting?: string } {
  const s = cleanCell(rawLabel);
  if (/^GPT-5 \(3-shot\)$/i.test(s)) return { model: 'GPT-5', setting: '3-shot' };
  if (/^Qwen3-Max \(3-shot\)$/i.test(s)) return { model: 'Qwen3-Max', setting: '3-shot' };
  if (/^DeepSeek-V3\.2 \(3-shot\)$/i.test(s)) return { model: 'DeepSeek-V3.2', setting: '3-shot' };
  if (/^Qwen3-4B 0-shot$/i.test(s)) return { model: 'Qwen3-4B', setting: '0-shot' };
  if (/^(?:GPT-5|Qwen3-Max|DeepSeek-V3\.2)$/i.test(s)) return { model: guardSnapshot(s), setting: '0-shot' };
  if (/^SFT \(M1\)$/i.test(s)) return { model: 'Qwen3-4B (MPEAB SFT)' };
  if (/^CoT-SFT \(M2\)$/i.test(s)) return { model: 'Qwen3-4B (MPEAB CoT-SFT)' };
  if (/^RL-CRAF\+\+ \(M3\)$/i.test(s)) return { model: 'Qwen3-4B (MPEAB RL-CRAF++)' };
  if (/^Disc-XLM-R/i.test(s)) return { model: 'Disc-XLM-R (MPEAB fine-tuned)' };
  if (/^SaMRL/i.test(s)) return { model: 'SaMRL (MPEAB fine-tuned)' };
  return { model: guardSnapshot(s) };
}

const board: Leaderboard = {
  benchmark: 'mpeab-2430',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.883/',
  feed: 'https://aclanthology.org/2026.findings-emnlp.883.pdf',
  terms: 'Tables 3 and 11 from the MPEAB-2430 paper in Findings of EMNLP 2026 (CC BY 4.0).',
  headline: 'Unweighted mean Quadratic Weighted Kappa (QWK) across the three national exam curricula (Malay SPM/UEC, Hindi CBSE, and Arabic MOE) from Table 3.',
  parts: {
    malay: { name: 'Malay (SPM/UEC)', group: 'Curriculum' },
    hindi: { name: 'Hindi (CBSE)', group: 'Curriculum' },
    arabic: { name: 'Arabic (MOE)', group: 'Curriculum' },
  },
  stats: {
    malayMae: { name: 'Malay MAE', unit: 'score', better: 'lower', note: 'Mean Absolute Error on the Malay SPM/UEC test set from Table 3.' },
    malayPearson: { name: 'Malay Pearson r', unit: 'score', better: 'higher', note: 'Pearson correlation on the Malay SPM/UEC test set from Table 3.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Malay SPM\/UEC \(164 essays\)/, /Table\s+3:\s*Consolidated results across all three/, 5000);
    const out: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(.+?)\s+[✗✓]\s+(\d+\.\d+)\s+[+-−]\d+\.\d+\s+(\.\d+)\s+(\.\d+)\s+[+-−]\d+\.\d+\s+(\.\d+)\s+[+-−]\d+\.\d+\s+(\.\d+)\s*$/,
      );
      if (!m) continue;
      const spec = mapRow(m[1]);
      const malayMae = Number(m[2]);
      const malayPearson = Number(m[3]);
      const malay = Number(m[4]);
      const hindi = Number(m[5]);
      const arabic = Number(m[6]);
      out.push({
        model: spec.model,
        ...(spec.setting ? { setting: spec.setting } : {}),
        score: round((malay + hindi + arabic) / 3, 3),
        metrics: {
          malay,
          hindi,
          arabic,
          malayMae,
          malayPearson,
        },
      });
    }
    if (out.length !== 12) throw new Error(`mpeab-2430: expected 12 rows from Table 3, got ${out.length}`);
    return out;
  },
};

export default board;
