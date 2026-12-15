// AgMMU. AgroOmni, Table 4, AgMMU multiple-choice evaluation.
// The caption defines Average over all multiple-choice items, covering all five categories.
// The authors reproduce the official comparison results and add NVILA-Lite-8B plus three AgroNVILA conditions.
// Use the reported parameter counts. The paper lists LLaVA-OneVision at 8B. Do not substitute a 7B checkpoint.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { flatInlinePaperTables } from '../lib/boards/pb-ac-tables.ts';

const feed = "https://arxiv.org/html/2603.14342";
const id = "agmmu";

export function parsePaper(text: string): LeaderboardRow[] {
  for (const field of ["id=\"S5.T4\"", "overall accuracy over all MCQ items", "Disease", "Insect/Pest", "AgMMU", "AGBASE"]) {
    if (!text.includes(field)) throw new Error(`${id}: missing ${field}`);
  }
  const header = 'Model|Size|Disease|Insect/Pest|Species|Management|Symptom|Average';
  const tables = flatInlinePaperTables(text).filter(t => t[0]?.join('|') === header);
  if (tables.length !== 1 || tables[0].length !== 15) throw new Error('AgMMU table changed');
  const rows: LeaderboardRow[] = [];
  let group = '';
  for (const [raw,size,...values] of tables[0].slice(1)) {
    if (['Proprietary Models','SOTA Open-sourced Models','Domain-Specific Models (Ours)'].includes(raw)) {
      group = raw;
      continue;
    }
    if (!group || !/^(?:-|7B|8B)$/.test(size) || values.length !== 6 || !values.every(v => /^\d+\.\d$/.test(v) && Number(v) <= 100)) {
      throw new Error('Invalid AgMMU model row');
    }
    const params = size === '-' ? undefined : Number(size.slice(0,-1));
    const open = group.startsWith('Domain') ? undefined : group.startsWith('SOTA');
    let model = raw.replace(/ \[ \d+ \]$/, ''), setting: string | undefined;
    const match = model.match(/^AgroNVILA \((Zero-shot|10% Data|30% Data)\)$/);
    if (match) {
      model = 'AgroNVILA';
      setting = match[1].replace(' Data',' AGBASE fine-tuning');
    } else if (params && !model.endsWith(size)) model += ' ' + size;
    const [disease,insect,species,management,symptom,score] = values.map(Number);
    rows.push({ model, setting, params, open, score, metrics: { disease,insect,species,management,symptom } });
  }
  return checked(rows, 11);
}

export default {
  benchmark: id,
  static: 'paper',
  url: "https://arxiv.org/html/2603.14342#S5.T4",
  feed,
  terms: "Published results from AgroOmni, Table 4, AgMMU multiple-choice evaluation at https://arxiv.org/html/2603.14342. See the authors’ paper for terms and attribution.",
  headline: "Accuracy over all 746 AgMMU multiple-choice questions. The source gives no open-ended scores or composite across the two formats.",
  host: "AgroOmni authors",
  aliases: {"GPT-o4-mini": "o4-mini", "LLaVA-1.5 7B": "llava-v1-5-7b"},
  parts: {
    disease: { name: "Disease", unit: "%", better: "higher", group: "Question category" },
    insect: { name: "Insect/Pest", unit: "%", better: "higher", group: "Question category" },
    species: { name: "Species", unit: "%", better: "higher", group: "Question category" },
    management: { name: "Management", unit: "%", better: "higher", group: "Question category" },
    symptom: { name: "Symptom", unit: "%", better: "higher", group: "Question category" },
  },
  async fetch() {
    return parsePaper(await paperHtml(feed));
  },
} satisfies Leaderboard;
