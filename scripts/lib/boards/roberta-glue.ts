// Shared reader for GLUE task scores from the RoBERTa paper (Liu et al., 2019, arXiv:1907.11692 Table 4).
import type { LeaderboardRow } from '../../leaderboards/types.ts';
import { paperHtml } from './arxiv-throttled.ts';
import { flatPaperTables, grid, checked } from './arxiv-span-tables.ts';

export const ROBERTA_URL = 'https://arxiv.org/html/1907.11692';

function cleanName(raw: string): string {
  return raw
    .replace(/\{\}_\{\\textsc\{large\}\}/gi, '-Large')
    .replace(/\{\}_\{\\textsc\{base\}\}/gi, '-Base')
    .replace(/\\textsc\{([^}]+)\}/g, '$1')
    .replace(/[{}]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export async function robertaGlueTaskRows(columnName: 'CoLA' | 'MRPC' | 'QQP'): Promise<LeaderboardRow[]> {
  const tables = flatPaperTables(await paperHtml(ROBERTA_URL)).map(grid);
  const table = tables.find(
    (t) => t[0]?.includes('MNLI') && t[0]?.includes('CoLA') && t[0]?.includes('MRPC') && t[0]?.includes('QQP'),
  );
  if (!table) throw new Error('RoBERTa GLUE results table missing');
  const colIdx = table[0].indexOf(columnName);
  if (colIdx < 0) throw new Error(`Column ${columnName} missing in RoBERTa GLUE table`);

  const rows: LeaderboardRow[] = [];
  let setting = 'Single model (dev)';
  for (const row of table.slice(1)) {
    const label = (row[0] || '').trim();
    if (!label) continue;
    if (/single-task/i.test(label)) {
      setting = 'Single model (dev)';
      continue;
    }
    if (/ensembles on test/i.test(label)) {
      setting = 'Ensemble (test)';
      continue;
    }
    const rawScore = (row[colIdx] || '').trim();
    const val = Number(rawScore);
    if (!Number.isFinite(val)) continue;
    const model = cleanName(label);
    rows.push({
      model: model === 'RoBERTa' && setting.includes('Single') ? 'RoBERTa-Large' : model,
      setting,
      score: val,
    });
  }
  return checked(rows, 4);
}
