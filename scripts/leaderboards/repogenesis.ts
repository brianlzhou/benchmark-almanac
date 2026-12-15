// The source reports no overall score. The headline is the plain mean of the 2 parts, computed by this importer.
// RepoGenesis evaluates coding agents and IDEs on end-to-end Python and Java microservice generation from READMEs.
// Table 18 reports Pass@1 on Python and Java across four open-source coding agents and three commercial IDEs.
// The caption maps Claude to claude-sonnet-4.5, Qwen3 to Qwen3-30B-A3B-Instruct-2507, and Qwen3-Coder 30B to Qwen3-Coder-30B-A3B-Instruct.
// The Cursor Auto router row names no specific model and is omitted.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2026.acl-long.415.pdf';

const HARNESSES = ['DeepCode', 'MS-Agent', 'MetaGPT', 'Qwen-Agent', 'Antigravity', 'Cursor', 'Copilot'] as const;

const MODEL_NAMES: Record<string, string> = {
  'GPT-5 mini': 'GPT-5 mini',
  'GPT-5.1': 'GPT-5.1',
  Claude: 'claude-sonnet-4.5',
  'Qwen3-Coder 30B': 'Qwen3-Coder-30B-A3B-Instruct',
  Qwen3: 'Qwen3-30B-A3B-Instruct-2507',
  'Gemini 3 Pro': 'Gemini 3 Pro',
  'Gemini 3 Flash': 'Gemini 3 Flash',
  'GPT-OSS 120B': 'GPT-OSS 120B',
  'GPT-4.1': 'GPT-4.1',
  'Grok Code Fast 1': 'Grok Code Fast 1',
  'GPT-5.1-Codex': 'GPT-5.1-Codex',
};

const board: Leaderboard = {
  benchmark: 'repogenesis',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.415/',
  feed,
  terms: 'The ACL Anthology publishes the paper under CC BY 4.0 at https://aclanthology.org/2026.acl-long.415/.',
  harnesses: 'system',
  headline: 'The paper reports no overall score, so this is the plain mean of Python and Java Pass@1 in Table 18.',
  aliases: {
    'Qwen3-30B-A3B-Instruct-2507': 'qwen3-30b-a3b-instruct-jul-2025',
    'Qwen3-Coder-30B-A3B-Instruct': 'qwen3-coder-30b-a3b-instruct',
    'GPT-OSS 120B': 'gpt-oss-120b',
  },
  parts: {
    python: { name: 'Python Pass@1', unit: '%', better: 'higher' },
    java: { name: 'Java Pass@1', unit: '%', better: 'higher' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const tail = pdf.split('Table 18: Overall performance')[1];
    const section = tail?.split('Figure 3:')[0];
    if (!section || !section.includes('DeepCode') || !section.includes('Copilot')) {
      throw new Error('Missing Table 18 in RepoGenesis paper');
    }

    const rows: LeaderboardRow[] = [];
    const lines = section.split('\n').map((l) => l.slice(0, 62));
    // Parse each harness block. Harness labels sit on the middle line of their group in pdftotext layout.
    const parsed: { harness?: string; model?: string; python?: number; java?: number }[] = [];
    for (const left of lines) {
      const hMatch = left.match(new RegExp(`^\\s*(${HARNESSES.join('|')})(?:\\s+(.*))?$`));
      const mMatch = left.match(/^\s*(?:(?:DeepCode|MS-Agent|MetaGPT|Qwen-Agent|Antigravity|Cursor|Copilot)\s+)?(GPT-5 mini|GPT-5\.1-Codex|GPT-5\.1|Claude|Qwen3-Coder 30B|Qwen3|Gemini 3 Pro|Gemini 3 Flash|GPT-OSS 120B|Auto|GPT-4\.1|Grok Code Fast 1)\s+(\d+\.\d+)%\s+(\d+\.\d+)%/);
      if (mMatch) {
        parsed.push({
          harness: hMatch?.[1],
          model: mMatch[1],
          python: Number(mMatch[2]),
          java: Number(mMatch[3]),
        });
      } else if (hMatch) {
        parsed.push({ harness: hMatch[1] });
      }
    }

    // Group sizes in Table 18: 5, 5, 5, 5, 4, 4, 4 (total 32 data rows across 7 harnesses).
    const dataRows = parsed.filter((p) => p.model !== undefined);
    const groupSizes: [string, number][] = [
      ['DeepCode', 5],
      ['MS-Agent', 5],
      ['MetaGPT', 5],
      ['Qwen-Agent', 5],
      ['Antigravity', 4],
      ['Cursor', 4],
      ['Copilot', 4],
    ];
    if (dataRows.length !== 32) throw new Error(`Expected 32 rows in RepoGenesis Table 18, got ${dataRows.length}`);
    let offset = 0;
    for (const [harness, count] of groupSizes) {
      const slice = dataRows.slice(offset, offset + count);
      offset += count;
      for (const item of slice) {
        if (item.model === 'Auto') continue;
        const model = MODEL_NAMES[item.model!];
        if (!model) throw new Error(`Unknown model in RepoGenesis Table 18: ${item.model}`);
        const py = item.python!;
        const ja = item.java!;
        rows.push({
          model,
          harness,
          score: Number(((py + ja) / 2).toFixed(2)),
          metrics: { python: py, java: ja },
        });
      }
    }
    return checked(rows, 31);
  },
};

export default board;
