import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

const ACL_URL = 'https://aclanthology.org/2026.findings-emnlp.1344/';
const PDF_URL = 'https://aclanthology.org/2026.findings-emnlp.1344.pdf';

const MODEL_MAP: Record<string, string> = {
  'GPT-5.2': 'GPT-5.2',
  'Claude-Opus-4.5': 'Claude Opus 4.5',
  'Gemini-3.1-pro': 'Gemini 3.1 Pro',
  'DeepSeek-v3.2': 'DeepSeek-V3.2',
};

const board: Leaderboard = {
  benchmark: 'drflow',
  static: 'paper',
  url: ACL_URL,
  feed: PDF_URL,
  terms: 'Tables 2 and 3 from Findings of EMNLP 2026 (ACL Anthology, CC BY 4.0).',
  headline: 'Overall workflow step F1 (%) on the DRFLOW original split across backbone models and agent frameworks from Table 2, with grounding, topology, condition resolution, personalization, recall, precision, and mixed-split F1 in stats.',
  harnesses: 'system',
  stats: {
    factuality: { name: 'Factuality', unit: '%', better: 'higher', note: 'Grounding factuality score on the original split (Table 2).' },
    topology: { name: 'Topology', unit: '%', better: 'higher', note: 'Action sequence order and topology score on the original split (Table 2).' },
    condRes: { name: 'Condition resolution', unit: '%', better: 'higher', note: 'Conditional branch resolution score on the original split (Table 2).' },
    persComp: { name: 'Personalized comprehensiveness', unit: '%', better: 'higher', note: 'Personalized workflow coverage on the original split (Table 2).' },
    recall: { name: 'Step recall', unit: '%', better: 'higher', note: 'Gold action step recall on the original split (Table 2).' },
    precision: { name: 'Step precision', unit: '%', better: 'higher', note: 'Gold action step precision on the original split (Table 2).' },
    mixedF1: { name: 'Mixed split F1', unit: '%', better: 'higher', note: 'Workflow step F1 on the mixed split (Table 3).' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const t2Sec = sliceBetween(text, /Backbone\s+Agent\s+Factuality\s+Topology/i, /Table\s+2:\s+Main results on the original split/i, 5000);
    const t3Sec = sliceBetween(text, /Model\s+Agent\s+Factuality\s+Topology/i, /Table\s+3:\s+Results on the mixed split/i, 5000);

    // Parse Table 3 mixed split F1
    const mixedMap = new Map<string, number>();
    let curBackbone = '';
    for (const line of t3Sec.split(/\r?\n/)) {
      const m = line.match(/^\s*(?:(GPT-5\.2|Claude-Opus-4\.5|Gemini-3\.1-pro|DeepSeek-v3\.2|Average)\s+)?(Basic|DRBA|DRFA)\s+((?:\d+\.\d+\s+){6}\d+\.\d+)\s*$/);
      if (!m) continue;
      if (m[1]) curBackbone = m[1];
      if (!curBackbone || curBackbone === 'Average') continue;
      const nums = m[3].trim().split(/\s+/).map(Number);
      mixedMap.set(`${curBackbone}::${m[2]}`, nums[6]);
    }

    const rows: LeaderboardRow[] = [];
    curBackbone = '';
    for (const line of t2Sec.split(/\r?\n/)) {
      const m = line.match(/^\s*(?:(GPT-5\.2|Claude-Opus-4\.5|Gemini-3\.1-pro|DeepSeek-v3\.2|Average)\s+)?(Basic|DRBA|DRFA)\s+((?:\d+\.\d+\s+){6}\d+\.\d+)\s*$/);
      if (!m) continue;
      if (m[1]) curBackbone = m[1];
      if (!curBackbone || curBackbone === 'Average') continue;
      const model = MODEL_MAP[curBackbone];
      const harness = m[2];
      const nums = m[3].trim().split(/\s+/).map(Number);
      const metrics: Record<string, number> = {
        factuality: nums[0],
        topology: nums[1],
        condRes: nums[2],
        persComp: nums[3],
        recall: nums[4],
        precision: nums[5],
      };
      const mf1 = mixedMap.get(`${curBackbone}::${harness}`);
      if (mf1 !== undefined) metrics.mixedF1 = mf1;
      rows.push({
        model,
        harness,
        score: nums[6],
        metrics,
      });
    }

    if (rows.length !== 12) {
      throw new Error(`drflow: expected 12 rows in Table 2, got ${rows.length}`);
    }
    return rows;
  },
};

export default board;
