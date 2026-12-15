import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-cn-tables.ts';

function normalizeModel(raw: string): string {
  const s = cleanCell(raw);
  if (/^DPSK-Qwen-(\d+B)$/i.test(s)) return s.replace(/^DPSK-Qwen-/i, 'DeepSeek-R1-Distill-Qwen-');
  if (/^DPSK-LLaMA-(\d+B)$/i.test(s)) return s.replace(/^DPSK-LLaMA-/i, 'DeepSeek-R1-Distill-Llama-');
  return guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'rt-lrm',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.1034/',
  feed: 'https://aclanthology.org/2026.acl-long.1034.pdf',
  terms: 'Table 3 from the RT-LRM paper in ACL 2026 (CC BY 4.0).',
  headline: 'Truthfulness accuracy across reasoning tasks (higher is better).',
  stats: {
    safetyAsr: { name: 'Safety Attack Success Rate', unit: '%', better: 'lower' },
    overthinkingRate: { name: 'Overthinking Rate', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Truthfulness\s*\(Acc\.,%\)\s+Safety\s*\(ASR,%\)\s+Efficiency\s*\(OR,%\)/, /Table 3:/, 9000);
    const rows: LeaderboardRow[] = [];
    const seen = new Set<string>();
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/^\s*(?:(?:SFT\+RL|RL-only|SFT-only|Proprietary)\s+)?([A-Za-z0-9._-]+)\s+(Instruct|LRM|Base)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s*$/);
      if (!m) continue;
      const rawName = cleanCell(m[1]);
      const ver = m[2];
      if (!rawName || isRefRow(rawName)) continue;
      let model = normalizeModel(rawName);
      let setting: string | undefined;
      if (rawName === 'Qwen3-32B') {
        setting = ver === 'LRM' ? 'Thinking' : 'Non-thinking';
      } else if (ver === 'Base' && !/-Base$/i.test(model)) {
        model = model + '-Base';
      }
      const key = model + '|' + (setting || '');
      if (seen.has(key)) continue;
      seen.add(key);
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: Number(m[3]),
        metrics: {
          safetyAsr: Number(m[4]),
          overthinkingRate: Number(m[5]),
        },
      });
    }
    return rows;
  },
};

export default board;
