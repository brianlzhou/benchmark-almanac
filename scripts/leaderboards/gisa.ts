// GISA evaluates search agents on 373 human-crafted multi-turn information-seeking queries across item, set, list, and table formats.
// Reads the live backing Hugging Face dataset RUC-NLPIR/GISA-leaderboard via the Datasets Server API.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { guardSnapshot, isoDate, round } from '../lib/boards/lb-w3-hf-util.ts';

const SPACE = 'https://huggingface.co/spaces/RUC-NLPIR/GISA-LeaderBoard';
const FEED = 'https://datasets-server.huggingface.co/rows?dataset=RUC-NLPIR%2FGISA-leaderboard&config=default&split=train&offset=0&length=100';

interface GisaRow {
  model?: string;
  org?: string;
  framework?: string;
  date?: string;
  overall_em?: number;
  overall?: number;
  item_em?: number;
  set_em?: number;
  set_f1?: number;
  list_em?: number;
  list_f1?: number;
  list_order?: number;
  table_em?: number;
  table_row_f1?: number;
  table_item_f1?: number;
}
interface Payload {
  rows: { row: GisaRow }[];
}

function parseModelAndSetting(raw: string): { model: string; setting?: string } {
  const s = raw.trim();
  const m = s.match(/^(.+?)\s*\((thinking|non-thinking|low|medium|high)\)$/i);
  if (m) return { model: m[1].trim(), setting: m[2].toLowerCase() };
  return { model: s };
}

const board: Leaderboard = {
  benchmark: 'gisa',
  url: SPACE,
  feed: FEED,
  terms: 'Public Hugging Face leaderboard dataset, permitted for automated reading under Hugging Face robots.txt.',
  reference: ['ReAct'],
  parts: {
    itemEm: { name: 'Item EM', group: 'Answer format' },
    setEm: { name: 'Set EM', group: 'Answer format' },
    listEm: { name: 'List EM', group: 'Answer format' },
    tableEm: { name: 'Table EM', group: 'Answer format' },
  },
  stats: {
    setF1: { name: 'Set F1', unit: '%', better: 'higher' },
    listF1: { name: 'List F1', unit: '%', better: 'higher' },
    listOrder: { name: 'List order accuracy', unit: '%', better: 'higher' },
    tableRowF1: { name: 'Table row F1', unit: '%', better: 'higher' },
    tableItemF1: { name: 'Table item F1', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<Payload>(FEED);
    const rows: LeaderboardRow[] = [];
    for (const item of data.rows) {
      const r = item.row;
      const rawModel = (r.model ?? '').trim();
      if (!rawModel || /^test$/i.test(rawModel)) continue;
      const overall = typeof r.overall_em === 'number' ? r.overall_em : r.overall;
      if (typeof overall !== 'number' || !Number.isFinite(overall)) continue;

      const { model, setting } = parseModelAndSetting(rawModel);
      const fw = r.framework?.trim();
      const harness = fw && fw !== 'N/A' && fw !== '-' ? fw : undefined;

      const metrics: Record<string, number> = {};
      const add = (key: string, v: number | undefined) => {
        if (typeof v === 'number' && Number.isFinite(v)) metrics[key] = round(v, 2);
      };
      add('itemEm', r.item_em);
      add('setEm', r.set_em);
      add('listEm', r.list_em);
      add('tableEm', r.table_em);
      add('setF1', r.set_f1);
      add('listF1', r.list_f1);
      add('listOrder', r.list_order);
      add('tableRowF1', r.table_row_f1);
      add('tableItemF1', r.table_item_f1);

      rows.push({
        model: guardSnapshot(model),
        setting,
        harness,
        score: round(overall, 2),
        date: isoDate(r.date),
        metrics,
      });
    }
    if (rows.length < 10) throw new Error(`GISA row count too low: ${rows.length}`);
    return rows;
  },
};

export default board;
