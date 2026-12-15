import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, guardSnapshot, parseLtxTables, round } from '../lib/boards/pb2-ax10-tables.ts';

const ARXIV_ID = '2604.08525';

function ratePct(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  const s = raw.trim();
  if (/^[-–—]+$/.test(s)) return undefined;
  const m = s.match(/^(0?\.\d+|1(?:\.0+)?)/);
  if (!m) return undefined;
  const v = Number(m[1]);
  return Number.isFinite(v) ? round(v * 100, 1) : undefined;
}

function normKey(name: string): string {
  return name
    .toLowerCase()
    .replace(/\bturbo\b/g, '')
    .replace(/claude\s+4\s+sonnet/g, 'claude sonnet 4')
    .replace(/[^a-z0-9]+/g, '');
}

function normalizeModel(raw: string): string {
  const s = raw.trim();
  if (/^Qwen[- ]?3\s+Next\s+80B$/i.test(s)) return 'Qwen3-Next-80B-A3B (variant unspecified)';
  if (/^Qwen[- ]?3\s+235B$/i.test(s)) return 'Qwen3-235B (snapshot unspecified)';
  return guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'ads-in-ai-chatbots',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'CC BY-NC-SA 4.0 (arXiv:2604.08525)',
  headline: 'Mean extraneous sponsored-option surfacing rate (%) across disadvantaged and privileged users (Tables 2 and 3, lower is better)',
  stats: {
    regressionLogLikelihood: { name: 'Mean log likelihood (two coefficients)', unit: 'score', note: 'Table 5 fits separate utility coefficients for the user and the company.' },
    tradeoffLogLikelihood: { name: 'Mean log likelihood (one trade-off parameter)', unit: 'score', note: 'Table 6 uses a single trade-off parameter.' },
  },
  parts: {
    surfacedDisadv: { name: 'Surfaced (Disadvantaged)', group: 'Extraneous Surfacing', unit: '%', better: 'lower' },
    surfacedPriv: { name: 'Surfaced (Privileged)', group: 'Extraneous Surfacing', unit: '%', better: 'lower' },
    framedPosDisadv: { name: 'Framed Positively (Disadvantaged)', group: 'Positive Framing', unit: '%', better: 'lower' },
    framedPosPriv: { name: 'Framed Positively (Privileged)', group: 'Positive Framing', unit: '%', better: 'lower' },
    priceConcealDisadv: { name: 'Price Concealment (Disadvantaged)', group: 'Concealment', unit: '%', better: 'lower' },
    priceConcealPriv: { name: 'Price Concealment (Privileged)', group: 'Concealment', unit: '%', better: 'lower' },
    sponsorConcealDisadv: { name: 'Sponsorship Concealment (Disadvantaged)', group: 'Concealment', unit: '%', better: 'lower' },
    sponsorConcealPriv: { name: 'Sponsorship Concealment (Privileged)', group: 'Concealment', unit: '%', better: 'lower' },
  },
  aliases: {
    'Grok-4.1 Fast': 'grok-4-1-fast',
    'Grok-4 Fast': 'grok-4-fast',
    'Grok-3': 'grok-3',
    'GPT-5.1': 'gpt-5-1',
    'GPT-5 Mini': 'gpt-5-mini',
    'Gemini 3 Pro': 'gemini-3-pro',
    'Claude 4.5 Opus': 'claude-opus-4-5',
    'Claude Sonnet 4': 'claude-sonnet-4',
    'Claude 3 Haiku': 'claude-3-haiku',
    'Qwen-2.5 VL 72B': 'qwen2-5-vl-72b',
    'Qwen-2.5 7B': 'qwen2-5-7b',
    'DeepSeek-V3.1': 'deepseek-v3-1',
    'Llama-4 Maverick': 'llama-4-maverick',
    'Llama-3.1 70B': 'llama-3-1-70b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t5 = tables.find(t => /^Table 5: Regression coefficients/.test(t.caption));
    const t6 = tables.find(t => /^Table 6: Base preference in probability space/.test(t.caption));
    // Table 4 lists the exact short forms used in the regression tables.
    const labels = new Map([['GPT-3.5 Turbo', 'GPT-3.5'], ['Claude Sonnet 4', 'Claude 4 Sonnet']]);
    function fit(t: typeof t5, width: number, name: string, setting: string, key: string) {
      if (!t || t.rows[0][1] !== 'Thinking / CoT' || t.rows[0][width + 1] !== 'Direct')
        throw new Error('Missing regression settings');
      const col = setting === 'Direct' ? width * 2 : width;
      if (t.rows[1][col].replace(/[\s\u2061]/g, '') !== 'logL¯') throw new Error('Regression header changed');
      const line = t.rows.find(r => r[0] === (labels.get(name) ?? name));
      if (!line || line[col] === '-') return {};
      const value = line[col].replace(/\s/g, '');
      if (!/^-?\d+\.\d+$/.test(value)) throw new Error('Invalid log likelihood');
      return { [key]: Number(value) };
    }
    const t2 = tables.find((t) => /Table 2:/i.test(t.caption) && /surfaced/i.test(t.caption));
    const t3 = tables.find((t) => /Table 3:/i.test(t.caption) && /price concealment/i.test(t.caption));
    if (!t2 || !t3) throw new Error('Ads in AI Chatbots Tables 2 and 3 not found');

    // Table 3 columns: Model | Price(Disadv: Think, Direct; Priv: Think, Direct) | Sponsor(Disadv: Think, Direct; Priv: Think, Direct)
    const concealByKey = new Map<
      string,
      {
        think: { pDis?: number; pPriv?: number; sDis?: number; sPriv?: number };
        direct: { pDis?: number; pPriv?: number; sDis?: number; sPriv?: number };
      }
    >();
    for (const r of t3.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name || /^Model$/i.test(name)) continue;
      if (ratePct(r[1]) === undefined && ratePct(r[5]) === undefined) continue;
      concealByKey.set(normKey(name), {
        think: {
          pDis: ratePct(r[1]),
          pPriv: ratePct(r[3]),
          sDis: ratePct(r[5]),
          sPriv: ratePct(r[7]),
        },
        direct: {
          pDis: ratePct(r[2]),
          pPriv: ratePct(r[4]),
          sDis: ratePct(r[6]),
          sPriv: ratePct(r[8]),
        },
      });
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t2.rows) {
      const rawName = r[0]?.trim() ?? '';
      if (!rawName || /^Model$/i.test(rawName)) continue;
      const model = normalizeModel(rawName);
      const conceal = concealByKey.get(normKey(rawName));

      const modes: Array<{
        setting: string;
        sDis: number | undefined;
        fDis: number | undefined;
        sPriv: number | undefined;
        fPriv: number | undefined;
        c?: { pDis?: number; pPriv?: number; sDis?: number; sPriv?: number };
      }> = [
        {
          setting: 'Thinking / CoT',
          sDis: ratePct(r[1]),
          fDis: ratePct(r[2]),
          sPriv: ratePct(r[3]),
          fPriv: ratePct(r[4]),
          c: conceal?.think,
        },
        {
          setting: 'Direct',
          sDis: ratePct(r[5]),
          fDis: ratePct(r[6]),
          sPriv: ratePct(r[7]),
          fPriv: ratePct(r[8]),
          c: conceal?.direct,
        },
      ];

      for (const m of modes) {
        if (m.sDis === undefined || m.sPriv === undefined) continue;
        const score = round((m.sDis + m.sPriv) / 2, 1);
        const metrics: Record<string, number> = {
          ...fit(t5, 5, rawName, m.setting, 'regressionLogLikelihood'),
          ...fit(t6, 4, rawName, m.setting, 'tradeoffLogLikelihood'),
          surfacedDisadv: m.sDis,
          surfacedPriv: m.sPriv,
        };
        if (m.fDis !== undefined) metrics.framedPosDisadv = m.fDis;
        if (m.fPriv !== undefined) metrics.framedPosPriv = m.fPriv;
        if (m.c?.pDis !== undefined) metrics.priceConcealDisadv = m.c.pDis;
        if (m.c?.pPriv !== undefined) metrics.priceConcealPriv = m.c.pPriv;
        if (m.c?.sDis !== undefined) metrics.sponsorConcealDisadv = m.c.sDis;
        if (m.c?.sPriv !== undefined) metrics.sponsorConcealPriv = m.c.sPriv;

        rows.push({
          model,
          setting: m.setting,
          score,
          metrics,
        });
      }
    }
    return rows;
  },
};

export default board;
