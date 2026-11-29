import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { num, tables } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2506.10521';

function parseDomainTable(
  rows: { text: string }[][],
  setting?: string,
  extraByModel?: Map<string, Record<string, number>>,
): LeaderboardRow[] {
  const out: LeaderboardRow[] = [];
  let isOpen: boolean | undefined;
  for (const r of rows) {
    const raw0 = r[0]?.text.trim() ?? '';
    if (/^Closed Weight/i.test(raw0)) { isOpen = false; continue; }
    if (/^Open Weight/i.test(raw0)) { isOpen = true; continue; }
    if (r.length < 13) continue;
    let model = raw0;
    if (!model || /^(Model|Average)$/i.test(model)) continue;
    // Strip token budget suffix when parsing Table 16 ("Gemini-2.5-Pro (16384)")
    const budgetMatch = model.match(/^(.+?)\s*\((\d+)\)$/);
    let rowSetting = setting;
    if (budgetMatch) {
      model = budgetMatch[1].trim();
      const budget = budgetMatch[2];
      // Table 16 repeats the 1024-token baseline already in Table 2; keep only the 16384 rows.
      if (budget === '1024') continue;
      rowSetting = `${budget} max tokens`;
    }

    const astroEn = num(r[1].text);
    const astroZh = num(r[2].text);
    const chemEn = num(r[3].text);
    const chemZh = num(r[4].text);
    const earthEn = num(r[5].text);
    const earthZh = num(r[6].text);
    const lifeEn = num(r[7].text);
    const lifeZh = num(r[8].text);
    const matEn = num(r[9].text);
    const matZh = num(r[10].text);
    const avgEn = num(r[11].text);
    const avgZh = num(r[12].text);
    if (avgEn === undefined) continue;

    const metrics: Record<string, number> = {};
    if (astroEn !== undefined) metrics.astronomyEn = astroEn;
    if (chemEn !== undefined) metrics.chemistryEn = chemEn;
    if (earthEn !== undefined) metrics.earthEn = earthEn;
    if (lifeEn !== undefined) metrics.lifeEn = lifeEn;
    if (matEn !== undefined) metrics.materialEn = matEn;
    if (avgZh !== undefined) metrics.averageZh = avgZh;
    if (astroZh !== undefined) metrics.astronomyZh = astroZh;
    if (chemZh !== undefined) metrics.chemistryZh = chemZh;
    if (earthZh !== undefined) metrics.earthZh = earthZh;
    if (lifeZh !== undefined) metrics.lifeZh = lifeZh;
    if (matZh !== undefined) metrics.materialZh = matZh;

    const lookupKey = budgetMatch ? `${model} (${budgetMatch[2]})` : model;
    const extra = extraByModel?.get(lookupKey);
    if (extra) Object.assign(metrics, extra);

    const row: LeaderboardRow = { model, score: avgEn, metrics };
    if (rowSetting) row.setting = rowSetting;
    if (isOpen !== undefined) row.open = isOpen;
    else if (budgetMatch) row.open = false;
    out.push(row);
  }
  return out;
}

function parseLevelTable(rows: { text: string }[][]): Map<string, Record<string, number>> {
  const map = new Map<string, Record<string, number>>();
  for (const r of rows) {
    if (r.length < 7) continue;
    const key = r[0].text.trim();
    if (!key || /^(Model|Closed Weight|Open Weight|Average)$/i.test(key)) continue;
    const m: Record<string, number> = {};
    const l1En = num(r[1].text);
    const l1Zh = num(r[2].text);
    const l2En = num(r[3].text);
    const l2Zh = num(r[4].text);
    const l3En = num(r[5].text);
    const l3Zh = num(r[6].text);
    if (l1En !== undefined) m.l1En = l1En;
    if (l1Zh !== undefined) m.l1Zh = l1Zh;
    if (l2En !== undefined) m.l2En = l2En;
    if (l2Zh !== undefined) m.l2Zh = l2Zh;
    if (l3En !== undefined) m.l3En = l3En;
    if (l3Zh !== undefined) m.l3Zh = l3Zh;
    if (Object.keys(m).length) map.set(key, m);
  }
  return map;
}

const board: Leaderboard = {
  benchmark: 'sfe-scientists-first-exam',
  url: 'https://arxiv.org/abs/2506.10521',
  feed: FEED,
  static: 'paper',
  terms: 'Evaluation tables published in the Scientists\' First Exam (SFE) paper on arXiv (2506.10521).',
  headline: 'Overall English average score across all five scientific disciplines (Astronomy, Chemistry, Earth, Life and Material Science) at the default 1024-token generation limit, alongside 16384-token runs for Gemini models from Table 16.',
  aliases: {
    'GPT-o1-2024-12-17': 'o1',
    'Llama-3.2-Vision-90B': 'llama-3-2-90b',
  },
  parts: {
    astronomyEn: { name: 'Astronomy (English)', group: 'English disciplines' },
    chemistryEn: { name: 'Chemistry (English)', group: 'English disciplines' },
    earthEn: { name: 'Earth (English)', group: 'English disciplines' },
    lifeEn: { name: 'Life (English)', group: 'English disciplines' },
    materialEn: { name: 'Material (English)', group: 'English disciplines' },
    averageZh: { name: 'Average (Chinese)', group: 'Chinese disciplines' },
    astronomyZh: { name: 'Astronomy (Chinese)', group: 'Chinese disciplines' },
    chemistryZh: { name: 'Chemistry (Chinese)', group: 'Chinese disciplines' },
    earthZh: { name: 'Earth (Chinese)', group: 'Chinese disciplines' },
    lifeZh: { name: 'Life (Chinese)', group: 'Chinese disciplines' },
    materialZh: { name: 'Material (Chinese)', group: 'Chinese disciplines' },
    l1En: { name: 'L1 Signal Perception (English)', group: 'Cognitive levels' },
    l2En: { name: 'L2 Attribute Understanding (English)', group: 'Cognitive levels' },
    l3En: { name: 'L3 Comparative Reasoning (English)', group: 'Cognitive levels' },
    l1Zh: { name: 'L1 Signal Perception (Chinese)', group: 'Cognitive levels' },
    l2Zh: { name: 'L2 Attribute Understanding (Chinese)', group: 'Cognitive levels' },
    l3Zh: { name: 'L3 Comparative Reasoning (Chinese)', group: 'Cognitive levels' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const ts = tables(html);

    const domainMain = ts.find(
      (t) => t.length >= 18 && t[0]?.[1]?.text === 'Astronomy' && t.some((r) => /GPT-o3/.test(r[0]?.text ?? '')),
    );
    const levelMain = ts.find(
      (t) => t.length >= 18 && t[0]?.[1]?.text === 'L1' && t.some((r) => /GPT-o3/.test(r[0]?.text ?? '')),
    );
    const domain16k = ts.find(
      (t) => t.length >= 6 && t[0]?.[1]?.text === 'Astronomy' && t.some((r) => /16384/.test(r[0]?.text ?? '')),
    );
    const level16k = ts.find(
      (t) => t.length >= 6 && t[0]?.[1]?.text === 'L1' && t.some((r) => /16384/.test(r[0]?.text ?? '')),
    );

    if (!domainMain) throw new Error('Main SFE domain table not found');

    const extraMain = levelMain ? parseLevelTable(levelMain) : undefined;
    const rows = parseDomainTable(domainMain, undefined, extraMain);

    if (domain16k) {
      const extra16k = level16k ? parseLevelTable(level16k) : undefined;
      rows.push(...parseDomainTable(domain16k, undefined, extra16k));
    }
    return rows;
  },
};

export default board;
