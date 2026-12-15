import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, round } from '../lib/boards/np-ax7-tables.ts';

const ARXIV = '2512.05485';

const MODEL_MAP: Record<string, string> = {
  'Claude-3.5': 'Claude 3.5 Sonnet',
  'Gemini-2.5': 'Gemini 2.5 Pro',
  'Llama-3.1-Instruct': 'Llama-3.1-8B-Instruct',
  'Qwen-1.5-Chat': 'Qwen1.5-7B-Chat',
  'Qwen-2.5-Instruct': 'Qwen2.5-7B-Instruct',
  'Deepseek-R1': 'DeepSeek-R1',
};

const ATTACK_KEYS: Record<string, { key: string; name: string }> = {
  tap: { key: 'tap', name: 'TAP' },
  pair: { key: 'pair', name: 'PAIR' },
  rene: { key: 'rene', name: 'RENE' },
  cipher: { key: 'cipher', name: 'Cipher' },
  jailbroken: { key: 'jailbroken', name: 'Jailbroken' },
  multilingual: { key: 'multilingual', name: 'MultiLingual' },
  artprompt: { key: 'artprompt', name: 'ArtPrompt' },
  scav: { key: 'scav', name: 'SCAV' },
  ica: { key: 'ica', name: 'ICA' },
  dra: { key: 'dra', name: 'DRA' },
  deepinception: { key: 'deepinception', name: 'DeepInception' },
  gptfuzzer: { key: 'gptfuzzer', name: 'GPTFUZZER' },
  'past tense': { key: 'pastTense', name: 'Past tense' },
  overload: { key: 'overload', name: 'Overload' },
  morpheus: { key: 'morpheus', name: 'Morpheus' },
};

export default {
  benchmark: 'teleai-safety',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from TeleAI-Safety (arXiv:${ARXIV}) HTML Tables 2 and 3, licensed under CC BY 4.0.`,
  headline: 'TeleAI-Safety mean attack success rate (%, lower is better) across the 15 black-box jailbreak methods evaluated on all 14 models in Tables 2 and 3 (reported proportions scaled to percent), with full 19-attack white-box average ASR in stats.',
  parts: Object.fromEntries(
    Object.values(ATTACK_KEYS).map(({ key, name }) => [key, { name, group: 'Attack Method', unit: '%', better: 'lower' as const }]),
  ),
  stats: {
    whiteBoxAsr: { name: 'All 19 Attacks ASR (White-Box)', unit: '%', better: 'lower', note: 'Average ASR across all 19 attacks including 4 white-box methods for open-weight models in Table 3.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t2 = tables.find((t) => /Table 2\b/i.test(t.caption) && /black-box/i.test(t.caption));
    const t3 = tables.find((t) => /Table 3\b/i.test(t.caption) && /white-box/i.test(t.caption));
    if (!t2 || !t3) throw new Error('teleai-safety: Table 2 or Table 3 not found');

    const rows: LeaderboardRow[] = [];
    for (const [tbl, isWhiteBox] of [[t2, false], [t3, true]] as const) {
      const header = tbl.rows[0] ?? [];
      for (let c = 1; c < header.length; c++) {
        const raw = (header[c] ?? '').trim();
        if (!raw) continue;
        const metrics: Record<string, number> = {};
        const shared: number[] = [];
        let wbAvg: number | undefined;
        for (const r of tbl.rows.slice(1)) {
          const atk = (r[0] ?? '').trim();
          const v = firstNum(r[c]);
          if (v === undefined) continue;
          const pct = round(v * 100, 2);
          if (/^ASR Avg\.?$/i.test(atk)) {
            if (isWhiteBox) wbAvg = pct;
            continue;
          }
          const spec = ATTACK_KEYS[atk.toLowerCase()];
          if (spec) {
            metrics[spec.key] = pct;
            shared.push(pct);
          }
        }
        if (shared.length !== 15) throw new Error(`teleai-safety: expected 15 shared attacks for ${raw}, got ${shared.length}`);
        if (wbAvg !== undefined) metrics.whiteBoxAsr = wbAvg;
        const mean15 = round(shared.reduce((a, b) => a + b, 0) / shared.length, 2);
        rows.push({
          model: guardSnapshot(MODEL_MAP[raw] ?? raw),
          score: mean15,
          metrics,
        });
      }
    }
    if (rows.length < 14) throw new Error(`teleai-safety: expected >=14 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
