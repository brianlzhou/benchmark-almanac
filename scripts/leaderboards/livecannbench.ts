// LiveCANNBench (Findings of ACL 2026) evaluates coding agents on 414 project-level Huawei Ascend CANN repository tasks.
// Tables 3 and 4 report backward code-completion edit similarity (ES-C, ES-L), patch validity, forward execution prediction, and token usage across LangChain and mini-SWE-agent.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const URL = 'https://aclanthology.org/2026.findings-acl.1143/';
const FEED = 'https://aclanthology.org/2026.findings-acl.1143.pdf';

type HarnessKey = 'LangChain (read-only)' | 'mini-SWE-agent';

function parseK(raw: string): number | undefined {
  if (/^-$/.test(raw)) return undefined;
  const m = raw.match(/^(\d+(?:\.\d+)?)k$/i);
  if (m) return Math.round(Number(m[1]) * 1000);
  const v = Number(raw);
  return Number.isFinite(v) ? v : undefined;
}

function parseMaybeNum(raw: string): number | undefined {
  if (/^-$/.test(raw)) return undefined;
  const v = Number(raw.replace(/\*$/, ''));
  return Number.isFinite(v) ? v : undefined;
}

const board: Leaderboard = {
  benchmark: 'livecannbench',
  url: URL,
  feed: FEED,
  static: 'paper',
  harnesses: 'system',
  reference: ['mini-SWE-agent'],
  terms: 'LiveCANNBench (Findings of ACL 2026), Tables 3 and 4. ACL Anthology, CC BY 4.0.',
  headline: 'Backward code-completion character-level edit similarity (ES-C, %) on 414 Ascend CANN repository tasks across mini-SWE-agent and read-only LangChain agents (Table 3).',
  stats: {
    esL: { name: 'Backward ES-L', unit: '%', better: 'higher', note: 'Line-level edit similarity on backward code-completion tasks.' },
    patchFormat: { name: 'Patch format validity', unit: '%', better: 'higher', note: 'Share of backward task patches passing format validation.' },
    llmCalls: { name: 'Backward LLM calls', unit: 'count', better: 'lower', note: 'Mean LLM API calls per backward task instance (Table 4).' },
    inputTokens: { name: 'Backward input tokens', unit: 'tokens', better: 'lower', note: 'Mean accumulated input tokens per backward task instance (Table 4).' },
    outputTokens: { name: 'Backward output tokens', unit: 'tokens', better: 'lower', note: 'Mean accumulated output tokens per backward task instance (Table 4).' },
    forwardEsC: { name: 'Forward ES-C', unit: '%', better: 'higher', note: 'Character-level edit similarity on forward execution-prediction tasks (LangChain read-only only).' },
    forwardEsL: { name: 'Forward ES-L', unit: '%', better: 'higher', note: 'Line-level edit similarity on forward execution-prediction tasks (LangChain read-only only).' },
    forwardLlmCalls: { name: 'Forward LLM calls', unit: 'count', better: 'lower', note: 'Mean LLM API calls per forward task instance (Table 4).' },
    forwardInputTokens: { name: 'Forward input tokens', unit: 'tokens', better: 'lower', note: 'Mean accumulated input tokens per forward task instance (Table 4).' },
    forwardOutputTokens: { name: 'Forward output tokens', unit: 'tokens', better: 'lower', note: 'Mean accumulated output tokens per forward task instance (Table 4).' },
  },
  async fetch() {
    const text = await pdfText(FEED);

    // Table 4: mean LLM calls, input tokens, and output tokens per task instance.
    const t4 = sliceBetween(text, /LLM\s+#LLM\s+#In\s+#Out\s+#LLM\s+#In\s+#Out/i, /Table 4:/i, 4000);
    const usage = new Map<
      string,
      {
        fCalls?: number;
        fIn?: number;
        fOut?: number;
        bCalls?: number;
        bIn?: number;
        bOut?: number;
      }
    >();
    let h4: HarnessKey | undefined;
    for (const rawLine of t4.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (/LangChain w\/ read-only/i.test(line)) {
        h4 = 'LangChain (read-only)';
        continue;
      }
      if (/mini-SWE-Agent/i.test(line)) {
        h4 = 'mini-SWE-agent';
        continue;
      }
      if (!h4) continue;
      const m = line.match(
        /^([A-Za-z0-9.\-]+)\s+(\d+(?:\.\d+)?|-)\s+(\d+(?:\.\d+)?k?|-)\s+(\d+(?:\.\d+)?k?|-)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?k?)\s+(\d+(?:\.\d+)?k?)\s*$/,
      );
      if (!m) continue;
      usage.set(`${h4}|${cleanCell(m[1])}`, {
        fCalls: parseMaybeNum(m[2]),
        fIn: parseK(m[3]),
        fOut: parseK(m[4]),
        bCalls: parseMaybeNum(m[5]),
        bIn: parseK(m[6]),
        bOut: parseK(m[7]),
      });
    }

    // Table 3: Forward (ES-C, ES-L) and Backward (ES-C, ES-L, Patch Format) + SWE-Bench-Verified reference column.
    const t3 = sliceBetween(text, /Forward\s+Backward\s+SWE-Bench-Verified/i, /Table 3:/i, 4000);
    const rows: LeaderboardRow[] = [];
    let h3: HarnessKey | undefined;
    for (const rawLine of t3.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (/LangChain w\/ read-only/i.test(line)) {
        h3 = 'LangChain (read-only)';
        continue;
      }
      if (/mini-SWE-Agent/i.test(line)) {
        h3 = 'mini-SWE-agent';
        continue;
      }
      if (!h3) continue;
      const m = line.match(
        /^([A-Za-z0-9.\-]+)\s+(\d+(?:\.\d+)?|-)\s+(\d+(?:\.\d+)?|-)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(?:\d+(?:\.\d+)?\*?|-)\s*$/,
      );
      if (!m) continue;

      const rawModel = cleanCell(m[1]);
      const fEsC = parseMaybeNum(m[2]);
      const fEsL = parseMaybeNum(m[3]);
      const bEsC = Number(m[4]);
      const bEsL = Number(m[5]);
      const patchFormat = Number(m[6]);

      const metrics: Record<string, number> = {
        esL: round(bEsL, 1),
        patchFormat: round(patchFormat, 1),
      };
      if (fEsC !== undefined) metrics.forwardEsC = round(fEsC, 1);
      if (fEsL !== undefined) metrics.forwardEsL = round(fEsL, 1);

      const u = usage.get(`${h3}|${rawModel}`);
      if (u) {
        if (u.bCalls !== undefined) metrics.llmCalls = u.bCalls;
        if (u.bIn !== undefined) metrics.inputTokens = u.bIn;
        if (u.bOut !== undefined) metrics.outputTokens = u.bOut;
        if (u.fCalls !== undefined) metrics.forwardLlmCalls = u.fCalls;
        if (u.fIn !== undefined) metrics.forwardInputTokens = u.fIn;
        if (u.fOut !== undefined) metrics.forwardOutputTokens = u.fOut;
      }

      rows.push({
        model: guardSnapshot(rawModel),
        harness: h3,
        score: round(bEsC, 1),
        metrics,
      });
    }

    if (rows.length < 14) throw new Error(`livecannbench: expected 14 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
