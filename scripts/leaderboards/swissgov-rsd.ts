// SwissGov-RSD (ACL 2026) evaluates cross-lingual document semantic difference detection across EN-DE, EN-FR, and EN-IT.
// Table 3 reports token-level Spearman correlations (x100) on synthetic iSTS-RSD and naturalistic SwissGov-RSD; Table 4 reports LLM format failure rates.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const URL = 'https://aclanthology.org/2026.acl-long.1437/';
const FEED = 'https://aclanthology.org/2026.acl-long.1437.pdf';

type SectionKind = 'diffalign' | 'fewshot' | 'ft_llm' | 'ft_enc';

const board: Leaderboard = {
  benchmark: 'swissgov-rsd',
  url: URL,
  feed: FEED,
  static: 'paper',
  terms: 'SwissGov-RSD (ACL 2026), Tables 3 and 4. ACL Anthology, CC BY 4.0.',
  headline: 'Unweighted mean token-level Spearman correlation (x100) across EN-DE, EN-FR, and EN-IT document pairs on SwissGov-RSD (Table 3).',
  parts: {
    enDe: { name: 'EN-DE', group: 'Language pair', unit: '%', better: 'higher' },
    enFr: { name: 'EN-FR', group: 'Language pair', unit: '%', better: 'higher' },
    enIt: { name: 'EN-IT', group: 'Language pair', unit: '%', better: 'higher' },
  },
  stats: {
    istsMean: { name: 'iSTS-RSD mean', unit: '%', better: 'higher', note: 'Unweighted mean token-level Spearman correlation (x100) across EN-DE, EN-FR, and EN-IT on synthetic iSTS-RSD (Table 3).' },
    formatFailRate: { name: 'Label count failure rate', unit: '%', better: 'lower', note: 'Share of SwissGov-RSD texts where the LLM failed to output the exact token label count (Table 4).' },
  },
  async fetch() {
    const text = await pdfText(FEED);

    // Table 4: LLM label-count format failure rate on SwissGov-RSD.
    const t4 = sliceBetween(text, /Approach\s+iSTS-RSD\s+SwissGov-RSD/i, /Table 4:/i, 2500);
    const failRate = new Map<string, number>();
    let t4FineTuned = false;
    for (const line of t4.split(/\r?\n/)) {
      if (/Fine-tuned LLMs/i.test(line)) {
        t4FineTuned = true;
        continue;
      }
      const m = line.match(/(Llama-3\.1 405B Instruct|GPT-4o-mini|GPT-4o)\s+[\d.]+%\s+([\d.]+)%/);
      if (!m) continue;
      const key = `${t4FineTuned ? 'ft:' : 'fs:'}${m[1]}`;
      failRate.set(key, Number(m[2]));
    }

    // Table 3: main cross-lingual token-level Spearman correlations (x100).
    const t3 = sliceBetween(text, /Approach\s+iSTS-RSD\s+SwissGov-RSD/i, /Table 3:/i, 6000);
    const rows: LeaderboardRow[] = [];
    let sec: SectionKind = 'diffalign';

    for (const rawLine of t3.split(/\r?\n/)) {
      const trimmed = rawLine.trim();
      if (!trimmed) continue;
      if (/^DiffAlign \(unsupervised\)/i.test(trimmed)) {
        sec = 'diffalign';
        continue;
      }
      if (/^LLMs with few-shot prompting/i.test(trimmed)) {
        sec = 'fewshot';
        continue;
      }
      if (/^Fine-tuned LLMs/i.test(trimmed)) {
        sec = 'ft_llm';
        continue;
      }
      if (/^Fine-tuned encoder models/i.test(trimmed)) {
        sec = 'ft_enc';
        continue;
      }

      const m = trimmed.match(
        /^(.+?)\s{2,}(-?\d+\.\d+)\s+(-?\d+\.\d+)\s+(-?\d+\.\d+)\s+(-?\d+\.\d+|-)\s+(-?\d+\.\d+|-)\s+(-?\d+\.\d+|-)\s*$/,
      );
      if (!m) continue;
      if (m[5] === '-' || m[6] === '-' || m[7] === '-') continue;

      const rawLabel = cleanCell(m[1]);
      const chunked = rawLabel.includes('†');
      const baseLabel = rawLabel.replace(/†/g, '').trim();

      const istsDe = Number(m[2]);
      const istsFr = Number(m[3]);
      const istsIt = Number(m[4]);
      const enDe = Number(m[5]);
      const enFr = Number(m[6]);
      const enIt = Number(m[7]);

      let model: string;
      let setting: string | undefined;
      let failKey: string | undefined;

      if (sec === 'diffalign') {
        const normalized = baseLabel
          .replace(/^Qwen3-Embedding\s+4B$/i, 'Qwen3-Embedding-4B')
          .replace(/^Qwen3-Embedding\s+8B$/i, 'Qwen3-Embedding-8B');
        model = guardSnapshot(normalized);
        setting = chunked ? 'DiffAlign, chunked' : 'DiffAlign';
      } else if (sec === 'fewshot') {
        failKey = `fs:${baseLabel}`;
        const normalized = baseLabel.replace(/^Llama-3\.1 405B Instruct$/i, 'Llama 3.1 405B');
        model = guardSnapshot(normalized);
        setting = 'few-shot';
      } else if (sec === 'ft_llm') {
        failKey = `ft:${baseLabel}`;
        model = `${baseLabel} (iSTS-RSD fine-tuned)`;
      } else {
        const fm = baseLabel.match(/^ModernBERT-large\s*\(([^)]+)\)$/i);
        const variant = fm ? fm[1].replace(/\*/g, '').trim() : baseLabel;
        model = `ModernBERT-large (${variant} fine-tuned)`;
      }

      const metrics: Record<string, number> = {
        enDe,
        enFr,
        enIt,
        istsMean: round((istsDe + istsFr + istsIt) / 3, 2),
      };
      if (failKey && failRate.has(failKey)) {
        metrics.formatFailRate = failRate.get(failKey)!;
      }

      rows.push({
        model,
        score: round((enDe + enFr + enIt) / 3, 2),
        setting,
        metrics,
      });
    }

    if (rows.length < 15) throw new Error(`swissgov-rsd: expected at least 15 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
